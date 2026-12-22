import { cached, getJson } from '../http';
import { extractCves, isoDate, safeUrl, unique } from '../text';
import { severityFromScore, type SourceRecord } from '../types';

type Item = {
  id: string;
  description?: string;
  datePublished?: string;
  baseScore?: number;
  references?: string;
  aliases?: string;
  enisaIdProduct?: { product?: { name?: string } }[];
  enisaIdVendor?: { vendor?: { name?: string } }[];
};

export function searchEuvd(text: string): Promise<SourceRecord[]> {
  return cached(`euvd:${text}`, 900, async () => {
    const { items } = await getJson<{ items: Item[] }>(
      `https://euvdservices.enisa.europa.eu/api/search?${new URLSearchParams({ text, size: '100' })}`,
    );
    return items.map((item) => ({
      // Prefer the CVE alias so the record merges with the other sources.
      id: extractCves(item.aliases ?? '')[0] ?? item.id,
      source: 'EUVD',
      url: `https://euvd.enisa.europa.eu/vulnerability/${item.id}`,
      description: item.description?.trim(),
      score: item.baseScore && item.baseScore > 0 ? item.baseScore : undefined,
      severity: severityFromScore(item.baseScore),
      published: isoDate(item.datePublished && `${item.datePublished} UTC`) ?? undefined,
      affected: unique([
        ...(item.enisaIdVendor ?? []).map((v) => v.vendor?.name),
        ...(item.enisaIdProduct ?? []).map((p) => p.product?.name),
      ]).filter((n) => n !== 'n/a').slice(0, 20),
      references: unique((item.references ?? '').split('\n').map(safeUrl)),
    }));
  });
}
