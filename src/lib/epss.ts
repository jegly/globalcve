import { cached, getJson } from './http';

/** Probability (0-1) that each CVE is exploited in the next 30 days, from FIRST.org. */
export async function getEpss(ids: string[]): Promise<Map<string, number>> {
  const cves = ids.filter((id) => id.startsWith('CVE-')).slice(0, 100);
  if (!cves.length) return new Map();
  const list = cves.join(',');
  return cached(`epss:${list}`, 3600, async () => {
    const { data } = await getJson<{ data: { cve: string; epss: string }[] }>(
      `https://api.first.org/data/v1/epss?limit=100&cve=${list}`,
      { timeout: 6_000 },
    );
    return new Map(data.map((d) => [d.cve, Number(d.epss)]));
  });
}
