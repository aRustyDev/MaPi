set working-directory := '../../..'

build:
    bash src/workers/hydra-issuer/build.sh

size-check:
    node src/workers/hydra-issuer/size-check.mjs

pair-size:
    node scripts/hydra-pair-size.mjs

test-candidate-manifest:
    node --test src/workers/hydra-issuer/candidate-manifest.test.mjs

compare-candidate expected actual:
    node src/workers/hydra-issuer/verify-candidate.mjs {{quote(expected)}} {{quote(actual)}}

test-config:
    node --test src/workers/hydra-issuer/service-config.test.mjs

test-config-workerd:
    node scripts/test-hydra-service-config.mjs

test-size:
    node --test src/workers/hydra-issuer/upload-size.test.mjs

test-cookie-names:
    go test src/workers/hydra-issuer/cookie_names.go src/workers/hydra-issuer/cookie_names_test.go

abi-check:
    node src/workers/hydra-issuer/abi-check.mjs

smoke:
    node src/workers/hydra-issuer/smoke.mjs

test-fence:
    node src/workers/hydra-issuer/issuer-fence.test.mjs

test-cleanup:
    node src/workers/hydra-issuer/grant-cleanup.test.mjs

test-hooks:
    node src/workers/hydra-issuer/hook-test.mjs

test-auth-fault:
    node src/workers/hydra-issuer/authorization-fault.test.mjs

test-recovery:
    node src/workers/hydra-issuer/issuer-recovery.test.mjs

test-schema-upgrade:
    node src/workers/hydra-issuer/schema-upgrade.test.mjs

test-settlement:
    node --test src/workers/hydra-issuer/mint-settlement.test.mjs src/workers/hydra-issuer/mint-settlement-barrier.test.mjs
    node src/workers/hydra-issuer/mint-settlement-workerd.test.mjs

test-client-auth:
    node src/workers/hydra-issuer/preflight-auth.test.mjs

test-access-receipt:
    node --test src/workers/hydra-issuer/access-receipt.unit.test.mjs src/workers/hydra-issuer/token-response-digest.test.mjs
    node src/workers/hydra-issuer/access-receipt-hydra.test.mjs

test-rpc-visibility:
    node src/workers/hydra-issuer/rpc-visibility.test.mjs

test-config-e2e:
    MAPI_HYDRA_CONFIG_TEST=1 node scripts/test-hydra-public-e2e.mjs

test-provision-e2e:
    node scripts/test-hydra-provision-e2e.mjs

test-live-races:
    node scripts/test-hydra-live-races.mjs

test-real-cleanup:
    node src/workers/hydra-issuer/real-cleanup.test.mjs

test-orchestration:
    node --test src/workers/hydra-issuer/authorization-orchestration.test.mjs src/workers/hydra-issuer/authorization-receipt.test.mjs src/workers/hydra-issuer/token-orchestration.test.mjs src/workers/hydra-issuer/private-boundary.test.mjs src/workers/hydra-issuer/service-boundary.test.mjs src/workers/hydra-issuer/discovery-profile.test.mjs src/workers/hydra-issuer/mint-recovery-cutoff.test.mjs

# Intermediate checks; the composed OAuth/Nextgen acceptance suite is still required.
verify: test-config test-size test-candidate-manifest test-cookie-names abi-check test-fence test-cleanup test-auth-fault test-recovery test-schema-upgrade test-settlement test-client-auth test-access-receipt test-rpc-visibility test-hooks test-real-cleanup test-orchestration smoke size-check

# Requires the allowlisted MAPI_H13_WASM_REFERENCE checkout. Local fixtures only.
test-h13-automatic:
    MAPI_H13_AUTOMATIC=1 MAPI_H13_WASM_CONTROL=candidate WRANGLER_SEND_METRICS=false node src/workers/hydra-issuer/access-receipt-hydra.test.mjs

# Issue 130 distinct grants and stop between two 32-job batches.
test-h13-backlog:
    MAPI_H13_AUTOMATIC=1 MAPI_H13_WASM_CONTROL=candidate WRANGLER_SEND_METRICS=false node src/workers/hydra-issuer/access-receipt-hydra.test.mjs --backlog
