import { cached, getJson, mapLimit } from '../http';
import { extractCves, isoDate, safeUrl, unique } from '../text';
import { severityFromScore, type SourceRecord } from '../types';
import type { Publisher } from './publishers';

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

const API = 'https://euvdservices.enisa.europa.eu/api/search';

const toRecord = (item: Item): SourceRecord => ({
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
});

export function searchEuvd(text: string): Promise<SourceRecord[]> {
  return cached(`euvd:${text}`, 900, async () => {
    const { items } = await getJson<{ items: Item[] }>(`${API}?${new URLSearchParams({ text, size: '100' })}`);
    return items.map(toRecord);
  });
}

/** A vendor's own CVE records from the last year. Read here because NVD allows so few requests. */
export function searchPublisher(publisher: Publisher): Promise<SourceRecord[]> {
  return cached(`euvd:publisher:${publisher.id}`, 3600, async () => {
    const fromDate = new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10);
    const fetchPage = (page: number) =>
      getJson<{ items: Item[]; total: number }>(
        `${API}?${new URLSearchParams({ assigner: publisher.assigner, fromDate, size: '100', page: String(page) })}`,
      );
    const first = await fetchPage(0);
    const pages = Math.min(6, Math.ceil(first.total / 100));
    const rest = await mapLimit(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => i + 1), 3, fetchPage);
    return [first, ...rest]
      .flatMap((page) => page.items.map(toRecord))
      .flatMap((record) => [
        { ...record, keywords: publisher.words },
        { id: record.id, source: publisher.id, url: publisher.bulletins, keywords: publisher.words },
      ]);
  });
}
