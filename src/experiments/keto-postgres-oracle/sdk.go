package main

import (
	"context"
	"fmt"
	client "github.com/ory/keto/internal/httpclient"
	"net/http"
	"os"
)

func main() {
	cfg := client.NewConfiguration()
	cfg.Servers = client.ServerConfigurations{{URL: os.Getenv("KETO_READ_URL")}}
	cfg.HTTPClient = &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	api := client.NewAPIClient(cfg)
	for _, tc := range []struct {
		object string
		want   bool
	}{{"design", true}, {"missing", false}} {
		body := client.NewPostCheckPermissionBody()
		body.SetNamespace("File")
		body.SetObject(tc.object)
		body.SetRelation("owners")
		ss := client.NewSubjectSet("User", "bob", "")
		body.SetSubjectSet(*ss)
		result, response, err := api.PermissionApi.PostCheckPermission(context.Background()).PostCheckPermissionBody(*body).Execute()
		if err != nil || response.StatusCode != 200 || result.GetAllowed() != tc.want {
			panic(fmt.Sprintf("generated SDK check: object=%s result=%v response=%v err=%v", tc.object, result, response, err))
		}
	}
	fmt.Println("Generated Keto Go client allow/deny checks passed")
}
