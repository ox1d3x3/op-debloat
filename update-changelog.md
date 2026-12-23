## v1.6.1 - No Sleep after a reboot

### Fixed
- **No Sleep apps start right after the first unlock.** After a reboot, Android keeps app data encrypted until you unlock once, so apps can't run before that. The watcher used to try anyway, and could then leave some apps off for up to a day. It now waits for the unlock and starts them within seconds.
- Failed starts from before a reboot are no longer remembered.

### Changed
- Until the first unlock, the module page says "waiting for first unlock" instead of showing an error.
