//go:build wasip1 && mapi_management && mapi_admin_owner

package api

import "net/http"

func (s *Server) MountMaPiAdminOwner(mux *http.ServeMux, prefix string) {
	mux.HandleFunc("POST "+prefix+"/grants", func(w http.ResponseWriter, r *http.Request) { s.handleCreateGrantRequest([0]string{}, false, w, r) })
	mux.HandleFunc("GET "+prefix+"/projects/{project_id}/admins", func(w http.ResponseWriter, r *http.Request) {
		s.handleListProjectAdminsRequest([1]string{r.PathValue("project_id")}, false, w, r)
	})
	mux.HandleFunc("DELETE "+prefix+"/grants/{grant_id}", func(w http.ResponseWriter, r *http.Request) {
		s.handleDeleteGrantRequest([1]string{r.PathValue("grant_id")}, false, w, r)
	})
}
