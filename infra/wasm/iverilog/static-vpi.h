/* SPDX-License-Identifier: GPL-2.0-or-later
 * Browser port: use the same upstream registration tables at elaboration and
 * simulation, without dlopen or an external VPI search path.
 */
#ifndef IVL_WASM_STATIC_VPI_H
#define IVL_WASM_STATIC_VPI_H
#include <cstring>
extern "C" {
extern void (*wasm_system_startup[])(void);
extern void (*wasm_v2005_startup[])(void);
extern void (*wasm_v2009_startup[])(void);
extern void (*wasm_va_math_startup[])(void);
}
typedef void (*wasm_startup_function)(void);
static wasm_startup_function* wasm_vpi_table(const char* name)
{
    if (!strcmp(name, "system")) return wasm_system_startup;
    if (!strcmp(name, "v2005_math")) return wasm_v2005_startup;
    if (!strcmp(name, "v2009")) return wasm_v2009_startup;
    if (!strcmp(name, "va_math")) return wasm_va_math_startup;
    return 0;
}
#endif
