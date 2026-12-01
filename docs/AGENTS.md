# Documentation build instructions

- Start at [`src/SUMMARY.md`](src/SUMMARY.md) for the book, then search tracked files under `docs/` for related reports or legacy material. Chapter sources and checked-in diagram assets live under `docs/src/`. Include the diagram HTML there when tracing links. Keep `docs/book/` out of routine searches and inspect specific rendered pages when diagnosing output or link failures.
- Read [`book.toml`](book.toml) and [`.justfile`](.justfile) before investigating book output. Make changes in `docs/src/` or `book.toml` and run `just docs check` from the repository root to rebuild `docs/book/` and verify internal links. Use `just docs serve` to preview rendered pages when needed.
- [`parity-inventory.md`](parity-inventory.md) is a checked-in generated report. Read its [generator](../scripts/parity-inventory.mjs) to trace the pinned OpenAPI, overlay, and coverage inputs. With the pinned Nextgen source available, run the following from the repository root. It writes to a temporary file under `docs/`, replaces the report only after generation succeeds, and verifies the result.

  ```sh
  (
    mapi_inventory_tmp=$(mktemp -d docs/.parity-inventory.XXXXXX) || exit 1
    trap 'rm -f "$mapi_inventory_tmp/parity-inventory.md" && rmdir "$mapi_inventory_tmp"' EXIT
    npm run --silent inventory > "$mapi_inventory_tmp/parity-inventory.md" &&
      mv "$mapi_inventory_tmp/parity-inventory.md" docs/parity-inventory.md &&
      npm run inventory:check
  )
  ```
