#!/system/bin/sh
# OP Debloater - boot-loop guard (counter part)
# Every boot increments a counter; service.sh resets it once boot completes.
# Three unfinished boots in a row = rescue mode (restore everything we removed).
MODDIR=${0%/*}
BASE=/data/adb/op-debloat
mkdir -p "$BASE"

grep -q '^bootguard=0' "$BASE/config" 2>/dev/null && exit 0
[ -s "$BASE/state.tsv" ] || { echo 0 > "$BASE/bootcount"; exit 0; }

n="$(cat "$BASE/bootcount" 2>/dev/null)"
case "$n" in ''|*[!0-9]*) n=0 ;; esac
n=$((n + 1))
echo "$n" > "$BASE/bootcount"
[ "$n" -ge 3 ] && touch "$BASE/rescue"
exit 0
