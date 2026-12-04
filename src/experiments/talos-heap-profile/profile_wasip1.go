//go:build wasip1

// Local profiling export only. This file is copied into the generated source;
// it is never part of the Worker build overlay.
package main

import (
	"runtime"
	"unsafe"
)

var profileValues [7]uint64

//go:wasmexport mapi_profile_heap
func profileHeap() uint64 {
	var s runtime.MemStats
	runtime.ReadMemStats(&s)
	profileValues = [7]uint64{s.HeapAlloc, s.HeapSys, s.HeapInuse, s.HeapIdle, s.HeapReleased, s.NextGC, uint64(s.NumGC)}
	return uint64(uint32(uintptr(unsafe.Pointer(&profileValues[0]))))<<32 | uint64(8*len(profileValues))
}
