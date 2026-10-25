"""Replay real compiler gates; all subprocess streams and exits are retained."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path("/tmp/code0-bsv-prototype-0N0aX3")
REPO = Path("/Users/zerogod/Projects/code0.HDL")
RECIPE = REPO / "infra/wasm/bsc/compiler/bsc"
RAW = Path(os.environ["BSC_RAW"])
RAW.mkdir(parents=True, exist_ok=True)
WORK = ROOT / "bsc-build" / RAW.name
WORK.mkdir(parents=True, exist_ok=True)
REL = ROOT / "native/rel/bsc-2026.07.1-macos-26"
LIB = REL / "lib"
PORT = ROOT / "port/B-Lang-org-bsc-63665af"
WASM = ROOT / "bsc-build/bsc.wasm"
WASMTIME = ROOT / "toolchain/prefix-910/wasmtime/bin/wasmtime"
checks = []


def run(name, argv, cwd, env=None):
    stem = RAW / name
    assert not stem.with_suffix(".command.json").exists(), stem
    environment = dict(os.environ)
    if env:
        environment.update(env)
    argv = list(map(str, argv))
    stem.with_suffix(".command.json").write_text(json.dumps({
        "argv": argv, "cwd": str(cwd), "env": environment,
    }, indent=2) + "\n")
    with stem.with_suffix(".stdout").open("wb") as out, stem.with_suffix(".stderr").open("wb") as err:
        try:
            result = subprocess.run(argv, cwd=cwd, env=environment, stdout=out, stderr=err)
            code = result.returncode
        except OSError as exc:
            err.write((str(exc) + "\n").encode())
            code = 127
    stem.with_suffix(".exit").write_text(str(code) + "\n")
    stdout = stem.with_suffix(".stdout").read_text()
    stderr = stem.with_suffix(".stderr").read_text()
    print(f"{name}: exit {code}", flush=True)
    return code, stdout, stderr


def check(name, condition):
    checks.append({"check": name, "pass": bool(condition)})
    (RAW / "checks.json").write_text(json.dumps(checks, indent=2) + "\n")
    assert condition, name


def wasm_command(directory, flags):
    # The host cwd is this owned job directory. "." must also be preopened as
    # ".", because upstream -u resolves dependencies relative to its source.
    return [WASMTIME, "run", "--dir", f"{directory}::.", "--dir", f"{directory}::/work",
            "--dir", f"{LIB}::/bsc-lib", "--env", "BLUESPECDIR=/bsc-lib",
            "--env", "BSC_WASI_CWD=/work", WASM, *flags]


def stage(name, sources):
    directory = WORK / name
    directory.mkdir()
    for source in sources:
        shutil.copyfile(source, directory / source.name)
    return directory


expect = json.loads((REPO / "infra/wasm/bsc/fixtures/expectations.json").read_text())
preset_result = run("preset-export", ["bun", RECIPE / "export-preset.ts"], REPO)
check("canonical preset export", preset_result[0] == 0)
preset = json.loads(preset_result[1])
cases = []
for name in ("cycle-boundary", "overlap-scheduling"):
    item = expect["cases"][name]
    directory = stage(name, [REPO / item["source"] / file for file in item["files"]])
    flags = ["-sat-stp", "-verilog", "-show-schedule", "-g", item["top"], item["files"][0]]
    cases.append((name, directory, item["top"], flags))
directory = WORK / "vcd-preset"
directory.mkdir()
for file in preset:
    (directory / file["name"]).write_text(file["content"])
cases.append(("vcd-preset", directory, "mkTb",
              ["-sat-stp", "-verilog", "-show-schedule", "-u", "-g", "mkTb", "Tb.bsv"]))
for test in ("BoolTest", "AddTest"):
    source = PORT / "testsuite/bsc.scheduler/sat" / (test + ".bsv")
    directory = stage(test, [source])
    cases.append((test, directory, "sys" + test,
                  ["-sat-stp", "-verilog", "-show-schedule", "-u", "-g", "sys" + test, source.name]))

for name, directory, top, flags in cases:
    code, out, err = run(name + "-wasm", wasm_command(directory, flags), directory)
    check(name + " compile", code == 0 and (directory / (top + ".v")).is_file())
    schedule = (directory / (top + ".sched")).read_text()
    (RAW / (name + ".sched")).write_text(schedule)
    if name == "overlap-scheduling":
        item = expect["cases"][name]
        check("overlap diagnostics", re.search(item["compileStderrRegex"], err))
        check("overlap schedule", re.search(item["schedRegex"], schedule))
        order = schedule.split("Logical execution order:", 1)[1].split("\n\n", 1)[0]
        check("overlap order", re.sub(r"\s+", " ", order).strip() ==
              "updateLeft, updateRight, chooseOne, chooseTwo, advance, report")
    if name in ("BoolTest", "AddTest"):
        upstream = (PORT / "testsuite/bsc.scheduler/sat" /
                    (name + "_sat-stp.bsv.bsc-sched-out.expected")).read_text()
        expected_schedule = upstream.split("=== Generated schedule for ", 1)[1]
        expected_schedule = "=== Generated schedule for " + expected_schedule.split("\n================================", 1)[0]
        actual_schedule = schedule.split("\n================================", 1)[0]
        check(name + " upstream schedule", actual_schedule.strip() == expected_schedule.strip())
        check(name + " real solver warnings", "(G0010)" in err and "(G0021)" in err)
    native = stage(name + "-native", list(directory.glob("*.bsv")))
    ncode, _, nerr = run(name + "-native", [REL / "bin/bsc", *flags], native)
    check(name + " native oracle", ncode == 0)
    check(name + " native schedule equality", schedule == (native / (top + ".sched")).read_text())
    check(name + " native diagnostics equality", err == nerr)
    if name in expect["cases"]:
        compile_result = run(name + "-iverilog", ["/opt/homebrew/bin/iverilog", "-o", "sim.out",
            "-Wall", "-y", ".", "-I", ".", "-y", LIB / "Verilog", "-I", LIB / "Verilog",
            "-DTOP=" + top, LIB / "Verilog/main.v"], directory)
        check(name + " emitted Verilog simulation compile", compile_result[0] == 0)
        sim = run(name + "-vvp", ["/opt/homebrew/bin/vvp", "sim.out"], directory)
        item = expect["cases"][name]
        check(name + " emitted Verilog simulation output", sim[0] == 0 and
              (sim[1] == item["stdout"] if "stdout" in item else re.search(item["stdoutRegex"], sim[1])))
        if name == "vcd-preset":
            check("VCD artifact", (directory / "dump.vcd").stat().st_size > 0)

bad = stage("malformed", [REPO / "infra/wasm/bsc/fixtures/malformed/Bad.bsv"])
code, out, err = run("malformed-wasm", wasm_command(bad, ["-sat-stp", "-verilog", "-g", "mkTop", "Bad.bsv"]), bad)
item = expect["cases"]["malformed"]
check("malformed exact P0005", code == item["exit"] and out == item["stdout"] and err == item["stderr"])
check("malformed no generated top", not (bad / "mkTop.v").exists())
for name, solver in (("yices", ["-sat-yices"]), ("default", [])):
    directory = stage(name + "-negative", [PORT / "testsuite/bsc.scheduler/sat/BoolTest.bsv"])
    code, out, err = run(name + "-negative", wasm_command(directory, [*solver, "-verilog", "-u", "-g", "sysBoolTest", "BoolTest.bsv"]), directory)
    check(name + " inactive S0081", code != 0 and "(S0081)" in err and not (directory / "sysBoolTest.v").exists())
manifest = []
for file in [WASM, ROOT / "solver-install/stp/lib/libstp.a", *RECIPE.glob("*"),
             PORT / "COPYING", *LIB.parent.glob("LICENSES/*"),
             *WORK.glob("*/*.bsv"), *WORK.glob("*/*.v"), *WORK.glob("*/*.sched")]:
    if file.is_file():
        data = file.read_bytes()
        manifest.append({"path": str(file), "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
(RAW / "artifact-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
print(f"ALL {len(checks)} CHECKS PASSED", flush=True)
