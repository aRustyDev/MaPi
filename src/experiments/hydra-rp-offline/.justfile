# Run both relying parties against two ephemeral loopback issuers.
test build_dir:
    GOWORK=off GOTOOLCHAIN=local GOPROXY=off go build -mod=readonly -o {{quote(build_dir + "/hydra-offline-go-rp")}} .
    HYDRA_RP_GO_BIN={{quote(build_dir + "/hydra-offline-go-rp")}} node --test offline.test.mjs
