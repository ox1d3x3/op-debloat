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
