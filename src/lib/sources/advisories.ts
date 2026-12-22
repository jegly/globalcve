import { cached, getJson, getText, mapLimit } from '../http';
import { decodeEntities, extractCves, isoDate, plainText, safeUrl, unique } from '../text';
import { severityFromScore, severityFromWord, type Advisory, type Severity } from '../types';

type Feed = {
  source: string;
  url: string;
  /** Advisory number, when it isn't simply the last part of the link. */
  id?: RegExp;
  severity?: (item: string) => Severity;
  /** For feeds that leave CVE IDs out of the RSS: the machine-readable version of an advisory. */
  detail?: (id: string) => string;
};

const NCSC_IMPACT: Record<string, Severity> = { H: 'HIGH', M: 'MEDIUM', L: 'LOW' };

/** Adding an RSS or Atom source only takes an entry here and one in meta.ts. */
const FEEDS: Feed[] = [
  {
    source: 'JVN',
    url: 'https://jvndb.jvn.jp/en/rss/jvndb.rdf',
    id: /JVNDB-\d{4}-\d+/,
    severity: (item) => severityFromScore(Number(item.match(/<sec:cvss [^>]*?score="([\d.]+)"/)?.[1])),
  },
  {
    source: 'CERT-FR',
    url: 'https://www.cert.ssi.gouv.fr/avis/feed/',
    id: /CERTFR-\d{4}-AVI-\d+/,
    detail: (id) => `https://www.cert.ssi.gouv.fr/avis/${id}/json/`,
  },
  {
    source: 'NCSC-NL',
    url: 'https://advisories.ncsc.nl/rss/advisories',
    id: /NCSC-\d{4}-\d+/,
    // Titles carry [likelihood/impact], e.g. [M/H].
    severity: (item) => NCSC_IMPACT[item.match(/\[[HML]\/([HML])\]/)?.[1] ?? ''] ?? 'UNKNOWN',
    detail: (id) => `https://advisories.ncsc.nl/csaf/v2/${id.split('-')[1]}/${id.toLowerCase()}.json`,
  },
  { source: 'CCCS', url: 'https://www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en', id: /A[VL]\d{2}-\d+/ },
  { source: 'CSIRT-IT', url: 'https://www.acn.gov.it/portale/feedrss/-/journal/rss/20119/723192' },
  { source: 'CERT-PL', url: 'https://cert.pl/en/rss.xml' },
  { source: 'CERT-SE', url: 'https://www.cert.se/feed.rss' },
  { source: 'CERT-EU', url: 'https://cert.europa.eu/publications/security-advisories-rss', id: /\b\d{4}-\d{3}\b/ },
  { source: 'HKCERT', url: 'https://www.hkcert.org/getrss/security-bulletin' },
  {
    source: 'CISCO',
    url: 'https://sec.cloudapps.cisco.com/security/center/psirtrss20/CiscoSecurityAdvisory.xml',
    id: /cisco-sa-[\w-]+/,
    severity: (item) => severityFromWord(item.match(/Security Impact Rating:\s*(\w+)/)?.[1]),
  },
];

function tag(item: string, ...names: string[]): string {
  for (const name of names) {
    const value = item.match(new RegExp(`<${name}(?: [^>]*)?>([\\s\\S]*?)</${name}>`))?.[1];
    if (value?.trim()) return decodeEntities(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();
  }
  return '';
}

export function parseFeed(xml: string, feed: Feed): Advisory[] {
  const items = xml.match(/<(item|entry)[ >][\s\S]*?<\/\1>/g) ?? [];
  return items.flatMap((item) => {
    const url = safeUrl(tag(item, 'link') || decodeEntities(item.match(/<link [^>]*href="([^"]+)"/)?.[1] ?? ''));
    const title = plainText(tag(item, 'title'));
    if (!url || !title) return [];
    const slug = new URL(url).pathname.split('/').filter(Boolean).pop() ?? url;
    return {
      id: (feed.id && item.match(feed.id)?.[0]) ?? slug,
      source: feed.source,
      title,
      url,
      published: isoDate(tag(item, 'pubDate', 'dc:date', 'published', 'updated')),
      severity: feed.severity?.(item) ?? 'UNKNOWN',
      cves: extractCves(item),
      products: [],
    };
  });
}

async function loadFeed(feed: Feed): Promise<Advisory[]> {
  const advisories = parseFeed(await getText(feed.url), feed);
  if (!advisories.length) throw new Error('Feed had no items');
  if (!feed.detail) return advisories;
  const { detail } = feed;
  return mapLimit(advisories, 8, async (advisory) => {
    try {
      const body = await cached(`detail:${advisory.id}`, 21_600, async () =>
        extractCves(await getText(detail(advisory.id), { timeout: 8_000 })),
      );
      return { ...advisory, cves: unique([...advisory.cves, ...body]) };
    } catch {
      return advisory; // Still useful without its CVE list.
    }
  });
}

type BundItem = {
  name: string;
  title: string;
  classification: string;
  cves?: string[];
  productNames?: string[];
  published: string;
};

/** CERT-Bund's API ignores search terms, so take the newest 1000 and match them here. */
async function loadCertBund(): Promise<Advisory[]> {
  const { content } = await getJson<{ content: BundItem[] }>(
    'https://wid.cert-bund.de/content/public/securityAdvisory?page=0&size=1000&sort=published,desc&aboFilter=false',
    { timeout: 20_000 },
  );
  return content.map((item) => ({
    id: item.name,
    source: 'CERT-BUND',
    title: item.title,
    url: `https://wid.cert-bund.de/portal/wid/securityadvisory?name=${encodeURIComponent(item.name)}`,
    published: isoDate(item.published),
    severity: severityFromWord(item.classification),
    cves: item.cves ?? [],
    products: item.productNames ?? [],
  }));
}

export type AdvisoryLoader = { source: string; load: () => Promise<Advisory[]> };

export const ADVISORY_LOADERS: AdvisoryLoader[] = [
  { source: 'CERT-BUND', load: () => cached('adv:CERT-BUND', 1800, loadCertBund) },
  ...FEEDS.map((feed) => ({
    source: feed.source,
    load: () => cached(`adv:${feed.source}`, 1800, () => loadFeed(feed)),
  })),
];
