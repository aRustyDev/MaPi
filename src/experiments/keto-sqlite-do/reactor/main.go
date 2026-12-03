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

//go:wasmexport keto_check
func runCheck() uint32 {
	var req struct {
		Policy string                   `json:"policy"`
		Tuples []*ketoapi.RelationTuple `json:"tuples"`
		Check  *ketoapi.RelationTuple   `json:"check"`
	}
	if json.Unmarshal(input, &req) != nil || req.Check == nil {
		return 2
	}
	input = nil
	namespaces, errs := schema.Parse(req.Policy)
	if len(errs) != 0 {
		return 2
	}
	a, err := newAdapter(namespaces, req.Tuples)
	if err != nil {
		return 2
	}
	t, err := a.ReadOnlyMapper().FromTuple(context.Background(), req.Check)
	if err != nil {
		return 2
	}
	allowed, err := check.NewEngine(a).CheckIsMember(context.Background(), t[0], 16)
	if err != nil {
		return 2
	}
	if allowed {
		return 1
	}
	return 0
}

func main() {}
