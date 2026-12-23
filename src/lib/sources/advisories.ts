import { cached, getJson, getText, mapLimit, orNull } from '../http';
import { decodeEntities, extractCves, isoDate, plainText, safeUrl, unique } from '../text';
import { severityFromScore, severityFromWord, type Advisory, type Severity } from '../types';

type Feed = {
  source: string;
  url: string;
  /** Advisory number, when it isn't simply the last part of the link. */
  id?: RegExp;
  severity?: (item: string) => Severity;
  /** For feeds whose titles say too little on their own. */
  title?: (title: string) => string;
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
  { source: 'CHROME', url: 'https://chromereleases.googleblog.com/feeds/posts/default/-/Stable%20updates?max-results=30' },
  {
    source: 'GOOGLE',
    url: 'https://cloud.google.com/feeds/google-cloud-security-bulletins.xml',
    id: /GCP-\d{4}-\d+/,
    title: (title) => `Google Cloud security bulletin ${title}`,
  },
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

/** Atom entries can link to comments and other formats too. The page itself is the "alternate" link. */
function atomLink(item: string): string {
  const links = item.match(/<link [^>]*>/g) ?? [];
  const link = links.find((l) => /rel=["']alternate/.test(l)) ?? links[0];
  return link?.match(/href=["']([^"']+)/)?.[1] ?? '';
}

export function parseFeed(xml: string, feed: Feed): Advisory[] {
  const items = xml.match(/<(item|entry)[ >][\s\S]*?<\/\1>/g) ?? [];
  return items.flatMap((item) => {
    const url = safeUrl(tag(item, 'link') || decodeEntities(atomLink(item)));
    const title = plainText(tag(item, 'title'));
    if (!url || !title) return [];
    const slug = new URL(url).pathname.split('/').filter(Boolean).pop() ?? url;
    return {
      id: (feed.id && item.match(feed.id)?.[0]) ?? slug,
      source: feed.source,
      title: feed.title?.(title) ?? title,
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

type CnvdItem = {
  number: string;
  title: string;
  serverity?: string;
  openTime?: string;
  cves?: unknown;
  products?: { product?: string | string[] };
};

const toCnvdAdvisory = (item: CnvdItem): Advisory => ({
  id: item.number,
  source: 'CNVD',
  title: item.title,
  url: `https://www.cnvd.org.cn/flaw/show/${encodeURIComponent(item.number)}`,
  published: isoDate(item.openTime),
  severity: severityFromWord(item.serverity),
  cves: extractCves(JSON.stringify(item.cves ?? '')),
  products: [item.products?.product ?? []].flat(),
});

/** CNVD turns automated clients away, so this reads CIRCL's copy. */
async function loadCnvd(): Promise<Advisory[]> {
  const pages = await Promise.all(
    [1, 2, 3, 4, 5].map((page) =>
      getJson<CnvdItem[]>(`https://cve.circl.lu/api/vulnerability/?source=cnvd&per_page=100&page=${page}`),
    ),
  );
  return pages.flat().map(toCnvdAdvisory);
}

/** Finds CNVD's entry for a CVE of any age. */
export function lookupCnvd(id: string): Promise<Advisory[]> {
  return cached(`cnvd:${id}`, 3600, async () => {
    const record = await orNull(
      getJson<{ 'vulnerability-lookup:linked'?: { cnvd?: [string, CnvdItem][] } }>(
        `https://cve.circl.lu/api/vulnerability/${id}?with_linked=true`,
      ),
    );
    return (record?.['vulnerability-lookup:linked']?.cnvd ?? []).map(([, item]) => toCnvdAdvisory(item));
  });
}

/** The last six months of a bulletin that has one page per month. */
async function loadMonthly(source: string, url: (year: number, month: Date) => string, title: string): Promise<Advisory[]> {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)));
  const bulletins = await Promise.all(
    months.map(async (month): Promise<Advisory[]> => {
      const link = url(month.getUTCFullYear(), month);
      const html = await orNull(getText(link)); // This month's may not be out yet.
      if (html === null) return [];
      return [
        {
          id: `${source}-${month.toISOString().slice(0, 7)}`,
          source,
          title: `${title}, ${monthName(month)} ${month.getUTCFullYear()}`,
          url: link,
          published: isoDate(html.match(/Published ([A-Z][a-z]+ \d{1,2}, \d{4})/)?.[1]) ?? month.toISOString(),
          severity: 'UNKNOWN',
          cves: extractCves(html),
          products: [],
        },
      ];
    }),
  );
  return bulletins.flat();
}

const monthName = (date: Date) => date.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });

async function loadApple(): Promise<Advisory[]> {
  const html = await getText('https://support.apple.com/en-us/100100');
  const releases = (html.match(/<tr>[\s\S]*?<\/tr>/g) ?? []).flatMap((row) => {
    const link = row.match(/<a href="(https:\/\/support\.apple\.com\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    const date = isoDate(plainText(row).match(/\d{1,2} [A-Z][a-z]{2} \d{4}/)?.[0]);
    return link && date ? [{ url: link[1], title: plainText(decodeEntities(link[2])), date }] : [];
  });
  return mapLimit(releases.slice(0, 30), 10, async ({ url, title, date }) => ({
    id: `APPLE-${url.split('/').pop()}`,
    source: 'APPLE',
    title: `Apple security update: ${title}`,
    url,
    published: date,
    severity: 'UNKNOWN' as const,
    cves: await cached(`detail:${url}`, 21_600, async () => extractCves(await getText(url))).catch(() => []),
    products: [],
  }));
}

export type AdvisoryLoader = { source: string; load: () => Promise<Advisory[]> };

export const ADVISORY_LOADERS: AdvisoryLoader[] = [
  { source: 'CERT-BUND', load: () => cached('adv:CERT-BUND', 1800, loadCertBund) },
  { source: 'CNVD', load: () => cached('adv:CNVD', 3600, loadCnvd) },
  { source: 'APPLE', load: () => cached('adv:APPLE', 3600, loadApple) },
  {
    source: 'ANDROID',
    load: () =>
      cached('adv:ANDROID', 21_600, () =>
        loadMonthly(
          'ANDROID',
          (year, month) => `https://source.android.com/docs/security/bulletin/${year}/${month.toISOString().slice(0, 10)}`,
          'Android Security Bulletin',
        ),
      ),
  },
  {
    source: 'GOOGLE',
    load: () =>
      cached('adv:PIXEL', 21_600, () =>
        loadMonthly(
          'GOOGLE',
          (year, month) => `https://source.android.com/docs/security/bulletin/pixel/${year}/${month.toISOString().slice(0, 10)}`,
          'Pixel Update Bulletin',
        ),
      ),
  },
  {
    source: 'MEDIATEK',
    load: () =>
      cached('adv:MEDIATEK', 21_600, () =>
        loadMonthly(
          'MEDIATEK',
          (year, month) => `https://www.mediatek.com/product-security-bulletin/${monthName(month)}-${year}`,
          'MediaTek Product Security Bulletin',
        ),
      ),
  },
  ...FEEDS.map((feed) => ({
    source: feed.source,
    load: () => cached(`adv:${feed.source}`, 1800, () => loadFeed(feed)),
  })),
];
