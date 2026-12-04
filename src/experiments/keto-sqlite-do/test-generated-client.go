// This program is copied under the pinned Keto module to access its internal generated client.
package main

import (
	"context"
	"fmt"
	httpclient "github.com/ory/keto/internal/httpclient"
	"net/http"
	"os"
)

type transport struct{ method, path string }

func (t *transport) RoundTrip(r *http.Request) (*http.Response, error) {
	t.method, t.path = r.Method, r.URL.Path
	return http.DefaultTransport.RoundTrip(r)
}
func main() {
	cfg := httpclient.NewConfiguration()
	cfg.Host = os.Args[1]
	cfg.Scheme = "http"
	tr := &transport{}
	cfg.HTTPClient = &http.Client{Transport: tr, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	api := httpclient.NewAPIClient(cfg).PermissionApi
	for _, who := range []string{"alice", "bob"} {
		for _, mode := range []string{"get", "get-error", "post", "post-error"} {
			ctx := context.Background()
			ns, obj, rel := "File", "design", "view"
			subject := &httpclient.SubjectSet{Namespace: "User", Object: who}
			var result *httpclient.CheckPermissionResult
			var response *http.Response
			var err error
			switch mode {
			case "get":
				result, response, err = api.CheckPermission(ctx).Namespace(ns).Object(obj).Relation(rel).SubjectSetNamespace("User").SubjectSetObject(who).SubjectSetRelation("").Execute()
			case "get-error":
				result, response, err = api.CheckPermissionOrError(ctx).Namespace(ns).Object(obj).Relation(rel).SubjectSetNamespace("User").SubjectSetObject(who).SubjectSetRelation("").Execute()
			case "post":
				result, response, err = api.PostCheckPermission(ctx).PostCheckPermissionBody(httpclient.PostCheckPermissionBody{Namespace: &ns, Object: &obj, Relation: &rel, SubjectSet: subject}).Execute()
			case "post-error":
				result, response, err = api.PostCheckPermissionOrError(ctx).PostCheckPermissionOrErrorBody(httpclient.PostCheckPermissionOrErrorBody{Namespace: &ns, Object: &obj, Relation: &rel, SubjectSet: subject}).Execute()
			}
			expectedPath, method, status := "/relation-tuples/check/openapi", "GET", 200
			if mode == "get-error" || mode == "post-error" {
				expectedPath = "/relation-tuples/check"
				if who == "bob" {
					status = 403
				}
			}
			if mode == "post" || mode == "post-error" {
				method = "POST"
			}
			if response == nil || response.StatusCode != status || tr.method != method || tr.path != expectedPath {
				panic(fmt.Sprintf("%s %s: response=%v route=%s %s error=%v", who, mode, response, tr.method, tr.path, err))
			}
			if status == 403 {
				if err == nil {
					panic("expected generated client error on deny")
				}
			} else if err != nil || result == nil || result.GetAllowed() != (who == "alice") {
				panic(fmt.Sprintf("%s %s: result=%v error=%v", who, mode, result, err))
			}
		}
	}
	fmt.Println("Pinned generated Go client check routes passed.")
}
