//go:build wasip1 && mapi_management && mapi_admin_owner && mapi_keto_owner

package api

import (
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
