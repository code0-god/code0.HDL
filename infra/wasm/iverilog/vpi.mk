sys_table.o: CPPFLAGS += -Dvlog_startup_routines=wasm_system_startup
v2005_math.o: CPPFLAGS += -Dvlog_startup_routines=wasm_v2005_startup
v2009_table.o: CPPFLAGS += -Dvlog_startup_routines=wasm_v2009_startup
va_math.o: CPPFLAGS += -Dvlog_startup_routines=wasm_va_math_startup

wasm-vpi.a: $(sort $(O) $(OPP) $(V2005) $(V2009) $(VA_MATH))
	emar rcs $@ $^
