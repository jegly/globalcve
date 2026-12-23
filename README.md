# GlobalCVE

Search for a vulnerability once and see what the US and EU databases, vendors and national CERTs each say about it.

Live at [globalcve.vercel.app](https://globalcve.vercel.app).

![Home page listing the CVEs that the most countries have warned about](docs/assets/home.jpg)

## What it does

- Merges every source's entry for a CVE into one result, with a link back to each original.
- Shows which CVEs are being exploited (CISA KEV), have a public exploit (ExploitDB), or are likely to be exploited soon (EPSS).
- Matches CVEs to warnings from national agencies in China, Japan, Germany, France, the Netherlands, Italy, Poland, Sweden, Canada and Hong Kong.
- Tells you when a source didn't answer, so you know the results are incomplete.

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
| Phones and hardware | Apple, Android, Samsung, Huawei, Lenovo, Qualcomm, MediaTek, Unisoc, Intel, AMD, NVIDIA |
| Other vendors and packages | Red Hat, Microsoft, Cisco, GitHub Advisories, OSV (includes Debian and Ubuntu) |
| Exploitation | CISA KEV, ExploitDB, EPSS |

Some limits to know about:

- Bulletins come from feeds that mostly carry recent items, so older CVEs may not show who warned about them.
- CNVD blocks automated access, so its entries come from the copy kept by [CIRCL](https://cve.circl.lu). Titles are in Chinese.
- Most phone and hardware makers have no feed. Their entries are the CVE records they publish themselves, read from NVD and ENISA. Apple, Android and MediaTek bulletins are read too.
- For very broad searches, only the newest 2,000 NVD matches are loaded. The page says so when that happens.
- ExploitDB is a copy in `data/exploitdb`, not a live feed. To update it, replace `files_exploits.csv` with the [current one](https://gitlab.com/exploit-database/exploitdb).
- China's second database (CNNVD), Russia's BDU and South Korea's KNVD have no feed that can be read reliably. Spain's INCIBE is too slow to query.

## API

```
GET /api/cves?query=openssl&severity=high
GET /api/latest-cves?days=3&sort=score
```

Parameters and search syntax are in [docs/index.md](docs/index.md). Please run your own copy for automated use, because each request is passed on to public services with their own limits.

## Contributing

New sources are especially welcome. An RSS or Atom feed usually takes two lines: see [docs/contributing.md](docs/contributing.md).

## Support

If this is useful to you, you can [buy me a coffee](https://www.buymeacoffee.com/jegly).

[MIT license](LICENSE)
