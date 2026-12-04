//go:build wasip1 && mapi_management && mapi_admin_owner && mapi_keto_split

package api

import (
	"encoding/json"
	"net/http"
)

// MaPiListRestartRequired is the private Admin cursor conflict.
type MaPiListRestartRequired struct{}

func (*MaPiListRestartRequired) listProjectAdminsRes() {}

func (*MaPiListRestartRequired) encode(w http.ResponseWriter) error {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusConflict)
	return json.NewEncoder(w).Encode(struct {
		Code    string `json:"code"`
		Message string `json:"message"`
	}{
		Code:    "mapi.admin_list_restart",
		Message: "Administrator list changed. Restart listing.",
	})
}
