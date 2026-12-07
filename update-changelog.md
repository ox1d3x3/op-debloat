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
