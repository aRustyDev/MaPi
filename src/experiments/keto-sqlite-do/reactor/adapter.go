//go:build wasip1

package main

import (
	"context"
	"encoding/json"
	"errors"
	"sync"
	"sync/atomic"
	"unsafe"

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
	invocation string
	rt.Manager
	config  *config.Config
	logger  *logrusx.Logger
	tracer  *otelx.Tracer
	network uuid.UUID
	mu      sync.Mutex
	strings map[uuid.UUID]string
	failed  atomic.Bool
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
		a.mu.Lock()
		a.strings[out[i]] = s
		a.mu.Unlock()
	}
	return out, nil
}
func (a *adapter) MapStringsToUUIDs(ctx context.Context, ss ...string) ([]uuid.UUID, error) {
	return a.MapStringsToUUIDsReadOnly(ctx, ss...)
}
func (a *adapter) MapUUIDsToStrings(_ context.Context, ids ...uuid.UUID) ([]string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	out := make([]string, len(ids))
	for i, id := range ids {
		var ok bool
		out[i], ok = a.strings[id]
		if !ok {
			return nil, errors.New("unknown object UUID")
		}
	}
	return out, nil
}

type readyConfig struct {
	config  *config.Config
	logger  *logrusx.Logger
	tracer  *otelx.Tracer
	network uuid.UUID
}

func newReadyConfig(namespaces []namespace.Namespace) (*readyConfig, error) {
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
	return &readyConfig{config: cfg, logger: log, tracer: otelx.NewNoop(), network: uuid.Must(uuid.FromString("acb8fd7e-91d3-4ebf-88d1-2708a2e06621"))}, nil
}

func (r *readyConfig) newAdapter(invocation string) *adapter {
	return &adapter{config: r.config, logger: r.logger, tracer: r.tracer, network: r.network, invocation: invocation, strings: make(map[uuid.UUID]string)}
}

//go:wasmimport mapi read_tuples
func readTuples(req unsafe.Pointer, reqLen uint32, out unsafe.Pointer, outLen uint32) int32

func (a *adapter) read(ctx context.Context, q *rt.RelationQuery) (result []*rt.RelationTuple, err error) {
	if a.failed.Load() {
		return nil, nil
	}
	defer func() {
		if err != nil {
			a.failed.Store(true)
			result, err = nil, nil
		}
	}()
	if q.Namespace == nil || q.Object == nil || q.Relation == nil {
		return nil, errors.New("unbounded tuple query")
	}
	api, err := a.Mapper().ToQuery(ctx, q)
	if err != nil {
		return nil, err
	}
	request, err := json.Marshal(struct {
		*ketoapi.RelationQuery
		Invocation string `json:"_mapi_invocation,omitempty"`
	}{api, a.invocation})
	if err != nil {
		return nil, err
	}
	out := make([]byte, 262144)
	n := readTuples(unsafe.Pointer(&request[0]), uint32(len(request)), unsafe.Pointer(&out[0]), uint32(len(out)))
	if n < 0 || int(n) > len(out) {
		return nil, errors.New("tuple read failed or exceeded capacity")
	}
	var rows []*ketoapi.RelationTuple
	if err = json.Unmarshal(out[:n], &rows); err != nil {
		return nil, err
	}
	for _, row := range rows {
		if row == nil {
			return nil, errors.New("null tuple")
		}
	}
	return a.Mapper().FromTuple(ctx, rows...)
}
func (a *adapter) ExistsRelationTuples(ctx context.Context, q *rt.RelationQuery) (bool, error) {
	rows, err := a.read(ctx, q)
	return len(rows) > 0, err
}
func (a *adapter) GetRelationTuples(ctx context.Context, q *rt.RelationQuery, options ...page.Option) ([]*rt.RelationTuple, *page.Paginator, error) {
	p, err := page.NewPaginator(options...)
	if err != nil {
		return nil, nil, err
	}
	rows, err := a.read(ctx, q)
	if err != nil {
		return nil, nil, err
	}
	if len(rows) > p.Size() {
		a.failed.Store(true)
		rows, next := page.Result([]*rt.RelationTuple(nil), p)
		return rows, next, nil
	}
	rows, next := page.Result(rows, p)
	return rows, next, nil
}
func (a *adapter) TraverseSubjectSetExpansion(_ context.Context, start *rt.RelationTuple) ([]*rt.TraversalResult, error) {
	var result []*rt.TraversalResult
	query := start.ToQuery()
	query.Subject = nil
	tuples, err := a.read(context.Background(), query)
	if err != nil {
		return nil, err
	}
	for _, t := range tuples {
		sub, ok := t.Subject.(*rt.SubjectSet)
		if !ok {
			continue
		}
		to := &rt.RelationTuple{Namespace: sub.Namespace, Object: sub.Object, Relation: sub.Relation, Subject: start.Subject}
		found, err := a.ExistsRelationTuples(context.Background(), to.ToQuery())
		if err != nil {
			return nil, err
		}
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
		found, err := a.ExistsRelationTuples(context.Background(), to.ToQuery())
		if err != nil {
			return nil, err
		}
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
