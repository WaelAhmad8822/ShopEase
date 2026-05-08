#!/usr/bin/env bash
# Wrapper script for running Playwright E2E tests in Nix/NixOS environments.
# Sets LD_LIBRARY_PATH so the pre-built Chromium binary can find system libs.
#
# Library discovery strategy (no recursive filesystem search needed):
#   1. Walk the current PATH; for each Nix store entry that looks like a
#      known library package, add its sibling /lib directory.
#   2. For packages not on PATH (mesa-libgbm, eudev, glib runtime) use
#      shell globbing on /nix/store — bash expands the glob without spawning
#      a subprocess, so it is much faster than `find`.
set -euo pipefail

NIX_LIBS=""
add_if_exists() {
  local d="$1"
  [ -d "$d" ] && NIX_LIBS="${NIX_LIBS:+$NIX_LIBS:}$d"
}

path_to_lib() { echo "${1%/bin}/lib"; }

# --- 1. Discover from PATH entries -------------------------------------------
IFS=: read -ra PATH_ENTRIES <<< "$PATH"
for entry in "${PATH_ENTRIES[@]}"; do
  case "$entry" in
    *dbus-*-lib/bin|*dbus-*-lib) add_if_exists "$(path_to_lib "$entry")" ;;
    *glib-*/bin)                  add_if_exists "$(path_to_lib "$entry")" ;;
    *mesa-[0-9]*/bin)             add_if_exists "$(path_to_lib "$entry")" ;;
    *eudev-*/bin)                 add_if_exists "$(path_to_lib "$entry")" ;;
    *nss-*/bin)                   add_if_exists "$(path_to_lib "$entry")" ;;
    *nspr-*/bin)                  add_if_exists "$(path_to_lib "$entry")" ;;
    *libdrm-*/bin)                add_if_exists "$(path_to_lib "$entry")" ;;
    *libxkbcommon-*/bin)          add_if_exists "$(path_to_lib "$entry")" ;;
    *alsa-lib-*/bin)              add_if_exists "$(path_to_lib "$entry")" ;;
    *pango-*/bin)                 add_if_exists "$(path_to_lib "$entry")" ;;
    *cairo-*/bin)                 add_if_exists "$(path_to_lib "$entry")" ;;
    *gdk-pixbuf-*/bin)            add_if_exists "$(path_to_lib "$entry")" ;;
    *cups-*/bin)                  add_if_exists "$(path_to_lib "$entry")" ;;
    *atk-*/bin)                   add_if_exists "$(path_to_lib "$entry")" ;;
    *libX11-*/bin|*libxcb-*/bin)  add_if_exists "$(path_to_lib "$entry")" ;;
  esac
done

# --- 2. Packages not on PATH: use shell glob on /nix/store -------------------
# Shell globbing is handled by bash itself (no subprocess), so this is fast
# even though /nix/store can be large. The `[ -d "$d" ]` check inside
# add_if_exists handles the case where the glob produces no matches.
for d in /nix/store/*-mesa-libgbm-[0-9]*/lib; do add_if_exists "$d"; done
for d in /nix/store/*-eudev-[0-9]*/lib;        do add_if_exists "$d"; done
# glib runtime (distinct from glib-dev which IS on PATH via *glib-*/bin above)
for d in /nix/store/*-glib-[0-9]*/lib; do add_if_exists "$d"; done

export LD_LIBRARY_PATH="${NIX_LIBS}${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"

exec npx playwright test "$@"
