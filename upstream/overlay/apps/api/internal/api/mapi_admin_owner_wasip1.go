//go:build wasip1 && mapi_management && mapi_admin_owner

package api

import (
	"context"
	"errors"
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

func (r cloudflareRoutes) ownerContext(ctx context.Context, project string, allowProjectSecret bool, action string) (context.Context, error) {
	scope, ok := GetScopeContext(ctx)
	if !ok || scope.ProjectID != r.projectID || project != r.projectID || (scope.PrincipalType != domain.AuthzPrincipalTypeUser && !(allowProjectSecret && scope.PrincipalType == domain.AuthzPrincipalTypeSKProj && scope.PrincipalID == project)) || scope.PrincipalID == "" {
		return nil, domain.ErrGrantNotFound()
	}
	access, op := grantAccess, opDelete
	if action == "list" {
		access, op = projectAccess, opRead
	}
	if err := requireProjectAccess(ctx, r.handler.pool.Statements(), project, access, op); err != nil {
		return nil, err
	}
	if action != "" && !mapiKetoOwnerCheck("begin", project, scope.PrincipalType.String(), scope.PrincipalID, action) {
		return nil, domain.ErrGrantNotFound()
	}
	return service.WithMaPiGrantGuard(ctx, func(txCtx context.Context, statements service.AuthzResolverStatements, target string) error {
		if target != r.projectID {
			return domain.ErrGrantNotFound()
		}
		if err := requireProjectAccess(txCtx, statements, target, grantAccess, opDelete); err != nil {
			return err
		}
		if action != "" && !mapiKetoOwnerCheck("commit", target, scope.PrincipalType.String(), scope.PrincipalID, action) {
			return domain.ErrGrantNotFound()
		}
		return nil
	}), nil
}
func (r cloudflareRoutes) CreateGrant(ctx context.Context, req *generated.CreateGrantRequest, p generated.CreateGrantParams) (generated.CreateGrantRes, error) {
	ctx, err := r.ownerContext(ctx, string(p.ProjectID), true, "create")
	if err != nil {
		return nil, err
	}
	return r.handler.CreateGrant(ctx, req, p)
}
func (r cloudflareRoutes) DeleteGrant(ctx context.Context, p generated.DeleteGrantParams) (generated.DeleteGrantRes, error) {
	ctx, err := r.ownerContext(ctx, string(p.ProjectID), false, "delete")
	if err != nil {
		return nil, err
	}
	return r.handler.DeleteGrant(ctx, p)
}

// adminPageReadPool keeps the existing indexed list and its authorization
// reads on the same owner transaction as the accepted Keto proof.
type adminPageReadPool struct {
	service.Statementer[service.AllStatements]
}

func (adminPageReadPool) Transaction(context.Context, func(context.Context, service.Statementer[service.AllStatements]) error) error {
	return errors.New("nested admin list transaction")
}

func (r cloudflareRoutes) ListProjectAdmins(ctx context.Context, p generated.ListProjectAdminsParams) (generated.ListProjectAdminsRes, error) {
	project, action := string(p.ProjectID), mapiAdminListAction()
	ctx, err := r.ownerContext(ctx, project, false, action)
	if err != nil {
		return nil, err
	}
	if action == "" {
		return r.handler.ListProjectAdmins(ctx, p)
	}
	scope, _ := GetScopeContext(ctx)
	var page generated.ListProjectAdminsRes
	err = r.handler.pool.Transaction(ctx, func(ctx context.Context, tx service.Statementer[service.AllStatements]) error {
		if !mapiKetoOwnerCheck("commit", project, scope.PrincipalType.String(), scope.PrincipalID, action) {
			return domain.ErrGrantNotFound()
		}
		pool := service.NewPool(adminPageReadPool{tx})
		handler := *r.handler
		handler.pool = pool
		handler.grantService = service.NewGrantService(pool, service.StatementsUserRefResolver{Pool: pool}, "")
		var err error
		page, err = handler.ListProjectAdmins(ctx, p)
		return err
	})
	if err != nil {
		return nil, err
	}
	return page, nil
}
