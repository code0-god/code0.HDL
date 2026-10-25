$(O): | dep
wasm: $(O) ../vpi/wasm-vpi.a
	$(CXX) $(WASM_FLAGS) -o /output/vvp.mjs $(O) ../vpi/wasm-vpi.a
