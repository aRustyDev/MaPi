set shell := ["bash", "-cu"]

oracle:
    node build-oracle.mjs

reactor: oracle
    node build-reactor.mjs
    node test-reactor.mjs

verify-oracle: oracle
    node compare.mjs --oracle-only

verify: reactor
    node compare.mjs

verify-cancellation: reactor
    node test-cancellation-local.mjs

verify-scoped: reactor
    node test-scoped-local.mjs

verify-contract: oracle
    node test-native-contract.mjs
    node --test ../../../worker/permission-adapter.test.js

verify-scoped-opl: reactor
    node compare-scoped-opl.mjs

verify-policy-activation: reactor
    node compare-policy-activation.mjs

verify-policy-variants: reactor
    node compare-policy-variant.mjs intersection
    node compare-policy-variant.mjs union

profile-local: reactor
    node profile-local.mjs
    node profile-http-local.mjs

verify-mixed-scheduler:
    node --test mixed-scheduler.test.mjs mixed-product-fixture.test.mjs

verify-mixed-product-local mode='ordinary':
    node verify-mixed-product-local.mjs {{mode}}

verify-bounded-read-local mode='bounded':
    node verify-bounded-read-local.mjs {{quote(mode)}}

rust-admin:
    bash rust-admin/build.sh
