//go:build wasip1 && mapi_management && mapi_admin_owner

package api

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"net/http"
	"regexp"

	generated "github.com/zitadel/nextgen/internal/api/generated"
	"github.com/zitadel/nextgen/internal/domain"
	"github.com/zitadel/nextgen/internal/service"
)

var maPiGrantKeyPattern = regexp.MustCompile(`^[A-Za-z0-9._~-]{1,128}$`)

type maPiGrantReceiptStore interface {
	MaPiGrantReceipt(ctx context.Context, project, actorType, actor, action, key string) (fingerprint string, status int, body string, err error)
	InsertMaPiGrantReceipt(ctx context.Context, project, actorType, actor, action, key, fingerprint string, status int, body string) error
}

type maPiGrantMutation[Response any] struct {
	action  string
	payload []byte
	run     func(context.Context) (Response, error)
	encode  func(Response) (int, string, error)
	decode  func(int, string) (Response, error)
}

func (r cloudflareRoutes) CreateGrant(ctx context.Context, req *generated.CreateGrantRequest, p generated.CreateGrantParams) (generated.CreateGrantRes, error) {
	payload, err := req.MarshalJSON()
	if err != nil {
		return nil, domain.ErrInternal(err)
	}
	return runMaPiGrantMutation(r, ctx, string(p.ProjectID), true, maPiGrantMutation[generated.CreateGrantRes]{
		action: "create", payload: payload,
		run: func(ctx context.Context) (generated.CreateGrantRes, error) {
			return r.handler.CreateGrant(ctx, req, p)
		},
		encode: func(response generated.CreateGrantRes) (int, string, error) {
			switch value := response.(type) {
			case *generated.Grant:
				body, err := value.MarshalJSON()
				return http.StatusCreated, string(body), err
			case *generated.CreateGrantAccepted:
				return http.StatusAccepted, "", nil
			default:
				return 0, "", errors.New("unexpected grant creation response")
			}
		},
		decode: func(status int, body string) (generated.CreateGrantRes, error) {
			switch status {
			case http.StatusCreated:
				response := &generated.Grant{}
				return response, response.UnmarshalJSON([]byte(body))
			case http.StatusAccepted:
				return &generated.CreateGrantAccepted{}, nil
			default:
				return nil, errors.New("unexpected grant creation receipt")
			}
		},
	})
}

func (r cloudflareRoutes) DeleteGrant(ctx context.Context, p generated.DeleteGrantParams) (generated.DeleteGrantRes, error) {
	return runMaPiGrantMutation(r, ctx, string(p.ProjectID), false, maPiGrantMutation[generated.DeleteGrantRes]{
		action: "delete", payload: []byte(p.GrantID),
		run: func(ctx context.Context) (generated.DeleteGrantRes, error) {
			return r.handler.DeleteGrant(ctx, p)
		},
		encode: func(response generated.DeleteGrantRes) (int, string, error) {
			if _, ok := response.(*generated.DeleteGrantNoContent); !ok {
				return 0, "", errors.New("unexpected grant deletion response")
			}
			return http.StatusNoContent, "", nil
		},
		decode: func(status int, _ string) (generated.DeleteGrantRes, error) {
			if status != http.StatusNoContent {
				return nil, errors.New("unexpected grant deletion receipt")
			}
			return &generated.DeleteGrantNoContent{}, nil
		},
	})
}

func runMaPiGrantMutation[Response any](r cloudflareRoutes, ctx context.Context, project string, allowProjectSecret bool, mutation maPiGrantMutation[Response]) (response Response, err error) {
	// Ogen has already authenticated the principal and checked its CSRF token.
	// Both new writes and receipt reads still require current project authority.
	scope, err := r.adminScope(ctx, project, allowProjectSecret)
	if err != nil {
		return response, err
	}
	headers := generated.MaPiGrantKeyHeaders(ctx)
	if len(headers) == 0 {
		ctx, err = r.ownerContext(ctx, project, allowProjectSecret, mutation.action)
		if err != nil {
			return response, err
		}
		return mutation.run(ctx)
	}
	if len(headers) != 1 || !maPiGrantKeyPattern.MatchString(headers[0]) {
		return response, domain.ErrGrantInvalid().WithMessage("invalid Idempotency-Key")
	}
	keyHash := sha256.Sum256([]byte(headers[0]))
	key := hex.EncodeToString(keyHash[:])
	// Keep the decoded request encoding versioned for future build changes.
	digest := sha256.Sum256(append([]byte("mapi-grant-v1\x00"), mutation.payload...))
	fingerprint := hex.EncodeToString(digest[:])
	actorType, actor := scope.PrincipalType.String(), scope.PrincipalID

	ctx, err = r.ownerContext(ctx, project, allowProjectSecret, mutation.action)
	if err != nil {
		return response, err
	}
	err = r.handler.pool.Transaction(ctx, func(txCtx context.Context, tx service.Statementer[service.AllStatements]) error {
		statements := tx.Statements()
		// The owner checks current authority before reading a receipt or
		// producing any new result, including an empty identifier response.
		if err := service.CheckMaPiGrantGuard(txCtx, statements, project); err != nil {
			return err
		}
		store, ok := statements.(maPiGrantReceiptStore)
		if !ok {
			return domain.ErrInternal(errors.New("grant receipts unavailable"))
		}
		saved, status, body, err := store.MaPiGrantReceipt(txCtx, project, actorType, actor, mutation.action, key)
		if err != nil {
			return domain.ErrInternal(err)
		}
		if status != 0 {
			if saved != fingerprint {
				return domain.ErrGrantAlreadyExists().WithMessage("Idempotency-Key already bound to a different grant request")
			}
			response, err = mutation.decode(status, body)
			if err != nil {
				return domain.ErrInternal(err)
			}
			return nil
		}
		// The native service joins this synchronous SQLite transaction. Its
		// guard must still match the checked target, and the Keto proof is single-use.
		txCtx = service.WithMaPiGrantGuard(txCtx, func(_ context.Context, _ service.AuthzResolverStatements, target string) error {
			if target != project {
				return domain.ErrGrantNotFound()
			}
			return nil
		})
		result, err := mutation.run(txCtx)
		if err != nil {
			return err
		}
		status, body, err = mutation.encode(result)
		if err != nil {
			return domain.ErrInternal(err)
		}
		if err := store.InsertMaPiGrantReceipt(txCtx, project, actorType, actor, mutation.action, key, fingerprint, status, body); err != nil {
			return domain.ErrInternal(err)
		}
		response = result
		return nil
	})
	return response, err
}
