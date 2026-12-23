//go:build js && wasm

package main

import (
	"context"
	"database/sql"
	sqldriver "database/sql/driver"
	"encoding/json"
	"errors"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"syscall/js"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/jmoiron/sqlx"
	"github.com/ory/jsonschema/v3"
	"github.com/ory/kratos/driver"
	"github.com/ory/kratos/identity"
	"github.com/ory/kratos/internal/mapi/cloudflarewasm"
	"github.com/ory/kratos/session"
	"github.com/ory/kratos/x"
	"github.com/ory/kratos/x/nosurfx"
	"github.com/ory/pop/v6"
	"github.com/ory/x/configx"
	"github.com/ory/x/httprouterx"
	"github.com/urfave/negroni"
)

const postgresDriver = "mapi-kratos-pgx"
const sqliteDriver = "mapi-kratos-sqlite"

type exchange struct {
	Method string `json:"method"`
	Path string `json:"path"`
	Headers http.Header `json:"headers"`
	Body string `json:"body"`
	Admin bool `json:"admin"`
	EmailFlows bool `json:"emailFlows"`
	Fixture bool `json:"fixture"`
}

type reply struct {
	Status int `json:"status"`
	Headers http.Header `json:"headers"`
	Body string `json:"body"`
}

type connector struct { sqldriver.Connector }
func (c connector) Driver() sqldriver.Driver { return pgDriver{connector: c} }
type pgDriver struct { connector sqldriver.Connector }
func (d pgDriver) Open(string) (sqldriver.Conn, error) { return d.connector.Connect(context.Background()) }
func (d pgDriver) OpenConnector(string) (sqldriver.Connector, error) { return d.connector, nil }

// sqlTiming records only elapsed duration and whether pgx reported an error.
// Query text, arguments, command tags and error details never cross the bridge.
type sqlTiming struct { host js.Value }
type sqlTimingKey struct{}
func (t sqlTiming) TraceQueryStart(ctx context.Context, _ *pgx.Conn, _ pgx.TraceQueryStartData) context.Context {
	return context.WithValue(ctx, sqlTimingKey{}, time.Now())
}
func (t sqlTiming) TraceQueryEnd(ctx context.Context, _ *pgx.Conn, data pgx.TraceQueryEndData) {
	start, ok := ctx.Value(sqlTimingKey{}).(time.Time)
	if !ok { return }
	ms := float64(time.Since(start)) / float64(time.Millisecond)
	if ms < 0 { return }
	t.host.Call("observeSQL", ms, data.Err != nil)
}

func main() {
	host := js.Global().Get("mapiKratosRequests").Call("get", os.Getenv("MAPI_KRATOS_REQUEST"))
	if host.IsUndefined() { return }
	result, err := run(host)
	if err != nil { host.Set("failure", err.Error()); return }
	data, err := json.Marshal(result)
	if err != nil { host.Set("failure", "encode response"); return }
	host.Set("response", string(data))
}

func run(host js.Value) (reply, error) {
	var request exchange
	if err := json.Unmarshal([]byte(host.Get("request").String()), &request); err != nil { return reply{}, errors.New("invalid request") }
	dsn := host.Get("dsn").String()
	storage := host.Get("storage").String()
	var databaseDriver, databasePassword string
	if storage == "sqlite" {
		cloudflarewasm.Register("sqlite3")
		cloudflarewasm.Register(sqliteDriver)
		sqlx.BindDriver(sqliteDriver, sqlx.QUESTION)
		databaseDriver = sqliteDriver
	} else if storage == "postgres" {
	pg, err := pgx.ParseConfig(dsn)
	if err != nil { return reply{}, errors.New("invalid database configuration") }
	databasePassword = pg.Password
	if host.Get("observeSQL").Type() == js.TypeFunction { pg.Tracer = sqlTiming{host: host} }
	pg.LookupFunc = func(_ context.Context, hostname string) ([]string, error) { return []string{hostname}, nil }
	pg.DialFunc = func(ctx context.Context, network, address string) (net.Conn, error) {
		if network != "tcp" { return nil, errors.New("unsupported database transport") }
		hostname, port, err := net.SplitHostPort(address)
		if err != nil { return nil, err }
		timeout := 5 * time.Second
		if deadline, ok := ctx.Deadline(); ok { timeout = min(timeout, time.Until(deadline)) }
		if timeout <= 0 { return nil, context.DeadlineExceeded }
		socket, err := wait(host.Call("dial", hostname, port, timeout.Milliseconds()))
		if err != nil { return nil, err }
		return &socketConn{socket: socket, remote: socketAddr(address), host: host}, nil
	}
	sql.Register(postgresDriver, pgDriver{connector: connector{Connector: stdlib.GetConnector(*pg)}})
	sqlx.BindDriver(postgresDriver, sqlx.DOLLAR)
	databaseDriver = postgresDriver
	} else { return reply{}, errors.New("invalid storage configuration") }
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	if signal := host.Get("signal"); signal.Truthy() {
		onAbort := js.FuncOf(func(js.Value, []js.Value) any {
			cancel()
			if host.Get("goCanceled").Truthy() && ctx.Err() == context.Canceled { host.Call("goCanceled") }
			return nil
		})
		signal.Call("addEventListener", "abort", onAbort)
		defer func() {
			signal.Call("removeEventListener", "abort", onAbort)
			onAbort.Release()
		}()
		if signal.Get("aborted").Bool() { return reply{}, context.Canceled }
	}
	publicURL := host.Get("publicURL").String()
	uiURL := host.Get("uiURL").String()
	secret := host.Get("secret").String()
	if publicURL == "" || uiURL == "" || len(secret) < 32 { return reply{}, errors.New("invalid Worker configuration") }
	schema := host.Get("schema").String()
	jsonschema.Loaders["mapi"] = func(_ context.Context, uri string) (io.ReadCloser, error) {
		if uri != "mapi://identity-schema" { return nil, errors.New("unknown identity schema") }
		return io.NopCloser(strings.NewReader(schema)), nil
	}
	values := map[string]interface{}{
			"dsn": dsn,
			"serve.public.base_url": publicURL,
			"serve.admin.base_url": publicURL,
			"selfservice.default_browser_return_url": uiURL + "/welcome",
			"selfservice.allowed_return_urls": []string{uiURL},
			"selfservice.flows.login.ui_url": uiURL + "/login",
			"selfservice.flows.login.lifespan": "30s",
			"selfservice.flows.error.ui_url": uiURL + "/error",
			"selfservice.flows.registration.ui_url": uiURL + "/registration",
			"selfservice.flows.settings.ui_url": uiURL + "/settings",
			"selfservice.flows.recovery.ui_url": uiURL + "/recovery",
			"selfservice.flows.verification.ui_url": uiURL + "/verification",
			"selfservice.methods.password.enabled": true,
			"hashers.algorithm": "argon2",
			"secrets.cookie": []string{secret},
			"secrets.cipher": []string{secret[:32]},
			"identity.schemas": []map[string]string{{"id": "default", "url": "mapi://identity-schema"}},
			"identity.default_schema_id": "default",
			"log.level": "panic",
	}
	if request.EmailFlows {
		values["selfservice.methods.code.enabled"] = true
		values["selfservice.methods.code.config.passwordless_enabled"] = false
		values["selfservice.methods.code.config.mfa_enabled"] = false
		values["selfservice.methods.profile.enabled"] = false
		values["selfservice.flows.verification.enabled"] = true
		values["selfservice.flows.verification.use"] = "code"
		values["selfservice.flows.verification.notify_unknown_recipients"] = false
		values["selfservice.flows.recovery.enabled"] = true
		values["selfservice.flows.recovery.use"] = "code"
		values["selfservice.flows.recovery.notify_unknown_recipients"] = false
		revoke := []map[string]string{{"hook": "revoke_active_sessions"}}
		values["selfservice.flows.recovery.after.hooks"] = revoke
		values["selfservice.flows.settings.after.password.hooks"] = revoke
		if request.Fixture { values["selfservice.methods.password.config.haveibeenpwned_enabled"] = false }
	}
	registry, err := driver.New(ctx, io.Discard,
		driver.WithConfigOptions(configx.WithValues(values)),
		driver.WithDBOptions(func(details *pop.ConnectionDetails) { details.Driver = databaseDriver; details.Pool = 1; details.IdlePool = 1 }),
	)
	if err != nil {
		message := strings.ReplaceAll(err.Error(), dsn, "[database]")
		if databasePassword != "" { message = strings.ReplaceAll(message, databasePassword, "[redacted]") }
		message = strings.ReplaceAll(message, secret, "[redacted]")
		return reply{}, errors.New("initialize Kratos registry: " + message)
	}
	defer registry.Persister().Close(ctx)
	var handler http.Handler
	publicRouter := httprouterx.NewRouterPublic(nil)
	csrf := nosurfx.NewCSRFHandler(publicRouter, registry)
	registry.WithCSRFHandler(csrf)
	if request.Admin {
		router := httprouterx.NewRouterAdmin(nil)
		registry.SessionHandler().RegisterAdminRoutes(router)
		handler = router
	} else {
		registry.LoginHandler().RegisterPublicRoutes(publicRouter)
		registry.LogoutHandler().RegisterPublicRoutes(publicRouter)
		registry.SessionHandler().RegisterPublicRoutes(publicRouter)
		registry.SelfServiceErrorHandler().RegisterPublicRoutes(publicRouter)
		if request.EmailFlows {
			registry.RecoveryHandler().RegisterPublicRoutes(publicRouter)
			registry.VerificationHandler().RegisterPublicRoutes(publicRouter)
			registry.SettingsHandler().RegisterPublicRoutes(publicRouter)
		}
		chain := negroni.New()
		chain.Use(x.HTTPLoaderContextMiddleware(registry))
		chain.UseFunc(httprouterx.NoCacheNegroni)
		chain.UseHandler(csrf)
		handler = chain
	}
	req := httptest.NewRequestWithContext(ctx, request.Method, strings.TrimRight(publicURL, "/")+request.Path, strings.NewReader(request.Body))
	for name, values := range request.Headers { for _, value := range values { req.Header.Add(name, value) } }
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, req)
	if host.Get("checkpoint").Truthy() && ctx.Err() != nil { return reply{}, ctx.Err() }
	response := recorder.Result()
	defer response.Body.Close()
	body, err := io.ReadAll(response.Body)
	if err != nil { return reply{}, errors.New("read Kratos response") }
	if req.URL.Path == session.RouteWhoami && response.StatusCode == http.StatusOK {
		var observed struct { Methods session.AuthenticationMethods `json:"authentication_methods"` }
		if json.Unmarshal(body, &observed) != nil { return reply{}, errors.New("read session authentication methods") }
		var passwordAuthenticated bool
		for _, method := range observed.Methods {
			if method.Method == identity.CredentialsTypePassword { passwordAuthenticated = true; break }
		}
		if !passwordAuthenticated {
			return reply{Status: http.StatusUnauthorized, Headers: http.Header{"Cache-Control": {"no-store"}}}, nil
		}
	}
	return reply{Status: response.StatusCode, Headers: response.Header, Body: string(body)}, nil
}
