"""Audit completed build/gates and preserve the artifact's WASI import boundary."""
import hashlib
import json
from pathlib import Path
import shlex

ROOT = Path("/tmp/code0-bsv-prototype-0N0aX3")
REPO = Path("/Users/zerogod/Projects/code0.HDL")
RAW = REPO / "reports/bsv-browser-prototype-2026-10-25/compiler"
assert (RAW / "build-cwd/build.exit").read_text().strip() == "0"
assert (RAW / "gate-launch-03/gates.exit").read_text().strip() == "0"
checks = json.loads((RAW / "gates-03/checks.json").read_text())
assert len(checks) == 39 and all(check["pass"] for check in checks)
log = (RAW / "build-cwd/make.stderr").read_text()
link = shlex.split(log.split("*** Linker:\n", 1)[1].splitlines()[0])
assert not any("allow-undefined" in arg or "unresolved-symbol" in arg for arg in link)
assert str(ROOT / "solver-install/stp/lib/libstp.a") in link
assert "-Wl,--whole-archive" in link and "-Wl,--no-whole-archive" in link
(RAW / "link-command.json").write_text(json.dumps(link, indent=2) + "\n")
original = ROOT / "solver-source/B-Lang-org-bsc-63665af/src/comp"
port = ROOT / "port/B-Lang-org-bsc-63665af/src/comp"
changed = []
for path in original.rglob("*"):
    if path.is_file() and path.read_bytes() != (port / path.relative_to(original)).read_bytes():
        changed.append(str(path.relative_to(original)))
assert changed == [], changed
data = (ROOT / "bsc-build/bsc.wasm").read_bytes()
assert data[:8] == b"\0asm\x01\0\0\0"


def leb(offset):
    value = shift = 0
    while True:
        byte = data[offset]
        offset += 1
        value |= (byte & 127) << shift
        if byte < 128:
            return value, offset
        shift += 7


def string(offset):
    length, offset = leb(offset)
    return data[offset:offset + length].decode(), offset + length


offset = 8
imports = []
while offset < len(data):
    section = data[offset]
    length, offset = leb(offset + 1)
    end = offset + length
    if section == 2:
        count, offset = leb(offset)
        for _ in range(count):
            module, offset = string(offset)
            field, offset = string(offset)
            kind = data[offset]
            offset += 1
            assert kind == 0, (module, field, kind)
            type_index, offset = leb(offset)
            imports.append({"module": module, "name": field, "type": type_index})
    offset = end
assert imports and all(item["module"] == "wasi_snapshot_preview1" for item in imports)
(RAW / "wasm-imports.json").write_text(json.dumps(imports, indent=2) + "\n")
licenses = []
for directory in [ROOT / "solver-install/stp/licenses", ROOT / "solver-install/runtime",
                  ROOT / "solver-install/yices-inactive", ROOT / "native/rel/bsc-2026.07.1-macos-26/LICENSES"]:
    for path in directory.rglob("*"):
        if path.is_file() and ("LICENSE" in path.name.upper() or "COPYING" in path.name.upper()):
            content = path.read_bytes()
            licenses.append({"path": str(path), "bytes": len(content),
                             "sha256": hashlib.sha256(content).hexdigest()})
(RAW / "source-licenses.json").write_text(json.dumps(licenses, indent=2) + "\n")
summary = {"artifact": str(ROOT / "bsc-build/bsc.wasm"), "bytes": len(data),
           "sha256": hashlib.sha256(data).hexdigest(), "checks": len(checks),
           "original_compiler_files_changed": changed, "wasi_imports": len(imports),
           "licenses": len(licenses), "permissive_undefined_link": False}
(RAW / "audit.json").write_text(json.dumps(summary, indent=2) + "\n")
print(json.dumps(summary, indent=2))
