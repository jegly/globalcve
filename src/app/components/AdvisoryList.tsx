'use client';

import { formatDate } from '@/lib/format';
import { sourceMeta, sourceName } from '@/lib/sources/meta';
import type { Advisory } from '@/lib/types';
import { useText } from './Language';
import { SeverityTag } from './Tags';

/** The original for readers of that language, English for everyone else. */
export function AdvisoryTitle({ advisory }: { advisory: Pick<Advisory, 'source' | 'title' | 'titleEn'> }) {
  const { language } = useText();
  const original = sourceMeta(advisory.source)?.language ?? 'en';
  if (!advisory.titleEn || language === original) return <span lang={original}>{advisory.title}</span>;
  return <span lang="en" title={advisory.title}>{advisory.titleEn}</span>;
}

export default function AdvisoryList({ items, columns }: { items: Advisory[]; columns?: boolean }) {
  const { language } = useText();
  return (
    <ul className={columns ? 'grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3' : ''}>
      {items.map((a) => (
        <li key={`${a.source}:${a.url}`} className="border-t border-line py-3.5">
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="line-clamp-3 break-words text-[15px] font-medium leading-snug">
            <AdvisoryTitle advisory={a} />
          </a>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
            <span>{[sourceName(a.source), sourceMeta(a.source)?.region].filter(Boolean).join(', ')}</span>
            {a.severity !== 'UNKNOWN' && <SeverityTag severity={a.severity} />}
            <span>{formatDate(a.published, language)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
