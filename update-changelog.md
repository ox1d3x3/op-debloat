## v1.3.3 - No Sleep at a glance

### New
- **The module page shows how many No Sleep apps are running**, for example "No Sleep: ✅ 4/4 running" or "⛔ 3/4 running". At bedtime it reads "3/4 running (bedtime, 1 kept 24/7)", because only Aggressive apps are meant to run then.
- **The Home tab status card** shows the same running/selected count.

### Fixed
- The watcher and the WebUI could read the process list while the other was rewriting it, so an app could briefly be seen as not running. The list is now replaced in one step.
