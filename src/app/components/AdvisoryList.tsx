import { sourceMeta, sourceName } from '@/lib/sources/meta';
import type { Advisory } from '@/lib/types';
import { formatDate, SeverityTag } from './Tags';

export default function AdvisoryList({ items, columns }: { items: Advisory[]; columns?: boolean }) {
  return (
    <ul className={columns ? 'grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3' : ''}>
      {items.map((a) => (
        <li key={`${a.source}:${a.url}`} className="border-t border-line py-3.5">
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="line-clamp-3 break-words text-[15px] font-medium leading-snug">
            {a.title}
          </a>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
            <span>{[sourceName(a.source), sourceMeta(a.source)?.region].filter(Boolean).join(', ')}</span>
            {a.severity !== 'UNKNOWN' && <SeverityTag severity={a.severity} />}
            <span>{formatDate(a.published)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
