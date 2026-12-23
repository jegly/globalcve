# GlobalCVE

Search for a vulnerability once and see what the US and EU databases, vendors and national CERTs each say about it.

Live at [globalcve.vercel.app](https://globalcve.vercel.app).

![Home page with source shortcuts and trending CVEs](docs/assets/home.jpg)

## What it does

- Pick a source, such as Android or Chrome, to see its newest CVEs. Or search by CVE ID, product or keyword.
- Merges every source's entry for a CVE into one result, with a link back to each original.
- Shows which CVEs are being exploited (CISA KEV), have a public exploit (ExploitDB), or are likely to be exploited soon (EPSS).
- Shows which countries have issued a warning, with bulletin titles translated into English.
- Comes in English, German, French, Spanish, Italian, Chinese and Japanese, in light and dark. CVE descriptions stay in English.

There is also a feed of the [latest CVEs](https://globalcve.vercel.app/latest), a [dashboard](https://globalcve.vercel.app/dashboard) and a JSON API.

## Running it

You need Node.js 20.9 or newer.

```bash
git clone https://github.com/jegly/globalcve.git
cd globalcve
npm install
npm run dev
```

Then open http://localhost:3000. It works without any keys, but both of these raise rate limits. Put them in `.env.local`:

| Variable | What it's for |
| --- | --- |
| `NVD_API_KEY` | NVD allows 5 requests per 30 seconds without a key and 50 with one. [Request a free key](https://nvd.nist.gov/developers/request-an-api-key). |
| `GITHUB_TOKEN` | GitHub allows 60 requests an hour without a token and 5,000 with one. It needs no scopes. |

## Sources

| Type | Sources |
| --- | --- |
| Databases | NVD, EUVD, CVE.org, with CIRCL as its fallback |
| National agencies | CNVD (China), JVN (Japan), CERT-Bund (Germany), CERT-FR (France), NCSC-NL (Netherlands), CSIRT Italia, CERT Polska, CERT-SE (Sweden), CERT-EU, Canadian Centre for Cyber Security, HKCERT (Hong Kong) |
| Google | Android, Chrome and Chromium, Google Cloud, Pixel, Mandiant |
| Phones and hardware | Apple, Samsung, Huawei, Lenovo, Qualcomm, MediaTek, Unisoc, Intel, AMD, NVIDIA |
| Other vendors and packages | Red Hat, Microsoft, Cisco, GitHub Advisories, OSV (includes Debian and Ubuntu) |
| Exploitation | CISA KEV, ExploitDB, EPSS |

Some limits to know about:

- Bulletins come from feeds that mostly carry recent items, so older CVEs may not show who warned about them.
- CNVD blocks automated access, so its entries come from the copy kept by [CIRCL](https://cve.circl.lu).
- Most phone and hardware makers have no feed. Their entries are the CVE records they publish themselves, read from NVD and ENISA. Apple, Google and MediaTek bulletins are read too.
- Bulletin titles are translated with a phrase list in `src/lib/translate.ts`, not a translation service. Titles it doesn't recognise are shown in the original language.
- For very broad searches, only the newest 2,000 NVD matches are loaded. The page says so when that happens.
- ExploitDB is a copy in `data/exploitdb`, not a live feed. To update it, replace `files_exploits.csv` with the [current one](https://gitlab.com/exploit-database/exploitdb).
- China's second database (CNNVD), Russia's BDU and South Korea's KNVD have no feed that can be read reliably. Spain's INCIBE is too slow to query.

## API

```
GET /api/cves?query=openssl&severity=high
GET /api/cves?source=ANDROID
GET /api/latest-cves?days=3&sort=score
```

Parameters and search syntax are in [docs/index.md](docs/index.md). Please run your own copy for automated use, because each request is passed on to public services with their own limits.

## Contributing

New sources are especially welcome. An RSS or Atom feed usually takes two lines: see [docs/contributing.md](docs/contributing.md).

## Support

If this is useful to you, you can [buy me a coffee](https://www.buymeacoffee.com/jegly).

[MIT license](LICENSE)
