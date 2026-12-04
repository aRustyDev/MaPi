//go:build wasip1 && mapi_management && mapi_admin_owner && !mapi_keto_owner

package api

func mapiKetoOwnerCheck(_, _, _, _, _ string) bool { return true }
