## v1.1.2 - No Sleep smart start

### Fixed
- **No Sleep did not start apps** that don't listen for the boot signal (for example YouTube, YouTube Music and microG), so they stayed closed until you opened them by hand.

### New
- **Smart start**: every minute (30 s with Aggressive apps) the watcher checks each app. If an app is running, nothing happens. If it isn't, the watcher starts it:
  1. silently, through one of the app's content providers (no screen, works for most apps);
  2. then through the boot signal;
  3. if neither works, by opening the app and going straight back to the home screen. By default this only happens while the screen is off, so it never interrupts you. It can be set to *Any time* or *Never*.
- Apps that can only be started by opening them are remembered, so no time is wasted on silent attempts every minute. The memory is refreshed daily.
- **Start now** button for apps that aren't running, and a tag showing how each app is started.
- At bedtime the watcher leaves Optimised apps alone. Aggressive apps are still checked 24/7.
