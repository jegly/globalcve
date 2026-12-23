import { getEpss } from './epss';
import { getExploits } from './exploitdb';
import { cached, HttpError, mapLimit, withDeadline } from './http';
import { getKev, type KevEntry } from './kev';
import { CVE_ID, matches, parseQuery, upstreamKeywords } from './query';
import { ADVISORY_LOADERS, lookupCnvd } from './sources/advisories';
import { fetchCveOrg, lookupCveOrg } from './sources/cveorg';
import { latestEuvd, searchEuvd, searchPublisher } from './sources/euvd';
import { sourceMeta, warningRegions } from './sources/meta';
import { latestNvd, lookupNvd, searchNvd } from './sources/nvd';
import { PUBLISHERS } from './sources/publishers';
import {
  isPackageName, latestGitHub, latestOsv, lookupGitHub, lookupMsrc, lookupOsv, lookupRedHat, searchGitHub, searchMsrc, searchOsv, searchRedHat,
} from './sources/vendors';
import { unique } from './text';
import { toEnglish } from './translate';
import type { Advisory, Exploit, Severity, SourceRecord, SourceStatus, Vulnerability } from './types';

/** Earlier sources win when they disagree on description, score or date. */
const PRIORITY = ['NVD', 'CVE.ORG', 'CIRCL', 'EUVD', 'GITHUB', 'REDHAT', 'MSRC', 'OSV', 'KEV'];
const rank = (source: string) => (PRIORITY.indexOf(source) + 1 || 99);

const ADVISORY_DEADLINE = 6_000;
const BROWSE_DAYS = 7;
const BROWSE_LIMIT = 150;

type Loaded = { records: SourceRecord[]; available?: number };
export type SearchResult = { vulnerabilities: Vulnerability[]; advisories: Advisory[]; sources: SourceStatus[]; /** Set when the results only go back this many days. */ days?: number };

function describeError(err: unknown): string {
  if ((err as Error)?.name === 'TimeoutError') return 'too slow';
  if (err instanceof HttpError) return err.status === 429 || err.status === 403 ? 'rate limited' : err.message;
  return 'unreachable';
}

/** One CVE can have both a database record and the vendor's. */
const countIds = (records: SourceRecord[]) => new Set(records.map((r) => r.id)).size;

/** Runs a source without letting its failure affect the others. */
async function attempt<T>(
  source: string,
  statuses: SourceStatus[],
  load: () => Promise<T>,
  fallback: T,
  count: (value: T) => number,
  available?: (value: T) => number | undefined,
): Promise<T> {
  try {
    const value = await load();
    statuses.push({ source, ok: true, count: count(value), available: available?.(value) });
    return value;
  } catch (err) {
    console.warn(`[${source}]`, err);
    statuses.push({ source, ok: false, count: 0, error: describeError(err) });
    return fallback;
  }
}

function translate(advisory: Advisory): Advisory {
  const language = sourceMeta(advisory.source)?.language;
  const titleEn = language && toEnglish(advisory.title, language);
  return titleEn ? { ...advisory, titleEn } : advisory;
}

/** Returns every advisory, since they also annotate CVEs, but counts only the ones wanted. */
async function loadAdvisories(statuses: SourceStatus[], wanted: (a: Advisory) => boolean, waitFor?: string): Promise<Advisory[]> {
  const lists = await Promise.all(
    ADVISORY_LOADERS.map(({ source, load }) =>
      attempt(source, statuses, () => withDeadline(load(), source === waitFor ? 25_000 : ADVISORY_DEADLINE), [], (list) => list.filter(wanted).length),
    ),
  );
  return lists.flat().map(translate).sort((a, b) => (b.published ?? '').localeCompare(a.published ?? ''));
}

const kevRecord = (entry: KevEntry): SourceRecord => ({
  id: entry.cveID,
  source: 'KEV',
  url: `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext=${entry.cveID}`,
  description: entry.shortDescription,
  affected: [`${entry.vendorProject} ${entry.product}`],
});

function merge(
  records: SourceRecord[],
  kev: Map<string, KevEntry>,
  exploits: Map<string, Exploit[]>,
  advisories: Advisory[],
): Vulnerability[] {
  const byId = new Map<string, SourceRecord[]>();
  for (const record of records) {
    const group = byId.get(record.id);
    if (group) group.push(record);
    else byId.set(record.id, [record]);
  }

  const advisoriesByCve = new Map<string, Advisory[]>();
  for (const advisory of advisories) {
    for (const cve of advisory.cves) {
      if (byId.has(cve)) advisoriesByCve.set(cve, [...(advisoriesByCve.get(cve) ?? []), advisory]);
    }
  }

  return [...byId].map(([id, group]) => {
    group.sort((a, b) => rank(a.source) - rank(b.source));
    const scored = group.find((r) => r.severity && r.severity !== 'UNKNOWN');
    const entry = kev.get(id);
    return {
      id,
      description: group.find((r) => r.description)?.description ?? 'No description published.',
      severity: scored?.severity ?? 'UNKNOWN',
      score: scored?.score ?? null,
      published: group.find((r) => r.published)?.published ?? null,
      source: group[0].source,
      sources: group
        .filter((r, i) => group.findIndex((other) => other.source === r.source) === i)
        .map((r) => ({ source: r.source, url: r.url })),
      kev: !!entry,
      kevInfo: entry
        ? {
            dateAdded: entry.dateAdded,
            dueDate: entry.dueDate,
            ransomware: entry.knownRansomwareCampaignUse === 'Known',
            requiredAction: entry.requiredAction,
          }
        : null,
      exploits: exploits.get(id) ?? [],
      epss: null,
      cwes: unique(group.flatMap((r) => r.cwes ?? [])),
      affected: unique(group.flatMap((r) => r.affected ?? [])).slice(0, 30),
      references: unique(group.flatMap((r) => r.references ?? [])).slice(0, 50),
      advisories: (advisoriesByCve.get(id) ?? []).map((a) => ({ id: a.id, source: a.source, title: a.title, url: a.url })),
    };
  });
}

const loadKev = (statuses: SourceStatus[]) =>
  attempt('KEV', statuses, getKev, new Map<string, KevEntry>(), (m) => m.size);
const loadExploits = (statuses: SourceStatus[]) =>
  attempt('EXPLOITDB', statuses, getExploits, new Map<string, Exploit[]>(), (m) => m.size);

/** Some vendors have both a bulletin feed and CVE records. Report those as one source. */
function combine(statuses: SourceStatus[]): SourceStatus[] {
  const bySource = new Map<string, SourceStatus>();
  for (const status of statuses) {
    const other = bySource.get(status.source);
    bySource.set(status.source, other ? { ...other, ...(status.ok ? {} : status), count: other.count + status.count } : status);
  }
  return [...bySource.values()];
}

/** KEV and ExploitDB load whole catalogs. Report how many results they matched instead. */
function finish(vulnerabilities: Vulnerability[], advisories: Advisory[], sources: SourceStatus[]): SearchResult {
  for (const status of sources) {
    if (status.source === 'KEV') status.count = vulnerabilities.filter((v) => v.kev).length;
    if (status.source === 'EXPLOITDB') status.count = vulnerabilities.filter((v) => v.exploits.length).length;
  }
  return { vulnerabilities, advisories, sources: combine(sources) };
}

/** Results with a failed source are kept only briefly, so the source gets another chance. */
const ttl = (result: SearchResult) => (result.sources.every((s) => s.ok) ? 600 : 60);

export class QueryError extends Error {}

export function search(input: string): Promise<SearchResult> {
  const query = input.trim().replace(/\s+/g, ' ');
  return CVE_ID.test(query) ? lookup(query.toUpperCase()) : keywordSearch(query);
}

function lookup(id: string): Promise<SearchResult> {
  return cached(`lookup:${id}`, ttl, async () => {
    const sources: SourceStatus[] = [];
    const mentions = (a: Advisory) => a.cves.includes(id);
    const one = (source: string, load: () => Promise<SourceRecord[]>) =>
      attempt(source, sources, async () => (await load()).filter((r) => r.id === id), [], (r) => r.length);

    const [kev, exploits, recent, older, ...records] = await Promise.all([
      loadKev(sources),
      loadExploits(sources),
      loadAdvisories(sources, mentions),
      lookupCnvd(id).then((list) => list.map(translate), () => []),
      one('NVD', () => lookupNvd(id)),
      one('CVE.ORG', () => lookupCveOrg(id)),
      one('EUVD', () => searchEuvd(id)),
      one('REDHAT', () => lookupRedHat(id)),
      one('GITHUB', () => lookupGitHub(id)),
      one('OSV', () => lookupOsv(id)),
      one('MSRC', () => lookupMsrc(id)),
    ]);
    const advisories = [...recent, ...older.filter((a) => !recent.some((r) => r.id === a.id))];
    const cnvd = sources.find((s) => s.source === 'CNVD');
    if (cnvd) cnvd.count = advisories.filter((a) => a.source === 'CNVD' && mentions(a)).length;
    const entry = kev.get(id);
    const all = [...records.flat(), ...(entry ? [kevRecord(entry)] : [])];
    return finish(merge(all, kev, exploits, advisories), advisories.filter(mentions), sources);
  });
}

function keywordSearch(query: string): Promise<SearchResult> {
  const parsed = parseQuery(query);
  const keywords = upstreamKeywords(parsed);
  if (!keywords.length) throw new QueryError('Add at least one word to search for.');

  return cached(`search:${query.toLowerCase()}`, ttl, async () => {
    const sources: SourceStatus[] = [];
    const terms = [...parsed.all, ...parsed.any.flat()].flatMap((t) => t.split(/\s+/));
    const vendors = PUBLISHERS.filter((p) => p.words.some((w) => terms.includes(w))).slice(0, 2);
    const packages = keywords.filter(isPackageName);
    const wanted = (a: Advisory) => matches([a.id, a.title, a.titleEn, ...a.products, ...a.cves].join(' '), parsed);
    const relevant = (r: SourceRecord) => matches([r.id, r.description, ...(r.affected ?? []), ...(r.keywords ?? [])].join(' '), parsed);

    const run = (source: string, terms: string[], fn: (term: string) => Promise<Loaded>) =>
      attempt<Loaded>(
        source,
        sources,
        async () => {
          const parts = await Promise.all(terms.map(fn));
          const loaded = parts.reduce((n, p) => n + countIds(p.records), 0);
          const available = parts.reduce((n, p) => n + (p.available ?? countIds(p.records)), 0);
          return {
            records: parts.flatMap((p) => p.records).filter(relevant),
            // Rejected CVEs make small gaps, so only a full page of difference counts as truncated.
            available: available - loaded > 1000 ? available : undefined,
          };
        },
        { records: [] },
        (r) => countIds(r.records),
        (r) => r.available,
      );
    const plain = (fn: (term: string) => Promise<SourceRecord[]>) => async (term: string) => ({ records: await fn(term) });

    const [kev, exploits, advisories, ...loaded] = await Promise.all([
      loadKev(sources),
      loadExploits(sources),
      loadAdvisories(sources, wanted),
      run('NVD', keywords, searchNvd),
      ...vendors.map((p) => run(p.id, [p.id], async () => ({ records: await searchPublisher(p) }))),
      run('EUVD', keywords, plain(searchEuvd)),
      run('MSRC', keywords, plain(searchMsrc)),
      run('REDHAT', packages, plain(searchRedHat)),
      run('GITHUB', packages, plain(searchGitHub)),
      run('OSV', packages, plain(searchOsv)),
    ]);
    const records = [...loaded.flatMap((l) => l.records), ...[...kev.values()].map(kevRecord).filter(relevant)];
    return finish(merge(records, kev, exploits, advisories), advisories.filter(wanted), sources);
  });
}

/** The newest records from sources that can list them. */
const NEWEST: Record<string, () => Promise<Loaded>> = {
  NVD: () => latestNvd(BROWSE_DAYS),
  EUVD: latestEuvd,
  MSRC: async () => ({ records: await searchMsrc() }),
  REDHAT: async () => ({ records: await searchRedHat() }),
  GITHUB: async () => ({ records: await latestGitHub() }),
  OSV: async () => ({ records: await latestOsv() }),
  ...Object.fromEntries(PUBLISHERS.map((p) => [p.id, async () => ({ records: await searchPublisher(p) })])),
};

/** CVE records for IDs that a bulletin or catalog mentions. Those that don't load in time are listed without details. */
async function describe(ids: string[]): Promise<SourceRecord[]> {
  const stop = Date.now() + 15_000;
  const found = await mapLimit(ids, 15, async (id): Promise<SourceRecord[]> => {
    const records = Date.now() < stop ? await fetchCveOrg(id).catch(() => []) : [];
    return records.length ? records : [{ id, source: 'CVE.ORG', url: `https://www.cve.org/CVERecord?id=${id}` }];
  });
  return found.flat();
}

/** The newest CVEs from one source, or from NVD when none is given. No search words needed. */
export async function browse(source: string | null): Promise<SearchResult> {
  if (!source) return { ...(await latest(BROWSE_DAYS)), days: BROWSE_DAYS };
  const meta = sourceMeta(source);
  if (!meta?.browsable) throw new QueryError(meta ? `${meta.name} can only be searched by CVE ID.` : 'Unknown source.');

  return cached(`browse:${source}`, ttl, async () => {
    const sources: SourceStatus[] = [];
    const own = (a: Advisory) => a.source === source;
    const newest = NEWEST[source];
    const [kev, exploits, advisories, loaded] = await Promise.all([
      loadKev(sources),
      loadExploits(sources),
      loadAdvisories(sources, own, source),
      newest ? attempt<Loaded>(source, sources, newest, { records: [] }, (r) => countIds(r.records)) : { records: [] },
    ]);

    /** When this source listed each CVE. */
    const listed = new Map<string, string>();
    const list = (id: string, date: string | null) => {
      if (date && date > (listed.get(id) ?? '')) listed.set(id, date);
    };
    if (source === 'KEV') for (const entry of kev.values()) list(entry.cveID, entry.dateAdded);
    else if (source === 'EXPLOITDB') for (const [id, found] of exploits) for (const e of found) list(id, e.published);
    else for (const a of advisories.filter(own)) for (const id of a.cves) list(id, a.published);

    const have = new Set(loaded.records.map((r) => r.id));
    const ids = [...listed]
      .filter(([id]) => !have.has(id))
      .sort(([, a], [, b]) => b.localeCompare(a))
      .slice(0, BROWSE_LIMIT)
      .map(([id]) => id);
    // Some sources leave the score out. Look it up for the newest, which are the ones people see first.
    const scored = new Set(loaded.records.filter((r) => r.severity && r.severity !== 'UNKNOWN').map((r) => r.id));
    const unscored = loaded.records
      .filter((r) => CVE_ID.test(r.id) && !scored.has(r.id))
      .sort((a, b) => (b.published ?? '').localeCompare(a.published ?? ''));
    const lookups = [...ids, ...unique(unscored.map((r) => r.id)).slice(0, 50)];
    const records = [...loaded.records, ...(await describe(lookups))];
    if (source === 'KEV') records.push(...ids.map((id) => kevRecord(kev.get(id)!)));

    const found = finish(merge(records, kev, exploits, advisories), advisories.filter(own), sources);
    if (!newest) {
      for (const v of found.vulnerabilities) v.listed = listed.get(v.id);
      const status = found.sources.find((s) => s.source === source);
      if (status?.ok && listed.size > ids.length) Object.assign(status, { count: ids.length, available: listed.size });
    }
    return found;
  });
}

/** Everything NVD published in the last few days, plus recent national advisories. */
export function latest(days: number): Promise<SearchResult> {
  return cached(`latest:${days}`, ttl, async () => {
    const sources: SourceStatus[] = [];
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    const recent = (a: Advisory) => !!a.published && a.published >= since;
    const [kev, exploits, advisories, nvd] = await Promise.all([
      loadKev(sources),
      loadExploits(sources),
      loadAdvisories(sources, recent),
      attempt<Loaded>('NVD', sources, () => latestNvd(days), { records: [] }, (r) => countIds(r.records)),
    ]);
    return finish(merge(nvd.records, kev, exploits, advisories), advisories.filter(recent), sources);
  });
}

/** EPSS is looked up per page, as the API takes at most 100 CVEs at a time. */
export async function withEpss(vulnerabilities: Vulnerability[]): Promise<Vulnerability[]> {
  try {
    const scores = await getEpss(vulnerabilities.map((v) => v.id));
    return vulnerabilities.map((v) => ({ ...v, epss: scores.get(v.id) ?? null }));
  } catch (err) {
    console.warn(`[EPSS] ${describeError(err)}`);
    return vulnerabilities;
  }
}

export type Warning = { id: string; title: string; score: number | null; severity: Severity; regions: string[]; exploited: boolean };

/** CVEs that the most national agencies have warned about in the last two weeks. */
export async function mostWarned(size: number): Promise<Warning[]> {
  const [advisories, kev] = await Promise.all([loadAdvisories([], () => true), getKev().catch(() => new Map<string, KevEntry>())]);
  const since = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const seen = new Map<string, { sources: Set<string>; newest: string }>();
  for (const { published, cves, source } of advisories) {
    if (!published || published < since) continue;
    for (const cve of cves) {
      const entry = seen.get(cve) ?? { sources: new Set(kev.has(cve) ? ['KEV'] : []), newest: '' };
      entry.sources.add(source);
      if (published > entry.newest) entry.newest = published;
      seen.set(cve, entry);
    }
  }
  const ranked = [...seen]
    .map(([id, { sources, newest }]) => ({ id, newest, regions: [...warningRegions([...sources])] }))
    .sort((a, b) => b.regions.length - a.regions.length || b.newest.localeCompare(a.newest))
    .slice(0, size);
  return Promise.all(
    ranked.map(async ({ id, regions }) => {
      const [record] = await lookupCveOrg(id).catch(() => []);
      return {
        id,
        regions,
        title: kev.get(id)?.vulnerabilityName ?? record?.description ?? 'Details not published yet',
        score: record?.score ?? null,
        severity: record?.severity ?? 'UNKNOWN',
        exploited: kev.has(id),
      };
    }),
  );
}
