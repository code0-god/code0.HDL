#!/usr/bin/env bash

EXECUTOR_SINGLE_HOST_ACK=I_ACCEPT_SHARED_KERNEL_AND_DOCKER_DAEMON
EXECUTOR_PISTON_IMAGE=ghcr.io/engineer-man/piston@sha256:2f66b7456189c4d713aa986d98eccd0b6ee16d26c7ec5f21b30e942756fd127a

executor_topology_error() {
    printf '%s\n' "$*" >&2
    return 1
}

remote_executor_origin() {
    node - "$1" <<'NODE'
const [value] = process.argv.slice(2)

try {
  const url = new URL(value)
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "")
  const localName = hostname === "localhost" || hostname === "localhost." ||
    hostname === "local" || hostname === "localdomain" ||
    hostname === "host.docker.internal" || hostname === "gateway.docker.internal" ||
    hostname.endsWith(".localhost") || hostname.endsWith(".localhost.") ||
    hostname.endsWith(".local") || hostname.endsWith(".local.") ||
    hostname.endsWith(".localdomain") || hostname.endsWith(".localdomain.")
  const localIp = hostname === "0.0.0.0" || hostname === "::" ||
    hostname === "::1" || hostname.startsWith("127.") ||
    hostname.startsWith("169.254.") || hostname.startsWith("::ffff:")
  const remoteName = hostname.includes(".") || hostname.includes(":")

  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash || value.includes("?") ||
      value.includes("#") || value !== value.trim() || !remoteName || localName || localIp) {
    process.exit(1)
  }

  process.stdout.write(url.origin)
} catch {
  process.exit(1)
}
NODE
}

single_host_executor_state() {
    local container=$1 expected_port=$2 inspection container_id running image published_port data_dir extra

    inspection=$(docker inspect --format '{{.Id}}|{{.State.Running}}|{{.Config.Image}}|{{if eq (len .NetworkSettings.Ports) 1}}{{with index .NetworkSettings.Ports "2000/tcp"}}{{range .}}{{printf "%s:%s" .HostIp .HostPort}}{{end}}{{end}}{{end}}|{{range .Mounts}}{{if eq .Destination "/piston"}}{{.Source}}{{end}}{{end}}' "$container") \
        || { executor_topology_error "single-host production requires running container $container"; return 1; }

    IFS='|' read -r container_id running image published_port data_dir extra <<<"$inspection"
    [ -n "$container_id" ] \
        || { executor_topology_error "single-host production could not read the identity for $container"; return 1; }
    [ "$running" = true ] \
        || { executor_topology_error "single-host production requires $container to be running"; return 1; }
    [ "$image" = "$EXECUTOR_PISTON_IMAGE" ] \
        || { executor_topology_error "single-host production requires $container to use the pinned Piston image $EXECUTOR_PISTON_IMAGE"; return 1; }
    [ -z "$extra" ] \
        || { executor_topology_error "single-host production received invalid inspection data for $container"; return 1; }
    [ "$published_port" = "$expected_port" ] \
        || { executor_topology_error "single-host production requires $container to publish $expected_port on loopback only"; return 1; }
    [ -n "$data_dir" ] \
        || { executor_topology_error "single-host production requires $container to mount a non-empty data directory at /piston"; return 1; }

    printf '%s|%s\n' "$container_id" "$data_dir"
}

validate_executor_topology() {
    local public_origin grading_origin public_state grading_state public_id public_data grading_id grading_data

    [ -z "${PISTON_ALLOW_INSECURE_LOCAL:-}" ] \
        || { executor_topology_error "PISTON_ALLOW_INSECURE_LOCAL is not permitted in production"; return 1; }

    if [ "${PISTON_ALLOW_SINGLE_HOST_PRODUCTION:-}" = '' ] \
        && [ "${PISTON_PUBLIC_URL:-}" = http://127.0.0.1:2001 ] \
        && [ "${PISTON_GRADING_URL:-}" = http://127.0.0.1:2002 ]; then
        executor_topology_error "single-host production requires PISTON_ALLOW_SINGLE_HOST_PRODUCTION=$EXECUTOR_SINGLE_HOST_ACK"
        return 1
    fi

    case "${PISTON_ALLOW_SINGLE_HOST_PRODUCTION:-}" in
        '')
            public_origin=$(remote_executor_origin "${PISTON_PUBLIC_URL:-}") \
                || { executor_topology_error "PISTON_PUBLIC_URL must be a remote HTTP(S) origin without credentials, path, query, fragment, or local address"; return 1; }
            grading_origin=$(remote_executor_origin "${PISTON_GRADING_URL:-}") \
                || { executor_topology_error "PISTON_GRADING_URL must be a remote HTTP(S) origin without credentials, path, query, fragment, or local address"; return 1; }
            [ "$public_origin" != "$grading_origin" ] \
                || { executor_topology_error "PISTON_PUBLIC_URL and PISTON_GRADING_URL must be distinct remote origins"; return 1; }
            ;;
        "$EXECUTOR_SINGLE_HOST_ACK")
            [ "${PISTON_PUBLIC_URL:-}" = http://127.0.0.1:2001 ] \
                || { executor_topology_error "single-host production requires PISTON_PUBLIC_URL=http://127.0.0.1:2001"; return 1; }
            [ "${PISTON_GRADING_URL:-}" = http://127.0.0.1:2002 ] \
                || { executor_topology_error "single-host production requires PISTON_GRADING_URL=http://127.0.0.1:2002"; return 1; }

            public_state=$(single_host_executor_state code0-hdl-piston-public 127.0.0.1:2001) || return 1
            grading_state=$(single_host_executor_state code0-hdl-piston-grading 127.0.0.1:2002) || return 1
            IFS='|' read -r public_id public_data <<<"$public_state"
            IFS='|' read -r grading_id grading_data <<<"$grading_state"

            [ "$public_id" != "$grading_id" ] \
                || { executor_topology_error "single-host production requires distinct containers for public and grading execution"; return 1; }
            [ "$public_data" != "$grading_data" ] \
                || { executor_topology_error "single-host production requires distinct data directories for public and grading execution"; return 1; }

            public_origin=http://127.0.0.1:2001
            grading_origin=http://127.0.0.1:2002
            ;;
        *)
            executor_topology_error "PISTON_ALLOW_SINGLE_HOST_PRODUCTION must be exactly $EXECUTOR_SINGLE_HOST_ACK"
            return 1
            ;;
    esac

    printf '%s\n%s\n' "$public_origin" "$grading_origin"
}
