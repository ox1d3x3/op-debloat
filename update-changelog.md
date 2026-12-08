## v1.2.1 - Reboot required detection

### Fixed
- **"Reboot to apply" could stay on after rebooting.** At every boot the module now records which boot-time options it actually applied, and compares them with your settings. An option only shows "reboot required" until the reboot that applies it, and never after.

### New
- **Reboot required banner** at the top of the WebUI, naming the settings that wait for a reboot, with a **Reboot now** button.
- Turning on Hold power for Gemini or Remove CN GMS restrictions now asks whether to reboot now or later.
- Status texts and the module page say "reboot required" for these options. If the ROM's feature file can't be patched, the module page says so instead of showing a tick.
- Terminal: `debloater pending` (settings waiting for a reboot) and `debloater reboot`.
