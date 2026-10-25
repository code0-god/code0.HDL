#include <cstdio>
int main() {
    try {
        throw 37;
    } catch (int value) {
        if (value != 37) return 1;
        std::puts("CXX_EXCEPTION=37");
        return 0;
    }
}
