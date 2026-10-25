wasm: $(VVP_OBJ) ../vpi/wasm-vpi.a
	$(CXX) $(WASM_FLAGS) -o /output/vvp.mjs $(VVP_OBJ) ../vpi/wasm-vpi.a
