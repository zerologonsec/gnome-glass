#!/usr/bin/env bash
# Instala el escritorio GNOME de estos dotfiles para el usuario actual.
# Uso: ./install.sh [--dry-run]
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
dry=0
[ "${1:-}" = "--dry-run" ] && dry=1

ext_dir="$HOME/.local/share/gnome-shell/extensions"
icons_dir="$HOME/.local/share/icons"
fonts_dir="$HOME/.local/share/fonts"

run() {
  echo "+ $*"
  [ "$dry" = 1 ] || "$@"
}

command -v gnome-shell >/dev/null || { echo "GNOME Shell no está instalado." >&2; exit 1; }
shell_major=$(gnome-shell --version | grep -oE '[0-9]+' | head -1)
echo "GNOME Shell $shell_major"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

echo "== Paquetes (Arch / CachyOS)"
if command -v pacman >/dev/null; then
  missing=()
  for pkg in adw-gtk-theme inter-font git curl unzip; do
    pacman -Qq "$pkg" >/dev/null 2>&1 || missing+=("$pkg")
  done
  if [ ${#missing[@]} -gt 0 ]; then
    run sudo pacman -S --needed "${missing[@]}"
  fi
else
  echo "No es Arch: instala a mano adw-gtk-theme, la fuente Inter, git, curl y unzip."
fi

echo "== Iconos WhiteSur y cursor Bibata"
if [ ! -d "$icons_dir/WhiteSur-dark" ]; then
  run git clone --depth 1 https://github.com/vinceliuice/WhiteSur-icon-theme.git "$tmp/whitesur"
  run "$tmp/whitesur/install.sh" -d "$icons_dir"
fi
if [ ! -d "$icons_dir/Bibata-Modern-Ice" ]; then
  run curl -fsSL -o "$tmp/bibata.tar.xz" https://github.com/ful1e5/Bibata_Cursor/releases/latest/download/Bibata-Modern-Ice.tar.xz
  run mkdir -p "$icons_dir"
  run tar -xJf "$tmp/bibata.tar.xz" -C "$icons_dir"
fi

echo "== Extensiones de extensions.gnome.org"
while read -r uuid; do
  case "$uuid" in ''|'#'*) continue ;; esac
  info=$(curl -fsSL "https://extensions.gnome.org/extension-info/?uuid=$uuid&shell_version=$shell_major") || {
    echo "  $uuid: no hay versión para GNOME $shell_major, se salta"; continue; }
  url=$(printf '%s' "$info" | python3 -c 'import json,sys; print(json.load(sys.stdin)["download_url"])')
  run curl -fsSL -o "$tmp/$uuid.zip" "https://extensions.gnome.org$url"
  run gnome-extensions install --force "$tmp/$uuid.zip"
done < "$here/extensions.txt"

echo "== Extensiones propias y modificadas"
run mkdir -p "$ext_dir"
for src in "$here"/extensions/*/; do
  uuid=$(basename "$src")
  run rm -rf "$ext_dir/$uuid"
  run cp -r "$src" "$ext_dir/$uuid"
  if [ -d "$ext_dir/$uuid/schemas" ]; then
    run glib-compile-schemas "$ext_dir/$uuid/schemas"
  fi
done

echo "== Ajustes"
for ini in "$here"/dconf/*.ini; do
  name=$(basename "$ini" .ini)
  if [ "$name" = desktop ]; then
    run dconf load / < "$ini"
  else
    run dconf load "/org/gnome/shell/extensions/$name/" < "$ini"
  fi
done
for v in 3.0 4.0; do
  run mkdir -p "$HOME/.config/gtk-$v"
  run cp "$here/gtk-$v/settings.ini" "$HOME/.config/gtk-$v/settings.ini"
done

enabled=$(cd "$here/extensions" && ls -d */ | tr -d / ; grep -vE '^(#|$)' "$here/extensions.txt")
list=$(printf "'%s', " $enabled)
run gsettings set org.gnome.shell enabled-extensions "[${list%, }]"
run gsettings set org.gnome.shell disable-user-extensions false

echo
echo "Hecho. Cierra sesión y vuelve a entrar para que GNOME cargue las extensiones."
