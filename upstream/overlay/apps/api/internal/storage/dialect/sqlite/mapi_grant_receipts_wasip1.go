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

func (s authzAssignmentStatements) MaPiGrantReceipt(ctx context.Context, project, actorType, actor, action, key string) (fingerprint string, status int, body string, err error) {
	exists, err := s.maPiGrantReceiptsExist(ctx)
	if err != nil || !exists {
		return "", 0, "", err
	}
	err = s.client.QueryRow(ctx, `SELECT fingerprint, status, body FROM mapi_grant_receipts
		WHERE project_id = ? AND actor_type = ? AND actor_id = ? AND action = ? AND key_hash = ?`,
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
	_, err = s.client.Exec(ctx, `INSERT INTO mapi_grant_receipts
		(project_id, actor_type, actor_id, action, key_hash, fingerprint, owner_generation, status, body)
		VALUES (?, ?, ?, ?, ?, ?, (SELECT generation FROM mapi_owner_fence WHERE singleton = 1 AND project_id = ? AND state = 'active'), ?, ?)`,
		project, actorType, actor, action, key, fingerprint, project, status, body)
	return err
}

func (s authzAssignmentStatements) maPiGrantReceiptsExist(ctx context.Context) (bool, error) {
	var exists bool
	err := s.client.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'mapi_grant_receipts')").Scan(&exists)
	return exists, err
}
