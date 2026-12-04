//go:build wasip1
package main
import ("unsafe"; "github.com/ory/keto/mapiadapter")
var ketoProofInput []byte
//go:wasmexport keto_proof_alloc
func ketoProofAlloc(n uint32) unsafe.Pointer { ketoProofInput=make([]byte,n); return unsafe.Pointer(&ketoProofInput[0]) }
//go:wasmexport keto_proof_check
func ketoProofCheck() uint32 { return mapiadapter.Check(ketoProofInput) }
