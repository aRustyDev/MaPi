//go:build wasip1 && mapi_management && mapi_admin_owner && mapi_keto_split

package api

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"strings"
	"unsafe"

	generated "github.com/zitadel/nextgen/internal/api/generated"
	"github.com/zitadel/nextgen/internal/domain"
)

type adminCursor struct {
	Version int      `json:"version"`
	Project string   `json:"p"`
	Viewer  string   `json:"v"`
	Limit   int      `json:"l"`
	Cursor  string   `json:"c"`
	Digest  [32]byte `json:"d"`
}

func adminCursorMAC(key, data []byte) []byte {
	h := hmac.New(sha256.New, key)
	h.Write(data)
	return h.Sum(nil)
}
func encodeAdminCursor(key []byte, c adminCursor) (string, error) {
	b, err := json.Marshal(c)
	if err != nil {
		return "", err
	}
	m := adminCursorMAC(key, b)
	return base64.RawURLEncoding.EncodeToString(b) + "." + base64.RawURLEncoding.EncodeToString(m), nil
}
func decodeAdminCursor(key []byte, s string) (adminCursor, error) {
	var c adminCursor
	if len(s) > 2048 || strings.ContainsAny(s, "\r\n") {
		return c, errors.New("invalid admin list cursor")
	}
	encoded, signature, ok := strings.Cut(s, ".")
	if !ok {
		return c, errors.New("invalid admin list cursor")
	}
	b, e := base64.RawURLEncoding.Strict().DecodeString(encoded)
	if e != nil {
		return c, e
	}
	m, e := base64.RawURLEncoding.Strict().DecodeString(signature)
	if e != nil {
		return c, e
	}
	expected := adminCursorMAC(key, b)
	if !hmac.Equal(m, expected) {
		return c, errors.New("invalid admin list cursor")
	}
	e = json.Unmarshal(b, &c)
	return c, e
}

// The owner returns state only after accepting the list proof in the read transaction.
func adminListState() (state [64]byte, ok bool) {
	copy(state[:], "mapi-list-state")
	ok = ketoOwnerCheck(unsafe.Pointer(&state[0]), uint32(len(state))) == uint32(len(state))
	return
}

func (h *Handler) listAdminPage(ctx context.Context, p generated.ListProjectAdminsParams, viewer string) (generated.ListProjectAdminsRes, error) {
	state, ok := adminListState()
	if !ok {
		return nil, domain.ErrUnavailable()
	}
	key, digest := state[:32], [32]byte(state[32:])
	limit := int(p.Limit.Value)
	if limit <= 0 {
		limit = 20
	}
	limit = min(limit, 100)
	claims := adminCursor{Version: 1, Project: string(p.ProjectID), Viewer: viewer, Limit: limit, Digest: digest}
	if p.PageToken.Set && p.PageToken.Value != "" {
		cursor, err := decodeAdminCursor(key, string(p.PageToken.Value))
		if err != nil || cursor.Version != claims.Version || cursor.Project != claims.Project ||
			cursor.Viewer != claims.Viewer || cursor.Limit != claims.Limit || cursor.Cursor == "" {
			return nil, domain.ErrRequestInvalid().WithDetails("invalid admin list cursor")
		}
		if cursor.Digest != claims.Digest {
			return &generated.MaPiListRestartRequired{}, nil
		}
		p.PageToken = generated.NewOptPageToken(generated.PageToken(cursor.Cursor))
	}

	page, err := h.ListProjectAdmins(ctx, p)
	if err != nil {
		return nil, err
	}
	out, ok := page.(*generated.ListProjectAdminsResponse)
	if !ok {
		return page, nil
	}
	if next := out.NextPageToken; next.Set && !next.Null && next.Value != "" {
		claims.Cursor = string(next.Value)
		cursor, err := encodeAdminCursor(key, claims)
		if err != nil {
			return nil, domain.ErrInternal(err)
		}
		out.NextPageToken = generated.NewOptNilPageToken(generated.PageToken(cursor))
	}
	return out, nil
}
