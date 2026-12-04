//go:build wasip1

package mapiadapter

import (
	"context"
	"errors"
	"fmt"

	"github.com/gofrs/uuid"
	"github.com/ory/keto/internal/driver/config"
	"github.com/ory/keto/internal/namespace"
	"github.com/ory/keto/internal/persistence"
	rt "github.com/ory/keto/internal/relationtuple"
	"github.com/ory/keto/ketoapi"
	"github.com/ory/x/configx"
	"github.com/ory/x/logrusx"
	"github.com/ory/x/otelx"
	page "github.com/ory/x/pagination/keysetpagination_v2"
	"github.com/spf13/pflag"
)

type adapter struct {
	rt.Manager
	config  *config.Config
	logger  *logrusx.Logger
	tracer  *otelx.Tracer
	network uuid.UUID
	tuples  []*rt.RelationTuple
}

func (a *adapter) Config(context.Context) *config.Config { return a.config }
func (a *adapter) Logger() *logrusx.Logger               { return a.logger }
func (a *adapter) Tracer(context.Context) *otelx.Tracer  { return a.tracer }
func (a *adapter) NetworkID(context.Context) uuid.UUID   { return a.network }
func (a *adapter) RelationTupleManager() rt.Manager      { return a }
func (a *adapter) Persister() persistence.Persister      { return nil }
func (a *adapter) Traverser() rt.Traverser               { return a }
func (a *adapter) Mapper() *rt.Mapper                    { return &rt.Mapper{D: a, ReadOnly: true} }
func (a *adapter) ReadOnlyMapper() *rt.Mapper            { return a.Mapper() }
func (a *adapter) MappingManager() rt.MappingManager     { return a }
func (a *adapter) MapStringsToUUIDsReadOnly(_ context.Context, ss ...string) ([]uuid.UUID, error) {
	out := make([]uuid.UUID, len(ss))
	for i, s := range ss {
		out[i] = uuid.NewV5(a.network, s)
	}
	return out, nil
}
func (a *adapter) MapStringsToUUIDs(ctx context.Context, ss ...string) ([]uuid.UUID, error) {
	return a.MapStringsToUUIDsReadOnly(ctx, ss...)
}
func (a *adapter) MapUUIDsToStrings(context.Context, ...uuid.UUID) ([]string, error) {
	return nil, errors.New("reverse UUID lookup is unavailable")
}
func newAdapter(namespaces []namespace.Namespace, tuples []*ketoapi.RelationTuple) (*adapter, error) {
	ctx := context.Background()
	log := logrusx.New("mapi-keto", "poc")
	cfg, err := config.NewDefault(ctx, pflag.NewFlagSet("keto", pflag.ContinueOnError), log, configx.WithValue("dsn", "memory"))
	if err != nil {
		return nil, err
	}
	ns := make([]*namespace.Namespace, len(namespaces))
	for i := range namespaces {
		ns[i] = &namespaces[i]
	}
	cfg.SetMemoryNamespaces(ns...)
	if err = cfg.Set(config.KeyLimitMaxReadDepth, 16); err != nil {
		return nil, err
	}
	if err = cfg.Set(config.KeyLimitMaxReadWidth, 100); err != nil {
		return nil, err
	}
	a := &adapter{config: cfg, logger: log, tracer: otelx.NewNoop(), network: uuid.Must(uuid.FromString("acb8fd7e-91d3-4ebf-88d1-2708a2e06621"))}
	a.tuples, err = a.Mapper().FromTuple(ctx, tuples...)
	return a, err
}
func matches(t *rt.RelationTuple, q *rt.RelationQuery) bool {
	return (q.Namespace == nil || t.Namespace == *q.Namespace) &&
		(q.Object == nil || t.Object == *q.Object) &&
		(q.Relation == nil || t.Relation == *q.Relation) &&
		(q.Subject == nil || t.Subject.Equals(q.Subject))
}
func (a *adapter) ExistsRelationTuples(_ context.Context, q *rt.RelationQuery) (bool, error) {
	for _, t := range a.tuples {
		if matches(t, q) {
			return true, nil
		}
	}
	return false, nil
}
func (a *adapter) GetRelationTuples(_ context.Context, q *rt.RelationQuery, options ...page.Option) ([]*rt.RelationTuple, *page.Paginator, error) {
	p, err := page.NewPaginator(options...)
	if err != nil {
		return nil, nil, err
	}
	var rows []*rt.RelationTuple
	for _, t := range a.tuples {
		if matches(t, q) {
			rows = append(rows, t)
		}
	}
	if len(rows) > p.Size() {
		return nil, nil, fmt.Errorf("fixture exceeds supported page size")
	}
	rows, next := page.Result(rows, p)
	return rows, next, nil
}
func (a *adapter) TraverseSubjectSetExpansion(_ context.Context, start *rt.RelationTuple) ([]*rt.TraversalResult, error) {
	var result []*rt.TraversalResult
	for _, t := range a.tuples {
		if t.Namespace != start.Namespace || t.Object != start.Object || t.Relation != start.Relation {
			continue
		}
		sub, ok := t.Subject.(*rt.SubjectSet)
		if !ok {
			continue
		}
		to := &rt.RelationTuple{Namespace: sub.Namespace, Object: sub.Object, Relation: sub.Relation, Subject: start.Subject}
		found, _ := a.ExistsRelationTuples(context.Background(), to.ToQuery())
		result = append(result, &rt.TraversalResult{From: start, To: to, Via: rt.TraversalSubjectSetExpand, Found: found})
		if found {
			return result, nil
		}
	}
	return result, nil
}
func (a *adapter) TraverseSubjectSetRewrite(_ context.Context, start *rt.RelationTuple, relations []string) ([]*rt.TraversalResult, error) {
	for _, rel := range relations {
		to := &rt.RelationTuple{Namespace: start.Namespace, Object: start.Object, Relation: rel, Subject: start.Subject}
		found, _ := a.ExistsRelationTuples(context.Background(), to.ToQuery())
		if found {
			return []*rt.TraversalResult{{From: start, To: to, Via: rt.TraversalComputedUserset, Found: true}}, nil
		}
	}
	result := make([]*rt.TraversalResult, 0, len(relations))
	for _, rel := range relations {
		result = append(result, &rt.TraversalResult{From: start, To: &rt.RelationTuple{Namespace: start.Namespace, Object: start.Object, Relation: rel, Subject: start.Subject}, Via: rt.TraversalComputedUserset})
	}
	return result, nil
}
