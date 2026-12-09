## v1.3.4 - Try before removing, Google default apps

### New
- **Try before removing.** In the Remove dialog, tap **Try first** and pick 1, 3 or 7 days.
  - The apps are only disabled for now.
  - When the trial ends they're uninstalled for user 0 automatically, and a notification says so.
  - An **On trial** card on the Home tab shows each app with its time left, plus **Restore** and **Remove now** buttons.
  - Apps restored during the trial simply leave the list.
  - Trials are checked at boot, when the WebUI opens and hourly by the watcher.
  - Terminal: `debloater trial 3 pkg...`, `trial-list`, `trial-end pkg`.
- **Google Phone and Messages as default apps** (Tools > China ROM tools).
  - Sets Google Phone as the phone app and Google Messages as the SMS app, and puts them back at boot if ColorOS switches.
  - Your previous apps are recorded and restored when turned off or when the module is removed.
  - Shows whether each app is installed, with Install / Restore buttons.
  - Terminal: `debloater defaults on|off`.

### Fixed
- A count in the No Sleep status could print an extra "0", which showed as a harmless error in the log.
