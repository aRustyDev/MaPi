"""Screen native verifier settings and capture a disposable Go heap profile."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import runpy
import socket
import subprocess
from tempfile import TemporaryDirectory
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.request import ProxyHandler, Request, build_opener


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
FIXTURE = "1f65ad4b72d16a84fdf4b51db54b3fdf2472e866"
UPSTREAM = "9d7085948039ffb8960160d4979f71527b5cf4d5"
TEMPLATE = "src/experiments/kratos-workers-poc/verifier.go.in"
PARAMS = "m=131072,t=1,p=36"
PROFILES = json.loads((HERE / "verifier-memory-profiles.json").read_text())
SAMPLER = runpy.run_path(str(HERE / "process-sampler.py"))


def emit(record, **data):
    print(json.dumps({"record": record, **data}), flush=True)


def execute(argv, **kwargs):
    return subprocess.check_output(argv, **kwargs)


def prepare(upstream, scratch, go):
    root = Path(scratch) / "source"
    root.mkdir()
    pin = execute(["git", "-C", upstream, "rev-parse", "v26.2.0^{commit}"], text=True).strip()
    assert pin == UPSTREAM, "unexpected upstream Kratos source"
    with subprocess.Popen(["git", "-C", upstream, "archive", UPSTREAM], stdout=subprocess.PIPE) as archive:
        subprocess.run(["tar", "-x", "-C", root], stdin=archive.stdout, check=True)
        assert archive.wait() == 0
    target = root / "cmd/mapi-verifier"
    target.mkdir()
    source = execute(["git", "show", f"{FIXTURE}:{TEMPLATE}"], cwd=ROOT, text=True)
    for anchor, insertion in (
        ("func main() {\n", "\tif len(os.Args) == 2 && os.Args[1] == \"--fixture\" { printSyntheticFixture(); return }\n"),
        ("\tmux := http.NewServeMux()\n", "\tregisterProfile(mux)\n"),
    ):
        assert source.count(anchor) == 1
        source = source.replace(anchor, anchor + insertion)
    (target / "main.go").write_text(source)
    (target / "profile.go").write_text((HERE / "verifier-profile.go.in").read_text())
    binary = Path(scratch) / "verifier-diagnostic"
    env = {**os.environ, "CGO_ENABLED": "0", "GOTOOLCHAIN": "local", "GOPROXY": "off", "GOSUMDB": "off"}
    env["GOCACHE"] = os.environ.get("MAPI_KRATOS_GO_CACHE", str(Path(scratch) / "go-cache"))
    assert execute([go, "version"], env=env, text=True).split()[2] == "go1.26.9", "use the pinned Go toolchain"
    subprocess.run([go, "-C", root, "build", "-mod=readonly", "-o", binary, "./cmd/mapi-verifier"], env=env, check=True)
    return binary


def request(base, path, data=None):
    req = Request(base + path, data=data, headers={"content-type": "application/json"} if data is not None else {})
    try:
        with build_opener(ProxyHandler({})).open(req, timeout=10) as response:
            return response.status, response.read()
    except HTTPError as rejection:
        return rejection.code, rejection.read()


@contextmanager
def launch(binary, profile):
    with socket.socket() as reservation:
        reservation.bind(("127.0.0.1", 0))
        port = reservation.getsockname()[1]
    address = f"127.0.0.1:{port}"
    env = {k: v for k, v in os.environ.items() if k not in {"GODEBUG", "GOGC", "GOMEMLIMIT", "GOMAXPROCS", "VERIFIER_TIMINGS"}}
    env.update(PROFILES[profile], VERIFIER_ADDRESS=address)
    base = f"http://{address}"
    with subprocess.Popen([binary], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as process:
        try:
            for _ in range(300):
                assert process.poll() is None, "verifier exited before becoming ready"
                try:
                    if request(base, "/health")[0] == 204:
                        break
                except URLError:
                    pass
                time.sleep(0.01)
            else:
                raise RuntimeError("local verifier did not become ready")
            yield process.pid, base
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait(timeout=3)


def encode(vector):
    return json.dumps(vector).encode()


def status(base, data, expected=204):
    started = time.perf_counter()
    observed, _ = request(base, "/compare", data)
    assert observed == expected, f"unexpected native comparator status {observed} (expected {expected})"
    return (time.perf_counter() - started) * 1000


def read_memory(pid):
    _, _, rss, _, footprint = SAMPLER["read_process"](pid)
    return {"rssBytes": rss, "footprintBytes": footprint}


def measure(pid, base, payload, count, concurrency):
    with ThreadPoolExecutor(max_workers=concurrency) as executor:
        capture = SAMPLER["Capture"]({"verifier": pid})
        stopped = threading.Event()

        def sample():
            while not stopped.wait(SAMPLER["INTERVAL_MS"] / 1000):
                capture.sample()

        with ThreadPoolExecutor(max_workers=1) as sampler:
            probe = sampler.submit(sample)
            try:
                elapsed = sorted(executor.map(lambda _: status(base, payload), range(count)))
            finally:
                stopped.set()
                probe.result()
        resources = capture.finish()
    return {"count": count, "concurrency": concurrency, "medianMs": (elapsed[count // 2 - 1] + elapsed[count // 2]) / 2,
            "p95Ms": elapsed[(95 * count + 99) // 100 - 1], "resources": resources}


def screen(binary, payload, bad):
    for repetition in range(2):
        order = list(PROFILES)
        if repetition:
            order.reverse()
        for profile in order:
            with launch(binary, profile) as (pid, base):
                cold = measure(pid, base, payload, 2, 1)
                for _ in range(6):
                    status(base, payload)
                serial = measure(pid, base, payload, 24, 1)
                queued = measure(pid, base, payload, 24, 4)
                status(base, bad, 401)
                emit("screen", profile=profile, repetition=repetition + 1, cold=cold, warm=[serial, queued], accepted=204, denied=401)


def diagnose(binary, profile, payload, scratch, go):
    with launch(binary, profile) as (pid, base):
        def snapshot(phase, route="/__memory", data=None):
            code, raw = request(base, route, data)
            assert code == 200, "diagnostic memory read failed"
            emit("memory", profile=profile, phase=phase, go=json.loads(raw), **read_memory(pid))

        snapshot("ready")
        for i in range(1, 25):
            status(base, payload)
            if i in (1, 2, 3, 6, 12, 24):
                snapshot(f"after-{i}")
        time.sleep(1)
        snapshot("idle-one-second")
        snapshot("forced-gc", "/__memory/gc", b"")
        snapshot("forced-release", "/__memory/release", b"")
        code, raw = request(base, "/__memory/heap")
        assert code == 200 and raw, "diagnostic heap capture failed"
        path = Path(scratch) / f"{profile}.pprof"
        path.write_bytes(raw)
        for kind in ("alloc_space", "inuse_space"):
            report = execute([go, "tool", "pprof", "-top", "-nodecount=7", f"-sample_index={kind}", "-unit=bytes", binary, path], text=True)
            # Preserve the profile summary, without process details or fixture values.
            lines = report.splitlines()
            summary = lines[next(i for i, line in enumerate(lines) if line.startswith("Showing nodes")):]
            emit("heap", profile=profile, sample=kind, top=summary)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("verifier", type=Path)
    parser.add_argument("upstream", type=Path)
    parser.add_argument("--go", type=Path, required=True)
    parser.add_argument("--diagnose", action="append", choices=PROFILES)
    args = parser.parse_args()
    calibration = SAMPLER["calibrate_cpu"]()
    with TemporaryDirectory(prefix="kratos-native-verifier-") as scratch:
        diagnostic = prepare(args.upstream.resolve(), scratch, args.go.resolve())
        fixture = json.loads(execute([diagnostic, "--fixture"], text=True))
        assert fixture["hash"].split("$")[1:4] == ["argon2id", "v=19", PARAMS]
        payload = encode(fixture)
        emit("setup", upstream=UPSTREAM, fixtureSource=FIXTURE, params=PARAMS,
             originalSha256=hashlib.sha256(args.verifier.read_bytes()).hexdigest(),
             diagnosticSha256=hashlib.sha256(diagnostic.read_bytes()).hexdigest(),
             profiles=PROFILES, cpuCalibrationRatio=calibration, sampleIntervalMs=SAMPLER["INTERVAL_MS"],
             sampler=SAMPLER["SOURCE"])
        if args.diagnose:
            for profile in args.diagnose:
                diagnose(diagnostic, profile, payload, scratch, args.go.resolve())
        else:
            screen(args.verifier.resolve(), payload, encode({**fixture, "password": "wrong-synthetic-password"}))


if __name__ == "__main__":
    main()
