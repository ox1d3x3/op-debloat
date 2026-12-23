## v2.0.0 - OverPowered, for all Android

OP now stands for **OverPowered**: the module works on all Android phones and stays optimised for ColorOS and OxygenOS. Nothing changes in your setup on OnePlus, OPPO and realme.

### New
- **Support for other phones (beta).** The brand is detected and its app list is loaded: community lists for Xiaomi, Samsung and Motorola, and a common list for the rest.
- **Brand protection.** More than 140 further system apps and app groups of Xiaomi, Samsung, Pixel, Motorola, Nothing, vivo, Honor and Huawei can't be removed. On these phones, apps that run as part of the system are protected even if no list knows them.
- **Safer defaults on beta phones.** Apps are disabled instead of uninstalled. New list entries start as "caution" and only become "safe" after a test on a real phone.
- **Share your phone's apps** (Profiles). Makes a file with your system apps, without personal apps, and opens the submit page on GitHub.
- **"ColorOS only" labels** on the three options that need ColorOS or OxygenOS. They are locked on other phones.
- Contribution guide, issue forms and the GPL-3.0 licence.

### Fixed
- Battery tab: low currents were shown 1000 times too high on phones that report in microamps.
- No Sleep also finds frozen apps on Android versions that sort them into new groups.
