//go:build wasip1 && mapi_management && mapi_admin_owner && !mapi_keto_split

package api

import (
	"context"
	generated "github.com/zitadel/nextgen/internal/api/generated"
)

func (r cloudflareRoutes) listProjectAdminsSnapshot(ctx context.Context, p generated.ListProjectAdminsParams) (generated.ListProjectAdminsRes, error) {
	return r.handler.ListProjectAdmins(ctx, p)
}

func mapiListAction() string { return "" }
