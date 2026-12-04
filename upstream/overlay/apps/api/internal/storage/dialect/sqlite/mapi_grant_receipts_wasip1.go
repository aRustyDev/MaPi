//go:build wasip1 && mapi_admin_owner

package sqlite

import (
	"context"
	"database/sql"
	_ "embed"
	"encoding/json"
	"errors"
)

//go:embed mapi_grant_receipts_schema.json
var maPiGrantReceiptSchema []byte

// The private Admin profile binds a project to one exact tenant origin.
// Project creation time identifies the dataset independently of the owner
// generation, and is copied with the data during relocation and restore.
const maPiGrantReceiptScope = `FROM projects AS p
	JOIN mapi_owner_fence AS f ON f.project_id = p.id AND f.singleton = 1 AND f.state = 'active'`

func (s authzAssignmentStatements) MaPiGrantReceipt(ctx context.Context, project, actorType, actor, action, key string) (fingerprint string, status int, body string, err error) {
	exists, err := s.maPiGrantReceiptsExist(ctx)
	if err != nil || !exists {
		return "", 0, "", err
	}
	err = s.client.QueryRow(ctx, `SELECT r.fingerprint, r.status, r.body `+maPiGrantReceiptScope+`
		JOIN mapi_grant_receipts AS r ON r.project_id = p.id AND r.tenant_origin = f.origin AND r.dataset_epoch = p.created_at
		WHERE p.id = ? AND r.actor_type = ? AND r.actor_id = ? AND r.action = ? AND r.key_hash = ?`,
		project, actorType, actor, action, key).Scan(&fingerprint, &status, &body)
	if errors.Is(err, sql.ErrNoRows) {
		return "", 0, "", nil
	}
	return fingerprint, status, body, err
}

func (s authzAssignmentStatements) InsertMaPiGrantReceipt(ctx context.Context, project, actorType, actor, action, key, fingerprint string, status int, body string) error {
	exists, err := s.maPiGrantReceiptsExist(ctx)
	if err != nil {
		return err
	}
	if !exists {
		var schema struct {
			SQL string `json:"sql"`
		}
		if err := json.Unmarshal(maPiGrantReceiptSchema, &schema); err != nil {
			return err
		}
		if _, err := s.client.Exec(ctx, schema.SQL); err != nil {
			return err
		}
	}
	result, err := s.client.Exec(ctx, `INSERT INTO mapi_grant_receipts
		(project_id, tenant_origin, dataset_epoch, actor_type, actor_id, action, key_hash, fingerprint, owner_generation, status, body)
		SELECT p.id, f.origin, p.created_at, ?, ?, ?, ?, ?, f.generation, ?, ? `+maPiGrantReceiptScope+` WHERE p.id = ?`,
		actorType, actor, action, key, fingerprint, status, body, project)
	if err != nil {
		return err
	}
	count, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if count != 1 {
		return errors.New("grant receipt owner scope is unavailable")
	}
	return nil
}

func (s authzAssignmentStatements) maPiGrantReceiptsExist(ctx context.Context) (bool, error) {
	var exists bool
	err := s.client.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'mapi_grant_receipts')").Scan(&exists)
	return exists, err
}
