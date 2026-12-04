//go:build js && wasm

// This is an isolated host-to-context experiment, not the Kratos request path.
package main

import (
	"context"
	"syscall/js"
)

func main() {
	stopped := make(chan struct{})
	start := js.FuncOf(func(_ js.Value, args []js.Value) any {
		signal, complete := args[0], args[1]
		ctx, cancel := context.WithCancel(context.Background())
		if signal.Get("aborted").Bool() {
			cancel()
			complete.Invoke("canceled")
			return nil
		}
		onAbort := js.FuncOf(func(_ js.Value, _ []js.Value) any { cancel(); return nil })
		signal.Call("addEventListener", "abort", onAbort)
		pending := make(chan struct{}, 1)
		finish := js.FuncOf(func(_ js.Value, _ []js.Value) any { pending <- struct{}{}; return nil })
		js.Global().Call("probePending", finish)
		go func() {
			result := "completed"
			select {
			case <-ctx.Done():
				if ctx.Err() == context.Canceled {
					result = "canceled"
				} else {
					result = "unexpected context error"
				}
			case <-pending:
			}
			js.Global().Call("probeRelease")
			signal.Call("removeEventListener", "abort", onAbort)
			onAbort.Release()
			finish.Release()
			cancel()
			complete.Invoke(result)
		}()
		return nil
	})
	stop := js.FuncOf(func(_ js.Value, _ []js.Value) any { close(stopped); return nil })
	js.Global().Set("startCancellationProbe", start)
	js.Global().Set("stopCancellationProbe", stop)
	<-stopped
	start.Release()
	stop.Release()
}
