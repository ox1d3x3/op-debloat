#!/system/bin/sh
# OP Debloater installer (Magisk / KernelSU / SukiSU / KSU Next / APatch)

BASE=/data/adb/op-debloat

gp() { getprop "$1" 2>/dev/null; }
MOD_VER="$(grep -m1 '^version=' "$MODPATH/module.prop" | cut -d= -f2-)"

if [ "$KSU" = "true" ]; then
  ROOTMGR="KernelSU family (ksud ${KSU_VER_CODE:-?})"
elif [ "$APATCH" = "true" ]; then
  ROOTMGR="APatch"
else
  ROOTMGR="Magisk ${MAGISK_VER:-}"
fi

OPLUSROM="$(gp ro.build.version.oplusrom)"
BRAND="$(gp ro.product.brand)"

ui_print "===================================================="
ui_print "  OP (OverPowered) Debloater ${MOD_VER}"
ui_print "  by Ox1d3x3  -  github.com/ox1d3x3/op-debloat"
ui_print "                   __   __  __"
ui_print "                  \\ \\ / / /_ |"
ui_print "                   \\ V /   | |"
ui_print "                    > <    | |"
ui_print "                   / . \\   | |"
ui_print "                  /_/ \\_\\  |_|"
ui_print "===================================================="
ui_print " Device  : $(gp ro.product.model) ($BRAND)"
ui_print " Android : $(gp ro.build.version.release) (SDK $(gp ro.build.version.sdk))"
ui_print " ColorOS : ${OPLUSROM:-no}"
ui_print " Root    : $ROOTMGR"
ui_print "===================================================="

if [ -z "$OPLUSROM" ]; then
  ui_print " - Not ColorOS / OxygenOS: beta support for this phone."
  ui_print "   Everything works except the options marked 'ColorOS only'."
  ui_print "   Apps are disabled instead of uninstalled by default."
fi

API="$(gp ro.build.version.sdk)"
if [ -n "$API" ] && [ "$API" -lt 34 ]; then
  ui_print " ! Android 14 or newer is recommended. Continuing."
fi

ui_print "- Setting permissions"
set_perm_recursive "$MODPATH" 0 0 0755 0644
set_perm "$MODPATH/bin/debloater" 0 0 0755
set_perm "$MODPATH/bin/nosleep" 0 0 0755
set_perm "$MODPATH/bin/gmsfix" 0 0 0755
set_perm "$MODPATH/bin/battery" 0 0 0755
set_perm "$MODPATH/system/bin/debloater" 0 0 0755
for s in service.sh post-fs-data.sh uninstall.sh action.sh; do
  [ -f "$MODPATH/$s" ] && set_perm "$MODPATH/$s" 0 0 0755
done

ui_print "- Preparing $BASE"
mkdir -p "$BASE/bin" "$BASE/data" "$BASE/logs" "$BASE/run" "$BASE/apk"
cp -f "$MODPATH/bin/debloater" "$BASE/bin/debloater"
cp -f "$MODPATH/bin/nosleep" "$BASE/bin/nosleep"
cp -f "$MODPATH/bin/gmsfix" "$BASE/bin/gmsfix"
rm -f "$BASE/data/catalog.tsv"   # replaced by catalog-cn.tsv / catalog-glo.tsv in v1.1
cp -f "$MODPATH"/data/* "$BASE/data/"
rm -rf "$BASE/catalog-upd"   # catalog updates belong to the previous module version
chmod 0755 "$BASE/bin/debloater" "$BASE/bin/nosleep" "$BASE/bin/gmsfix"
# a fresh install should not trip the boot-loop guard
echo 0 > "$BASE/bootcount"
rm -f "$BASE/rescue"

# Remove launchers left by v0.x (they had an argument-passing bug)
for d in /data/adb/ksu/bin /data/adb/ap/bin /data/local/bin; do
  [ -f "$d/debloater" ] && grep -q "Debloater universal launcher" "$d/debloater" 2>/dev/null && rm -f "$d/debloater"
done
rm -f /data/local/tmp/debloater

if [ -d /data/adb/ksu/bin ] || [ -d /data/adb/ap/bin ]; then
  ui_print "- Terminal command 'debloater' will be available after reboot"
fi

ui_print ""
ui_print " How to use:"
ui_print "  * KernelSU / SukiSU / KSU Next / APatch: open the module WebUI"
ui_print "  * Magisk: use WebUI X or KsuWebUI app, or the Action button"
ui_print "  * Terminal: su -c debloater   (No Sleep: su -c debloater nosleep)"
ui_print ""
ui_print " Your old /sdcard/debloater lists are migrated on first run."
ui_print "- Done"
