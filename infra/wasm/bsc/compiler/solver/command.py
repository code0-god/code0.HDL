"""Run one command with lossless argv, environment, streams, and exit evidence."""
import json
import os
from pathlib import Path
import subprocess
import sys
import uuid

raw = Path(os.environ["SOLVER_RAW"])
raw.mkdir(parents=True, exist_ok=True)
label, *argv = sys.argv[1:]
automatic = label == "@"
if automatic:
    label = Path(argv[0]).name + "-" + uuid.uuid4().hex
stem = raw / label
if stem.with_suffix(".command.json").exists():
    raise SystemExit(f"Evidence already exists: {stem}")
stem.with_suffix(".command.json").write_text(json.dumps({
    "argv": argv, "cwd": os.getcwd(), "env": dict(os.environ),
}, indent=2) + "\n")
with stem.with_suffix(".stdout").open("wb") as out, stem.with_suffix(".stderr").open("wb") as err:
    try:
        input_path = os.environ.get("SOLVER_STDIN")
        if input_path:
            with open(input_path, "rb") as source:
                result = subprocess.run(argv, stdin=source, stdout=out, stderr=err)
        else:
            result = subprocess.run(argv, stdout=out, stderr=err)
        code = result.returncode
    except OSError as exc:
        err.write((str(exc) + "\n").encode())
        code = 127
stem.with_suffix(".exit").write_text(str(code) + "\n")
if automatic:
    sys.stdout.buffer.write(stem.with_suffix(".stdout").read_bytes())
    sys.stderr.buffer.write(stem.with_suffix(".stderr").read_bytes())
else:
    print(f"{label}: exit {code}", flush=True)
sys.exit(code if code >= 0 else 128 - code)
