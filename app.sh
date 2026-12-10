#!/bin/sh
# The Taskdesk desktop app in one line, on macOS or Linux (the download page shows it):
#
#   curl -fsSL https://taskdesk.dev/app.sh | sh
#   curl -fsSL https://taskdesk.dev/app.sh | TASKDESK_CHANNEL=beta sh
#
# macOS: Taskdesk-arm64.dmg or Taskdesk-x64.dmg into /Applications, then opens it. Linux: the .deb with apt or the .rpm with dnf (both ask for
# your password through sudo), else the AppImage into ~/Applications (it updates itself). Stable files come from the
# release `desktop`; beta from the build the pointer release `desktop-beta` names. Safe to run again: it updates.
# The server install is another script: https://taskdesk.dev/install.sh
set -eu

repo=https://github.com/taskdeskdev/taskdesk/releases
channel=${TASKDESK_CHANNEL:-${TASKDESK_UPDATE_CHANNEL:-stable}}
say() { printf 'taskdesk: %s\n' "$*" >&2; }
die() { say "$*"; exit 1; }
command -v curl >/dev/null 2>&1 || die "needs curl"

case $channel in
  stable) tag=desktop ;;
  beta)
    tag=$(curl -fsSL https://api.github.com/repos/taskdeskdev/taskdesk/releases/tags/desktop-beta \
      | grep -o 'desktop-v[0-9][0-9.]*' | head -n 1) || true
    [ -n "$tag" ] || die "the beta build is not reachable right now; try again later or use stable"
    ;;
  *) die "unknown channel '$channel' (stable or beta)" ;;
esac
base=$repo/download/$tag
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT INT TERM
get() { say "downloading $1 ($channel)"; curl -fL --progress-bar -o "$tmp/$1" "$base/$1"; }

case $(uname -s) in
  Darwin)
    case $(uname -m) in x86_64) dmg=Taskdesk-x64.dmg ;; *) dmg=Taskdesk-arm64.dmg ;; esac
    get "$dmg"
    mkdir "$tmp/mnt"
    hdiutil attach -nobrowse -readonly -quiet -mountpoint "$tmp/mnt" "$tmp/$dmg"
    rm -rf /Applications/Taskdesk.app.new
    ditto "$tmp/mnt/Taskdesk.app" /Applications/Taskdesk.app.new
    hdiutil detach -quiet "$tmp/mnt"
    rm -rf /Applications/Taskdesk.app
    mv /Applications/Taskdesk.app.new /Applications/Taskdesk.app
    say "installed /Applications/Taskdesk.app"
    open -a /Applications/Taskdesk.app
    ;;
  Linux)
    case $(uname -m) in
      x86_64 | amd64) deb=amd64 rpm=x86_64 ;;
      aarch64 | arm64) deb=arm64 rpm=aarch64 ;;
      *) die "no build for $(uname -m) (x86_64 and arm64 only)" ;;
    esac
    sudo=; [ "$(id -u)" -eq 0 ] || sudo=sudo
    if command -v apt-get >/dev/null 2>&1 && command -v dpkg >/dev/null 2>&1; then
      get "taskdesk_$deb.deb"
      chmod 644 "$tmp/taskdesk_$deb.deb"; chmod 755 "$tmp"
      $sudo apt-get install -y "$tmp/taskdesk_$deb.deb"
      say "installed; open Taskdesk from your app menu"
    elif command -v dnf >/dev/null 2>&1; then
      get "taskdesk-$rpm.rpm"
      $sudo dnf install -y "$tmp/taskdesk-$rpm.rpm"
      say "installed; open Taskdesk from your app menu"
    else
      get "Taskdesk-$rpm.AppImage"
      mkdir -p "$HOME/Applications"
      mv "$tmp/Taskdesk-$rpm.AppImage" "$HOME/Applications/Taskdesk.AppImage"
      chmod +x "$HOME/Applications/Taskdesk.AppImage"
      say "installed ~/Applications/Taskdesk.AppImage"
      nohup "$HOME/Applications/Taskdesk.AppImage" >/dev/null 2>&1 &
    fi
    ;;
  *) die "this script is for macOS and Linux; on Windows: irm https://taskdesk.dev/app.ps1 | iex" ;;
esac
