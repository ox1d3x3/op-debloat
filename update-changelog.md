## v1.3.2 - Catalog updates, accessibility keeper, battery report

### New
- **Catalog updates from GitHub** (Profiles tab). The app lists and profiles can be updated without a module update.
  - **Check for updates** downloads the latest lists. The WebUI also checks quietly once a day.
  - Every file is verified before anything is replaced. **Use bundled** switches back at any time.
  - A module update starts fresh with its own lists.
- **Keep accessibility services on** (No Sleep tab). ColorOS turns accessibility services off when it closes their app. Switch one on here and the watcher turns it back on within a minute.
  - Works even with no No Sleep apps.
  - Terminal: `debloater nosleep a11y list | keep | unkeep`.
- **Watcher battery use** (No Sleep tab) shows, measured from the system:
  - checks per hour;
  - CPU time used (including everything the watcher ran) and the share of one CPU core;
  - how many times it revived apps and turned services back on since boot.
