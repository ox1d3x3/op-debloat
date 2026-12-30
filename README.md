<p align="center">
  <img src="assets/logo.png" alt="OP Debloater" width="420" />
</p>

<h1 align="center">OP Debloater</h1>

<h1 align="center">If This module is useful to you, a ⭐ helps others find it.</h1>

<p align="center">
  <b>OP = OverPowered.</b> Systemless debloater and tuning tool for <b>all Android phones</b>, optimised for <b>ColorOS and OxygenOS</b>.<br/>
  <sub>Pick apps, apply profiles, export/import lists, undo anything, and keep important apps awake with No Sleep.</sub>
</p>

<p align="center">
  <img alt="Android" src="https://img.shields.io/badge/Android-15%E2%80%9317-3DDC84?style=for-the-badge" />
  <img alt="Root" src="https://img.shields.io/badge/Root-SukiSU%20%7C%20KSU%20Next%20%7C%20KernelSU%20%7C%20Magisk%20%7C%20APatch-111111?style=for-the-badge" />
  <img alt="ROM" src="https://img.shields.io/badge/For-All%20Android-2D6BFF?style=for-the-badge" />
  <img alt="Downloads" src="https://img.shields.io/github/downloads/ox1d3x3/op-debloat/total?style=for-the-badge" />
</p>

---

## Which phones?

| Phone | App list | Status |
|---|---|---|
| OnePlus, OPPO, realme (ColorOS, OxygenOS, realme UI) | Full lists, China and Global | Stable |
| Xiaomi, Redmi, POCO | Community list | Beta |
| Samsung | Community list | Beta |
| Motorola | Community list | Beta |
| Pixel, Nothing, vivo, Honor and others | Common apps only, remove the rest by hand | Beta |

Everything except the options marked **ColorOS only** works on any phone: app manager, restore, trials, No Sleep, Battery tab, Private DNS, display options, backups and health check. The Battery tab shows more details on OnePlus and OPPO phones, because their fuel gauge reports more.

On beta phones apps are **disabled** instead of uninstalled by default, and apps that run as part of the system are protected, even if no list knows them. Keep the boot-loop guard on, and use **Try first** for anything you're unsure about.

**Help us add your phone:** open **Profiles > Share your phone's apps** in the WebUI, or read [CONTRIBUTING.md](CONTRIBUTING.md).

## Features

- **WebUI app manager.** Every system and user app with search, System/User filter, state filter (active / bloat / disabled / uninstalled / removed by me), risk badges, multi-select and "select visible".
- **Uninstall first, disable as fallback.** Each app is uninstalled for user 0 (`pm uninstall -k --user 0`). If the ROM refuses, it is disabled; if that is refused too, it is suspended. You can switch to *Disable only* in Tools.
- **Everything is reversible.**
  - System apps come back with `install-existing`.
  - Non-system apps get an **APK backup** before they are uninstalled, so they can be reinstalled later.
- **The right app list is picked automatically** from the installed system. Phones without ColorOS or OxygenOS get the list of their brand (see above).
- **Two ColorOS lists: COS CN and COS GLO.** The right one is picked from the installed system (converted phones included), and you can switch it on the Profiles tab.
  - **COS CN:** *Minimal*, *Recommended*, *Aggressive*, *Breeno / AI*, *CN Ecosystem*, *Google Extras*.
  - **COS GLO / OxygenOS:** *Minimal*, *Recommended*, *AI*, *Aggressive*, *CN Preloads* (Chinese apps preloaded on some Global builds), *Google Extras*.
  - Plus your own profiles saved from any selection.
- **Battery tab.** Fuel-gauge health (state of health, cycles, real capacity, age, genuine check), live current/power/temperature, a daily wear trend with an 80% forecast, battery life measured from your own use (screen-on and screen-off drain), a logged charge history with measured capacity, a charging-habits score, and battery use per app.
- **Night report.** After each night without the charger: battery used, drain per hour, deep sleep and the apps that used the most, compared with your usual nights.
- **No Sleep.** Keeps the apps you choose running in the background, so messages and alerts arrive on time (details below).
- **Freeze apps.** Turn an app off without removing it: it can't run and leaves the launcher, its data stays, and one tap brings it back.
- **Sleep list.** The opposite of No Sleep: chosen apps are stopped once the screen has been off for a while and stay closed until you open them. Music, navigation, calls and downloads in progress are not interrupted.
- **Catalog updates.** The app lists can be updated from GitHub in the WebUI (checked once a day), without a module update.
- **Keep accessibility services on.** The watcher turns chosen accessibility services back on when the system switches them off.
- **Export / Import.**
  - Exports go to JSON + `.list` in `/sdcard/debloater/exports`, with a copy in Download.
  - Import reads OP Debloater JSON, v0.x `.list` files, `pm list packages` output or any text containing package names.
- **Full setup backup.** Export settings, Private DNS, removed apps, No Sleep apps and profiles to one file, and import it on this or another phone (choose which parts).
- **Try before removing.** Disable apps for 1, 3 or 7 days first; they're uninstalled when the trial ends unless restored.
- **One-tap undo.** Restores the last batch. *Restore everything* brings back every app OP Debloater removed.
- **Re-apply after OTA.** Removes tracked apps again if an update brought them back. Can run automatically on boot.
- **Boot-loop guard.** Three unfinished boots in a row restore everything automatically.
- **Protected list.** SystemUI, Settings, Phone, the package installer, GMS, core services of each brand, your current launcher, keyboard, phone and SMS apps, and root managers can never be touched.
- **Restore on module removal.** Uninstalling the module brings every app back. This is on by default and can be turned off.
- **Health check and report.** Tests every option you turned on, offers fixes, and saves one report file for troubleshooting.
- **After a system update.** Shows removed apps that came back, new system apps and apps that are gone.
- **Display and animation.** Preserve DPI keeps your smallest width on ROMs that reset it, after a restart and during the day; Animation Enhance sets all animation scales to 0.5x. No Developer options needed.
- **AI and gestures** (ColorOS only)**.**
  - *Hold power for Gemini:* long-press power opens Gemini instead of Breeno, using ColorOS's own Gemini path (no LSPosed). Systemless; originals restored when turned off.
  - *Circle to Search on the gesture bar:* switch for the built-in long-press, where the system supports it.
- **China ROM tools.**
  - *Remove CN GMS restrictions* (ColorOS only): hides the two flags that put Google Play services into restricted China mode (systemless, reboot to apply or undo).
  - *Reliable Google push:* keeps Google Play services out of Doze and the app freezer 24/7.
  - *Global connection check and time:* Wi-Fi internet check and clock sync through Google's servers instead of servers in China; originals restored when turned off.
  - *Google Phone and Messages as default apps*, kept as defaults; previous apps restored when turned off.
  - Detects a Global phone running the China ROM (and the other way round).
- **Optimise apps.** One tap recompiles all apps like Android's overnight job. After an OTA it can also run by itself the next time the phone charges with the screen off.
- **Automatic backups.** A full setup file is saved before every change (newest 5 kept in `/sdcard/debloater/backups`).
- **Private DNS presets.** AdGuard, AdGuard Family, Mullvad, Cloudflare, Quad9, NextDNS or a custom host.
- **Fast.** A single `cmd package` call per step. Package state is read once per batch. Jobs run in the background with live progress.

## Install

1. Flash the zip in **SukiSU Ultra / KernelSU Next / KernelSU / APatch / Magisk**, then reboot.
2. Open the module's **WebUI**.
   - **Magisk** has no built-in WebUI. Use the **WebUI X** or **KsuWebUI** app, or the module's **Action** button. The Action button re-applies your removals.
3. Terminal: `su -c debloater`.

## Module page status

The root manager's module page shows a live status line instead of a description:

```text
System Watcher: ✅ | System optimised: ✅ | GMS restrictions: ✅ removed | Debloated: 29 apps | No Sleep: ✅ 3/3 running
```

It updates at boot, after every change and every few minutes. On KernelSU-based managers and APatch it uses the manager's live-description setting; on Magisk it rewrites `module.prop`. The same checks are on the Home tab of the WebUI.

## No Sleep

Many Android phones freeze and close background apps after a few minutes, which delays notifications. No Sleep keeps chosen apps alive. Open the **No Sleep** tab, tap **Add apps** and pick a mode per app.

| Mode | When the app is kept awake | Use for |
|---|---|---|
| **Optimised** (default) | During the day window (07:00–22:00 by default). At bedtime the exemptions are reverted so the phone deep-sleeps overnight. | Most apps |
| **Aggressive** | 24/7 | A few apps that must never miss a message |

While an app is awake:
- It is exempt from battery optimisation and Doze.
- It may run in the background.
- It is kept in the *active* standby bucket.
- App hibernation is off.

A light watcher runs every 60 s (30 s when an Aggressive app is set, every 5 minutes when nothing needs to be awake). It:
- thaws the app if the system freezes it;
- starts the app if it isn't running. It tries silently first (through the app's content provider, then the boot signal). Apps that can only start by being opened, such as YouTube, are opened and sent back to the home screen. By default that only happens while the screen is off; you can change it to *Any time* or *Never*;
- for Aggressive apps, lowers the memory-kill priority.

The **Watcher battery use** card shows its checks per hour, CPU time and share of one CPU core, measured from the system.

Smart extras:
- **Stay awake while charging:** at bedtime, Optimised apps keep running while the phone is on the charger.
- **Low battery pause:** Optimised apps sleep below a battery level (15% by default) unless charging.
- **Why was it closed?** Shows the reason Android noted each time it closed one of your apps (swiped away, low memory, background cleanup, crash and more), with a tip for the most common one. Android 11 or newer.
- **Clean revert:** each app's original battery settings are recorded and restored exactly when it is removed, when No Sleep is turned off, or when the module is uninstalled.

Tip: in ColorOS, also set the app's *Battery usage* to *Allow background activity*. The **Battery settings** button opens that page.

## Removal methods

| Mode | What happens | Restore |
|---|---|---|
| Uninstall → disable (default) | `uninstall -k --user 0` → `disable-user` → `suspend` | `install-existing` / APK backup, `enable`, `unsuspend` |
| Disable only | `disable-user` → `suspend` | `enable`, `unsuspend` |

## Terminal

```text
debloater                       interactive menu
debloater apply rec             apply a profile from the active catalog
debloater apply glo:ai          pick the catalog explicitly (cn:<id> / glo:<id> / custom:<name>)
debloater config set rom glo    catalog: auto | cn | glo
debloater remove pkg1 pkg2      remove packages (or -f file.json / --profile id)
debloater restore --all         restore everything OP Debloater removed
debloater freeze com.app        turn an app off, data stays (also: unfreeze com.app, unfreeze --frozen)
debloater sleeplist add com.app stop an app when the screen is off (also: remove, delay MIN)
debloater undo                  undo the last removal
debloater reapply               re-remove apps that came back after an OTA
debloater export                export removed list
debloater dns adguard           Private DNS preset (or off / <host>)
debloater dexopt                optimise (recompile) all apps, like the overnight job; needs charging
debloater gms on                remove the CN GMS restriction flags (China ColorOS; reboot to apply)
debloater setup-export          export the full setup (settings, DNS, removed, No Sleep, profiles)
debloater setup-import FILE     import a setup (--only settings,dns,profiles,nosleep,sleep,removed,frozen)
debloater battery report        battery health, history and live readings (also: now, apps, clear)
debloater trial 3 pkg1 pkg2     try before removing: disable now, uninstall after 3 days
debloater defaults on           Google Phone and Messages as default apps
debloater ai req                Google apps the AI features need, and their state
debloater ai power on           hold power for Gemini instead of Breeno (reboot to apply)
debloater ai cts on|off         Circle to Search on the gesture bar
debloater check                 health check of every option that is on
debloater report                save a report file for troubleshooting
debloater display sw 480        set the smallest width (dp); "display reset" for the default
debloater display keep on|off   Preserve DPI: keep it after a restart
debloater display anim on|off   Animation Enhance: animation scales at 0.5x
debloater push on               keep Google Play services awake 24/7 (reliable notifications)
debloater net on                global connection check and time servers (off restores the originals)
debloater config set mode disable

debloater nosleep add opt com.whatsapp       keep awake (opt = day window, agg = 24/7)
debloater nosleep remove com.whatsapp        stop and restore original settings
debloater nosleep set ns_end 2300            bedtime (also ns_start, ns_charge, ns_lowbat, ns_on)
debloater nosleep start-app com.whatsapp      start an app now (silent methods)
debloater nosleep status
debloater nosleep why [com.whatsapp]         why Android closed the app
```

## Files

```text
/data/adb/op-debloat/          state.tsv (what was removed and how), apk/ backups, logs/, config
                               nosleep.tsv / nosleep.orig (No Sleep apps and their original settings)
/sdcard/debloater/profiles/    your custom profiles (plain text, one package per line)
/sdcard/debloater/exports/     exports (JSON + .list)
/sdcard/debloater/import/      drop lists here to import
```

Upgrading from v0.x? Your old `disabled.list` is migrated automatically, so those apps can still be restored. Your old `disable.list` becomes the custom profile *My v0.x disable list*.

## App lists

The lists in `data/` hold one line per app: `package|risk|category|profiles|name|description`. `catalog-cn.tsv` and `catalog-glo.tsv` are for ColorOS and OxygenOS, `catalog-common.tsv` is for every other phone, and `catalog-<brand>.tsv` adds the apps of a brand. `protected.txt` lists apps that are never touched. How to add apps: [CONTRIBUTING.md](CONTRIBUTING.md).

## Releasing (maintainers)

Releases are published automatically by `.github/workflows/release.yml`:

1. Bump `version` / `versionCode` in `module.prop` and `update.json`, and update `VER` in `bin/debloater` and `VERSION` in `webroot/app.js`.
2. Add a `## vX.Y.Z - Title` section at the top of `CHANGELOG.md`, and put the same section (only that one) in `update-changelog.md`. That short file is what root managers show in the update dialog.
3. Merge to `main`.

The workflow checks that everything matches, builds `OP-Debloater-vX.Y.Z.zip`, publishes release `vX.Y.Z` with that changelog section as the notes, and confirms the `update.json` link downloads. It refuses to release if anything would break in-app updates (version mismatch, a `/` in the module name, versionCode not increasing, script syntax errors). A version that already has a release is skipped.

## Licence

[GPL-3.0](LICENSE). You can use, change and share it; if you share a changed version, share its source code too.

## Disclaimer

Provided as is. Removing system apps can break features. Everything here is reversible, but always keep a way to recover your phone (full OTA, fastboot or a backup).
