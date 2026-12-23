import { cached, getJson } from '../http';
import { isoDate, safeUrl, unique } from '../text';
import { severityFromScore, type SourceRecord } from '../types';
import { publisherByEmail } from './publishers';

const API = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const PAGE = 2000;

type Metric = { type: string; cvssData: { baseScore: number } };
type NvdCve = {
  id: string;
  sourceIdentifier?: string;
  published: string;
  vulnStatus?: string;
  descriptions: { lang: string; value: string }[];
  metrics?: Record<string, Metric[]>;
  weaknesses?: { description: { value: string }[] }[];
  references?: { url: string }[];
  affected?: { affectedData?: { vendor?: string; product?: string }[] }[];
};
type Page = { totalResults: number; vulnerabilities: { cve: NvdCve }[] };
export type NvdResult = { records: SourceRecord[]; available: number };

function fetchPage(params: Record<string, string>, startIndex = 0): Promise<Page> {
  const search = new URLSearchParams({ ...params, resultsPerPage: String(PAGE), startIndex: String(startIndex) });
  const key = process.env.NVD_API_KEY;
  return getJson<Page>(`${API}?${search}`, { timeout: 30_000, headers: key ? { apiKey: key } : {} });
}

function score(metrics: NvdCve['metrics']): number | undefined {
  for (const version of ['cvssMetricV40', 'cvssMetricV31', 'cvssMetricV30', 'cvssMetricV2']) {
    const list = metrics?.[version];
    const best = list?.find((m) => m.type === 'Primary') ?? list?.[0];
    if (best) return best.cvssData.baseScore;
  }
}

/** The vendor's own entry, when the vendor wrote the record. */
function publisherRecord(cve: NvdCve): SourceRecord[] {
  const publisher = publisherByEmail.get(cve.sourceIdentifier ?? '');
  if (!publisher) return [];
  const host = new URL(publisher.bulletins).hostname.split('.').slice(-2).join('.');
  const own = (cve.references ?? []).map((r) => safeUrl(r.url)).find((url) => url && new URL(url).hostname.endsWith(host));
  return [{ id: cve.id, source: publisher.id, url: own ?? publisher.bulletins, keywords: publisher.words }];
}

function toRecords(page: Page): SourceRecord[] {
  return page.vulnerabilities
    .filter(({ cve }) => cve.vulnStatus !== 'Rejected')
    .flatMap(({ cve }) => [nvdRecord(cve), ...publisherRecord(cve)]);
}

function nvdRecord(cve: NvdCve): SourceRecord {
  return {
    id: cve.id,
    source: 'NVD',
    url: `https://nvd.nist.gov/vuln/detail/${cve.id}`,
    description: cve.descriptions.find((d) => d.lang === 'en')?.value,
    score: score(cve.metrics),
    severity: severityFromScore(score(cve.metrics)),
    // NVD timestamps are UTC but carry no zone.
    published: isoDate(`${cve.published}Z`) ?? undefined,
    cwes: unique((cve.weaknesses ?? []).flatMap((w) => w.description.map((d) => d.value))).filter((c) => /^CWE-\d+$/.test(c)),
    affected: unique(
      (cve.affected ?? []).flatMap((a) =>
        (a.affectedData ?? []).map((p) => [p.vendor, p.product].filter((x) => x && x !== 'n/a').join(' ')),
      ),
    ).slice(0, 20),
    references: unique((cve.references ?? []).map((r) => safeUrl(r.url))),
  };
}

/** NVD lists oldest first, so for big result sets the last page is the one that matters. */
export function searchNvd(keyword: string): Promise<NvdResult> {
  return cached(`nvd:q:${keyword}`, 900, async () => {
    const first = await fetchPage({ keywordSearch: keyword });
    const page =
      first.totalResults > PAGE ? await fetchPage({ keywordSearch: keyword }, first.totalResults - PAGE) : first;
    return { records: toRecords(page), available: first.totalResults };
  });
}

export function lookupNvd(id: string): Promise<SourceRecord[]> {
  return cached(`nvd:id:${id}`, 3600, async () => toRecords(await fetchPage({ cveId: id })));
}

export function latestNvd(days: number): Promise<NvdResult> {
  return cached(`nvd:latest:${days}`, 900, async () => {
    const end = new Date();
    const params = {
      pubStartDate: new Date(end.getTime() - days * 86_400_000).toISOString(),
      pubEndDate: end.toISOString(),
    };
    const first = await fetchPage(params);
    const starts: number[] = [];
    for (let i = PAGE; i < first.totalResults; i += PAGE) starts.push(i);
    const rest = await Promise.all(starts.map((i) => fetchPage(params, i)));
    return { records: [first, ...rest].flatMap(toRecords), available: first.totalResults };
  });
}
