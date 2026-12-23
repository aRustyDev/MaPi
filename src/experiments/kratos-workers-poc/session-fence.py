"""Instrument the pinned guest in the build scratch directory only."""
from pathlib import Path
import sys

source = Path(sys.argv[1]) / 'persistence/sql'
target = source / 'persister_session.go'
data = target.read_text()
start = data.index('func (p *Persister) UpsertSession(')
end = data.index('func (p *Persister) DeleteSession(', start)
body = data[start:end]

def replace(old, new):
    global body
    if body.count(old) != 1:
        raise ValueError('Kratos session persistence shape changed')
    body = body.replace(old, new)

replace('return errors.WithStack(p.Transaction(ctx,', '''fence := mapiLoginFence()
    original := s
    s, err = fence.stage(ctx, original)
    if err != nil { return err }
    err = errors.WithStack(p.Transaction(ctx,''')
replace('updated = false', '''updated = false
        if fence.attempt != "" {
            if err := tx.RawQuery("SELECT set_config('fixture.login_attempt', ?, true)", fence.attempt).Exec(); err != nil { return err }
        }''')
replace('if exists {', '''if exists {
            if fence.staged { return errors.New("staged login cannot replace a session") }''')
replace('for i := range s.Devices {', '''if !fence.sqlite {
            if err := fence.check(ctx, "between"); err != nil { return err }
        }
        for i := range s.Devices {''')
replace('''\t\treturn nil
\t}))
}''', '''        if !fence.sqlite { return fence.check(ctx, "precommit") }
        if fence.checkpoint.Truthy() { return ctx.Err() }
        return nil
    }))
    if err != nil { return err }
    if fence.staged { *original = *s }
    return fence.check(ctx, "committed")
}''')
target.write_text(data[:start] + body + data[end:])
(source / 'mapi_session_fence.go').write_text(Path(__file__).with_name('session_fence.go.in').read_text())
