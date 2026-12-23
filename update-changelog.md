## v1.6.0 - Health check, update report, new logo

### New
- **Health check** (Home). Tests every option you have turned on, says what is wrong and offers a fix where there is one.
- **Save report.** One text file with the health check, settings, app lists and logs, for troubleshooting. Your private DNS address is left out.
- **System updated** card. After an OTA it shows which removed apps came back, which system apps are new and which are gone. Apps in the bloat list can be removed from there.
- **New logo**, also used as the shortcut icon in managers that support it.
- Terminal: `debloater check`, `debloater report`, `debloater ota`.

### Fixed
- **Converted phones now get the right app list.** Auto goes by the installed system instead of the hardware region, so a China phone on a Global build uses the Global list. If you chose a list by hand, your choice stays.
- **The built-in protected list always applies.** A catalog update can only add to it.
- **Settings saved at the same moment** no longer cancel each other out. v1.5.0 only fixed part of this.

### Safer
- The phone and SMS apps you use as defaults can't be removed until you pick another default.
- Emergency alerts and emergency information are protected.

### Lighter
- The download drops from 358 KB to about 140 KB.
