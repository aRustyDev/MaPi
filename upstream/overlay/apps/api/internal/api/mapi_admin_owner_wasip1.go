//go:build wasip1 && mapi_management && mapi_admin_owner

package api

import (
	"context"
	"net/http"

	generated "github.com/zitadel/nextgen/internal/api/generated"
	"github.com/zitadel/nextgen/internal/domain"
	"github.com/zitadel/nextgen/internal/service"
)

func configureMaPiAdminOwner(h *Handler, server *generated.Server, mux *http.ServeMux) {
	h.grantService = service.NewGrantService(h.pool, service.StatementsUserRefResolver{Pool: h.pool}, "")
	server.MountMaPiAdminOwner(mux, "")
	server.MountMaPiAdminOwner(mux, "/api/v1")
}

func (r cloudflareRoutes) ownerContext(ctx context.Context, project string) (context.Context, error) {
	scope, ok := GetScopeContext(ctx)
	if !ok || scope.ProjectID != r.projectID || project != r.projectID || scope.PrincipalType != domain.AuthzPrincipalTypeUser || scope.PrincipalID == "" {
		return nil, domain.ErrGrantNotFound()
	}
	if err := requireProjectAccess(ctx, r.handler.pool.Statements(), project, grantAccess, opDelete); err != nil {
		return nil, err
	}
	return service.WithMaPiGrantGuard(ctx, func(txCtx context.Context, statements service.AuthzResolverStatements, target string) error {
		if target != r.projectID {
			return domain.ErrGrantNotFound()
		}
		return requireProjectAccess(txCtx, statements, target, grantAccess, opDelete)
	}), nil
}
func (r cloudflareRoutes) CreateGrant(ctx context.Context, req *generated.CreateGrantRequest, p generated.CreateGrantParams) (generated.CreateGrantRes, error) {
	ctx, err := r.ownerContext(ctx, string(p.ProjectID))
	if err != nil {
		return nil, err
	}
	return r.handler.CreateGrant(ctx, req, p)
}
func (r cloudflareRoutes) DeleteGrant(ctx context.Context, p generated.DeleteGrantParams) (generated.DeleteGrantRes, error) {
	ctx, err := r.ownerContext(ctx, string(p.ProjectID))
	if err != nil {
		return nil, err
	}
	return r.handler.DeleteGrant(ctx, p)
}
func (r cloudflareRoutes) QueryGrants(ctx context.Context, req *generated.QueryGrantsRequest, p generated.QueryGrantsParams) (generated.QueryGrantsRes, error) {
	ctx, err := r.ownerContext(ctx, string(p.ProjectID))
	if err != nil {
		return nil, err
	}
	return r.handler.QueryGrants(ctx, req, p)
}
