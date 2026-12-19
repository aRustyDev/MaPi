"""Read CPU and resident memory for benchmark-owned processes."""

import ctypes
import json
import os
from pathlib import Path
import select
import sys
import time


INTERVAL_MS = 5
LABELS = ("workerd", "verifier")


if sys.platform == "darwin":
    class Rusage(ctypes.Structure):
        _fields_ = [("uuid", ctypes.c_uint8 * 16)] + [
            (name, ctypes.c_uint64) for name in (
                "user", "system", "idle_wakeups", "interrupt_wakeups", "pageins",
                "wired", "resident", "footprint", "started", "exited",
            )
        ]

    proc_pid_rusage = ctypes.CDLL("/usr/lib/libproc.dylib", use_errno=True).proc_pid_rusage
    proc_pid_rusage.argtypes = (ctypes.c_int, ctypes.c_int, ctypes.POINTER(Rusage))
    proc_pid_rusage.restype = ctypes.c_int
    # The rusage time fields are Mach absolute ticks on this host.
    timebase = (ctypes.c_uint32 * 2)()
    if ctypes.CDLL(None).mach_timebase_info(ctypes.byref(timebase)) != 0:
        raise SystemExit("cannot read Mach CPU timebase")
    NUMERATOR, DENOMINATOR = timebase

    def nanoseconds(ticks):
        return ticks * NUMERATOR // DENOMINATOR

    def read_process(pid):
        usage = Rusage()
        if proc_pid_rusage(pid, 0, ctypes.byref(usage)) != 0:  # RUSAGE_INFO_V0
            raise OSError(ctypes.get_errno(), "cannot read benchmark process counters")
        return nanoseconds(usage.user), nanoseconds(usage.system), usage.resident, usage.started, usage.footprint

    SOURCE = "darwin-proc_pid_rusage-v0"
    CPU_RESOLUTION_MS = NUMERATOR / DENOMINATOR / 10**6
elif sys.platform == "linux":
    TICKS = os.sysconf("SC_CLK_TCK")
    PAGE_BYTES = os.sysconf("SC_PAGE_SIZE")

    def read_process(pid):
        stat = Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()
        return (int(stat[11]) * 10**9 // TICKS, int(stat[12]) * 10**9 // TICKS,
                int(stat[21]) * PAGE_BYTES, int(stat[19]), None)

    SOURCE = "linux-proc-stat"
    CPU_RESOLUTION_MS = 1000 / TICKS
else:
    raise SystemExit("process benchmark supports macOS and Linux")


class Capture:
    def __init__(self, pids):
        self.pids = pids.copy()
        assert self.pids and all(isinstance(pid, int) and pid > 1 for pid in self.pids.values())
        assert len(set(self.pids.values())) == len(self.pids)
        self.first = None
        self.last_ns = None
        self.peak = dict.fromkeys(self.pids, 0)
        self.peak_footprint = dict.fromkeys(self.pids, 0)
        self.peak_sum = 0
        self.gap_ns = 0
        self.span_ns = 0
        self.samples = 0
        self.sample()

    def sample(self):
        started = time.monotonic_ns()
        counters = {label: read_process(pid) for label, pid in self.pids.items()}
        self.span_ns = max(self.span_ns, time.monotonic_ns() - started)
        for label, (_, _, rss, identity, footprint) in counters.items():
            assert rss > 0, "process must have resident pages"
            if self.first is not None:
                assert self.first[label][3] == identity, "process replaced during capture"
            self.peak[label] = max(self.peak[label], rss)
            if footprint is not None:
                self.peak_footprint[label] = max(self.peak_footprint[label], footprint)
        self.peak_sum = max(self.peak_sum, sum(r[2] for r in counters.values()))
        if self.last_ns is not None:
            self.gap_ns = max(self.gap_ns, started - self.last_ns)
        self.last_ns = started
        self.samples += 1
        if self.first is None:
            self.first = counters
        return counters

    def finish(self):
        last = self.sample()
        processes = {}
        for label in self.pids:
            user, system, rss, _, footprint = self.first[label]
            user_ns, system_ns = last[label][0] - user, last[label][1] - system
            assert user_ns >= 0 and system_ns >= 0
            processes[label] = {
                "userCpuMs": user_ns / 10**6, "systemCpuMs": system_ns / 10**6,
                "cpuMs": (user_ns + system_ns) / 10**6,
                "cpuBeforeWindowMs": (user + system) / 10**6,
                "rssBeforeBytes": rss, "peakRssBytes": self.peak[label],
            }
            if footprint is not None:
                processes[label].update({
                    "footprintBeforeBytes": footprint, "peakFootprintBytes": self.peak_footprint[label],
                    "rssAfterBytes": last[label][2], "footprintAfterBytes": last[label][4],
                })
        return {
            "source": SOURCE, "cpuResolutionMs": CPU_RESOLUTION_MS, "intervalMs": INTERVAL_MS,
            "samples": self.samples, "largestGapMs": self.gap_ns / 10**6,
            "largestSampleSpanMs": self.span_ns / 10**6,
            "combinedPeakRssBytes": self.peak_sum, **processes,
        }


def calibrate_cpu():
    # Verify these OS counters against a bounded CPU burn in this sampler process.
    # It runs once before capturing either benchmark-owned process.
    pid = os.getpid()
    reference_start = time.process_time_ns()
    start = read_process(pid)
    while time.process_time_ns() - reference_start < 80_000_000:
        pass
    end = read_process(pid)
    reference_cpu = time.process_time_ns() - reference_start
    observed_cpu = sum(end[:2]) - sum(start[:2])
    assert abs(observed_cpu - reference_cpu) <= max(reference_cpu * 0.05, CPU_RESOLUTION_MS * 2_000_000), "CPU counter timebase calibration failed"
    return observed_cpu / reference_cpu


def main():
    calibration = calibrate_cpu()
    current = None
    while True:
        timeout = INTERVAL_MS / 1000 if current is not None else None
        readable, _, _ = select.select([sys.stdin], [], [], timeout)
        if not readable:
            current.sample()
            continue
        line = sys.stdin.readline()
        if not line:
            return
        message = json.loads(line)
        if message["op"] == "start":
            assert current is None
            current = Capture({label: message["pids"][label] for label in LABELS})
            reply = {"started": True}
        else:
            assert message["op"] == "stop" and current is not None
            reply = {**current.finish(), "cpuCalibrationRatio": calibration}
            current = None
        print(json.dumps(reply), flush=True)


if __name__ == "__main__":
    main()
