import { pickAdvisories } from './filters';
import { getKev } from './kev';
import { latest } from './search';
import { SEVERITIES, type Advisory, type Severity, type SourceStatus } from './types';

export type Count = { label: string; count: number };
export type Stats = {
  days: number;
  total: number;
  exploited: number;
  withExploit: number;
  bySeverity: { severity: Severity; count: number }[];
  byDay: Count[];
  weaknesses: Count[];
  kevTotal: number;
  kevRansomware: number;
  kevByMonth: Count[];
  kevVendors: Count[];
  advisories: Advisory[];
  advisoriesBySource: Count[];
  failed: SourceStatus[];
};

function tally(labels: string[]): Count[] {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

/** Counts per label for a fixed run of labels, so empty days and months still show. */
function series(labels: string[], values: string[]): Count[] {
  const counts = new Map(tally(values).map((c) => [c.label, c.count]));
  return labels.map((label) => ({ label, count: counts.get(label) ?? 0 }));
}

export async function getStats(days = 7): Promise<Stats> {
  const [found, kev] = await Promise.all([
    latest(days),
    getKev().then((m) => [...m.values()], () => []),
  ]);
  const now = new Date();
  // The first calendar day in the window is partial, so it is left off the daily chart.
  const dayLabels = Array.from({ length: days }, (_, i) =>
    new Date(now.getTime() - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  );
  const monthLabels = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1)).toISOString().slice(0, 7),
  );
  const vulns = found.vulnerabilities;
  const yearOfKev = kev.filter((k) => k.dateAdded.slice(0, 7) >= monthLabels[0]);

  return {
    days,
    total: vulns.length,
    exploited: vulns.filter((v) => v.kev).length,
    withExploit: vulns.filter((v) => v.exploits.length).length,
    bySeverity: SEVERITIES.map((severity) => ({ severity, count: vulns.filter((v) => v.severity === severity).length })),
    byDay: series(dayLabels, vulns.map((v) => v.published?.slice(0, 10) ?? '')),
    weaknesses: tally(vulns.flatMap((v) => v.cwes)).slice(0, 10),
    kevTotal: kev.length,
    kevRansomware: kev.filter((k) => k.knownRansomwareCampaignUse === 'Known').length,
    kevByMonth: series(monthLabels, kev.map((k) => k.dateAdded.slice(0, 7))),
    kevVendors: tally(yearOfKev.map((k) => k.vendorProject)).slice(0, 10),
    advisories: pickAdvisories(found.advisories, 12, 2).map((a) => ({ ...a, cves: a.cves.slice(0, 5) })),
    advisoriesBySource: tally(found.advisories.map((a) => a.source)),
    failed: found.sources.filter((s) => !s.ok),
  };
}
