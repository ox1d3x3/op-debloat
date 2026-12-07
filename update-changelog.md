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
