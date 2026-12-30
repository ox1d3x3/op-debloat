#!/system/bin/sh
# OP Debloater - boot-loop guard (counter part)
# Every boot increments a counter; service.sh resets it once boot completes.
# Three unfinished boots in a row = rescue mode (restore everything we removed).
MODDIR=${0%/*}
BASE=/data/adb/op-debloat
mkdir -p "$BASE"

# Fresh boot: nothing from the last boot is still running. Clear saved pids/locks so a
# reused pid can't make the watcher or a task look alive.
rm -rf "$BASE/run/ns.pid" "$BASE/run/ns.lock" "$BASE/run/ns.beat" "$BASE/run/ns.locked" "$BASE/run/ns.fresh" "$BASE/run/ns.wait" "$BASE/run/lock" \
       "$BASE/run/job.log" "$BASE/run/job.done" "$BASE/run/gmsfix.list" \
       "$BASE/run/ns.iv" "$BASE/run/desc.last" "$BASE/run/gms.status" "$BASE/run/rom.auto" "$BASE/run/ai.status" "$BASE/run/features.applied" "$BASE/run/autodex.pid" "$BASE/run/ns.revives" "$BASE/run/a11y.fixes" "$BASE/run/bat.pid" 2>/dev/null

rmdir "$BASE/run/conf.lock" 2>/dev/null

# Boot-loop guard: counts unfinished boots whenever something that changes the boot is on
conf_on() { grep -qE "^($1)=1" "$BASE/config" 2>/dev/null; }
if ! grep -q '^bootguard=0' "$BASE/config" 2>/dev/null; then
  if [ -s "$BASE/state.tsv" ] || [ -s "$BASE/frozen.tsv" ] || conf_on 'gms_unlock|ai_power|dpi_keep'; then
    n="$(cat "$BASE/bootcount" 2>/dev/null)"
    case "$n" in ''|*[!0-9]*) n=0 ;; esac
    n=$((n + 1))
    echo "$n" > "$BASE/bootcount"
    if [ "$n" -ge 3 ]; then
      touch "$BASE/rescue"
      # also stop hiding features and changing the display size (turn them on again later)
      sed -E 's/^(gms_unlock|ai_power|dpi_keep)=1/\1=0/' "$BASE/config" >"$BASE/config.new" 2>/dev/null
      [ -s "$BASE/config.new" ] && mv -f "$BASE/config.new" "$BASE/config"
    fi
  else
    echo 0 > "$BASE/bootcount"
  fi
fi

# Hide system features (CN GMS restrictions, Breeno power key) before system_server reads them
if conf_on 'gms_unlock|ai_power' && [ -f "$MODDIR/bin/gmsfix" ]; then
  sh "$MODDIR/bin/gmsfix" apply
fi
exit 0
