package main

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
	"golang.org/x/oauth2"
)

type project struct {
	Issuer         string
	ClientID       string
	ClientSecret   string
	Resource       string
	Subject        string
	UserInfoMarker string
}

type localTransport struct {
	host string
	next http.RoundTripper
}

func (t localTransport) RoundTrip(request *http.Request) (*http.Response, error) {
	if request.URL.Scheme != "http" || request.URL.Host != t.host || request.URL.User != nil {
		return nil, errors.New("request left the selected offline issuer origin")
	}
	return t.next.RoundTrip(request)
}

type journey struct {
	ctx      context.Context
	client   *http.Client
	provider *oidc.Provider
	project  project
	tokens   *oauth2.Token
}

func randomProof() (string, error) {
	var value [24]byte
	if _, err := rand.Read(value[:]); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(value[:]), nil
}

func exchange(ctx context.Context, cfg project) (journey, error) {
	var out journey
	issuer, err := url.Parse(cfg.Issuer)
	if err != nil || issuer.Scheme != "http" || issuer.Hostname() != "127.0.0.1" ||
		issuer.Port() == "" || issuer.Path != "/oauth/fixture-project" ||
		issuer.User != nil || issuer.RawQuery != "" || issuer.Fragment != "" {
		return out, errors.New("offline issuer must use an ephemeral IPv4 loopback origin")
	}

	transport := &http.Transport{DialContext: (&net.Dialer{Timeout: 3 * time.Second}).DialContext}
	defer transport.CloseIdleConnections()
	client := &http.Client{
		Timeout:   5 * time.Second,
		Transport: localTransport{host: issuer.Host, next: transport},
		CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}
	ctx = oidc.ClientContext(ctx, client)
	provider, err := oidc.NewProvider(ctx, cfg.Issuer)
	if err != nil {
		return out, errors.New("discovery failed")
	}
	const endpointMismatch = "unexpected discovery endpoint"
	endpoint := provider.Endpoint()
	if endpoint.AuthURL != cfg.Issuer+"/authorize" || endpoint.TokenURL != cfg.Issuer+"/token" ||
		provider.UserInfoEndpoint() != cfg.Issuer+"/userinfo" {
		return out, errors.New(endpointMismatch)
	}
	var metadata struct {
		JWKS string `json:"jwks_uri"`
	}
	if provider.Claims(&metadata) != nil || metadata.JWKS != cfg.Issuer+"/jwks" {
		return out, errors.New(endpointMismatch)
	}

	endpoint.AuthStyle = oauth2.AuthStyleInHeader
	config := oauth2.Config{
		ClientID: cfg.ClientID, ClientSecret: cfg.ClientSecret,
		RedirectURL: "http://" + issuer.Host + "/callback",
		Scopes:      []string{"openid"},
		Endpoint:    endpoint,
	}
	state, err := randomProof()
	if err != nil {
		return out, errors.New("could not generate state")
	}
	nonce, err := randomProof()
	if err != nil {
		return out, errors.New("could not generate nonce")
	}
	verifier := oauth2.GenerateVerifier()
	authorization := config.AuthCodeURL(state, oidc.Nonce(nonce), oauth2.S256ChallengeOption(verifier))
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, authorization, nil)
	if err != nil {
		return out, errors.New("invalid authorization request")
	}
	response, err := client.Do(request)
	if err != nil {
		return out, errors.New("authorization failed")
	}
	defer response.Body.Close()
	callback, err := response.Location()
	if err != nil || response.StatusCode != http.StatusFound || callback.Scheme != "http" ||
		callback.Host != issuer.Host || callback.Path != "/callback" || callback.User != nil ||
		callback.Fragment != "" {
		return out, errors.New("unexpected authorization callback")
	}
	callbackValues, err := url.ParseQuery(callback.RawQuery)
	if err != nil || len(callbackValues["state"]) != 1 || callbackValues.Get("state") != state ||
		len(callbackValues["code"]) != 1 || callbackValues.Get("code") == "" ||
		callbackValues.Has("error") {
		return out, errors.New("authorization callback failed state or code checks")
	}
	token, err := config.Exchange(ctx, callbackValues.Get("code"), oauth2.VerifierOption(verifier))
	if err != nil || token.AccessToken == "" || token.Type() != "Bearer" {
		return out, errors.New("S256 exchange failed")
	}
	idToken, _ := token.Extra("id_token").(string)
	id, err := provider.Verifier(&oidc.Config{ClientID: cfg.ClientID, SupportedSigningAlgs: []string{oidc.RS256}}).Verify(ctx, idToken)
	if err != nil || id.Nonce != nonce || id.Subject != cfg.Subject {
		return out, errors.New("ID token validation failed")
	}
	access, err := provider.Verifier(&oidc.Config{ClientID: cfg.Resource, SupportedSigningAlgs: []string{oidc.RS256}}).Verify(ctx, token.AccessToken)
	if err != nil || access.Subject != cfg.Subject {
		return out, errors.New("fixture signed access token validation failed")
	}
	info, err := provider.UserInfo(ctx, oauth2.StaticTokenSource(token))
	var claims struct {
		Marker string `json:"fixture_marker"`
	}
	if err != nil || info.Subject != cfg.Subject || info.Claims(&claims) != nil || claims.Marker != cfg.UserInfoMarker {
		return out, errors.New("fixture userinfo validation failed")
	}
	return journey{ctx: ctx, client: client, provider: provider, project: cfg, tokens: token}, nil
}

func (j journey) rejectForeign(token *oauth2.Token) error {
	id, _ := token.Extra("id_token").(string)
	if _, err := j.provider.Verifier(&oidc.Config{ClientID: j.project.ClientID}).Verify(j.ctx, id); err == nil {
		return errors.New("foreign ID token accepted")
	}
	request, err := http.NewRequestWithContext(j.ctx, http.MethodGet, j.provider.UserInfoEndpoint(), nil)
	if err != nil {
		return errors.New("invalid userinfo request")
	}
	token.SetAuthHeader(request)
	response, err := j.client.Do(request)
	if err != nil {
		return errors.New("foreign userinfo request failed before receiving a status")
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusUnauthorized {
		return errors.New("foreign userinfo token was not denied with the fixture status")
	}
	return nil
}

func run() error {
	var projects []project
	decoder := json.NewDecoder(http.MaxBytesReader(nil, os.Stdin, 8192))
	decoder.DisallowUnknownFields()
	if decoder.Decode(&projects) != nil || len(projects) != 2 ||
		projects[0].Issuer == projects[1].Issuer || projects[0].ClientID != projects[1].ClientID ||
		projects[0].Subject != projects[1].Subject || projects[0].Resource == projects[1].Resource ||
		projects[0].ClientSecret == projects[1].ClientSecret || projects[0].UserInfoMarker == projects[1].UserInfoMarker {
		return errors.New("invalid synthetic two-project configuration")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
	defer cancel()
	first, err := exchange(ctx, projects[0])
	if err != nil {
		return fmt.Errorf("project A: %w", err)
	}
	second, err := exchange(ctx, projects[1])
	if err != nil {
		return fmt.Errorf("project B: %w", err)
	}
	if err := first.rejectForeign(second.tokens); err != nil {
		return fmt.Errorf("project A: %w", err)
	}
	if err := second.rejectForeign(first.tokens); err != nil {
		return fmt.Errorf("project B: %w", err)
	}
	return json.NewEncoder(os.Stdout).Encode(map[string]bool{"goProjectA": true, "goProjectB": true})
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
