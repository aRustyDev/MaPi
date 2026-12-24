control:
    node control.mjs

build source output:
    bash build.sh '{{source}}' '{{output}}'

check-size build:
    node check-size.mjs '{{build}}'

test-local build:
    KRATOS_WORKER_BUILD='{{build}}' node control.mjs

test-sqlite build:
    KRATOS_STORAGE=sqlite KRATOS_WORKER_BUILD='{{build}}' node control.mjs

test-email-flows build:
    KRATOS_TEST_EMAIL_FLOWS=true KRATOS_WORKER_BUILD='{{build}}' node control.mjs

hosted-sqlite build:
    node hosted-setup.mjs '{{build}}'

test-hosted-sqlite fixture:
    node hosted-test.mjs '{{fixture}}'

test-hosted-postgres fixture tunnel:
    node hosted-test.mjs '{{fixture}}' postgres '{{tunnel}}'

transaction-probe output:
    GOOS=js GOARCH=wasm CGO_ENABLED=0 GOTOOLCHAIN=go1.26.9 GOCACHE='{{output}}/go-cache' go build -o '{{output}}/transaction-probe.wasm' transaction_probe.go
    node transaction-probe.mjs '{{output}}/wasm_exec.js' '{{output}}/transaction-probe.wasm'

cancellation-probe output:
    GOOS=js GOARCH=wasm CGO_ENABLED=0 GOTOOLCHAIN=go1.26.9 GOCACHE='{{output}}/go-cache' go build -o '{{output}}/cancellation-probe.wasm' cancellation_probe.go
    node cancellation-probe.mjs '{{output}}/wasm_exec.js' '{{output}}/cancellation-probe.wasm'

measure-guest-memory build:
    node measure-guest-memory.mjs '{{build}}'

test-cancellation build profile:
    node cancellation-run.mjs '{{build}}' '{{profile}}'

compare-builds first second:
    python3 compare-builds.py '{{first}}' '{{second}}'
