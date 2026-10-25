"""Build LLVM's real WASM C++ exception ABI and unwinder; never alter STP bodies."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(sys.argv[1])
here = Path(__file__).resolve().parent
build = root / "solver-build"
abi = build / "libcxxabi-21.1.8.src"
unwind = build / "libunwind-21.1.8.src"
cxx = build / "libcxx-21.1.8.src"
out = build / "runtime-objects"
install = root / "solver-install/runtime"
out.mkdir(exist_ok=True)
(install / "lib").mkdir(parents=True, exist_ok=True)
(install / "licenses").mkdir(exist_ok=True)
pins = {
    "libcxxabi": "709c9a63bde1e36a80d8675becc38073b85f0fa1b4111e34542b885c9e1239da",
    "libunwind": "03e8adc6c3bdde657dcaedc94886ea70d1f7d551d622fcd8a36a8300e5c36cbc",
    "libcxx": "6422a58a5c29b7f4fda224cfdc07842be8a208a61301bbba7a219116e3351809",
}
for component, digest in pins.items():
    assert hashlib.sha256((build / (component + "-21.1.8.src.tar.xz")).read_bytes()).hexdigest() == digest
    shutil.copy2(build / (component + "-21.1.8.src/LICENSE.TXT"),
                 install / "licenses" / (component + "-LICENSE.TXT"))

def run(label, *argv):
    subprocess.run([sys.executable, str(here / "command.py"), label, *map(str, argv)], check=True)

flags = ["-O2", "-std=c++23", "-fwasm-exceptions", "-mllvm", "-wasm-use-legacy-eh=false",
         "-D_LIBCXXABI_BUILDING_LIBRARY", "-D_LIBCPP_BUILDING_LIBRARY",
         "-D_LIBCXXABI_HAS_NO_THREADS", "-DNDEBUG",
         "-I" + str(abi / "include"), "-I" + str(unwind / "include"),
         "-I" + str(cxx / "src")]
sources = [
    "cxa_aux_runtime", "cxa_default_handlers", "cxa_demangle", "cxa_exception_storage",
    "cxa_guard", "cxa_handlers", "cxa_vector", "cxa_virtual",
    "stdlib_exception", "stdlib_stdexcept", "stdlib_typeinfo", "abort_message",
    "fallback_malloc", "private_typeinfo", "stdlib_new_delete",
    "cxa_exception", "cxa_personality",
]

def compile_one(name):
    run("abi-" + name, os.environ["CXX"], *flags, "-c",
        abi / "src" / (name + ".cpp"), "-o", out / (name + ".o"))

with ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(compile_one, sources))
run("unwind-wasm", os.environ["CC"], "-O2", "-std=c11", "-DNDEBUG",
    "-fwasm-exceptions", "-mllvm", "-wasm-use-legacy-eh=false",
    "-D_LIBUNWIND_HIDE_SYMBOLS", "-I" + str(unwind / "include"),
    "-c", unwind / "src/Unwind-wasm.c", "-o", out / "Unwind-wasm.o")
run("archive-cxxabi", os.environ["AR"], "rcs", install / "lib/libc++abi.a",
    *(out / (name + ".o") for name in sources))
run("archive-unwind", os.environ["AR"], "rcs", install / "lib/libunwind.a", out / "Unwind-wasm.o")
run("exception-smoke-link", os.environ["CXX"], "-fwasm-exceptions",
    "-mllvm", "-wasm-use-legacy-eh=false", here / "exception-smoke.cpp",
    "-L" + str(install / "lib"), "-lc++abi", "-lunwind",
    "-o", build / "exception-smoke.wasm")
run("exception-smoke-run", "wasmtime", "run", build / "exception-smoke.wasm")
raw = Path(os.environ["SOLVER_RAW"])
assert (raw / "exception-smoke-run.stdout").read_bytes() == b"CXX_EXCEPTION=37\n"
print("PASS: real LLVM C++ exception runtime throws and catches under WASI.")
