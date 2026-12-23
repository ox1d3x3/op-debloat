## v2.0.1 - Preserve DPI and watcher status

### Fixed
- **Preserve DPI also holds when you unlock late.** ColorOS can reset the display size once more at the first unlock. The module now waits for that unlock and checks again, however long it takes.
- **No more false "System Watcher: not running".** After deep sleep the watcher's last sign of life looked too old, although it was running. This also stops needless restarts of the watcher.
- **Restarting the watcher** could leave two copies running, or show a running one as stopped. The Fix button of the health check could cause this.

### Changed
- After a reboot the module page says "starting" while No Sleep apps are being started, instead of showing an error.
- Clearer log: no more 1970 dates, and time spent at a charge limit is shown as "held at 80%".
