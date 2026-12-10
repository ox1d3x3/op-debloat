#!/system/bin/sh
# OP Debloater - boot-loop guard (counter part)
# Every boot increments a counter; service.sh resets it once boot completes.
# Three unfinished boots in a row = rescue mode (restore everything we removed).
MODDIR=${0%/*}
BASE=/data/adb/op-debloat
mkdir -p "$BASE"

# Fresh boot: nothing from the last boot is still running. Clear saved pids/locks so a
# reused pid can't make the watcher or a task look alive.
rm -rf "$BASE/run/ns.pid" "$BASE/run/ns.lock" "$BASE/run/ns.beat" "$BASE/run/lock" \
       "$BASE/run/job.log" "$BASE/run/job.done" "$BASE/run/gmsfix.list" \
       "$BASE/run/ns.iv" "$BASE/run/desc.last" "$BASE/run/gms.status" "$BASE/run/rom.auto" "$BASE/run/ai.status" "$BASE/run/features.applied" "$BASE/run/autodex.pid" "$BASE/run/ns.revives" "$BASE/run/a11y.fixes" "$BASE/run/bat.pid" 2>/dev/null

# Hide system features (CN GMS restrictions, Breeno power key) before system_server reads them
if grep -qE '^(gms_unlock|ai_power)=1' "$BASE/config" 2>/dev/null && [ -f "$MODDIR/bin/gmsfix" ]; then
  sh "$MODDIR/bin/gmsfix" apply
fi

grep -q '^bootguard=0' "$BASE/config" 2>/dev/null && exit 0
[ -s "$BASE/state.tsv" ] || { echo 0 > "$BASE/bootcount"; exit 0; }

n="$(cat "$BASE/bootcount" 2>/dev/null)"
case "$n" in ''|*[!0-9]*) n=0 ;; esac
n=$((n + 1))
echo "$n" > "$BASE/bootcount"
[ "$n" -ge 3 ] && touch "$BASE/rescue"
exit 0
