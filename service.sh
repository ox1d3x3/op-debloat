#!/system/bin/sh
# OP Debloater - late start service
MODDIR=${0%/*}
BASE=/data/adb/op-debloat
ENG="$MODDIR/bin/debloater"
MODID=debloater_systemless_x1

mkdir -p "$BASE/bin" "$BASE/data" "$BASE/logs"
chmod 0755 "$ENG" 2>/dev/null

# Keep a copy of the engine + data outside the module dir so uninstall.sh
# can still restore apps after the module folder is deleted.
cp -f "$ENG" "$BASE/bin/debloater" 2>/dev/null
cp -f "$MODDIR/bin/nosleep" "$BASE/bin/nosleep" 2>/dev/null
cp -f "$MODDIR/bin/gmsfix" "$BASE/bin/gmsfix" 2>/dev/null
cp -f "$MODDIR"/data/* "$BASE/data/" 2>/dev/null
chmod 0755 "$BASE/bin/debloater" "$BASE/bin/nosleep" "$BASE/bin/gmsfix" 2>/dev/null

# Terminal launcher for root managers whose bin dir is on the su PATH.
# (Magisk mounts system/bin/debloater directly.)
for d in /data/adb/ksu/bin /data/adb/ap/bin; do
  [ -d "$d" ] || continue
  cat > "$d/debloater" <<EOF
#!/system/bin/sh
# OP Debloater launcher
exec sh /data/adb/modules/$MODID/bin/debloater "\$@"
EOF
  chmod 0755 "$d/debloater"
done

wait_pm() {
  i=0
  while [ $i -lt 90 ]; do
    cmd package list packages android </dev/null 2>/dev/null | cat | grep -q '^package:' && return 0
    sleep 2; i=$((i + 1))
  done
  return 1
}

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$BASE/logs/debloater.log"; }

# --- Preserve DPI / Animation Enhance: set early in boot, own process, exits about a minute after the first unlock ---
if [ ! -f "$BASE/rescue" ] && grep -qE '^(dpi_keep|anim_fast)=1' "$BASE/config" 2>/dev/null; then
  setsid nohup sh "$ENG" display boot </dev/null >/dev/null 2>&1 &
fi

# --- Boot-loop rescue ---
if [ -f "$BASE/rescue" ]; then
  log "BOOTGUARD: rescue mode - restoring all removed packages"
  if wait_pm; then
    cp -f "$BASE/state.tsv" "$BASE/state.rescue.$(date +%Y%m%d-%H%M%S).tsv" 2>/dev/null
    sh "$ENG" restore --all --label "Boot-loop rescue" >> "$BASE/logs/debloater.log" 2>&1
  fi
  rm -f "$BASE/rescue"
  echo 0 > "$BASE/bootcount"
fi

# --- Wait for boot to complete, then reset the guard ---
i=0
until [ "$(getprop sys.boot_completed)" = "1" ]; do
  sleep 3; i=$((i + 1))
  [ $i -gt 200 ] && exit 0
done
sleep 30
echo 0 > "$BASE/bootcount"

# --- No Sleep watcher ---
if [ -s "$BASE/nosleep.tsv" ] || [ -s "$BASE/a11y.keep" ] || [ -s "$BASE/sleep.tsv" ] || grep -q '^dpi_keep=1' "$BASE/config" 2>/dev/null; then
  # exemptions survive a reboot; the first tick re-checks every app against the schedule
  sh "$MODDIR/bin/nosleep" start >/dev/null 2>&1
fi

# --- after a system update: note new system apps and removed apps that came back ---
sh "$ENG" ota check >/dev/null 2>&1

# --- Optional: re-apply removals that came back (OTA / ROM resets) ---
if grep -q '^reapply_boot=1' "$BASE/config" 2>/dev/null && [ -s "$BASE/state.tsv" ]; then
  log "boot: reapply"
  sh "$ENG" reapply >> "$BASE/logs/debloater.log" 2>&1
fi

# --- China ROM tools: put the global connectivity check / time servers back if reset ---
grep -q '^net_global=1' "$BASE/config" 2>/dev/null && sh "$ENG" net reapply >/dev/null 2>&1

# --- AI and gestures: keep Gemini as assistant and the switches on if the ROM reset them ---
grep -qE '^ai_(power|cts)=1' "$BASE/config" 2>/dev/null && sh "$ENG" ai reapply >/dev/null 2>&1

# --- new system build: optimise apps once, the next time the phone charges with the screen off ---
sh "$ENG" autodex start >/dev/null 2>&1

# --- try before removing: finish trials that ended; keep Google Phone / Messages as defaults ---
[ -s "$BASE/trial.tsv" ] && sh "$ENG" trial-check >/dev/null 2>&1
grep -q '^google_defaults=1' "$BASE/config" 2>/dev/null && sh "$ENG" defaults reapply >/dev/null 2>&1

# --- battery logger (charge and discharge sessions, daily health snapshot) ---
sh "$MODDIR/bin/battery" start >/dev/null 2>&1

# --- module page status line ---
sh "$ENG" desc >/dev/null 2>&1
exit 0
