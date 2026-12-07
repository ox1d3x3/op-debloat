#!/system/bin/sh
# OP Debloater - runs when the module is removed.
# By default every app OP Debloater removed is restored (config: restore_on_uninstall=0 to keep them removed).
BASE=/data/adb/op-debloat

for d in /data/adb/ksu/bin /data/adb/ap/bin; do
  grep -q "OP Debloater launcher" "$d/debloater" 2>/dev/null && rm -f "$d/debloater"
done

# No Sleep: always give the battery settings back
[ -f "$BASE/bin/nosleep" ] && [ -s "$BASE/nosleep.applied" ] && NS=1 || NS=0
[ -s "$BASE/netfix.orig" ] && NET=1 || NET=0

if [ "$NS" = 0 ] && [ "$NET" = 0 ] && { grep -q '^restore_on_uninstall=0' "$BASE/config" 2>/dev/null || [ ! -s "$BASE/state.tsv" ] || [ ! -f "$BASE/bin/debloater" ]; }; then
  rm -rf "$BASE"
  exit 0
fi

# Package manager may not be up yet (Magisk runs this early in boot): wait in background.
(
  i=0
  while [ $i -lt 150 ]; do
    cmd package list packages android </dev/null 2>/dev/null | cat | grep -q '^package:' && break
    sleep 2; i=$((i + 1))
  done
  L=/data/local/tmp/op-debloat-uninstall.log
  [ -d /data/local/tmp ] || L=/dev/null
  : > "$L" 2>/dev/null
  # China ROM tools: put the original connectivity check / time servers back
  if [ "$NET" = 1 ]; then
    TAB="$(printf '\t')"
    while IFS="$TAB" read -r k v; do
      [ -z "$k" ] && continue
      case "$v" in ""|null) settings delete global "$k" ;; *) settings put global "$k" "$v" ;; esac </dev/null >/dev/null 2>&1
    done <"$BASE/netfix.orig"
  fi
  [ "$NS" = 1 ] && sh "$BASE/bin/nosleep" release-all "module removed" >> "$L" 2>&1
  if ! grep -q '^restore_on_uninstall=0' "$BASE/config" 2>/dev/null && [ -s "$BASE/state.tsv" ]; then
    sh "$BASE/bin/debloater" restore --all --label "Module uninstall" >> "$L" 2>&1
  fi
  rm -rf "$BASE"
) </dev/null >/dev/null 2>&1 &
exit 0
