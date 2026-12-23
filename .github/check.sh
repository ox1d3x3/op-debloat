#!/usr/bin/env bash
# Checks the scripts and app lists. Used for pull requests and before every release.
# Only reads files: nothing from the pull request is executed.
cd "$(dirname "$0")/.." || exit 1
bad=0
err() { echo "::error file=$1::$2"; bad=1; }

for f in bin/* customize.sh service.sh post-fs-data.sh uninstall.sh action.sh system/bin/debloater; do
  sh -n "$f" || err "$f" "syntax error"
done
node --check webroot/app.js || err webroot/app.js "syntax error"

for f in data/profiles.conf data/protected.txt data/catalog-cn.tsv data/catalog-glo.tsv data/catalog-common.tsv data/catalog-*.tsv; do
  [ -s "$f" ] || { err "$f" "missing or empty"; continue; }
  # invisible or look-alike characters can hide a change (the dash and quotes in descriptions are fine)
  if LC_ALL=C.UTF-8 grep -nP '[\x00-\x08\x0B-\x1F\x7F\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2060}-\x{2069}\x{FEFF}]' "$f"; then err "$f" "hidden characters"; fi
done
for keep in com.miui.securitycenter com.xiaomi.finddevice com.sec.android.app.launcher com.google.android.apps.nexuslauncher com.android.systemui com.android.settings com.android.phone com.google.android.gms; do
  grep -qx "$keep" data/protected.txt || err data/protected.txt "$keep must stay protected"
done

mapfile -t prot < <(grep -v '^#' data/protected.txt | grep .)
for f in data/catalog-*.tsv; do
  rom="${f#data/catalog-}"; rom="${rom%.tsv}"; own=1; least=1
  case "$rom" in cn|glo) own=0; least=100; sec="$rom" ;; *) sec=common ;; esac
  case "$rom" in cn|glo|common|xiaomi|samsung|pixel|motorola|nothing|vivo|honor) ;; *) err "$f" "the module does not detect '$rom' yet: mention it in the pull request" ;; esac
  ids=",$(grep "^$sec|" data/profiles.conf | cut -d'|' -f2 | tr '\n' ',')"
  dup="$(grep -v '^#' "$f" | grep . | cut -d'|' -f1 | sort | uniq -d | tr '\n' ' ')"
  [ -z "$dup" ] || err "$f" "listed twice: $dup"
  [ "$(grep -v '^#' "$f" | grep -c .)" -ge "$least" ] || err "$f" "too few apps, was the file cut off?"
  while IFS= read -r line; do
    case "$line" in ''|'#'*) continue ;; esac
    [ "$(tr -cd '|' <<<"$line" | wc -c)" = 5 ] || { err "$f" "needs 6 fields: $line"; continue; }
    IFS='|' read -r pkg risk cat profs name desc <<<"$line"
    [[ "$pkg" =~ ^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$ ]] || err "$f" "bad package name: $pkg"
    case "$risk" in safe|caution|expert) ;; *) err "$f" "$pkg: risk must be safe, caution or expert" ;; esac
    [ -n "$cat" ] && [ -n "$name" ] && [ -n "$desc" ] || err "$f" "$pkg: category, name or description is empty"
    if [ "$profs" != - ]; then
      IFS=, read -ra pl <<<"$profs"
      for p in "${pl[@]}"; do case "$ids" in *",$p,"*) ;; *) err "$f" "$pkg: unknown profile $p" ;; esac; done
    fi
    [ "$desc" = "What it does" ] && err "$f" "$pkg: write what the app does"
    # brand lists: only confirmed apps go into the profiles that people apply without reading
    [ "$own" = 1 ] && [ "$risk" != safe ] && case ",$profs," in *,min,*|*,rec,*) err "$f" "$pkg: only safe apps can be in Minimal or Recommended" ;; esac
    [ "$risk" = expert ] && case ",$profs," in *,min,*|*,rec,*) err "$f" "$pkg: expert apps can't be in Minimal or Recommended" ;; esac
    for g in "${prot[@]}"; do
      # shellcheck disable=SC2254
      case "$pkg" in $g) err "$f" "$pkg is protected and can't be listed" ;; esac
    done
  done <"$f"
done
[ "$bad" = 0 ] && echo "All checks passed."
exit "$bad"
