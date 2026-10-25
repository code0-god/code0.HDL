# Source after the pinned toolchain env, then pass these as make assignments.
# This is the untimed STP subset, not a general timed STP implementation.
SOLVER_ROOT=${SOLVER_ROOT:-/tmp/code0-bsv-prototype-0N0aX3}
unset STP_STUB
export STP_HS="$SOLVER_ROOT/solver-install/stp/HaskellIfc"
export STP_INC_FLAGS="-I$SOLVER_ROOT/solver-install/stp/include -optP-DBSC_STP_UNTIMED_ONLY -optc-DBSC_STP_UNTIMED_ONLY"
export STP_LIB_FLAGS="-optl-fwasm-exceptions -optl-mllvm -optl-wasm-use-legacy-eh=false -optl-Wl,--whole-archive -optl$SOLVER_ROOT/solver-install/stp/lib/libstp.a -optl-Wl,--no-whole-archive -L$SOLVER_ROOT/solver-install/runtime/lib -lc++ -lc++abi -lunwind -lwasi-emulated-process-clocks -lwasi-emulated-signal"
export YICES_HS="$SOLVER_ROOT/solver-install/yices-inactive/HaskellIfc"
export YICES_INC_FLAGS="-I$SOLVER_ROOT/solver-install/yices-inactive/include"
export YICES_LIB_FLAGS="-optl$SOLVER_ROOT/solver-install/yices-inactive/lib/libyices.a"
