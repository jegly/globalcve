# API

Two read-only JSON endpoints. Neither needs a key.

## `GET /api/cves`

| Parameter | Meaning |
| --- | --- |
| `query` | A CVE ID or search words. Leave it out to list the newest CVEs. |
| `severity` | `critical`, `high`, `medium`, `low` or `unknown` |
| `source` | A source ID, such as `ANDROID`, `CHROME`, `NVD` or `CNVD` |
| `isKev` | `true` for CVEs in the CISA KEV catalog only |
| `hasExploit` | `true` for CVEs with an ExploitDB entry only |
| `within` | Published in the last this many days |
| `startDate`, `endDate` | Publication date range, as ISO dates |
| `sort` | `newest` (default), `oldest` or `score` |
| `limit`, `startIndex` | Page size (50 by default, 100 at most) and offset |

## `GET /api/latest-cves`

CVEs published in the last 1, 3 or 7 `days`. The filters above work here too.

## Search syntax

| Query | Finds |
| --- | --- |
| `openssl heap` | Both words |
| `"buffer overflow"` | The exact phrase |
| `nginx\|apache` | Either word |
| `linux -android` | The first word without the second |

## Reading the response

`results` holds the CVEs, `total` the number that matched, and `advisories` the related CERT and vendor bulletins. Where a bulletin isn't in English, `titleEn` has a translated title.

`sources` lists every source that was asked. One with `"ok": false` didn't answer, so its data is missing from the results.
