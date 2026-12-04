package main

import (
	"context"
	"fmt"
	"net/http"
	"os"

	client "github.com/ory/talos/internal/client/generated"
)

func main() {
	ctx := context.Background()
	cfg := client.NewConfiguration()
	cfg.Servers = client.ServerConfigurations{{URL: os.Getenv("TALOS_URL")}}
	if token := os.Getenv("TALOS_TOKEN"); token != "" {
		cfg.AddDefaultHeader("Authorization", "Bearer "+token)
	}
	cfg.HTTPClient = &http.Client{}
	api := client.NewAPIClient(cfg).ApiKeysAPI
	issue := client.NewIssueApiKeyRequest()
	issue.SetName("sdk synthetic")
	issue.SetActorId("sdk-actor")
	issue.SetScopes([]string{"read"})
	issue.SetTtl("3600s")
	created, response, err := api.AdminIssueApiKey(ctx).IssueApiKeyRequest(*issue).Execute()
	check(err, response, 201)
	if created.GetSecret() == "" {
		panic("missing secret")
	}
	key := created.GetIssuedApiKey()
	id := key.GetKeyId()
	detail, response, err := api.AdminGetIssuedApiKey(ctx, id).Execute()
	check(err, response, 200)
	if detail.GetKeyId() != id || detail.GetActorId() != "sdk-actor" {
		panic("unexpected detail")
	}
	list, response, err := api.AdminListIssuedApiKeys(ctx).Filter(`actor_id="sdk-actor"`).Execute()
	check(err, response, 200)
	found := false
	for _, listed := range list.GetIssuedApiKeys() {
		if listed.GetKeyId() == id {
			found = true
		}
	}
	if !found {
		panic("issued key missing from SDK list")
	}
	verify := func(secret string, expected bool) {
		req := client.NewVerifyApiKeyRequest()
		req.SetCredential(secret)
		value, response, err := api.AdminVerifyApiKey(ctx).VerifyApiKeyRequest(*req).Execute()
		check(err, response, 200)
		if value.GetIsValid() != expected {
			panic("unexpected validity")
		}
	}
	verify(created.GetSecret(), true)
	rotated, response, err := api.AdminRotateIssuedApiKey(ctx, id).AdminRotateIssuedApiKeyBody(*client.NewAdminRotateIssuedApiKeyBody()).Execute()
	check(err, response, 201)
	verify(created.GetSecret(), false)
	verify(rotated.GetSecret(), true)
	replacement := rotated.GetIssuedApiKey()
	_, response, err = api.AdminRevokeIssuedApiKey(ctx, replacement.GetKeyId()).AdminRevokeIssuedApiKeyBody(*client.NewAdminRevokeIssuedApiKeyBody()).Execute()
	check(err, response, 204)
	verify(rotated.GetSecret(), false)
	fmt.Println("Generated Talos Go SDK lifecycle and inventory passed")
}
func check(err error, response *http.Response, expected int) {
	if err != nil {
		panic(err)
	}
	if response == nil || response.StatusCode != expected {
		panic("unexpected HTTP status")
	}
}
