# Included after the generated upstream Makefile.
$(O): | dep
wasm: $(O) tgt-vvp/wasm-target.a vpi/wasm-vpi.a
	$(CXX) $(WASM_FLAGS) -o /output/ivl.mjs $(O) tgt-vvp/wasm-target.a vpi/wasm-vpi.a
