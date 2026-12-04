//go:build wasip1 && mapi_management && mapi_admin_owner && mapi_keto_split

package api

func mapiAdminListAction() string {
	// The local Admin identity probe keeps its existing native admin check.
	if mapiKetoOwnerCheck("identity", "", "", "", "list") {
		return ""
	}
	return "list"
}
