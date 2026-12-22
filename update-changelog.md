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
