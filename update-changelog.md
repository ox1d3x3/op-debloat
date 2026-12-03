## v1.1.3 - Optimise apps

### New
- **Optimise apps** in the Tools tab: recompiles all apps the same way Android does overnight (`bg-dexopt-job`). Not needed on Android 14 and later, but handy right after an OTA if apps feel slow.
  - Takes 5-15 minutes, runs in the background with a live timer, and can be stopped.
  - Asks first if the phone isn't charging, and refuses below 15% battery.
  - Shows when it last ran and how long it took.
- Terminal: `su -c debloater dexopt` (add `--force` to run without the charger).

### Fixed
- Background tasks started from the WebUI (applying profiles, restoring) no longer keep the WebUI waiting until they finish. Long tasks now show live progress from the start.
