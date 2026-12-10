## v1.4.0 - Battery

### New: Battery tab
- **Health at a glance:** a health ring with state of health from the fuel gauge, charge cycles, real capacity (Qmax) as a share of design, battery age and a genuine-battery check.
- **Now:** live current, power, voltage and temperature, refreshed every 3 seconds while the tab is open. Also input type, charge type, adapter power, and Android's time-to-full or time-to-empty.
- **Battery health details:** design, full-charge and chemical capacity, charge left, gauge % against shown %, deep discharges, gauge status, cell type, made and first-used dates. Everything is read from the OPLUS fuel gauge; values the phone doesn't expose are left out.
- **Wear trend:** a daily health snapshot drawn as a chart, with cycles since tracking began, wear per 100 cycles, and a forecast of when the battery reaches 80%.
- **Battery life:** measured from your own discharges, with screen-on and screen-off drain kept separate. Shows %/h and mA, screen-on time per full charge, how long a full charge lasts with your use, the current discharge and recent sessions.
- **Charging:** every charge logged with start and end %, mAh added, time, peak temperature and input. Also capacity measured from charge added against percent gained, the hottest charge and the highest current.
- **Charging habits:** a 0–100 score with tips. It weighs charges to 95%+, hot charges, deep discharges and long overnight charges.
- **Battery use by app:** Android's own estimate since the last full charge, with time on battery, screen-on time, deep sleep share and mAh per app.
- **Charger driver log:** the raw fields from the OPLUS charger driver.
- **Logger:** reads a few battery files every 2 minutes, only while the phone is awake (every minute while charging). It costs nothing in deep sleep. On by default, can be switched off, and history can be cleared.
- Terminal: `debloater battery report | now | apps | clear`.
