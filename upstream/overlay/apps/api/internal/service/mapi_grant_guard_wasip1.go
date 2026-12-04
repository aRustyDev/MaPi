//go:build wasip1 && mapi_admin_owner

package service

import (
	"context"
	"errors"
)

type mapiGrantGuardKey struct{}
type MaPiGrantGuard func(context.Context, AuthzResolverStatements, string) error

// WithMaPiGrantGuard binds a mandatory authorization check to a request.
func WithMaPiGrantGuard(ctx context.Context, guard MaPiGrantGuard) context.Context {
	return context.WithValue(ctx, mapiGrantGuardKey{}, guard)
}

func checkMaPiGrantGuard(ctx context.Context, statements AuthzResolverStatements, target string) error {
	guard, ok := ctx.Value(mapiGrantGuardKey{}).(MaPiGrantGuard)
	if !ok || guard == nil {
		return errors.New("missing MaPi grant guard")
	}
	return guard(ctx, statements, target)
}

// CheckMaPiGrantGuard checks write authority inside the owner transaction.
func CheckMaPiGrantGuard(ctx context.Context, statements AuthzResolverStatements, target string) error {
	return checkMaPiGrantGuard(ctx, statements, target)
}
