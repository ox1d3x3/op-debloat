## v1.3.0 - Full setup backup and Google app checks

### New
- **Full setup export and import** (Backup tab). One file holds everything: settings, Private DNS, removed apps, No Sleep apps and their modes, and your custom profiles.
  - Export saves to `/sdcard/debloater/exports` with a copy in Download.
  - Import shows what the file holds and which phone it came from. You pick the parts to bring in (settings, DNS, profiles, No Sleep, removed apps), and it runs with live progress.
  - Importing only adds. Apps not in the file are left as they are, and apps that aren't on this phone are skipped.
  - Boot-time settings in the file (GMS restrictions, Hold power for Gemini) bring up the reboot prompt.
  - Setup files are recognised by Scan for files and by Import setup.
  - Terminal: `debloater setup-export`, `setup-show FILE`, `setup-import FILE [--only settings,dns,profiles,nosleep,removed]`.
- **Google app checks for AI and gestures.** The card lists the apps each feature needs (Google Play services, Google app, Gemini, Play Store) with their live state: installed, not installed, removed or disabled.
  - **Restore** or **Enable** brings back an app that was removed or disabled, including apps removed by OP Debloater.
  - **Install** opens the Play Store page, and the list re-checks when you come back.
  - Turning on Hold power for Gemini or Circle to Search without the required apps opens a dialog to install or restore them first.
  - Without the Gemini app, the card says that Google Assistant opens instead.
- **Protection:** while an AI feature is on, the Google app and Gemini can't be removed by mistake.
- The module status line shows "Google app missing" if it disappears while Hold power for Gemini is on.
