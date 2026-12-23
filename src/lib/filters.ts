import { SEVERITIES, type Advisory, type Severity, type Vulnerability } from './types';

export const PAGE_SIZE = 50;

export type Filters = {
  severity: Severity | null;
  source: string | null;
  hasExploit: boolean;
  isKev: boolean;
  from: number;
  to: number;
  sort: 'newest' | 'oldest' | 'score';
  offset: number;
  limit: number;
};

const integer = (value: string | null, fallback: number, min: number, max: number) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isNaN(n) ? fallback : Math.min(max, Math.max(min, n));
};

const time = (value: string | null, fallback: number) => {
  const t = Date.parse(value ?? '');
  return Number.isNaN(t) ? fallback : t;
};

export function parseFilters(params: URLSearchParams): Filters {
  const severity = params.get('severity')?.toUpperCase() as Severity;
  const sort = params.get('sort');
  const within = integer(params.get('within'), 0, 0, 36_500);
  return {
    severity: SEVERITIES.includes(severity) ? severity : null,
    source: params.get('source')?.toUpperCase() || null,
    hasExploit: params.get('hasExploit') === 'true',
    isKev: params.get('isKev') === 'true',
    from: time(params.get('startDate'), within ? Date.now() - within * 86_400_000 : -Infinity),
    to: time(params.get('endDate'), Infinity),
    sort: sort === 'oldest' || sort === 'score' ? sort : 'newest',
    offset: integer(params.get('startIndex'), 0, 0, 1_000_000),
    limit: integer(params.get('limit'), PAGE_SIZE, 1, 100),
  };
}

const dateOf = (v: Vulnerability) => v.listed ?? v.published;

export function filterVulnerabilities(list: Vulnerability[], f: Filters): Vulnerability[] {
  const dated = f.from !== -Infinity || f.to !== Infinity;
  const kept = list.filter((v) => {
    if (f.severity && v.severity !== f.severity) return false;
    if (f.isKev && !v.kev) return false;
    if ((f.hasExploit || f.source === 'EXPLOITDB') && !v.exploits.length) return false;
    if (f.source && f.source !== 'EXPLOITDB' && ![...v.sources, ...v.advisories].some((s) => s.source === f.source)) return false;
    if (dated) {
      const published = Date.parse(dateOf(v) ?? '');
      if (!(published >= f.from && published <= f.to)) return false;
    }
    return true;
  });
  // Undated entries go last whichever way the list is sorted.
  const byDate = (a: Vulnerability, b: Vulnerability, direction: 1 | -1) => {
    const [first, second] = [dateOf(a), dateOf(b)];
    if (!first || !second) return Number(!first) - Number(!second);
    return direction * first.localeCompare(second);
  };
  return kept.sort((a, b) =>
    f.sort === 'score' ? (b.score ?? 0) - (a.score ?? 0) || byDate(a, b, -1) : byDate(a, b, f.sort === 'oldest' ? 1 : -1),
  );
}

export function filterAdvisories(list: Advisory[], f: Filters): Advisory[] {
  return f.source ? list.filter((a) => a.source === f.source) : list;
}

/** The newest advisories, without letting one busy CERT fill the whole list. */
export function pickAdvisories(list: Advisory[], size: number, perSource: number): Advisory[] {
  const used = new Map<string, number>();
  const picked = list.filter((a) => {
    const n = used.get(a.source) ?? 0;
    used.set(a.source, n + 1);
    return n < perSource;
  });
  return picked.slice(0, size);
}
