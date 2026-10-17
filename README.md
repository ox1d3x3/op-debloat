<p align="center">
  <img src="assets/logo.png" alt="OP Debloater" width="420" />
</p>

<h1 align="center">OP Debloater</h1>

<p align="center">
  Systemless debloater for <b>OnePlus / OPPO / realme</b> on <b>ColorOS & OxygenOS 15 – 17</b> (CN + Global).<br/>
  <sub>Pick apps, apply profiles, export/import lists, undo anything.</sub>
</p>

<p align="center">
  <img alt="Android" src="https://img.shields.io/badge/Android-15%E2%80%9317-3DDC84?style=for-the-badge" />
  <img alt="Root" src="https://img.shields.io/badge/Root-SukiSU%20%7C%20KSU%20Next%20%7C%20KernelSU%20%7C%20Magisk%20%7C%20APatch-111111?style=for-the-badge" />
  <img alt="ROM" src="https://img.shields.io/badge/ROM-ColorOS%20%7C%20OxygenOS-2D6BFF?style=for-the-badge" />
  <img alt="Downloads" src="https://img.shields.io/github/downloads/ox1d3x3/op-debloat/total?style=for-the-badge" />
</p>

---

## Features

- **WebUI app manager.** Every system and user app with search, System/User filter, state filter (active / bloat / disabled / uninstalled / removed by me), risk badges, multi-select and "select visible".
- **Uninstall first, disable as fallback.** Each app is uninstalled for user 0 (`pm uninstall -k --user 0`). If the ROM refuses, it is disabled; if that is refused too, it is suspended. You can switch to *Disable only* in Tools.
- **Everything is reversible.**
  - System apps come back with `install-existing`.
  - Non-system apps get an **APK backup** before they are uninstalled, so they can be reinstalled later.
- **Profiles.** Built-in *Minimal*, *Recommended*, *Aggressive*, *Breeno / AI*, *CN Ecosystem* and *Google Extras*, plus your own profiles saved from any selection.
- **Export / Import.**
  - Exports go to JSON + `.list` in `/sdcard/debloater/exports`, with a copy in Download.
  - Import reads OP Debloater JSON, v0.x `.list` files, `pm list packages` output or any text containing package names.
- **One-tap undo.** Restores the last batch. *Restore everything* brings back every app OP Debloater removed.
- **Re-apply after OTA.** Removes tracked apps again if an update brought them back. Can run automatically on boot.
- **Boot-loop guard.** Three unfinished boots in a row restore everything automatically.
- **Protected list.** SystemUI, Settings, Phone, the package installer, GMS, OPLUS core services, your current launcher and keyboard, and root managers can never be touched.
- **Restore on module removal.** Uninstalling the module brings every app back. This is on by default and can be turned off.
- **Private DNS presets.** AdGuard, AdGuard Family, Mullvad, Cloudflare, Quad9, NextDNS or a custom host.
- **Fast.** A single `cmd package` call per step. Package state is read once per batch. Jobs run in the background with live progress.

## Install

1. Flash the zip in **SukiSU Ultra / KernelSU Next / KernelSU / APatch / Magisk**, then reboot.
2. Open the module's **WebUI**.
   - **Magisk** has no built-in WebUI. Use the **WebUI X** or **KsuWebUI** app, or the module's **Action** button. The Action button re-applies your removals.
3. Terminal: `su -c debloater`.

## Removal methods

| Mode | What happens | Restore |
|---|---|---|
| Uninstall → disable (default) | `uninstall -k --user 0` → `disable-user` → `suspend` | `install-existing` / APK backup, `enable`, `unsuspend` |
| Disable only | `disable-user` → `suspend` | `enable`, `unsuspend` |

## Terminal

```text
debloater                       interactive menu
debloater apply rec             apply a profile (min rec max ai cn gapps custom:<name>)
debloater remove pkg1 pkg2      remove packages (or -f file.json / --profile id)
debloater restore --all         restore everything OP Debloater removed
debloater undo                  undo the last removal
debloater reapply               re-remove apps that came back after an OTA
debloater export                export removed list
debloater dns adguard           Private DNS preset (or off / <host>)
debloater config set mode disable
```

## Files

```text
/data/adb/op-debloat/          state.tsv (what was removed and how), apk/ backups, logs/, config
/sdcard/debloater/profiles/    your custom profiles (plain text, one package per line)
/sdcard/debloater/exports/     exports (JSON + .list)
/sdcard/debloater/import/      drop lists here to import
```

Upgrading from v0.x? Your old `disabled.list` is migrated automatically, so those apps can still be restored. Your old `disable.list` becomes the custom profile *My v0.x disable list*.

## Catalog

`data/catalog.tsv` holds one line per package: `package|risk|category|profiles|name|description`. Risk is `safe`, `caution` or `expert`. PRs with ColorOS / OxygenOS 17 package findings are welcome.

## Disclaimer

Provided as is. Removing system apps can break features. Everything here is reversible, but always keep a way to recover your phone (full OTA, fastboot or a backup).
