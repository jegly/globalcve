import { cached, getJson, orNull } from '../http';
import { isoDate, safeUrl, unique } from '../text';
import { severityFromScore, type SourceRecord } from '../types';

type Container = {
  title?: string;
  descriptions?: { lang: string; value: string }[];
  affected?: { vendor?: string; product?: string }[];
  references?: { url: string }[];
  metrics?: Record<string, { baseScore?: number } | undefined>[];
  problemTypes?: { descriptions: { cweId?: string }[] }[];
};
type CveRecord = {
  cveMetadata: { cveId: string; state: string; datePublished?: string };
  containers: { cna: Container; adp?: Container[] };
};

/** The CVE record itself, from MITRE, or from CIRCL's mirror if MITRE is down. */
export const lookupCveOrg = (id: string) => cached(`cveorg:${id}`, 3600, () => fetchCveOrg(id));

/** Uncached, for callers that load many at once and keep the result themselves. */
export async function fetchCveOrg(id: string): Promise<SourceRecord[]> {
  let source = 'CVE.ORG';
  let record: CveRecord | null;
  try {
    record = await orNull(getJson<CveRecord>(`https://cveawg.mitre.org/api/cve/${id}`, { timeout: 8_000 }));
  } catch {
    source = 'CIRCL';
    record = await orNull(getJson<CveRecord>(`https://cve.circl.lu/api/cve/${id}`, { timeout: 8_000 }));
  }
  if (!record?.containers || record.cveMetadata.state !== 'PUBLISHED') return [];

  const { cna, adp = [] } = record.containers;
  const score = [cna, ...adp]
    .flatMap((c) => c.metrics ?? [])
    .flatMap((m) => Object.values(m))
    .find((m) => typeof m?.baseScore === 'number')?.baseScore;
  return [
    {
      id,
      source,
      url: source === 'CIRCL' ? `https://cve.circl.lu/vuln/${id}` : `https://www.cve.org/CVERecord?id=${id}`,
      description: cna.descriptions?.find((d) => d.lang.startsWith('en'))?.value,
      score,
      severity: severityFromScore(score),
      published: isoDate(record.cveMetadata.datePublished) ?? undefined,
      cwes: unique((cna.problemTypes ?? []).flatMap((p) => p.descriptions.map((d) => d.cweId))),
      affected: unique((cna.affected ?? []).map((a) => [a.vendor, a.product].filter((x) => x && x !== 'n/a').join(' '))).slice(0, 20),
      references: unique((cna.references ?? []).map((r) => safeUrl(r.url))),
    },
  ];
}
