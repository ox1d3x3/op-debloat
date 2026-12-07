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
  - Hides the two system flags (`cn.google.services`, `com.google.android.feature.services_updater`) that make Google Play services and Google apps run in a restricted China mode. This is the same fix as Coogle and unlock-cn-gms, done systemless at boot.
  - Nothing on the system partitions is changed. Turn it off and reboot to undo.
  - The card shows whether the restriction is active or removed.
- Terminal: `su -c debloater gms on|off|status`.
