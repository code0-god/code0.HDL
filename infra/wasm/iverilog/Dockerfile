FROM emscripten/emsdk@sha256:90b757eb11fa9a0e3ce4d2d9f76d932a56018e4accc37b5a28b2783751e60eb7
COPY ubuntu.sources.list /etc/apt/sources.list
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    autoconf=2.71-2 bison=2:3.8.2+dfsg-1build1 flex=2.6.4-8build2 gperf=3.1-1build1
