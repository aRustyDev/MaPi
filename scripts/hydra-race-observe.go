//go:build ignore

package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type connInfo struct {
	Host, Database, User, Password string
	Port                           int
}

func main() {
	if len(os.Args) != 2 {
		panic("usage: inspect <private credentials file>")
	}
	var creds struct{ Runtime connInfo }
	f, e := os.Open(os.Args[1])
	if e != nil {
		panic("staging credential unavailable")
	}
	if json.NewDecoder(f).Decode(&creds) != nil {
		panic("credential format")
	}
	f.Close()
	var in struct{ Refresh, Grant string }
	if json.NewDecoder(os.Stdin).Decode(&in) != nil {
		panic("invalid input")
	}
	c := creds.Runtime
	u := url.URL{Scheme: "postgresql", Host: net.JoinHostPort(c.Host, strconv.Itoa(c.Port)), User: url.UserPassword(c.User, c.Password), Path: "/" + c.Database, RawQuery: "sslmode=verify-full"}
	ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
	defer cancel()
	db, e := pgx.Connect(ctx, u.String())
	if e != nil {
		panic("staging database unavailable")
	}
	defer db.Close(ctx)
	if in.Refresh != "" {
		_, sig, ok := strings.Cut(in.Refresh, ".")
		if !ok {
			panic("invalid token format")
		}
		var id struct{ ProjectID, UserID, SessionID, Issuer, Grant string }
		e = db.QueryRow(ctx, `SELECT i.project_id,i.user_id,i.session_id,i.issuer,i.grant_id FROM hydra_oauth2_refresh r JOIN mapi_hydra_identity i ON i.grant_id=r.request_id WHERE r.signature=$1 AND r.active=true`, sig).Scan(&id.ProjectID, &id.UserID, &id.SessionID, &id.Issuer, &id.Grant)
		if e != nil {
			panic("grant lookup failed")
		}
		json.NewEncoder(os.Stdout).Encode(id)
		return
	}
	if in.Grant == "" {
		panic("missing grant")
	}
	var committed, cancelled, access, refresh int
	e = db.QueryRow(ctx, `SELECT (SELECT count(*) FROM mapi_hydra_mint WHERE grant_id=$1 AND outcome='committed'),(SELECT count(*) FROM mapi_hydra_mint WHERE grant_id=$1 AND outcome='cancelled'),(SELECT count(*) FROM hydra_oauth2_access WHERE request_id=$1),(SELECT count(*) FROM hydra_oauth2_refresh WHERE request_id=$1)`, in.Grant).Scan(&committed, &cancelled, &access, &refresh)
	if e != nil {
		panic("grant observation failed")
	}
	fmt.Printf("{\"committed\":%d,\"cancelled\":%d,\"access\":%d,\"refresh\":%d}\n", committed, cancelled, access, refresh)
}
