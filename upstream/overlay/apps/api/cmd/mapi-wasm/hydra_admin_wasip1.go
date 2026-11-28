//go:build wasip1 && mapi_oauth

package main

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/zitadel/nextgen/internal/cloudflarewasm"
	"github.com/zitadel/nextgen/internal/domain"
	"github.com/zitadel/nextgen/internal/service"
)

// This testable preflight always rolls back. Administrative deletion is not
// exposed until the Worker fences every affected session and handles retries.
//
//go:wasmexport mapi_hydra_admin_preflight
func hydraAdminPreflight() uint64 { return hydraAdminDeletion(false) }

// This export is callable only by the private owner after it has closed all
// affected Hydra fences. It retains the upstream transaction and audit logic.
//
//go:wasmexport mapi_hydra_admin_delete
func hydraAdminDelete() uint64 { return hydraAdminDeletion(true) }

func hydraAdminDeletion(commit bool) uint64 {
	var args struct {
		ProjectID string `json:"projectId"`
		TargetID  string `json:"targetId"`
		Kind      string `json:"kind"`
	}
	if json.Unmarshal(input, &args) != nil || runtimePool == nil || args.ProjectID == "" || args.TargetID == "" ||
		(args.Kind != "user" && args.Kind != "session") {
		return failure(errors.New("invalid administrative deletion"))
	}
	ctx := context.Background()
	db := cloudflarewasm.Open()
	defer db.Close()
	var project string
	if err := db.QueryRowContext(ctx, "SELECT project_id FROM mapi_project").Scan(&project); err != nil || project != args.ProjectID {
		return failure(errors.New("project mismatch"))
	}
	apply := func() error {
		if args.Kind == "session" {
			sessions := service.NewSessionService(runtimePool, service.StatementsUserRefResolver{Pool: runtimePool}, service.SessionConfig{DefaultTTL: domain.SessionDefaultTTL})
			return sessions.Delete(ctx, service.DeleteSessionInput{ProjectID: project, SessionID: args.TargetID})
		}
		users := service.NewUserService(runtimePool, nil, nil, nil, service.StatementsUserRefResolver{Pool: runtimePool}, domain.BuiltinSchemaBases{})
		return users.DeleteUser(ctx, service.DeleteUserInput{ProjectID: project, UserID: args.TargetID})
	}
	if commit {
		if err := apply(); err != nil {
			return failure(err)
		}
		return marshal(true)
	}
	rollback := errors.New("administrative preflight rollback")
	err := cloudflarewasm.Transaction(func() error {
		if err := apply(); err != nil {
			return err
		}
		return rollback
	})
	if !errors.Is(err, rollback) {
		if err == nil {
			return failure(errors.New("administrative preflight did not roll back"))
		}
		return failure(err)
	}
	return marshal(true)
}
