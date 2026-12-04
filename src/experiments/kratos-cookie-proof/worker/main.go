//go:build js && wasm
package main
import (
 "encoding/hex"
 "net/http"
 "os"
 "syscall/js"
 proof "github.com/ory/kratos/mapi-cookie-proof"
)
func main() {
 host:=js.Global().Get("mapiCookieRequests").Call("get",os.Getenv("MAPI_COOKIE_REQUEST"))
 if host.IsUndefined() { return }
 keys:=host.Get("keys"); secrets:=make([][]byte,keys.Length())
 for i:=range secrets { secrets[i]=[]byte(keys.Index(i).String()) }
 req,_:=http.NewRequest("GET","http://localhost/",nil)
 req.Header.Set("Cookie",host.Get("cookie").String())
 digest,ok:=proof.DigestCookie(req,"ory_kratos_session",secrets,false,0)
 if ok { host.Set("digest",hex.EncodeToString(digest[:])) }
}
