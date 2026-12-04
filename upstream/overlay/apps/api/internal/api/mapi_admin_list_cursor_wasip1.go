//go:build wasip1 && mapi_management && mapi_admin_owner

package api

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"strings"
	"sync"

	generated "github.com/zitadel/nextgen/internal/api/generated"
	"github.com/zitadel/nextgen/internal/domain"
	"github.com/zitadel/nextgen/internal/service"
)

// The private profile bounds a full authorized projection to 100 people. The
// reactor-local key intentionally invalidates cursors after an owner restart.
var adminCursorKey struct {
	sync.Once
	key [32]byte
	err error
}

type adminCursor struct {
	Project string   `json:"p"`
	Viewer  string   `json:"v"`
	Limit   int      `json:"l"`
	Offset  int      `json:"o"`
	Digest  [32]byte `json:"d"`
}
type adminReadPool struct {
	service.Statementer[service.AllStatements]
}

func (p adminReadPool) Transaction(context.Context, func(context.Context, service.Statementer[service.AllStatements]) error) error {
	return fmt.Errorf("nested admin list transaction")
}
func adminCursorMAC(data []byte) ([]byte, error) {
	adminCursorKey.Do(func() { _, adminCursorKey.err = rand.Read(adminCursorKey.key[:]) })
	if adminCursorKey.err != nil {
		return nil, adminCursorKey.err
	}
	h := hmac.New(sha256.New, adminCursorKey.key[:])
	h.Write(data)
	return h.Sum(nil), nil
}
func encodeAdminCursor(c adminCursor) (string, error) {
	b, e := json.Marshal(c)
	if e != nil {
		return "", e
	}
	m, e := adminCursorMAC(b)
	if e != nil {
		return "", e
	}
	return base64.RawURLEncoding.EncodeToString(b) + "." + base64.RawURLEncoding.EncodeToString(m), nil
}
func decodeAdminCursor(s string) (adminCursor, error) {
	var c adminCursor
	if len(s) > 2048 {
		return c, fmt.Errorf("invalid cursor")
	}
	parts := strings.Split(s, ".")
	if len(parts) != 2 {
		return c, fmt.Errorf("invalid cursor")
	}
	b, e := base64.RawURLEncoding.DecodeString(parts[0])
	if e != nil {
		return c, e
	}
	m, e := base64.RawURLEncoding.DecodeString(parts[1])
	if e != nil {
		return c, e
	}
	expected, e := adminCursorMAC(b)
	if e != nil {
		return c, e
	}
	if !hmac.Equal(m, expected) {
		return c, fmt.Errorf("invalid cursor")
	}
	e = json.Unmarshal(b, &c)
	return c, e
}
func (r cloudflareRoutes) listProjectAdminsSnapshot(ctx context.Context, p generated.ListProjectAdminsParams) (generated.ListProjectAdminsRes, error) {
	scope, _ := GetScopeContext(ctx)
	limit := int(p.Limit.Value)
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	var out *generated.ListProjectAdminsResponse
	err := r.handler.pool.Transaction(ctx, func(ctx context.Context, tx service.Statementer[service.AllStatements]) error {
		if e := requireProjectAccess(ctx, tx.Statements(), string(p.ProjectID), grantAccess, opDelete); e != nil {
			return e
		}
		pool := service.NewPool(adminReadPool{tx})
		handler := *r.handler
		handler.pool = pool
		handler.grantService = service.NewGrantService(pool, service.StatementsUserRefResolver{Pool: pool}, "")
		allParams := p
		allParams.Limit = generated.NewOptLimit(100)
		allParams.PageToken.Reset()
		raw, e := handler.ListProjectAdmins(ctx, allParams)
		if e != nil {
			return e
		}
		all, ok := raw.(*generated.ListProjectAdminsResponse)
		if !ok {
			return domain.ErrInternal(fmt.Errorf("unexpected admin response"))
		}
		if all.NextPageToken.Set && !all.NextPageToken.Null && all.NextPageToken.Value != "" {
			return domain.ErrInternal(fmt.Errorf("admin list exceeds private profile bound"))
		}
		data, e := json.Marshal(all.Admins)
		if e != nil {
			return domain.ErrInternal(e)
		}
		digest := sha256.Sum256(data)
		offset := 0
		if p.PageToken.Set && p.PageToken.Value != "" {
			c, e := decodeAdminCursor(string(p.PageToken.Value))
			if e != nil || c.Project != string(p.ProjectID) || c.Viewer != scope.PrincipalID || c.Limit != limit || c.Digest != digest || c.Offset <= 0 || c.Offset >= len(all.Admins) {
				return domain.ErrRequestInvalid().WithDetails("admin list cursor stale or invalid; restart listing")
			}
			offset = c.Offset
		}
		end := offset + limit
		if end > len(all.Admins) {
			end = len(all.Admins)
		}
		out = &generated.ListProjectAdminsResponse{Admins: all.Admins[offset:end]}
		if end < len(all.Admins) {
			token, e := encodeAdminCursor(adminCursor{Project: string(p.ProjectID), Viewer: scope.PrincipalID, Limit: limit, Offset: end, Digest: digest})
			if e != nil {
				return domain.ErrInternal(e)
			}
			out.NextPageToken = generated.NewOptNilPageToken(generated.PageToken(token))
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return out, nil
}
