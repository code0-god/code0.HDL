/* This consumer must fail to compile against the untimed subset header. */
#include "stp_c_interface.h"
int main(void) {
    return vc_query_with_timeout((VC)0, (Expr)0, 10);
}
