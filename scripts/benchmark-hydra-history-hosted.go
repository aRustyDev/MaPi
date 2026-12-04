//go:build ignore

// Run only against the isolated #132 staging database with its private fixture.
// It creates a verified concurrent index, seeds scoped synthetic grant rows,
// reports aggregate plans/timings, and removes only its randomly prefixed rows.
package main

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type connection struct {
	Host, Database, User, Password string
	Port                           int
}
type credentials struct{ Migration, Runtime connection }

func open(ctx context.Context, c connection) (*pgx.Conn, error) {
	u := url.URL{Scheme: "postgresql", Host: net.JoinHostPort(c.Host, strconv.Itoa(c.Port)), User: url.UserPassword(c.User, c.Password), Path: "/" + c.Database, RawQuery: "sslmode=verify-full"}
	return pgx.Connect(ctx, u.String())
}
func run(root, migrationFile string) (resultErr error) {
	raw, err := os.ReadFile(filepath.Join(root, "credentials.json"))
	if err != nil {
		return errors.New("private fixture unavailable")
	}
	var keys credentials
	if json.Unmarshal(raw, &keys) != nil {
		return errors.New("invalid fixture")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()
	migration, err := open(ctx, keys.Migration)
	if err != nil {
		return errors.New("migration connection failed")
	}
	defer migration.Close(context.Background())
	runtime, err := open(ctx, keys.Runtime)
	if err != nil {
		return errors.New("runtime connection failed")
	}
	defer runtime.Close(context.Background())
	script, err := os.ReadFile(migrationFile)
	if err != nil {
		return errors.New("migration file unavailable")
	}
	boundary := strings.Index(string(script), ");\n\n-- IF NOT EXISTS")
	if boundary < 0 {
		return errors.New("invalid migration file")
	}
	first, rest := string(script[:boundary+2]), string(script[boundary+2:])
	if _, err = migration.Exec(ctx, first); err != nil {
		return errors.New("concurrent index creation failed")
	}
	if _, err = migration.Exec(ctx, rest); err != nil {
		return errors.New("index validation failed")
	}
	var entropy [16]byte
	if _, err = rand.Read(entropy[:]); err != nil {
		return errors.New("random source failed")
	}
	prefix := "bench_" + hex.EncodeToString(entropy[:]) + "_"
	marker := filepath.Join(root, "history-benchmark-prefix")
	f, err := os.OpenFile(marker, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return errors.New("existing benchmark cleanup marker")
	}
	_, err = f.WriteString(prefix)
	closeErr := f.Close()
	if err != nil || closeErr != nil {
		return errors.New("could not write cleanup marker")
	}
	defer func() {
		cleanupCtx, stop := context.WithTimeout(context.Background(), 2*time.Minute)
		defer stop()
		c, e := open(cleanupCtx, keys.Runtime)
		if e != nil {
			resultErr = errors.New("synthetic cleanup failed; private marker retained")
			return
		}
		defer c.Close(context.Background())
		tx, e := c.Begin(cleanupCtx)
		if e == nil {
			_, e = tx.Exec(cleanupCtx, "DELETE FROM mapi_hydra_identity WHERE left(grant_id, length($1)) = $1", prefix)
		}
		if e == nil {
			_, e = tx.Exec(cleanupCtx, "DELETE FROM mapi_hydra_grant WHERE left(grant_id, length($1)) = $1", prefix)
		}
		if e == nil {
			e = tx.Commit(cleanupCtx)
		} else if tx != nil {
			_ = tx.Rollback(cleanupCtx)
		}
		if e != nil {
			resultErr = errors.New("synthetic cleanup failed; private marker retained")
			return
		}
		if os.Remove(marker) != nil {
			resultErr = errors.New("synthetic cleanup marker could not be removed")
			return
		}
		if _, e = migration.Exec(cleanupCtx, "ANALYZE mapi_hydra_identity"); e != nil {
			resultErr = errors.New("synthetic rows removed but statistics refresh failed")
		}
	}()
	project, user := prefix+"project", prefix+"user"
	issuer := "https://synthetic.invalid/oauth/" + project
	seedStart := time.Now()
	tx, err := runtime.Begin(ctx)
	if err != nil {
		return errors.New("synthetic seed transaction failed")
	}
	defer tx.Rollback(context.Background())
	_, err = tx.Exec(ctx, `INSERT INTO mapi_hydra_grant (grant_id, session_id)
    SELECT $1 || i, 'sess_' || lpad((i / 10)::text, 12, '0') FROM generate_series(1, 100000) i`, prefix)
	if err == nil {
		_, err = tx.Exec(ctx, `INSERT INTO mapi_hydra_identity (grant_id, project_id, user_id, session_id, issuer)
    SELECT $1 || i, CASE WHEN i % 5 = 0 THEN $2 ELSE $1 || 'other_project' END,
      CASE WHEN i % 5 = 0 THEN $3 ELSE $1 || 'other_user' END,
      'sess_' || lpad((i / 10)::text, 12, '0'), CASE WHEN i % 5 = 0 THEN $4 ELSE 'https://other.invalid' END
    FROM generate_series(1, 100000) i`, prefix, project, user, issuer)
	}
	if err != nil || tx.Commit(ctx) != nil {
		return errors.New("synthetic seed failed")
	}
	seedMs := time.Since(seedStart).Milliseconds()
	if _, err = migration.Exec(ctx, "ANALYZE mapi_hydra_identity"); err != nil {
		return errors.New("staging analyze failed")
	}
	var samples []float64
	nodes := map[string]bool{}
	for _, cursor := range []string{"", "sess_000000001000", "sess_000000009000", "sess_000000009900", "", "sess_000000001000", "sess_000000009000", "sess_000000009900"} {
		var data []byte
		err = runtime.QueryRow(ctx, `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
      SELECT DISTINCT session_id COLLATE "C" AS session_id FROM mapi_hydra_identity
      WHERE project_id=$1 AND user_id=$2 AND issuer=$3 AND session_id COLLATE "C">$4 ORDER BY session_id LIMIT 4`, project, user, issuer, cursor).Scan(&data)
		if err != nil {
			return errors.New("history explain failed")
		}
		var result []struct {
			Execution float64        `json:"Execution Time"`
			Plan      map[string]any `json:"Plan"`
		}
		if json.Unmarshal(data, &result) != nil || len(result) != 1 {
			return errors.New("invalid explain output")
		}
		samples = append(samples, result[0].Execution)
		var visit func(map[string]any)
		visit = func(p map[string]any) {
			if n, ok := p["Node Type"].(string); ok {
				nodes[n] = true
			}
			if children, ok := p["Plans"].([]any); ok {
				for _, child := range children {
					if nested, ok := child.(map[string]any); ok {
						visit(nested)
					}
				}
			}
		}
		visit(result[0].Plan)
	}
	sort.Float64s(samples)
	names := make([]string, 0, len(nodes))
	for name := range nodes {
		names = append(names, name)
	}
	sort.Strings(names)
	output := map[string]any{"synthetic_rows": 100000, "target_grants": 20000, "samples": len(samples), "min_ms": samples[0], "median_ms": (samples[3] + samples[4]) / 2, "max_ms": samples[len(samples)-1], "plan_nodes": names, "seed_ms": seedMs}
	return json.NewEncoder(os.Stdout).Encode(output)
}
func main() {
	if len(os.Args) == 3 && (os.Args[2] == "--analyze-only" || os.Args[2] == "--reclaim-fixture") {
		data, err := os.ReadFile(filepath.Join(os.Args[1], "credentials.json"))
		var keys credentials
		if err != nil || json.Unmarshal(data, &keys) != nil {
			fmt.Fprintln(os.Stderr, "private fixture unavailable")
			os.Exit(1)
		}
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()
		conn, err := open(ctx, keys.Migration)
		if err != nil {
			fmt.Fprintln(os.Stderr, "migration connection failed")
			os.Exit(1)
		}
		defer conn.Close(context.Background())
		if os.Args[2] == "--reclaim-fixture" {
			var before, after int64
			if conn.QueryRow(ctx, "SELECT pg_relation_size('mapi_hydra_identity_session_lookup_idx')").Scan(&before) != nil {
				fmt.Fprintln(os.Stderr, "index size unavailable")
				os.Exit(1)
			}
			if _, err = conn.Exec(ctx, "VACUUM (ANALYZE) mapi_hydra_identity"); err != nil {
				fmt.Fprintln(os.Stderr, "fixture vacuum failed")
				os.Exit(1)
			}
			if _, err = conn.Exec(ctx, "REINDEX INDEX CONCURRENTLY mapi_hydra_identity_session_lookup_idx"); err != nil {
				fmt.Fprintln(os.Stderr, "fixture concurrent reindex failed")
				os.Exit(1)
			}
			if conn.QueryRow(ctx, "SELECT pg_relation_size('mapi_hydra_identity_session_lookup_idx')").Scan(&after) != nil {
				fmt.Fprintln(os.Stderr, "index size unavailable")
				os.Exit(1)
			}
			var valid bool
			if conn.QueryRow(ctx, "SELECT indisvalid AND indisready FROM pg_index WHERE indexrelid = 'mapi_hydra_identity_session_lookup_idx'::regclass").Scan(&valid) != nil || !valid {
				fmt.Fprintln(os.Stderr, "reindexed history index is unavailable")
				os.Exit(1)
			}
			fmt.Printf("Synthetic staging index cleanup: before=%d bytes after=%d bytes.\n", before, after)
			return
		}
		if _, err = conn.Exec(ctx, "ANALYZE mapi_hydra_identity"); err != nil {
			fmt.Fprintln(os.Stderr, "statistics refresh failed")
			os.Exit(1)
		}
		var valid bool
		if conn.QueryRow(ctx, "SELECT indisvalid AND indisready FROM pg_index WHERE indexrelid = 'mapi_hydra_identity_session_lookup_idx'::regclass").Scan(&valid) != nil || !valid {
			fmt.Fprintln(os.Stderr, "history index is unavailable")
			os.Exit(1)
		}
		fmt.Println("Staging history statistics refreshed and index verified after synthetic cleanup.")
		return
	}
	if len(os.Args) != 3 {
		fmt.Fprintln(os.Stderr, "usage: benchmark-hydra-history-hosted <private-fixture> <migration-file>")
		os.Exit(2)
	}
	if err := run(os.Args[1], os.Args[2]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
