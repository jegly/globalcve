import { filterAdvisories, filterVulnerabilities, parseFilters, pickAdvisories } from './filters';
import { withEpss, type SearchResult } from './search';
import type { Advisory, SourceStatus, Vulnerability } from './types';

export type ListResponse = {
  query: string;
  total: number;
  results: Vulnerability[];
  advisories: Advisory[];
  advisoryTotal: number;
  sources: SourceStatus[];
  days?: number;
};

const MAX_ADVISORIES = 30;

export async function toListResponse(query: string, found: SearchResult, params: URLSearchParams): Promise<ListResponse> {
  const filters = parseFilters(params);
  const results = filterVulnerabilities(found.vulnerabilities, filters);
  const advisories = filterAdvisories(found.advisories, filters);
  return {
    query,
    days: found.days,
    total: results.length,
    results: await withEpss(results.slice(filters.offset, filters.offset + filters.limit)),
    // Some bulletins cover hundreds of CVEs. The full list is one click away at the source.
    advisories: pickAdvisories(advisories, MAX_ADVISORIES, filters.source ? MAX_ADVISORIES : 8).map((a) => ({ ...a, cves: a.cves.slice(0, 20) })),
    advisoryTotal: advisories.length,
    sources: [...found.sources].sort((a, b) => a.source.localeCompare(b.source)),
  };
}

export function parseDays(value: string | null): number {
  const days = Number(value);
  return [1, 3, 7].includes(days) ? days : 1;
}
