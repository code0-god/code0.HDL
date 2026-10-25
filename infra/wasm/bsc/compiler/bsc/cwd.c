#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

/* WASI starts at "/", but BSC's encoded relative paths need a named cwd. */
__attribute__((constructor))
static void bsc_wasi_cwd(void)
{
    const char *directory = getenv("BSC_WASI_CWD");
    if (directory != NULL && chdir(directory) != 0) {
        perror("BSC_WASI_CWD");
        exit(EXIT_FAILURE);
    }
}
