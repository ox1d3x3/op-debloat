## v2.2.0 - Freeze apps and Sleep list

### New
- **Freeze apps.** Select apps on the Apps tab and tap Freeze: they can't run and leave the launcher, but nothing is uninstalled and their data stays. Frozen apps are listed on the Home tab with one-tap Unfreeze. They are counted separately from removed apps, and the boot-loop guard, Restore everything and removing the module turn them on again.
- **Sleep list** (No Sleep tab). The opposite of No Sleep, to save battery: chosen apps are stopped once the screen has been off for 1 to 60 minutes, and stay closed until you open them. Music, navigation, calls and downloads in progress are not interrupted. Protected apps, clocks and active accessibility services can't be added.
- Both are part of the setup export and import, the health check and the terminal commands.

### Fixed
- The battery log no longer shows a gain in mAh next to "plugged in but drained".
- Home shows the System Watcher as running when it only works for Preserve DPI or the Sleep list.
