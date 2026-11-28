//go:build ignore

// Dedicated staging fixture only. Input and credentials are private files;
// all writes are scoped to one freshly generated project, user and issuer.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/jackc/pgx/v5"
	"net"
	"net/url"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"
)

type connection struct {
	Host, Database, User, Password string
	Port                           int
}
type input struct {
	Action, Project, User, Issuer, Run string
	Count                              int
}

func run() error {
	if len(os.Args) != 2 {
		return errors.New("private credentials required")
	}
	raw, e := os.ReadFile(os.Args[1])
	if e != nil {
		return errors.New("credentials unavailable")
	}
	var creds struct{ Runtime connection }
	if json.Unmarshal(raw, &creds) != nil {
		return errors.New("invalid credentials")
	}
	var in input
	if json.NewDecoder(os.Stdin).Decode(&in) != nil {
		return errors.New("invalid fixture input")
	}
	id := regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)
	run := regexp.MustCompile(`^[a-f0-9]{32}$`)
	if !id.MatchString(in.Project) || !id.MatchString(in.User) || !run.MatchString(in.Run) || in.Count < 1 || in.Count > 256 || in.Issuer == "" {
		return errors.New("invalid fixture scope")
	}
	issuer, err := url.Parse(in.Issuer)
	if err != nil || issuer.Scheme != "https" || issuer.User != nil || issuer.RawQuery != "" || issuer.Fragment != "" || issuer.Path != "/oauth/"+in.Project || !strings.HasPrefix(issuer.Hostname(), "mapi-proof-app-"+in.Run[:12]+".") || !strings.HasSuffix(issuer.Hostname(), ".workers.dev") {
		return errors.New("fixture issuer is not the disposable project")
	}
	c := creds.Runtime
	u := url.URL{Scheme: "postgresql", Host: net.JoinHostPort(c.Host, strconv.Itoa(c.Port)), User: url.UserPassword(c.User, c.Password), Path: "/" + c.Database, RawQuery: "sslmode=verify-full"}
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()
	db, e := pgx.Connect(ctx, u.String())
	if e != nil {
		return errors.New("fixture connection failed")
	}
	defer db.Close(context.Background())
	tx, e := db.Begin(ctx)
	if e != nil {
		return errors.New("transaction failed")
	}
	defer tx.Rollback(context.Background())
	switch in.Action {
	case "seed":
		prefix := "grant_big_" + in.Run + "_"
		sessions := "sess_big_" + in.Run + "_"
		_, e = tx.Exec(ctx, `INSERT INTO mapi_hydra_grant(grant_id,session_id) SELECT $1||lpad(i::text,4,'0'), $2||lpad(i::text,4,'0') FROM generate_series(0,$3-1) i`, prefix, sessions, in.Count)
		if e == nil {
			_, e = tx.Exec(ctx, `INSERT INTO mapi_hydra_identity(grant_id,project_id,user_id,session_id,issuer) SELECT $1||lpad(i::text,4,'0'),$2,$3,$4||lpad(i::text,4,'0'),$5 FROM generate_series(0,$6-1) i`, prefix, in.Project, in.User, sessions, in.Issuer, in.Count)
		}
	case "cleanup":
		var grants []string
		rows, err := tx.Query(ctx, `SELECT grant_id FROM mapi_hydra_identity WHERE project_id=$1 AND user_id=$2 AND issuer=$3`, in.Project, in.User, in.Issuer)
		if err != nil {
			return errors.New("fixture grants unavailable")
		}
		for rows.Next() {
			var g string
			if rows.Scan(&g) != nil {
				rows.Close()
				return errors.New("fixture grant invalid")
			}
			grants = append(grants, g)
		}
		e = rows.Err()
		rows.Close()
		if e == nil && len(grants) > 0 {
			// request_id is Hydra's grant identifier; the list came exclusively from
			// the fresh project's subject and issuer, never from a broad prefix match.
			for _, table := range []string{"hydra_oauth2_access", "hydra_oauth2_refresh", "hydra_oauth2_code", "hydra_oauth2_pkce", "hydra_oauth2_oidc"} {
				var exists bool
				e = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=$1 AND column_name='request_id')`, table).Scan(&exists)
				if e != nil {
					break
				}
				if exists {
					_, e = tx.Exec(ctx, `DELETE FROM `+table+` WHERE request_id=ANY($1)`, grants)
					if e != nil {
						break
					}
				}
			}
			if e == nil {
				_, e = tx.Exec(ctx, `DELETE FROM mapi_hydra_mint WHERE grant_id=ANY($1)`, grants)
			}
			if e == nil {
				_, e = tx.Exec(ctx, `DELETE FROM mapi_hydra_identity WHERE project_id=$1 AND user_id=$2 AND issuer=$3 AND grant_id=ANY($4)`, in.Project, in.User, in.Issuer, grants)
			}
			if e == nil {
				_, e = tx.Exec(ctx, `DELETE FROM mapi_hydra_grant WHERE grant_id=ANY($1)`, grants)
			}
		}
		if e == nil {
			// The shared staging database also stores login/consent flows. Scope
			// cleanup to the disposable issuer, freshly created user and RP.
			var sessions [][2]string
			rows, err := tx.Query(ctx, `DELETE FROM hydra_oauth2_flow WHERE subject=$1 AND client_id='mapi-hydra-132-rp' AND left(request_url,length($2))=$2 RETURNING COALESCE(login_session_id,''),nid::text`, in.User, in.Issuer+"/")
			if err != nil {
				return errors.New("scoped flow cleanup failed")
			}
			for rows.Next() {
				var session, network string
				if rows.Scan(&session, &network) != nil {
					rows.Close()
					return errors.New("invalid flow cleanup result")
				}
				sessions = append(sessions, [2]string{session, network})
			}
			e = rows.Err()
			rows.Close()
			for _, pair := range sessions {
				if e != nil {
					break
				}
				if pair[0] != "" {
					_, e = tx.Exec(ctx, `DELETE FROM hydra_oauth2_authentication_session a WHERE a.id=$1 AND a.nid=$2::uuid AND a.subject=$3 AND NOT EXISTS (SELECT 1 FROM hydra_oauth2_flow f WHERE f.login_session_id=a.id AND f.nid=a.nid)`, pair[0], pair[1], in.User)
				}
				if e == nil {
					_, e = tx.Exec(ctx, `DELETE FROM hydra_oauth2_obfuscated_authentication_session a WHERE a.subject=$1 AND a.nid=$2::uuid AND a.client_id='mapi-hydra-132-rp' AND NOT EXISTS (SELECT 1 FROM hydra_oauth2_flow f WHERE f.subject=a.subject AND f.nid=a.nid AND f.client_id=a.client_id)`, in.User, pair[1])
				}
			}
		}
	default:
		return errors.New("unsupported fixture action")
	}
	if e != nil {
		return errors.New("scoped fixture database operation failed")
	}
	if tx.Commit(ctx) != nil {
		return errors.New("fixture commit failed")
	}
	fmt.Println("Scoped synthetic database operation completed.")
	return nil
}
func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
