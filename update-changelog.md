## v2.1.0 - Why was it closed, night report

### New
- **Why was it closed?** (No Sleep) Android notes a reason each time it closes an app. The No Sleep tab now shows it for each of your apps: swiped away or Clear all, low memory, background cleanup, crash and more, with a tip for the most common one. The No Sleep log and the saved report contain it too. Needs Android 11 or newer.
- **Night report** (Battery) After each night without the charger: battery used, drain per hour, deep sleep, and the apps that used the most, compared with your usual nights.

### Changed
- **Preserve DPI works all day.** Until now the size was only checked around a reboot. The watcher now also checks it about every 2 minutes while the screen is on and sets it again if the system went back to its default. A size you pick yourself in Developer options is left alone.
- **No Sleep status recovers sooner.** The module page kept showing that an app was down for up to 5 minutes after it was running again. It now updates at the watcher's next check.
- When the phone uses more than the charger gives, the log says "plugged in but drained" instead of listing it as a charge.
