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

verify-contract: oracle
    node test-native-contract.mjs
    node --test ../../../worker/permission-adapter.test.js
