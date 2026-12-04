//go:build wasip1
package mapiadapter
import ("context"; "encoding/json"; "github.com/ory/keto/internal/check"; "github.com/ory/keto/ketoapi"; "github.com/ory/keto/schema")
func Check(input []byte) uint32 { var req struct { Policy string `json:"policy"`; Tuples []*ketoapi.RelationTuple `json:"tuples"`; Check *ketoapi.RelationTuple `json:"check"` }; if json.Unmarshal(input,&req)!=nil || req.Check==nil{return 2}; namespaces,errs:=schema.Parse(req.Policy); if len(errs)!=0{return 2}; a,err:=newAdapter(namespaces,req.Tuples); if err!=nil{return 2}; t,err:=a.ReadOnlyMapper().FromTuple(context.Background(),req.Check); if err!=nil{return 2}; allowed,err:=check.NewEngine(a).CheckIsMember(context.Background(),t[0],16); if err!=nil{return 2}; if allowed{return 1}; return 0 }
