//go:build js && wasm

package main

import (
	"os"
	"syscall/js"
)

// Probe whether a host transaction callback can re-enter a running js/wasm
// instance synchronously. The caller applies its own timeout.
func main() {
	called := false
	callback := js.FuncOf(func(_ js.Value, _ []js.Value) any {
		called = true
		return "committed"
	})
	defer callback.Release()
	result := js.Global().Call("mapiTransactionProbe", callback)
	if called && result.String() == "committed" { os.Exit(0) }
	os.Exit(1)
}
