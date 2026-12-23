# Contributing

Fork the repo, make your change on a branch and open a pull request. Before you do, run:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Where things are

| Path | What's in it |
| --- | --- |
| `src/lib/sources/` | One module per kind of source |
| `src/lib/sources/meta.ts` | Name, country and link for each source |
| `src/lib/search.ts` | Queries the sources and merges their answers |
| `src/lib/query.ts` | Search syntax |
| `src/lib/translate.ts` | English versions of bulletin titles |
| `src/lib/i18n.ts` | Site text in each language |
| `src/lib/http.ts` | Fetching, timeouts and caching |
| `src/app/` | Pages, components and API routes |

## Adding a CERT or vendor feed

If it publishes RSS or Atom:

1. Add its URL to `FEEDS` in `src/lib/sources/advisories.ts`.
2. Add its name and country to `src/lib/sources/meta.ts`.

If its titles aren't in English, set `language` in `meta.ts` and add its usual phrases to `src/lib/translate.ts`.

CVE IDs are picked out of each item automatically. If the feed leaves them out but has a machine-readable page per advisory, set `detail`, as CERT-FR and NCSC-NL do.

## Adding a vendor that has no feed

If the vendor publishes its own CVE records, add it to `src/lib/sources/publishers.ts` with the address NVD lists as the record's source and its name in ENISA's database, then add it to `meta.ts`.

## Adding a searchable API

Write a function that takes a search term and returns `SourceRecord[]`, using `vendors.ts` as a guide, then call it from `keywordSearch` and `lookup` in `search.ts`. Let errors throw: `search.ts` catches them and reports the source as unavailable.

Please don't make up data. If a source gives no severity or date, leave it empty.
