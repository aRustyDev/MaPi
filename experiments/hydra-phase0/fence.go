//go:build js && wasm

package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"syscall/js"

	hydra "github.com/ory/hydra/v2/driver"
	"github.com/ory/hydra/v2/oauth2"
)

var opaqueID = regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)

// This private, bounded cursor includes historical grant identities whose
// Nextgen session has already been removed. The Worker authenticates the job.
func adminSessionNext(ctx context.Context, registry *hydra.RegistrySQL, body, issuer string) (reply, error) {
	var req struct {
		Project string `json:"projectId"`
		User    string `json:"userId"`
		Cursor  string `json:"cursor"`
	}
	if json.Unmarshal([]byte(body), &req) != nil || !opaqueID.MatchString(req.Project) || !opaqueID.MatchString(req.User) ||
		(req.Cursor != "" && !opaqueID.MatchString(req.Cursor)) {
		return reply{Status: http.StatusBadRequest}, nil
	}
	var session string
	err := registry.BasePersister().Connection(ctx).Store.GetContext(ctx, &session,
		`SELECT DISTINCT session_id COLLATE "C" AS session_id FROM mapi_hydra_identity WHERE project_id = $1 AND user_id = $2 AND issuer = $3 AND session_id COLLATE "C" > $4 ORDER BY session_id LIMIT 1`,
		req.Project, req.User, issuer, req.Cursor)
	if errors.Is(err, sql.ErrNoRows) {
		return reply{Status: http.StatusOK, Body: ""}, nil
	}
	if err != nil {
		return reply{}, err
	}
	if !opaqueID.MatchString(session) {
		return reply{}, errors.New("invalid stored session identity")
	}
	return reply{Status: http.StatusOK, Body: session}, nil
}

// The page is small enough to fence every session before advancing its
// cursor. Keep the single-session route for rolling upgrades of older owners.
func adminSessionPage(ctx context.Context, registry *hydra.RegistrySQL, body, issuer string) (reply, error) {
	var req struct {
		Project string `json:"projectId"`
		User    string `json:"userId"`
		Cursor  string `json:"cursor"`
	}
	if json.Unmarshal([]byte(body), &req) != nil || !opaqueID.MatchString(req.Project) || !opaqueID.MatchString(req.User) ||
		(req.Cursor != "" && !opaqueID.MatchString(req.Cursor)) {
		return reply{Status: http.StatusBadRequest}, nil
	}
	sessions := make([]string, 0, 4)
	err := registry.BasePersister().Connection(ctx).Store.SelectContext(ctx, &sessions,
		`SELECT DISTINCT session_id COLLATE "C" AS session_id FROM mapi_hydra_identity WHERE project_id = $1 AND user_id = $2 AND issuer = $3 AND session_id COLLATE "C" > $4 ORDER BY session_id LIMIT 4`,
		req.Project, req.User, issuer, req.Cursor)
	if err != nil {
		return reply{}, err
	}
	for _, session := range sessions {
		if !opaqueID.MatchString(session) {
			return reply{}, errors.New("invalid stored session identity")
		}
	}
	encoded, err := json.Marshal(sessions)
	if err != nil {
		return reply{}, err
	}
	return reply{Status: http.StatusOK, Body: string(encoded)}, nil
}

func refreshFence(registry *hydra.RegistrySQL, host js.Value) *oauth2.Phase0RefreshFence {
	var grantID, sessionID, attemptID, credentialSignature, grantType string
	var fenceIdentity js.Value

	return &oauth2.Phase0RefreshFence{
		BoundAuthorizationCodes: host.Get("verifiedBindings").Bool(),
		Begin: func(ctx context.Context, grant, credential, kind string) (bool, error) {
			// The pinned Hydra HMAC strategy uses the second component as
			// the stored signature. NewAccessRequest already verified it.
			_, signature, ok := strings.Cut(credential, ".")
			if !ok || signature == "" {
				return false, nil
			}
			credentialSignature = signature
			grantType = kind
			store := registry.BasePersister().Connection(ctx).Store
			var err error
			if host.Get("verifiedBindings").Bool() {
				var identity boundIdentity
				err = store.GetContext(ctx, &identity, `SELECT i.project_id, i.user_id, i.session_id, i.issuer
					FROM mapi_hydra_identity i JOIN mapi_hydra_grant g
					ON g.grant_id = i.grant_id AND g.session_id = i.session_id WHERE i.grant_id = $1`, grant)
				if err == nil {
					if !opaqueID.MatchString(identity.ProjectID) || !opaqueID.MatchString(identity.UserID) ||
						!opaqueID.MatchString(identity.SessionID) || identity.Issuer != host.Get("issuer").String() {
						return false, nil
					}
					sessionID = identity.SessionID
					fenceIdentity = js.ValueOf(map[string]any{
						"projectId": identity.ProjectID, "userId": identity.UserID,
						"sessionId": identity.SessionID, "issuer": identity.Issuer,
					})
				}
			} else {
				err = store.GetContext(ctx, &sessionID, "SELECT session_id FROM mapi_hydra_grant WHERE grant_id = $1", grant)
				fenceIdentity = js.ValueOf(sessionID)
			}
			if errors.Is(err, sql.ErrNoRows) {
				return false, nil
			}
			if err != nil {
				return false, err
			}
			grantID = grant
			value, err := wait(host.Call("admit", fenceIdentity, grantID))
			if err != nil || value.Type() != js.TypeString {
				return false, err
			}
			attemptID = value.String()
			return opaqueID.MatchString(attemptID), nil
		},
		Receipt: func(ctx context.Context) (bool, error) {
			// The row is only visible on commit. The alarm competes for this
			// exact unique key to establish durable cancellation.
			persister := registry.BasePersister()
			store := persister.Connection(ctx).Store
			result, err := store.ExecContext(ctx,
				"INSERT INTO mapi_hydra_mint VALUES ($1, $2, 'committed') ON CONFLICT DO NOTHING",
				attemptID, grantID)
			if err != nil {
				return false, err
			}
			rows, err := result.RowsAffected()
			if err != nil || rows != 1 {
				return false, err
			}

			// Two callers can both get past NewAccessRequest. Recheck this
			// specific token under lock before Hydra rotates the chain.
			var active bool
			query := `SELECT active FROM hydra_oauth2_refresh
				WHERE signature = $1 AND request_id = $2 AND nid = $3 FOR UPDATE`
			if grantType == "authorization_code" {
				query = `SELECT active FROM hydra_oauth2_code
					WHERE signature = $1 AND request_id = $2 AND nid = $3 FOR UPDATE`
			}
			err = store.GetContext(ctx, &active, query,
				credentialSignature, grantID, persister.NetworkID(ctx))
			if errors.Is(err, sql.ErrNoRows) {
				return false, nil
			}
			return active, err
		},
		BeforeCommit: func() error {
			value, err := wait(host.Call("checkpoint", fenceIdentity, "before_commit"))
			if err == nil && value.Type() == js.TypeBoolean && value.Bool() {
				host.Set("dropCommitAck", true)
			}
			return err
		},
		Release: func(context.Context) (bool, error) {
			if _, err := wait(host.Call("checkpoint", fenceIdentity, "after_commit")); err != nil {
				return false, err
			}
			value, err := wait(host.Call("release", fenceIdentity, attemptID))
			if err != nil {
				return false, err
			}
			return value.Bool(), nil
		},
	}
}

type fenceCommand struct {
	Action  string `json:"action"`
	Session string `json:"session"`
	Grant   string `json:"grant"`
	Attempt string `json:"attempt"`
}

func fenceDatabase(ctx context.Context, registry *hydra.RegistrySQL, body string) (reply, error) {
	var cmd fenceCommand
	if err := json.Unmarshal([]byte(body), &cmd); err != nil || !opaqueID.MatchString(cmd.Grant) ||
		!opaqueID.MatchString(cmd.Session) || (cmd.Action == "reconcile" && !opaqueID.MatchString(cmd.Attempt)) {
		return reply{Status: http.StatusBadRequest, Body: "invalid private fence command"}, nil
	}

	var value string
	err := registry.Transaction(ctx, func(ctx context.Context) error {
		store := registry.BasePersister().Connection(ctx).Store
		if cmd.Action == "link" {
			if _, err := store.ExecContext(ctx, "INSERT INTO mapi_hydra_grant VALUES ($1, $2) ON CONFLICT DO NOTHING",
				cmd.Grant, cmd.Session); err != nil {
				return err
			}
		}

		var linked string
		err := store.GetContext(ctx, &linked, "SELECT session_id FROM mapi_hydra_grant WHERE grant_id = $1", cmd.Grant)
		if err != nil {
			return err
		}
		if linked != cmd.Session {
			return errors.New("grant belongs to another session")
		}

		switch cmd.Action {
		case "link":
			value = "linked"
		case "reconcile":
			// In READ COMMITTED, a conflicting uncommitted receipt makes
			// this insert wait. The SELECT then sees the winner's outcome.
			if _, err := store.ExecContext(ctx, "INSERT INTO mapi_hydra_mint VALUES ($1, $2, 'cancelled') ON CONFLICT DO NOTHING",
				cmd.Attempt, cmd.Grant); err != nil {
				return err
			}
			return store.GetContext(ctx, &value, "SELECT outcome FROM mapi_hydra_mint WHERE attempt_id = $1 AND grant_id = $2",
				cmd.Attempt, cmd.Grant)
		case "revoke":
			if err := registry.Persister().RevokeRefreshToken(ctx, cmd.Grant); err != nil {
				return err
			}
			if err := registry.Persister().RevokeAccessToken(ctx, cmd.Grant); err != nil {
				return err
			}
			value = "revoked"
		default:
			return errors.New("unknown private fence command")
		}
		return nil
	})
	if err != nil {
		return reply{}, errors.New("execute Hydra fence database transaction")
	}
	return reply{Status: http.StatusOK, Body: value}, nil
}
