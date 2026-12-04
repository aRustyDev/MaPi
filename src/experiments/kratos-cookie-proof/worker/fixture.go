package main
import ("crypto/sha256"; "fmt"; "net/http/httptest"; "github.com/gorilla/sessions")
func main(){key:=[]byte("synthetic-cookie-secret-12345678901234567890"); enc:=sha256.Sum256(key);store:=sessions.NewCookieStore(key,enc[:]);r:=httptest.NewRequest("GET","http://localhost/",nil);w:=httptest.NewRecorder();s,_:=store.New(r,"ory_kratos_session");s.Values["session_token"]="synthetic-token";_ = store.Save(r,w,s);fmt.Print("ory_kratos_session="+w.Result().Cookies()[0].Value)}
