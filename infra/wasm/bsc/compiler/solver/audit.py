"""Audit real WASI solver objects, native preservation, and staged identities."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys

root = Path(sys.argv[1])
here = Path(__file__).resolve().parent
repo = here.parents[4]
raw = Path(os.environ["SOLVER_RAW"])
original = root / "solver-source/B-Lang-org-bsc-63665af"
port = root / "port/B-Lang-org-bsc-63665af"
install = root / "solver-install"
build = root / "solver-build"

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def select_guard(text, enabled):
    stack, output = [], []
    for line in text.splitlines():
        if line == "#ifndef BSC_STP_UNTIMED_ONLY":
            stack.append(not enabled)
        elif stack and line == "#else":
            stack[-1] = not stack[-1]
        elif stack and line == "#endif":
            stack.pop()
        elif all(stack):
            output.append(line)
    assert not stack
    return "\n".join(output)

manifest = json.loads((repo / "reports/bsv-browser-prototype-2026-10-25/solver-plan/source-manifest.json").read_text())
for entry in manifest["files"]:
    assert sha(original / entry["path"]) == entry["sha256"], entry["path"]
changed = []
for line in (here / "untimed-library.patch").read_text().splitlines():
    if line.startswith("--- a/"):
        changed.append(line[6:])
assert len(changed) == 6
# Replay the exact unified patch in memory, including every hunk count.
lines = (here / "untimed-library.patch").read_text().splitlines(keepends=True)
index = 0
while index < len(lines):
    assert lines[index].startswith("--- a/")
    name = lines[index][6:].rstrip("\n")
    index += 2
    source_lines = (original / name).read_text().splitlines(keepends=True)
    result, cursor = [], 0
    while index < len(lines) and lines[index].startswith("@@"):
        hunk = re.fullmatch(r"@@ -(\d+),(\d+) \+(\d+),(\d+) @@\n", lines[index])
        assert hunk, lines[index]
        index += 1
        start = int(hunk[1]) - 1
        result.extend(source_lines[cursor:start])
        cursor = start
        removed = added = 0
        while index < len(lines) and not lines[index].startswith(("@@", "--- a/")):
            line = lines[index]
            index += 1
            assert line[0] in " +-", line
            if line[0] != "+":
                assert source_lines[cursor] == line[1:], (name, cursor)
                cursor += 1
                removed += 1
            if line[0] != "-":
                result.append(line[1:])
                added += 1
        assert removed == int(hunk[2]) and added == int(hunk[4]), name
    result.extend(source_lines[cursor:])
    assert "".join(result) == (port / name).read_text(), name
native_checks = []
for name in changed:
    old = (original / name).read_text()
    new = (port / name).read_text()
    if name == "platform.mk":
        assert new == old.replace("Linux Darwin Freebsd))", "Linux Darwin Freebsd WASI))")
        continue
    native = select_guard(new, False).replace("{-# LANGUAGE CPP #-}\n", "") if name.endswith("STPFFI.hs") else select_guard(new, False)
    assert re.sub(r"\s+", "", old) == re.sub(r"\s+", "", native), name
    subset = select_guard(new, True)
    for forbidden in ("setitimer", "setHardTimeout", "vc_query_with_timeout", "queryWithTimeout"):
        assert forbidden not in subset, (name, forbidden)
    native_checks.append(name)
unchanged = []
for path in (original / "src/vendor/stp").rglob("*"):
    if path.is_file():
        relative = str(path.relative_to(original))
        if relative not in changed:
            assert sha(path) == sha(port / relative), relative
            unchanged.append(relative)

archive = (install / "stp/lib/libstp.a").read_bytes()
assert archive[:8] == b"!<arch>\n"
position, names, members = 8, b"", []
while position < len(archive):
    header = archive[position:position + 60]
    assert len(header) == 60 and header[58:60] == b"`\n"
    size = int(header[48:58])
    name = header[:16].decode().strip()
    content = archive[position + 60:position + 60 + size]
    position += 60 + size + size % 2
    if name == "//":
        names = content
        continue
    if name in ("/", "/SYM64/"):
        continue
    if name.startswith("/"):
        name = names[int(name[1:]):].split(b"/\n", 1)[0].decode()
    else:
        name = name.removesuffix("/")
    assert content[:8] == b"\0asm\1\0\0\0", name
    assert name not in ("main.o", "Main.o", "Main.or", "stp_stub.o")
    assert not name.endswith(".a")
    members.append({"name": name, "bytes": size, "sha256": hashlib.sha256(content).hexdigest()})
assert any(m["name"] == "Globals.o" for m in members)
assert any(m["name"] == "STP.o" for m in members)
symbols = (raw / "archive-symbols.stdout").read_text()
assert re.search(r"\bT BEEV::STP::TopLevelSTP\(", symbols)
assert re.search(r"\bT vc_query$", symbols, re.M)
assert not re.search(r"\b[UT] (main|__main_argc_argv|vc_query_with_timeout|setitimer)$", symbols, re.M)
assert "stp_stub" not in symbols
assert not re.search(r"\bU gz\w+", symbols)
assert (raw / "smoke-run.stdout").read_bytes() == b"SAT=0\nUNSAT=1\nSAT_AFTER_POP=0\n"
assert (raw / "smoke-run.stderr").read_bytes() == b""
assert (raw / "smoke-run.exit").read_text() == "0\n"
for name in ("smoke-compile", "smoke-link"):
    assert (raw / (name + ".exit")).read_text() == "0\n"
for name in ("STP", "STPFFI"):
    subset = (build / (name + ".untimed.hs")).read_text()
    assert "vc_query_with_timeout" not in subset and "queryWithTimeout" not in subset
assert "vc_query_with_timeout" not in (build / "header.untimed.h").read_text()
assert "vc_query_with_timeout" in (build / "header.native.h").read_text()
assert (raw / "finite-header.exit").read_text() != "0\n"
assert "vc_query_with_timeout" in (raw / "finite-header.stderr").read_text()
assert (raw / "finite-link.exit").read_text() != "0\n"
assert "undefined symbol: vc_query_with_timeout" in (raw / "finite-link.stderr").read_text()
paths = list(p for p in install.rglob("*") if p.is_file())
paths += [build / "real-stp-smoke.wasm", build / "real-stp-smoke.map",
          root / "solver-source/bsc-pinned.tar.gz", root / "solver-source/yices-pinned.tar.gz",
          build / "zlib-1.3.1.tar.gz", here / "untimed-library.patch", here / "real-stp-smoke.c"]
paths += [build / (component + "-21.1.8.src.tar.xz") for component in ("libcxxabi", "libunwind", "libcxx")]
paths += [build / "exception-smoke.wasm"]
sdk = root / "toolchain/prefix-910/wasi-sdk"
paths += [sdk / "share/wasi-sysroot/lib/wasm32-wasi" / name for name in (
    "libc++.a", "libc++abi.a", "libc.a", "libwasi-emulated-process-clocks.a",
    "libwasi-emulated-signal.a")]
hashes = [{"path": str(p), "bytes": p.stat().st_size, "sha256": sha(p)} for p in sorted(paths)]
(raw / "artifact-manifest.json").write_text(json.dumps(hashes, indent=2) + "\n")
(raw / "audit.json").write_text(json.dumps({
    "nativeTokenPreservation": native_checks,
    "unchangedUpstreamSTPFiles": len(unchanged),
    "members": members,
    "realTopLevelSTP": True, "noSTPStubOrCLI": True, "allObjectsWasm": True,
    "noTimerSymbol": True, "finiteAPIRejected": True,
    "zlibBinaryRequired": False,
    "smoke": {"stdout": "SAT=0\nUNSAT=1\nSAT_AFTER_POP=0\n", "exit": 0},
}, indent=2) + "\n")
print(f"PASS: {len(members)} real WASM objects; {len(unchanged)} upstream STP files unchanged; native tokens preserved; finite API rejected; exact SAT/UNSAT/pop smoke.")
