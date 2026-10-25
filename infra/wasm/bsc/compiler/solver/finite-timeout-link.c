/* Even a hand-written declaration cannot link the deliberately unavailable API. */
extern int vc_query_with_timeout(void *, void *, int);
int main(void) {
    return vc_query_with_timeout((void *)0, (void *)0, 10);
}
