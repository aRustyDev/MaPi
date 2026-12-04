//go:build wasip1 && mapi_management && mapi_admin_owner && !mapi_keto_split

package api

import (
	"context"

	generated "github.com/zitadel/nextgen/internal/api/generated"
)

func mapiAdminListAction() string {
	return ""
}

func (h *Handler) listAdminPage(ctx context.Context, p generated.ListProjectAdminsParams, _ string) (generated.ListProjectAdminsRes, error) {
	return h.ListProjectAdmins(ctx, p)
}
