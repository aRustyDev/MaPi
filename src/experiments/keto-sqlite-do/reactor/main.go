//go:build wasip1

package main

import (
	"context"
	"encoding/json"
	"unsafe"

	"github.com/ory/keto/internal/check"
	"github.com/ory/keto/ketoapi"
	"github.com/ory/keto/schema"
)

// Keep the upstream engine in the reactor build while exercising the parser.
var engine = check.NewEngine

var input []byte
var preparedPolicy *readyConfig

//go:wasmexport keto_alloc
func alloc(size uint32) unsafe.Pointer {
	input = make([]byte, size)
	return unsafe.Pointer(&input[0])
}

//go:wasmexport keto_parse
func parse() uint32 {
	namespaces, errors := schema.Parse(string(input))
	input = nil
	if len(errors) != 0 || engine == nil {
		return 0
	}
	return uint32(len(namespaces))
}

//go:wasmexport keto_prepare_policy
func preparePolicy() uint32 {
	// Clear first: an invalid replacement must not retain a previously valid policy.
	preparedPolicy = nil
	namespaces, errs := schema.Parse(string(input))
	input = nil
	if len(errs) != 0 || len(namespaces) == 0 {
		return 2
	}
	ready, err := newReadyConfig(namespaces)
	if err != nil {
		return 2
	}
	preparedPolicy = ready
	return 0
}

//go:wasmexport keto_check_prepared
func runPreparedCheck() uint32 {
	var req struct {
		Check      *ketoapi.RelationTuple `json:"check"`
		Invocation string                 `json:"invocation"`
	}
	if json.Unmarshal(input, &req) != nil || req.Check == nil || preparedPolicy == nil || len(req.Invocation) != 36 {
		input = nil
		return 2
	}
	input = nil
	return evaluate(preparedPolicy, req.Check, req.Invocation)
}

//go:wasmexport keto_check
func runCheck() uint32 {
	var req struct {
		Policy string                 `json:"policy"`
		Check  *ketoapi.RelationTuple `json:"check"`
	}
	if json.Unmarshal(input, &req) != nil || req.Check == nil {
		input = nil
		return 2
	}
	input = nil
	namespaces, errs := schema.Parse(req.Policy)
	if len(errs) != 0 {
		return 2
	}
	ready, err := newReadyConfig(namespaces)
	if err != nil {
		return 2
	}
	return evaluate(ready, req.Check, "")
}

// A fresh adapter and engine retain request-scoped state for every check.
func evaluate(ready *readyConfig, relation *ketoapi.RelationTuple, invocation string) uint32 {
	a := ready.newAdapter(invocation)
	t, err := a.ReadOnlyMapper().FromTuple(context.Background(), relation)
	if err != nil || len(t) != 1 {
		return 2
	}
	allowed, err := check.NewEngine(a).CheckIsMember(context.Background(), t[0], 16)
	if err != nil || a.failed.Load() {
		return 2
	}
	if allowed {
		return 1
	}
	return 0
}

func main() {}
