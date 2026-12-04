//go:build wasip1 && mapi_management && mapi_admin_owner && mapi_keto_owner

package api

import (
	"bytes"
	"encoding/json"
	"unsafe"
)

//go:wasmimport mapi keto_owner_check
func ketoOwnerCheck(input unsafe.Pointer, length uint32) uint32

func mapiKetoOwnerCheck(phase, project, principalType, principal, action string) bool {
	input, err := json.Marshal(struct {
		Phase         string `json:"phase"`
		Project       string `json:"project"`
		PrincipalType string `json:"principalType"`
		Principal     string `json:"principal"`
		Action        string `json:"action"`
	}{phase, project, principalType, principal, action})
	return err == nil && len(input) > 0 && ketoOwnerCheck(unsafe.Pointer(&input[0]), uint32(len(input))) == 1
}

// mapiKetoOwnerRevision reads the already-verified snapshot from the private
// host during the same transaction as the list. The buffer is never returned
// to a caller; only its digest is used in the signed cursor.
func mapiKetoOwnerRevision() ([]byte, bool) {
	b := bytes.Repeat([]byte{' '}, 65536)
	copy(b, `{"phase":"revision"}`)
	n := ketoOwnerCheck(unsafe.Pointer(&b[0]), uint32(len(b)))
	if n < 2 || n > uint32(len(b)) {
		return nil, false
	}
	return b[:n], true
}
