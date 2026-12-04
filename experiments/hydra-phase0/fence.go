//go:build js && wasm

package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"syscall/js"

	"github.com/ory/hydra/v2/client"
	hydra "github.com/ory/hydra/v2/driver"
	"github.com/ory/hydra/v2/oauth2"
)

var opaqueID = regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)
var recoverySecret = regexp.MustCompile(`^[A-Za-z0-9_-]{43,256}$`)

// Called only by the staging-gated host after independent ownership and
// secret-version checks. The plaintext is transient and never returned.
func reconcileClientSecret(ctx context.Context, registry *hydra.RegistrySQL, body string) (reply, error) {
	var req struct {
		ClientID string `json:"clientId"`
		Secret   string `json:"secret"`
	}
	if json.Unmarshal([]byte(body), &req) != nil || !opaqueID.MatchString(req.ClientID) || !recoverySecret.MatchString(req.Secret) {
		return reply{Status: http.StatusBadRequest}, nil
	}
	changed := false
	err := registry.Transaction(ctx, func(ctx context.Context) error {
		store := registry.BasePersister().Connection(ctx).Store
		var row struct {
			Secret string `db:"client_secret"`
			Method string `db:"token_endpoint_auth_method"`
		}
		if err := store.GetContext(ctx, &row, `SELECT client_secret, token_endpoint_auth_method FROM hydra_client WHERE id=$1 AND nid=$2 FOR UPDATE`, req.ClientID, registry.BasePersister().NetworkID(ctx)); err != nil {
			return err
		}
		if row.Secret == "" || (row.Method != "client_secret_basic" && row.Method != "client_secret_post") {
			return errors.New("unsupported client authentication")
		}
		if registry.ClientHasher().Compare(ctx, []byte(row.Secret), []byte(req.Secret)) == nil {
			return nil
		}
		hash, err := registry.ClientHasher().Hash(ctx, []byte(req.Secret))
		if err != nil {
			return err
		}
		if err := registry.ClientHasher().Compare(ctx, hash, []byte(req.Secret)); err != nil {
			return err
		}
		result, err := store.ExecContext(ctx, `UPDATE hydra_client SET client_secret=$1 WHERE id=$2 AND nid=$3 AND client_secret=$4`, string(hash), req.ClientID, registry.BasePersister().NetworkID(ctx), row.Secret)
		if err != nil {
			return err
		}
		count, err := result.RowsAffected()
		if err != nil || count != 1 {
			return errors.New("client secret update did not commit")
		}
		changed = true
		return nil
	})
	if err != nil {
		return reply{}, errors.New("reconcile Hydra client secret")
	}
	if changed {
		return reply{Status: http.StatusOK, Body: "updated"}, nil
	}
	return reply{Status: http.StatusOK, Body: "matched"}, nil
}

// These operations are exposed only through the staging host. The caller
// must journal first and hold independently verified ownership and drains.
type stagingClientInput struct {
	ClientID     string   `json:"clientId"`
	Secret       string   `json:"secret"`
	RedirectURIs []string `json:"redirectUris"`
}

func parseStagingClient(ctx context.Context, registry *hydra.RegistrySQL, body string) (*client.Client, error) {
	var req stagingClientInput
	if json.Unmarshal([]byte(body), &req) != nil || !opaqueID.MatchString(req.ClientID) || !recoverySecret.MatchString(req.Secret) || len(req.RedirectURIs) < 1 || len(req.RedirectURIs) > 8 {
		return nil, errors.New("invalid client")
	}
	previous := ""
	for _, raw := range req.RedirectURIs {
		u, err := url.Parse(raw)
		if err != nil || len(raw) > 2048 || raw <= previous || !strings.HasPrefix(raw, "https://") || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.Fragment != "" || strings.Contains(raw, "#") || strings.ContainsAny(raw, "\x00\t\r\n ") {
			return nil, errors.New("invalid redirect")
		}
		previous = raw
	}
	c := &client.Client{ID: req.ClientID, Name: req.ClientID, Secret: req.Secret, Scope: "openid offline_access", TokenEndpointAuthMethod: "client_secret_basic"}
	c.RedirectURIs = append(c.RedirectURIs, req.RedirectURIs...)
	c.GrantTypes = append(c.GrantTypes, "authorization_code", "refresh_token")
	c.ResponseTypes = append(c.ResponseTypes, "code")
	if err := registry.ClientValidator().Validate(ctx, c); err != nil {
		return nil, errors.New("invalid staging Hydra client")
	}
	return c, nil
}
func createStagingClient(ctx context.Context, registry *hydra.RegistrySQL, body string) (reply, error) {
	c, err := parseStagingClient(ctx, registry, body)
	if err != nil {
		return reply{Status: http.StatusBadRequest}, nil
	}
	if err := registry.ClientManager().CreateClient(ctx, c); err != nil {
		return reply{}, errors.New("create staging Hydra client")
	}
	return reply{Status: http.StatusOK, Body: "created"}, nil
}

// Restore the complete fixed staging profile and secret under a single row
// lock, or create the client if the database was restored before creation.
// The host must hold the external recovery drain for the entire operation.
func reconcileStagingClient(ctx context.Context, registry *hydra.RegistrySQL, body string) (reply, error) {
	c, err := parseStagingClient(ctx, registry, body)
	if err != nil {
		return reply{Status: http.StatusBadRequest}, nil
	}
	err = registry.Transaction(ctx, func(ctx context.Context) error {
		var existing string
		e := registry.BasePersister().Connection(ctx).Store.GetContext(ctx, &existing, `SELECT id FROM hydra_client WHERE id=$1 AND nid=$2 FOR UPDATE`, c.ID, registry.BasePersister().NetworkID(ctx))
		if errors.Is(e, sql.ErrNoRows) {
			return registry.ClientManager().CreateClient(ctx, c)
		}
		if e != nil {
			return e
		}
		prior, e := registry.ClientManager().GetConcreteClient(ctx, c.ID)
		if e != nil {
			return e
		}
		c.CreatedAt = prior.CreatedAt
		return registry.ClientManager().UpdateClient(ctx, c)
	})
	if err != nil {
		return reply{}, errors.New("reconcile staging Hydra client")
	}
	return reply{Status: http.StatusOK, Body: "reconciled"}, nil
}

func reconcileRevokedClient(ctx context.Context, registry *hydra.RegistrySQL, body string) (reply, error) {
	var req struct {
		ClientID string `json:"clientId"`
	}
	if json.Unmarshal([]byte(body), &req) != nil || !opaqueID.MatchString(req.ClientID) {
		return reply{Status: http.StatusBadRequest}, nil
	}
	result, err := registry.BasePersister().Connection(ctx).Store.ExecContext(ctx, `DELETE FROM hydra_client WHERE id=$1 AND nid=$2`, req.ClientID, registry.BasePersister().NetworkID(ctx))
	if err != nil {
		return reply{}, errors.New("reconcile revoked Hydra client")
	}
	n, err := result.RowsAffected()
	if err != nil || n > 1 {
		return reply{}, errors.New("invalid revoked client deletion")
	}
	return reply{Status: http.StatusOK, Body: "absent"}, nil
}

func revokeStagingClient(ctx context.Context, registry *hydra.RegistrySQL, body string) (reply, error) {
	var req struct {
		ClientID string `json:"clientId"`
	}
	if json.Unmarshal([]byte(body), &req) != nil || !opaqueID.MatchString(req.ClientID) {
		return reply{Status: http.StatusBadRequest}, nil
	}
	// Exactly one deletion is required. An absent row is an ambiguous outcome,
	// resolved by the independent authority rather than a blind retry.
	if err := registry.ClientManager().DeleteClient(ctx, req.ClientID); err != nil {
		return reply{}, errors.New("delete staging Hydra client")
	}
	return reply{Status: http.StatusOK, Body: "deleted"}, nil
}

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

// Staging recovery enumerates the whole project, including historical users
// and sessions no longer present in the restored owner. Writers must remain
// independently drained for the duration of this cursor.
func recoverySessionPage(ctx context.Context, registry *hydra.RegistrySQL, body, issuer string) (reply, error) {
	var req struct {
		Project string `json:"projectId"`
		User    string `json:"userCursor"`
		Session string `json:"sessionCursor"`
	}
	if json.Unmarshal([]byte(body), &req) != nil || !opaqueID.MatchString(req.Project) ||
		(req.User != "" && !opaqueID.MatchString(req.User)) || (req.Session != "" && !opaqueID.MatchString(req.Session)) || ((req.User == "") != (req.Session == "")) {
		return reply{Status: http.StatusBadRequest}, nil
	}
	type identity struct {
		User    string `db:"user_id" json:"userId"`
		Session string `db:"session_id" json:"sessionId"`
	}
	items := make([]identity, 0, 4)
	err := registry.BasePersister().Connection(ctx).Store.SelectContext(ctx, &items, `SELECT DISTINCT user_id COLLATE "C" AS user_id, session_id COLLATE "C" AS session_id
		FROM mapi_hydra_identity WHERE project_id = $1 AND issuer = $2 AND (user_id COLLATE "C", session_id COLLATE "C") > ($3, $4)
		ORDER BY user_id, session_id LIMIT 4`, req.Project, issuer, req.User, req.Session)
	if err != nil {
		return reply{}, err
	}
	for _, item := range items {
		if !opaqueID.MatchString(item.User) || !opaqueID.MatchString(item.Session) {
			return reply{}, errors.New("invalid stored recovery identity")
		}
	}
	encoded, err := json.Marshal(items)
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
