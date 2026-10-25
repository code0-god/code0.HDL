"""Assemble the real static closure and stage its exact headers and FFI."""
import os
from pathlib import Path
import shutil
import subprocess
import sys

root = Path(sys.argv[1])
here = Path(__file__).resolve().parent
port = root / "port/B-Lang-org-bsc-63665af"
stp = port / "src/vendor/stp"
build = root / "solver-build"
install = root / "solver-install"

def run(label, *argv, **env):
    subprocess.run([sys.executable, str(here / "command.py"), label, *map(str, argv)],
                   env=dict(os.environ, **env), check=True)

for name in ("stp/lib", "stp/include", "stp/HaskellIfc", "stp/licenses",
             "yices-inactive/lib", "yices-inactive/include", "yices-inactive/HaskellIfc",
             "yices-inactive/licenses"):
    (install / name).mkdir(parents=True, exist_ok=True)
archives = [
    "extlib-constbv/libconstantbv.a", "extlib-abc/libabc.a", "to-sat/libtosat.a",
    "STPManager/libstpmgr.a", "simplifier/libsimplifier.a",
    "absrefine_counterexample/libabstractionrefinement.a", "AST/libast.a",
    "printer/libprinter.a", "sat/libminisat.a", "cpp_interface/libcppinterface.a",
    "parser/libparser.a",
]
mri = build / "stp.mri"
mri.write_text("CREATE " + str(install / "stp/lib/libstp.a") + "\n" +
               "".join("ADDMOD " + str(stp / "src" / obj) + "\n"
                       for obj in ("c_interface/c_interface.o", "main/Globals.o")) +
               "".join("ADDLIB " + str(stp / "src" / archive) + "\n" for archive in archives) +
               "SAVE\nEND\n")
run("merge-real-stp", os.environ["AR"], "-M", SOLVER_STDIN=str(mri))
run("index-real-stp", os.environ["RANLIB"], install / "stp/lib/libstp.a")
for header in (stp / "src/c_interface").glob("*.h"):
    shutil.copy2(header, install / "stp/include" / header.name)
shutil.copy2(stp / "src/c_interface/c_interface.h", install / "stp/include/stp_c_interface.h")
shutil.copytree(stp / "HaskellIfc", install / "stp/HaskellIfc", dirs_exist_ok=True)
shutil.copytree(stp / "src/LICENSE", install / "stp/licenses", dirs_exist_ok=True)
shutil.copy2(stp / "src/sat/LICENSE", install / "stp/licenses/LICENSE_MINISAT")
yices_headers = root / "solver-source/SRI-CSL-yices2-f705557/src/include"
for header in yices_headers.glob("*.h"):
    shutil.copy2(header, install / "yices-inactive/include" / header.name)
shutil.copytree(port / "src/vendor/yices/v2.6/HaskellIfc",
                install / "yices-inactive/HaskellIfc", dirs_exist_ok=True)
shutil.copy2(root / "solver-source/SRI-CSL-yices2-f705557/LICENSE.txt",
             install / "yices-inactive/licenses/LICENSE_YICES.txt")
run("inactive-yices-compile", os.environ["CC"], "-O2",
    "-I" + str(install / "yices-inactive/include"), "-c",
    port / "src/vendor/yices/v2.6/stub/yices.c", "-o", build / "yices-inactive.o")
run("inactive-yices-archive", os.environ["AR"], "rcs",
    install / "yices-inactive/lib/libyices.a", build / "yices-inactive.o")
print("Installed real STP and separately labeled inactive upstream Yices linkage.")
