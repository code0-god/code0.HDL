/* Planned real-library smoke. Syntax-checked here; not linked or executed. */
#include <stdio.h>
#include "c_interface.h"

static int expect(VC vc, Expr query, int expected, const char *name) {
    int actual = vc_query(vc, query);
    printf("%s=%d\n", name, actual);
    return actual == expected;
}

int main(void) {
    VC vc = vc_createValidityChecker();
    if (vc == NULL) {
        fputs("STP unavailable: null context (stub or initialization failure)\n", stderr);
        return 1;
    }
    make_division_total(vc);
    Type boolean = vc_boolType(vc);
    Expr a = vc_varExpr(vc, "a", boolean);
    Expr b = vc_varExpr(vc, "b", boolean);
    Expr na = vc_notExpr(vc, a);
    Expr nb = vc_notExpr(vc, b);
    Expr no = vc_falseExpr(vc);

    vc_assertFormula(vc, vc_orExpr(vc, a, b));
    vc_assertFormula(vc, vc_orExpr(vc, na, b));
    vc_assertFormula(vc, vc_orExpr(vc, a, nb));
    if (!expect(vc, no, 0, "SAT")) return 2;

    vc_push(vc);
    vc_assertFormula(vc, vc_orExpr(vc, na, nb));
    if (!expect(vc, no, 1, "UNSAT")) return 3;
    vc_pop(vc);
    if (!expect(vc, no, 0, "SAT_AFTER_POP")) return 4;
    vc_Destroy(vc);
    return 0;
}
