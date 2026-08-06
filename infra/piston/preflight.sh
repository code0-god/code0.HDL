#!/usr/bin/env bash
#
# What a bootstrap needs before it starts, and what to say when it is missing.
#
# Sourced, not run:
#
#   . "$HERE/preflight.sh"
#   require docker docker-compose docker-daemon curl python3
#   preflight_report            # prints every miss at once, then exits 1
#
# Every check runs before the report, so a machine missing three things is told
# about three things. Discovering them one re-run at a time is what this file
# exists to stop: the failure that prompted it left Piston running and the site
# never started, because the missing tool was only reached several minutes in.

_MISSING=()

# apt / dnf / pacman / brew — enough to name the command that installs a thing.
_package_manager() {
    case "$(uname -s)" in
        Darwin) command -v brew >/dev/null 2>&1 && echo brew || echo macos ;;
        *)
            for pm in apt-get dnf pacman zypper; do
                command -v "$pm" >/dev/null 2>&1 && { echo "$pm"; return; }
            done
            echo unknown
            ;;
    esac
}

_hint() {
    local tool=$1 pm
    pm=$(_package_manager)

    case "$tool:$pm" in
        docker:brew)   echo "brew install --cask docker   # then open Docker Desktop once" ;;
        docker:macos)  echo "https://docs.docker.com/desktop/install/mac-install/" ;;
        docker:*)      echo "https://docs.docker.com/engine/install/   # the distro packages are often too old" ;;

        # Compose v2 is a docker plugin, not the old docker-compose script.
        # Installing "docker-compose" on Debian gets v1, whose CLI does not
        # accept `docker compose up -d` at all.
        docker-compose:brew|docker-compose:macos)
                       echo "ships with Docker Desktop — update Docker Desktop" ;;
        docker-compose:apt-get)
                       echo "sudo apt-get install docker-compose-v2   # or docker-compose-plugin" ;;
        docker-compose:dnf)
                       echo "sudo dnf install docker-compose-plugin" ;;
        docker-compose:pacman)
                       echo "sudo pacman -S docker-compose" ;;
        docker-compose:zypper)
                       echo "sudo zypper install docker-compose" ;;
        docker-compose:*)
                       echo "https://docs.docker.com/compose/install/linux/" ;;

        docker-daemon:brew|docker-daemon:macos)
                       echo "open -a Docker   # the daemon is not answering" ;;
        docker-daemon:*)
                       echo "sudo systemctl start docker   # the daemon is not answering" ;;

        node:brew)     echo "brew install node" ;;
        node:apt-get)  echo "https://github.com/nodesource/distributions   # distro node is usually too old" ;;
        node:dnf)      echo "sudo dnf install nodejs" ;;
        node:pacman)   echo "sudo pacman -S nodejs npm" ;;
        node:*)        echo "https://nodejs.org/en/download" ;;
        npm:*)         echo "ships with node — install node" ;;

        curl:brew)     echo "brew install curl" ;;
        curl:apt-get)  echo "sudo apt-get install curl" ;;
        curl:dnf)      echo "sudo dnf install curl" ;;
        curl:pacman)   echo "sudo pacman -S curl" ;;
        curl:*)        echo "install curl from your package manager" ;;

        python3:brew)  echo "brew install python3" ;;
        python3:apt-get) echo "sudo apt-get install python3" ;;
        python3:dnf)   echo "sudo dnf install python3" ;;
        python3:pacman) echo "sudo pacman -S python" ;;
        python3:*)     echo "install python3 from your package manager" ;;

        # sbt itself is downloaded by stage-chisel-jars.sh; the JDK under it is
        # not, because a JDK is not a thing to unpack into a project cache.
        java:brew)     echo "brew install openjdk@17 && sudo ln -sfn \$(brew --prefix)/opt/openjdk@17/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-17.jdk" ;;
        java:apt-get)  echo "sudo apt-get install openjdk-17-jdk" ;;
        java:dnf)      echo "sudo dnf install java-17-openjdk-devel" ;;
        java:pacman)   echo "sudo pacman -S jdk17-openjdk" ;;
        java:*)        echo "install a JDK 17 or newer" ;;

        tar:*)         echo "install tar from your package manager" ;;
        *)             echo "install $tool" ;;
    esac
}

_label() {
    case $1 in
        docker-compose) echo "docker compose (v2 plugin)" ;;
        docker-daemon)  echo "a running docker daemon" ;;
        java)           echo "java (JDK 17+, for the Chisel jar staging)" ;;
        *)              echo "$1" ;;
    esac
}

# require <tool>...  — records misses, never exits. Call preflight_report after.
require() {
    local tool
    for tool in "$@"; do
        case $tool in
            docker-compose)
                docker compose version >/dev/null 2>&1 || _MISSING+=("$tool") ;;
            docker-daemon)
                docker info >/dev/null 2>&1 || _MISSING+=("$tool") ;;
            *)
                command -v "$tool" >/dev/null 2>&1 || _MISSING+=("$tool") ;;
        esac
    done
}

# Exits 1 with every miss and how to fix it, or returns 0 having printed nothing.
preflight_report() {
    [ ${#_MISSING[@]} -eq 0 ] && return 0

    {
        printf '\n!! this machine is missing %d of the things bootstrap needs:\n\n' "${#_MISSING[@]}"
        local tool
        for tool in "${_MISSING[@]}"; do
            printf '  %s\n      %s\n' "$(_label "$tool")" "$(_hint "$tool")"
        done
        printf '\nNothing was started. Install the above and re-run.\n'
    } >&2

    exit 1
}
