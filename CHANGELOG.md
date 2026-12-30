# Changelog – OP Debloater by Ox1d3x3

## v2.2.0 - Freeze apps and Sleep list

### New
- **Freeze apps.** Select apps on the Apps tab and tap Freeze: they can't run and leave the launcher, but nothing is uninstalled and their data stays. Frozen apps are listed on the Home tab with one-tap Unfreeze. They are counted separately from removed apps, and the boot-loop guard, Restore everything and removing the module turn them on again.
- **Sleep list** (No Sleep tab). The opposite of No Sleep, to save battery: chosen apps are stopped once the screen has been off for 1 to 60 minutes, and stay closed until you open them. Music, navigation, calls and downloads in progress are not interrupted. Protected apps, clocks and active accessibility services can't be added.
- Both are part of the setup export and import, the health check and the terminal commands.

### Fixed
- The battery log no longer shows a gain in mAh next to "plugged in but drained".
- Home shows the System Watcher as running when it only works for Preserve DPI or the Sleep list.

## v2.1.0 - Why was it closed, night report

### New
- **Why was it closed?** (No Sleep) Android notes a reason each time it closes an app. The No Sleep tab now shows it for each of your apps: swiped away or Clear all, low memory, background cleanup, crash and more, with a tip for the most common one. The No Sleep log and the saved report contain it too. Needs Android 11 or newer.
- **Night report** (Battery) After each night without the charger: battery used, drain per hour, deep sleep, and the apps that used the most, compared with your usual nights.

### Changed
- **Preserve DPI works all day.** Until now the size was only checked around a reboot. The watcher now also checks it about every 2 minutes while the screen is on and sets it again if the system went back to its default. A size you pick yourself in Developer options is left alone.
- **No Sleep status recovers sooner.** The module page kept showing that an app was down for up to 5 minutes after it was running again. It now updates at the watcher's next check.
- When the phone uses more than the charger gives, the log says "plugged in but drained" instead of listing it as a charge.

## v2.0.1 - Preserve DPI and watcher status

### Fixed
- **Preserve DPI also holds when you unlock late.** ColorOS can reset the display size once more at the first unlock. The module now waits for that unlock and checks again, however long it takes.
- **No more false "System Watcher: not running".** After deep sleep the watcher's last sign of life looked too old, although it was running. This also stops needless restarts of the watcher.
- **Restarting the watcher** could leave two copies running, or show a running one as stopped. The Fix button of the health check could cause this.

### Changed
- After a reboot the module page says "starting" while No Sleep apps are being started, instead of showing an error.
- Clearer log: no more 1970 dates, and time spent at a charge limit is shown as "held at 80%".

## v2.0.0 - OverPowered, for all Android

OP now stands for **OverPowered**: the module works on all Android phones and stays optimised for ColorOS and OxygenOS. Nothing changes in your setup on OnePlus, OPPO and realme.

### New
- **Support for other phones (beta).** The brand is detected and its app list is loaded: community lists for Xiaomi, Samsung and Motorola, and a common list for the rest.
- **Brand protection.** More than 140 further system apps and app groups of Xiaomi, Samsung, Pixel, Motorola, Nothing, vivo, Honor and Huawei can't be removed. On these phones, apps that run as part of the system are protected even if no list knows them.
- **Safer defaults on beta phones.** Apps are disabled instead of uninstalled. New list entries start as "caution" and only become "safe" after a test on a real phone.
- **Share your phone's apps** (Profiles). Makes a file with your system apps, without personal apps, and opens the submit page on GitHub.
- **"ColorOS only" labels** on the three options that need ColorOS or OxygenOS. They are locked on other phones.
- Contribution guide, issue forms and the GPL-3.0 licence.

### Fixed
- Battery tab: low currents were shown 1000 times too high on phones that report in microamps.
- No Sleep also finds frozen apps on Android versions that sort them into new groups.

## v1.6.1 - No Sleep after a reboot

### Fixed
- **No Sleep apps start right after the first unlock.** After a reboot, Android keeps app data encrypted until you unlock once, so apps can't run before that. The watcher used to try anyway, and could then leave some apps off for up to a day. It now waits for the unlock and starts them within seconds.
- Failed starts from before a reboot are no longer remembered.

### Changed
- Until the first unlock, the module page says "waiting for first unlock" instead of showing an error.

## v1.6.0 - Health check, update report, new logo

### New
- **Health check** (Home). Tests every option you have turned on, says what is wrong and offers a fix where there is one.
- **Save report.** One text file with the health check, settings, app lists and logs, for troubleshooting. Your private DNS address is left out.
- **System updated** card. After an OTA it shows which removed apps came back, which system apps are new and which are gone. Apps in the bloat list can be removed from there.
- **New logo**, also used as the shortcut icon in managers that support it.
- Terminal: `debloater check`, `debloater report`, `debloater ota`.

### Fixed
- **Converted phones now get the right app list.** Auto goes by the installed system instead of the hardware region, so a China phone on a Global build uses the Global list. If you chose a list by hand, your choice stays.
- **The built-in protected list always applies.** A catalog update can only add to it.
- **Settings saved at the same moment** no longer cancel each other out. v1.5.0 only fixed part of this.

### Safer
- The phone and SMS apps you use as defaults can't be removed until you pick another default.
- Emergency alerts and emergency information are protected.

### Lighter
- The download drops from 358 KB to about 140 KB.

## v1.5.0 - Preserve DPI, Animation Enhance, full audit

### New: Tools > Display and animation
- **Preserve DPI.** Keeps your smallest width after a restart, for ROMs that put it back to the default. It is set early in the boot and checked for one minute.
- **Set the smallest width** from the module, or go back to the default.
- **Animation Enhance.** Sets all three animation scales to 0.5x and keeps them after a restart. Turning it off brings the previous scales back.
- Developer options can stay off. Both options are part of the full setup backup.
- Terminal: `debloater display sw 480`, `display keep on`, `display anim on`, `display reset`.

### Fixed
- Re-apply after an OTA could uninstall apps you had only disabled. It now uses the original method.
- An app on trial that you turned back on in Settings was still uninstalled when the trial ended. It is now kept.
- Importing a setup now uses the imported removal method straight away, and starts or stops the battery logger to match.
- The WebUI could open slowly while a finished trial was being processed.
- The boot-loop guard also covers hidden system features and Preserve DPI. After 3 failed boots it turns them off.
- Battery life figures no longer mix two discharges when the phone was charged while switched off.
- No Sleep handles reinstalled apps correctly and stops trying to start apps that are no longer installed.
- Two tasks starting at the same moment can no longer run together or overwrite each other's settings.

### Faster and lighter
- The watcher and battery logger start fewer processes per check, and the watcher asks Android for the screen state less often.
- The WebUI reads settings and app states in fewer calls.
- The Global catalog has 8 more ColorOS 17 apps.

## v1.4.0 - Battery

### New: Battery tab
- **Health at a glance:** a health ring with state of health from the fuel gauge, charge cycles, real capacity (Qmax) as a share of design, battery age and a genuine-battery check.
- **Now:** live current, power, voltage and temperature, refreshed every 3 seconds while the tab is open. Also input type, charge type, adapter power, and Android's time-to-full or time-to-empty.
- **Battery health details:** design, full-charge and chemical capacity, charge left, gauge % against shown %, deep discharges, gauge status, cell type, made and first-used dates. Everything is read from the OPLUS fuel gauge; values the phone doesn't expose are left out.
- **Wear trend:** a daily health snapshot drawn as a chart, with cycles since tracking began, wear per 100 cycles, and a forecast of when the battery reaches 80%.
- **Battery life:** measured from your own discharges, with screen-on and screen-off drain kept separate. Shows %/h and mA, screen-on time per full charge, how long a full charge lasts with your use, the current discharge and recent sessions.
- **Charging:** every charge logged with start and end %, mAh added, time, peak temperature and input. Also capacity measured from charge added against percent gained, the hottest charge and the highest current.
- **Charging habits:** a 0–100 score with tips. It weighs charges to 95%+, hot charges, deep discharges and long overnight charges.
- **Battery use by app:** Android's own estimate since the last full charge, with time on battery, screen-on time, deep sleep share and mAh per app.
- **Charger driver log:** the raw fields from the OPLUS charger driver.
- **Logger:** reads a few battery files every 2 minutes, only while the phone is awake (every minute while charging). It costs nothing in deep sleep. On by default, can be switched off, and history can be cleared.
- Terminal: `debloater battery report | now | apps | clear`.

## v1.3.4 - Try before removing, Google default apps

### New
- **Try before removing.** In the Remove dialog, tap **Try first** and pick 1, 3 or 7 days.
  - The apps are only disabled for now.
  - When the trial ends they're uninstalled for user 0 automatically, and a notification says so.
  - An **On trial** card on the Home tab shows each app with its time left, plus **Restore** and **Remove now** buttons.
  - Apps restored during the trial simply leave the list.
  - Trials are checked at boot, when the WebUI opens and hourly by the watcher.
  - Terminal: `debloater trial 3 pkg...`, `trial-list`, `trial-end pkg`.
- **Google Phone and Messages as default apps** (Tools > China ROM tools).
  - Sets Google Phone as the phone app and Google Messages as the SMS app, and puts them back at boot if ColorOS switches.
  - Your previous apps are recorded and restored when turned off or when the module is removed.
  - Shows whether each app is installed, with Install / Restore buttons.
  - Terminal: `debloater defaults on|off`.

### Fixed
- A count in the No Sleep status could print an extra "0", which showed as a harmless error in the log.

## v1.3.3 - No Sleep at a glance

### New
- **The module page shows how many No Sleep apps are running**, for example "No Sleep: ✅ 4/4 running" or "⛔ 3/4 running". At bedtime it reads "3/4 running (bedtime, 1 kept 24/7)", because only Aggressive apps are meant to run then.
- **The Home tab status card** shows the same running/selected count.

### Fixed
- The watcher and the WebUI could read the process list while the other was rewriting it, so an app could briefly be seen as not running. The list is now replaced in one step.

## v1.3.2 - Catalog updates, accessibility keeper, battery report

### New
- **Catalog updates from GitHub** (Profiles tab). The app lists and profiles can be updated without a module update.
  - **Check for updates** downloads the latest lists. The WebUI also checks quietly once a day.
  - Every file is verified before anything is replaced. **Use bundled** switches back at any time.
  - A module update starts fresh with its own lists.
- **Keep accessibility services on** (No Sleep tab). ColorOS turns accessibility services off when it closes their app. Switch one on here and the watcher turns it back on within a minute.
  - Works even with no No Sleep apps.
  - Terminal: `debloater nosleep a11y list | keep | unkeep`.
- **Watcher battery use** (No Sleep tab) shows, measured from the system:
  - checks per hour;
  - CPU time used (including everything the watcher ran) and the share of one CPU core;
  - how many times it revived apps and turned services back on since boot.

## v1.3.1 - Automatic care and faster start

### New
- **Optimise automatically after a system update** (Tools > Optimise apps, on by default).
  - After an OTA, Optimise apps runs once by itself the next time the phone is charging with the screen off (battery 20% or more, steady for 20 minutes).
  - It checks every 10 minutes only until the new build is optimised, then stops. If Android cancels the job, it tries again later, up to 3 times.
  - The module page shows "System optimised: ⛔ (auto when charging)" while it waits.
- **Back up before every change** (Backup tab, on by default).
  - A full setup file is saved before each removal, restore or setup import, and the newest 5 are kept in `/sdcard/debloater/backups`.
  - They appear under Scan for files as "Auto backup" and can be imported to go back.

### Faster
- **The WebUI opens instantly.** It shows the last known state at once and refreshes in the background, instead of waiting for the package scan on every start.
- The module-page status line is updated in the background when the WebUI opens, not before it.

## v1.3.0 - Full setup backup and Google app checks

### New
- **Full setup export and import** (Backup tab). One file holds everything: settings, Private DNS, removed apps, No Sleep apps and their modes, and your custom profiles.
  - Export saves to `/sdcard/debloater/exports` with a copy in Download.
  - Import shows what the file holds and which phone it came from. You pick the parts to bring in (settings, DNS, profiles, No Sleep, removed apps), and it runs with live progress.
  - Importing only adds. Apps not in the file are left as they are, and apps that aren't on this phone are skipped.
  - Boot-time settings in the file (GMS restrictions, Hold power for Gemini) bring up the reboot prompt.
  - Setup files are recognised by Scan for files and by Import setup.
  - Terminal: `debloater setup-export`, `setup-show FILE`, `setup-import FILE [--only settings,dns,profiles,nosleep,removed]`.
- **Google app checks for AI and gestures.** The card lists the apps each feature needs (Google Play services, Google app, Gemini, Play Store) with their live state: installed, not installed, removed or disabled.
  - **Restore** or **Enable** brings back an app that was removed or disabled, including apps removed by OP Debloater.
  - **Install** opens the Play Store page, and the list re-checks when you come back.
  - Turning on Hold power for Gemini or Circle to Search without the required apps opens a dialog to install or restore them first.
  - Without the Gemini app, the card says that Google Assistant opens instead.
- **Protection:** while an AI feature is on, the Google app and Gemini can't be removed by mistake.
- The module status line shows "Google app missing" if it disappears while Hold power for Gemini is on.

## v1.2.1 - Reboot required detection

### Fixed
- **"Reboot to apply" could stay on after rebooting.** At every boot the module now records which boot-time options it actually applied, and compares them with your settings. An option only shows "reboot required" until the reboot that applies it, and never after.

### New
- **Reboot required banner** at the top of the WebUI, naming the settings that wait for a reboot, with a **Reboot now** button.
- Turning on Hold power for Gemini or Remove CN GMS restrictions now asks whether to reboot now or later.
- Status texts and the module page say "reboot required" for these options. If the ROM's feature file can't be patched, the module page says so instead of showing a tick.
- Terminal: `debloater pending` (settings waiting for a reboot) and `debloater reboot`.

## v1.2.0 - AI and gestures

### New
- **Hold power for Gemini** (Tools > AI and gestures). Long-press the power button to open Gemini instead of Breeno, with the normal vibration.
  - Uses ColorOS's own Gemini path: no LSPosed or Xposed needed.
  - Hides the region feature that sends the power key to Breeno, at boot and systemless. Turn it off and reboot to undo.
  - Makes Gemini the default assistant and sets the power key to "assistant". The original assistant and settings are recorded and restored exactly when turned off or when the module is removed.
  - Re-applied at boot if the ROM resets it.
  - Works on China and Global ROMs with the Google app installed.
- **Circle to Search on the gesture bar.** A switch for the built-in long-press on the gesture bar or home key.
  - The card shows whether this system supports it. On the China system build, ColorOS uses this gesture for its own screen recognition, so it is not offered there.
- **Module status line** shows "Gemini key" when the power key option is on.

### Changed
- The systemless feature patcher (used by Remove CN GMS restrictions) now also handles ColorOS feature files, and applies all enabled options in one pass.

## v1.1.6 - China ROM tools and lighter watcher

### Fixed
- **Module page kept showing "System optimised: ⛔" after Optimise apps finished.** On KernelSU, SukiSU, KSU Next and APatch the status line is now set through the root manager's own live-description setting, which the module page reads directly. module.prop is still updated for Magisk. Every change is written to the log.

### New
- **China ROM tools** (Tools tab):
  - Remove CN GMS restrictions (moved here).
  - **Reliable Google push:** keeps Google Play services out of Doze and the app freezer 24/7, so notifications arrive on time. Shows up in No Sleep as Aggressive.
  - **Global connection check and time:** Wi-Fi internet check and clock sync use Google's servers instead of servers in China. Original values are recorded and restored when turned off or when the module is removed. Re-applied at boot if an OTA resets them.
  - On a China ROM, the card points out which tools are still off.
- **Converted phone detection:** a Global model running the China ROM (or the other way round) is recognised from its model number and shown on the Home tab.

### Faster, lighter on battery
- The watcher checks only every 5 minutes when nothing needs to be awake (bedtime, low battery), instead of every minute.
- The watcher reads all settings in one pass instead of starting six processes per check.
- GMS status and ROM detection are worked out once per boot and cached.
- The status line is only rewritten when something changed.

## v1.1.5 - Live status

### New
- **Live status on the module page.** The long description is replaced by a status line that updates itself:
  - System Watcher: ✅ running, or ⛔ not running / no apps / turned off
  - System optimised: ✅ if Optimise apps has run on the current system build, ⛔ after an OTA until you run it again
  - GMS restrictions: ✅ removed or none, ⛔ active
  - Debloated: number of apps removed
  - No Sleep: number of apps kept awake

  The line updates at boot, after every change, and every few minutes from the watcher.
- **Status card on the Home tab** with the same three checks. Tap a row to jump to its setting.
- The Optimise apps card shows whether the current system build has been optimised.

### Changed
- Wording across the app and changelog is cleaned up to describe features only.

## v1.1.4 - No Sleep watcher fix and CN GMS unlock

### Fixed
- **No Sleep watcher could silently stop after a reboot.**
  - It saved its process number on `/data`, and after a reboot Android can give that number to a different process. The module then believed the watcher was still running, so it never started it, and the stale lock made every check skip.
  - Apps such as microG stayed "awake" but not running.
  - The watcher now checks that the process really is the watcher, clears old state at every boot, and keeps a heartbeat. If it ever hangs, it is restarted automatically.
- **Same process-number check for debloat tasks**, so a stale lock can't make the WebUI report "busy" forever.
- **"Package service not responding" right after boot:** the boot-time re-apply now waits up to 45 seconds for Android to be ready.
- **Optimise apps:** a run that Android cancelled is now shown as stopped, not as done.

### New
- **Remove CN GMS restrictions** (Tools tab, China ColorOS):
  - Hides the two system flags (`cn.google.services`, `com.google.android.feature.services_updater`) that make Google Play services and Google apps run in a restricted China mode. Done systemless at boot.
  - Nothing on the system partitions is changed. Turn it off and reboot to undo.
  - The card shows whether the restriction is active or removed.
- Terminal: `su -c debloater gms on|off|status`.

## v1.1.3 - Optimise apps

### New
- **Optimise apps** in the Tools tab: recompiles all apps the same way Android does overnight (`bg-dexopt-job`). Not needed on Android 14 and later, but handy right after an OTA if apps feel slow.
  - Takes 5-15 minutes, runs in the background with a live timer, and can be stopped.
  - Asks first if the phone isn't charging, and refuses below 15% battery.
  - Shows when it last ran and how long it took.
- Terminal: `su -c debloater dexopt` (add `--force` to run without the charger).

### Fixed
- Background tasks started from the WebUI (applying profiles, restoring) no longer keep the WebUI waiting until they finish. Long tasks now show live progress from the start.

## v1.1.2 - No Sleep smart start

### Fixed
- **No Sleep did not start apps** that don't listen for the boot signal (for example YouTube, YouTube Music and microG), so they stayed closed until you opened them by hand.

### New
- **Smart start**: every minute (30 s with Aggressive apps) the watcher checks each app. If an app is running, nothing happens. If it isn't, the watcher starts it:
  1. silently, through one of the app's content providers (no screen, works for most apps);
  2. then through the boot signal;
  3. if neither works, by opening the app and going straight back to the home screen. By default this only happens while the screen is off, so it never interrupts you. It can be set to *Any time* or *Never*.
- Apps that can only be started by opening them are remembered, so no time is wasted on silent attempts every minute. The memory is refreshed daily.
- **Start now** button for apps that aren't running, and a tag showing how each app is started.
- At bedtime the watcher leaves Optimised apps alone. Aggressive apps are still checked 24/7.

## v1.1.1 - OTA update fix

### Fixed
- **Module updates from the root manager failed with "Download failed".**
  - KernelSU-based managers (KernelSU, SukiSU, BakaSU, KSU Next) save the update as `<module name>-<version>.zip`.
  - The old name `OP Debloater - ColorOS / OxygenOS` contained a `/`, which the manager treats as a folder, so the file could not be saved.
  - The module is now named `OP Debloater - ColorOS and OxygenOS`.
- If you are on v1.0.0 or v1.1.0, flash this zip once by hand. In-app updates work from v1.1.1 onward.

## v1.1.0 - COS GLO catalog and No Sleep

### New
- **COS CN / COS GLO catalogs.**
  - The Global (and OxygenOS) catalog is new, built from a ColorOS 17 Global dump (CPH2653, EX01): 147 entries, 136 of them present on that device.
  - The CN catalog is unchanged.
  - The catalog is picked automatically from the phone's region, and you can switch it on the Profiles tab (Auto / COS CN / COS GLO).
- **GLO profiles:** Minimal, Recommended, AI (OnePlus AI suite, Gemini, AICore, System Intelligence), Aggressive, Google Extras and **CN Preloads**. CN Preloads covers 20 Chinese apps preloaded on some Global builds: Douyin, Taobao, Alipay, UC, Baidu, Bilibili and others.
- **No Sleep**, a new tab that keeps chosen apps alive in the background.
  - **Optimised** (day window, 07:00–22:00 by default) or **Aggressive** (24/7), set per app.
  - While awake: exempt from battery optimisation and Doze, background running allowed, standby bucket kept active, hibernation off.
  - Watcher: thaws frozen apps, restarts killed apps (rate-limited), and gives Aggressive apps a lower memory-kill priority.
  - Stays awake at night while charging (optional). Low-battery pause (15% by default).
  - Original battery settings are restored exactly when an app is removed, when No Sleep is turned off, or when the module is uninstalled.
  - Survives reboots: the watcher starts after boot.
  - Add apps from the No Sleep tab (with suggestions found on the phone) or from an Apps selection (More → Keep awake).
- **Terminal:** `debloater nosleep ...` and `debloater config set rom auto|cn|glo`.

### Changed
- `data/catalog.tsv` is renamed to `data/catalog-cn.tsv`, and `profiles.conf` gains a ROM column.
- The header shows the active catalog, and apps kept awake show a *no sleep* badge in the Apps list.

### Removed
- Leftover v0.x files: `common/`, `config.sh`, `debloat/`, `my debloat list/`, and the old WebUI scripts.

## v1.0.0 🚀 – Full rewrite for ColorOS / OxygenOS 15–17

### New
- **New WebUI** with Home, Apps, Profiles, Backup and Tools tabs.
  - App manager: search, System/User and state filters, risk badges, multi-select, "select visible".
  - Live job progress, with per-app results.
  - App names and icons on KernelSU-family managers that provide the package-info API.
- **Uninstall for user 0 with automatic fallback.** If the ROM refuses an uninstall, the app is disabled; if that is refused too, it is suspended. A *Disable only* mode is also available.
- **APK backup** of non-system apps before uninstalling, so they can be restored.
- **Profiles:** Minimal, Recommended, Aggressive, Breeno / AI, CN Ecosystem, Google Extras, plus custom profiles saved from any selection.
- **Export / Import:** JSON + `.list` export, and import from JSON, `.list`, `pm list` output, pasted text or the file picker.
- **Undo last removal**, **Restore everything**, and **Re-apply after OTA** (manual, or automatic on boot).
- **Boot-loop guard:** 3 unfinished boots in a row restore everything automatically.
- **Restore on module uninstall** (on by default).
- **Protected list:** core system, OPLUS core, GMS, root managers, plus your current launcher and keyboard.
- **New package catalog** (~180 entries) with risk levels, covering CN and Global/OxygenOS, and checked against a real ColorOS 16/17 device dump (Quick Apps, AI Memory, AI Wallpaper, Tencent SOTER, OHome, Baidu keyboard, Privacy Sandbox services and more).
- **Magisk support:** a proper installer and the Action button (re-applies your removals).
- **More DNS presets:** Mullvad, Cloudflare, Quad9, NextDNS and custom hosts.

### Fixed
- The terminal launcher passed a literal `$@` instead of your arguments. It has been rewritten.
- `update-binary` was a stub (`exit 0`). It is now the standard Magisk module installer.
- Package lists had drifted apart across 4 copies (for example `com.oppo.ads` vs `com.opos.ads`). There is now one catalog.
- "Failed transaction" errors from `cmd package` output: output is now piped, and stdin is closed for read loops.
- The WebUI used the blocking `exec` and `dumpsys` per app, which caused freezes. Both are replaced with async exec and one-call package listing.
- `disabled.list` only ever grew. Real state is now tracked in `/data/adb/op-debloat/state.tsv`.

### Removed
- Old template files (`config.sh`, `common/`), the unused 32-bit `aapt`, and old WebUI builds.

### Migration
- v0.x `disabled.list` is imported into the new state, so those apps can still be restored. v0.x `disable.list` becomes a custom profile.


## v0.9.4 🚀 - Added Webui for Quick optimisation from root manager

### WebUI

  Added: Full Restore option in WebUI.

  Full Restore behavior (hard-coded):

  Re-enables all apps disabled by Default Optimise list.

  Re-enables all apps disabled by Breeno Disable (full Breeno suite).

  Runs in the same stable flow as Default Optimise (no list detection, no extra menus).

### Stability / UX

  Simplified WebUI menu to keep only the reliable actions.

  Kept the clean layout, logo header, and version display.

  Improved execution consistency by avoiding large output/list parsing that caused freezes.



## v0.6.2 🚀 – Universal Root Manager Compatibility

### Added
- **Universal boot-time permission & fallback execution fix**
  - Ensures the `debloater` binary is executable on every boot (`chmod 0755`) across common module locations:
    - `/data/adb/modules/debloater_systemless_x1/system/bin/debloater` (Magisk / compat)
    - `/data/adb/ksu/modules/debloater_systemless_x1/system/bin/debloater` (KernelSU / KSU Next)
    - `/data/adb/apatch/modules/debloater_systemless_x1/system/bin/debloater` (APatch, best-effort)
  - Creates a **PATH-independent fallback launcher** at:
    - `/data/local/tmp/debloater`
  - Optionally installs a helper copy to:
    - `/data/local/bin/debloater` (only if `/data/local/bin` exists)

- **Root manager detection (best-effort) for diagnostics**
  - Displays an inferred `RootMgr` value in the terminal banner to help identify the active root environment.

### Fixed
- **Resolved `debloater: inaccessible or not found`** issues seen on certain root managers/compat layers (notably SukiSU Ultra / Magisk-compat installs) where install-time `set_perm` may not apply correctly.

### Notes
- No changes were made to debloat/restore logic, package lists, or menu workflows.
- Module remains systemless and OTA-safe; changes are limited to execution reliability across root managers.




## v0.6.0 🚀 (AdGuard-DNS added + optimise the code)

### Added
- **AdGuard DNS (Private DNS helper)**  
  - New main menu option: `8. AdGuard DNS (Private DNS helper)`.
  - Uses Android’s global Private DNS settings via the `settings` tool:
    - `settings put global private_dns_mode …`
    - `settings put global private_dns_specifier …`
  - Options:
    - `1` – Set **AdGuard DNS** (`dns.adguard-dns.com`).
    - `2` – Set **AdGuard Family DNS** (`family.adguard-dns.com`) for additional blocking.
    - `3` – Reset to **Automatic / opportunistic** (Android default).
  - Shows current and updated Private DNS mode/host so users can verify what’s applied.
  - Respects ROMs where `settings` is missing by gracefully exiting with a message instead of breaking.


## v0.5.0 🚀 (Major bug Fixed + New feature)
-Fixed the logic bugs for disabled list caching issue
- Added `CN_bloat-list.list` reference file under `/sdcard/debloater`:
  - Categorised CN bloat by sections (Ads & Store, CN Browser/Web, CN Media & Extras, Ecosystem & Services, Breeno/AI).
  - Intended as a master reference so users can copy package names into `disable.list`, `cn_ecosystem.list`, or other profiles.
- Extended profile initialisation to always create `CN_bloat-list.list` on first run if missing.
- Improved install-time script:
  - Now reads device model (`ro.product.model` / `ro.product.device`) and Android release (`ro.build.version.release`) and prints them during flashing.
- Updated metadata to `version=v0.5.0`, `versionCode=500` and clarified OTA-safe, systemless design in `module.prop`.
- Reworked list-based operations to match the behaviour of hardcoded flows:
  - Introduced `build_pkg_list_from_file()` to sanitise `.list` files (strip comments, Windows `\r`, extra whitespace, blank lines).
  - Switched from `while read` loops to `for pkg in $pkg_list` using a space-flattened list, avoiding hangs and mis-parsing on some Android shells.
- Unified disable/enable logic:
  - `apply_disable_from_profile()` and `apply_enable_from_profile()` now share the same loop pattern and summary reporting as Default Optimise / Force Breeno.
- Kept all debloating logic systemless and user-space only (no direct `/system` writes).
- Introduced structured, profile-driven debloat engine:
  - Default Optimise Apps: hardcoded, curated ColorOS CN bloat set (ads, store, CN browser, media, ecosystem).
  - Force Breeno Disable: hardcoded Breeno/AI package set with triple-disable (user + global + suspend).
- Added profile auto-init under `/sdcard/debloater`:
  - `disable.list` – default disable profile for ColorOS 16 CN.
  - `cn_ecosystem.list` – extended ecosystem profile (user-editable).
  - `breeno_minimal.list` – Breeno/AI package reference.
  - `coloros16_reference.list` – documentation-only reference list.
  - `enabled.list` – user-maintained restore helper.
  - `disabled.list` – dynamic log of packages actually disabled by the module.
- Implemented tracking helpers:
  - `record_disabled_pkg()` appends successfully disabled packages to `disabled.list` (no duplicates).
  - `record_enabled_pkg()` appends successfully enabled packages to `enabled.list`.
- Added debug logging:
  - `debloater_debug.log` in `/sdcard/debloater` capturing each pm/cmd call, return codes, and profile processing for troubleshooting.
- New main menu layout focusing on:
  - Default optimise, profile-based debloat/restore, full restore, package listing, and basic update stub.


## v0.4.1 🚀 (Minor fixes)
-Fixes code bugs
-Fixes logic bugs

## v0.4.0 – Major Upgrade (Recommended Update)
🚀 New Features

Automatic template generation
Creates the full set of debloat profiles on first run:

disable.list

cn_ecosystem.list

breeno_minimal.list

coloros16_reference.list

enabled.list

Full Restore (List-Based)
Restores all packages found in:

disable.list

cn_ecosystem.list

breeno_minimal.list
Writes restored apps into:

enabled.list

Force Breeno Disable (Advanced)
Aggressive Breeno/AI kill routine:

pm disable-user

pm disable

cmd package suspend (if supported)
Useful for stubborn Breeno services that auto-reappear.

App Visibility Tools

List all installed packages

List disabled packages (pm list packages -d)

GitHub Auto-Update Checker

Automatically checks for new releases from
ox1d3x3/op-debloat

Compares semantic version numbers

Provides download link for latest release

✨ Improvements

Now always visible in Magisk / KSU / APatch installers

Dynamic info:

Device model

Android version

Root manager type

Shows:

Device

Android version

Root environment

Module ID & version

No more false “not installed” messages
Removed pm path dependency → ColorOS was hiding packages.
Now relies on direct pm disable-user / pm enable status.

Cleaner Folder & Naming Logic

Uses /sdcard/debloater/

Profiles are readable, editable, user-friendly

Safer System Behavior

No background services

No daemons

No loops

No battery drain

Purely on-demand execution






## v0.3.7
- Added dedicated **Breeno / AI profiles**:
  - `breeno_ai_minimal.list` – disables only the visible Breeno assistant / voice front-end:
    - `com.heytap.speechassist`
    - `com.oplus.ovoicemanager`
    - `com.oplus.ovoicemanager.wakeup`
    - Safer option if you just want the Breeno UI gone but keep most AI backend intact.
  - `breeno_ai_aggressive.list` – nukes the full Breeno / AI stack:
    - Front-end: speech assistant, voice manager, wakeup, AI call, AI writer, AI widgets, AI unit, OBrain.
    - Backend engines: `com.oplus.deepthinker`, `com.oplus.metis`, `com.oplus.matrix`, `com.oplus.atlas`.
    - Gives a “Breeno OFF everywhere” experience but may affect system AI features.
- Both Breeno profiles are shipped as **templates** and auto-copied to `/sdcard/debloater` on first run
  (or via “Restore default profiles”), and can be toggled with:
  - **Disable**: Main menu → Option 1 → select Breeno profile.
  - **Re-enable**: Main menu → Option 2 → select the same profile.
- Improved **“Full restore from log”** behaviour:
  - Cleans CRLF and stray whitespace from package names read from `debloater_disable.log`.
  - If `pm path` reports a package “not installed”, it now **still attempts** `pm enable --user 0 <pkg>`
    instead of silently skipping.
  - Logs outcomes as `ENABLE_FROM_LOG_OK` / `ENABLE_FROM_LOG_FAIL` for better traceability.
  - Fixes cases where apps were actually present but were being skipped as “not found”.
- Template/profile handling:
  - Ensures all built-in `.list` templates (default CN debloat, ecosystem, ColorOS 16 ref, Breeno profiles)
    are written to the module’s `templates/` directory at install time and copied to `/sdcard/debloater`
    when the CLI runs the first time.
