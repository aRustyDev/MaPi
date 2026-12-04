package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"time"
	"unsafe"

	"github.com/hashicorp/go-retryablehttp"
	"github.com/ory/talos/internal/boot"
	"github.com/ory/talos/internal/config"
	"github.com/ory/talos/internal/crypto"
	"github.com/ory/talos/internal/events"
	"github.com/ory/talos/internal/health"
	"github.com/ory/talos/internal/logger"
	"github.com/ory/talos/internal/pagination"
	"github.com/ory/talos/internal/persistence/sqlite"
	"github.com/ory/talos/internal/registry"
	httpserver "github.com/ory/talos/internal/server/http"
	"github.com/ory/talos/internal/service/validation"
	talosv2alpha1 "github.com/ory/talos/pkg/api/talos/v2alpha1"
	"github.com/ory/x/configx"
	"github.com/prometheus/client_golang/prometheus"
)

var input, output []byte
var handler http.Handler

type request struct {
	Project    string `json:"project"`
	Method     string `json:"method"`
	URL        string `json:"url"`
	Body       []byte `json:"body"`
	IssuedOnly bool   `json:"issued_only"`
}
type response struct {
	Status  int         `json:"status"`
	Headers http.Header `json:"headers"`
	Body    []byte      `json:"body"`
	Error   string      `json:"error,omitempty"`
}

func result(v any) uint64 {
	output, _ = json.Marshal(v)
	return uint64(uint32(uintptr(unsafe.Pointer(unsafe.SliceData(output)))))<<32 | uint64(len(output))
}

//go:wasmexport mapi_alloc
func alloc(n uint32) uint32 {
	input = make([]byte, n)
	return uint32(uintptr(unsafe.Pointer(unsafe.SliceData(input))))
}

//go:wasmexport mapi_release
func release() { input = nil; output = nil }

//go:wasmexport talos_init
func initHandler() uint64 {
	ctx := context.Background()
	var c struct {
		HMAC string `json:"hmac"`
	}
	if err := json.Unmarshal(input, &c); err != nil {
		return result(response{Error: err.Error()})
	}
	provider, err := config.NewProviderWithOptions(ctx, configx.WithValues(map[string]any{
		"secrets":     map[string]any{"hmac": map[string]any{"current": c.HMAC, "retired": []string{}}},
		"credentials": map[string]any{"issuer": "https://api.talos.local", "api_keys": map[string]any{"default_ttl": "720h", "max_ttl": "8760h", "prefix": map[string]any{"current": "talos", "retired": []string{}}}, "derived_tokens": map[string]any{"default_ttl": "1h", "macaroon": map[string]any{"prefix": map[string]any{"current": "mc", "retired": []string{}}}}},
		"cache":       map[string]any{"type": "noop", "ttl": "5m"},
	}))
	if err != nil {
		return result(response{Error: err.Error()})
	}
	if err = provider.Set(ctx, config.KeySecretsHMACCurrent, c.HMAC); err != nil {
		return result(response{Error: err.Error()})
	}
	if err = provider.Set(ctx, config.KeyCacheEnabled, false); err != nil {
		return result(response{Error: err.Error()})
	}
	db, err := sqlite.NewDriver("worker")
	if err != nil {
		return result(response{Error: err.Error()})
	}
	log := logger.NewLogger("error", "json")
	writer := httpserver.NewAIPWriter(log, "www.ory.com/talos")
	factory, err := registry.NewServiceFactory(ctx, db, provider, events.NewNoopEmitter(), retryablehttp.NewClient(), nil, nil, prometheus.NewRegistry())
	if err != nil {
		return result(response{Error: err.Error()})
	}
	deps := &boot.ServerDependencies{Log: log, Writer: writer, Factory: factory, Provider: provider, HealthChecker: health.NewChecker(writer), Mode: boot.ModeAdmin}
	handler, err = boot.HTTPHandlerFromDependencies(ctx, deps, &boot.HandlerOptions{SkipOTEL: true, SkipRequestID: true, SkipRequestLogging: true})
	if err != nil {
		return result(response{Error: err.Error()})
	}
	return result(true)
}

//go:wasmexport talos_issue_digest
func issueDigest() uint64 {
	var req request
	if err := json.Unmarshal(input, &req); err != nil {
		return result(response{Error: err.Error()})
	}
	var issue talosv2alpha1.IssueApiKeyRequest
	if err := httpserver.NewDurationAwareJSONPb().NewDecoder(bytes.NewReader(req.Body)).Decode(&issue); err != nil && !errors.Is(err, io.EOF) {
		return result(map[string]any{"decode_error": true})
	}
	normalized, err := validation.ValidateAndNormalizeIssueRequest(&issue, 720*time.Hour, 8760*time.Hour)
	if err != nil {
		return result(map[string]any{"request_id": issue.RequestId, "invalid": true})
	}
	visibility := int32(talosv2alpha1.KeyVisibility_KEY_VISIBILITY_SECRET)
	if issue.GetVisibility() == talosv2alpha1.KeyVisibility_KEY_VISIBILITY_PUBLIC {
		visibility = int32(issue.GetVisibility())
	}
	canonical, err := json.Marshal(struct {
		Name       string
		Actor      string
		Fields     validation.NormalizedFields
		TTL        int64
		Visibility int32
	}{normalized.Name, normalized.ActorID, normalized.Fields, int64(normalized.TTL), visibility})
	if err != nil {
		return result(response{Error: err.Error()})
	}
	digest := sha256.Sum256(canonical)
	return result(map[string]string{"request_id": issue.RequestId, "digest": fmt.Sprintf("%x", digest)})
}

//go:wasmexport talos_request
func handle() uint64 {
	var req request
	if err := json.Unmarshal(input, &req); err != nil {
		return result(response{Error: err.Error()})
	}
	pagination.SetProject(req.Project)
	if req.URL == "/v2alpha1/admin/apiKeys:verify" {
		var verification struct {
			Credential string `json:"credential"`
		}
		if json.Unmarshal(req.Body, &verification) == nil {
			route := crypto.RouteCredential(verification.Credential, []string{"mc"})
			if (req.IssuedOnly && route.Type != crypto.CredentialTypeIssued) ||
				route.Type == crypto.CredentialTypeDerivedJWT || route.Type == crypto.CredentialTypeDerivedMacaroon {
				return result(response{Status: http.StatusNotFound, Body: []byte(`{"error":"unsupported credential type"}`)})
			}
		}
	}
	r, err := http.NewRequest(req.Method, req.URL, bytes.NewReader(req.Body))
	if err != nil {
		return result(response{Error: err.Error()})
	}
	r.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	handler.ServeHTTP(w, r)
	return result(response{Status: w.Code, Headers: w.Header(), Body: w.Body.Bytes()})
}
func main() {}
