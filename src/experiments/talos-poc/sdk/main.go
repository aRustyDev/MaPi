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
	fmt.Println("Generated Talos Go SDK lifecycle passed")
}
func check(err error, response *http.Response, expected int) {
	if err != nil {
		panic(err)
	}
	if response == nil || response.StatusCode != expected {
		panic("unexpected HTTP status")
	}
}
