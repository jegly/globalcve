import type { Advisory } from '@/lib/types';
import { formatDate, SeverityTag, SourceTag } from './Tags';

export default function AdvisoryList({ items }: { items: Advisory[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((a) => (
        <li key={`${a.source}:${a.url}`} className="py-3">
          <a href={a.url} target="_blank" rel="noopener noreferrer" className="line-clamp-3 break-words text-sm leading-snug">
            {a.title}
          </a>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <SourceTag source={a.source} />
            {a.severity !== 'UNKNOWN' && <SeverityTag severity={a.severity} />}
            <span>{formatDate(a.published)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
