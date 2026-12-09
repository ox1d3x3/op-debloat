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
