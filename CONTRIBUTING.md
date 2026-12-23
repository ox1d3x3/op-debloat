# Add your phone

OP Debloater picks an app list for the phone it runs on. Most brands need help from people who own one.

## The easy way: send your app file

1. Open the WebUI and go to **Profiles > Share your phone's apps**.
2. Tap **Make the file**. It is saved in `Download`.
3. Open the file once and check it. It lists system apps only: no apps you installed, no accounts, no serial number.
4. Tap **Submit on GitHub** and attach the file.

## With a pull request

Edit the list of your brand in `data/`:

| Phone | File |
|---|---|
| ColorOS, China | `catalog-cn.tsv` |
| ColorOS Global, OxygenOS, realme UI | `catalog-glo.tsv` |
| Xiaomi, Redmi, POCO | `catalog-xiaomi.tsv` |
| Samsung | `catalog-samsung.tsv` |
| Motorola | `catalog-motorola.tsv` |
| Pixel, Nothing, vivo, Honor | make `catalog-pixel.tsv`, `catalog-nothing.tsv`, `catalog-vivo.tsv` or `catalog-honor.tsv` |
| Apps found on every phone | `catalog-common.tsv` |

Each line has six fields:

```
package|risk|category|profiles|name|description
com.miui.player|caution|Stores & Content|max|Mi Music|Music player with ads
```

**Risk**
- `caution`: new apps start here.
- `safe`: you removed it on a real phone, used the phone for at least 3 days, and nothing broke.
- `expert`: a feature stops working without it. Say which one.

**Profiles** (brand lists)
- `min`, `rec`: only for `safe` apps. People apply these without checking every app.
- `max`: everything that is `caution`.
- `gapps`: optional Google apps. `-`: in no profile.

**Rules**
- Apps in `protected.txt` can't be listed. Removing them can stop a phone from booting.
- Know an app that broke your phone? Add it to `protected.txt`. That helps as much as a new entry.
- Write what the app does in your own words. Don't copy lists from other projects.

Every pull request is checked automatically. To run the same check yourself: `bash .github/check.sh`

By contributing you agree that your work is published under the [GPL-3.0](LICENSE).
