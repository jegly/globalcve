import type { Count } from '@/lib/stats';

/** Ranked bars. Every value is printed, so no axis is needed. */
export function BarList({ items }: { items: (Count & { href?: string; fill?: string })[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="space-y-2.5 text-sm">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex justify-between gap-4">
            {item.href ? <a href={item.href}>{item.label}</a> : <span>{item.label}</span>}
            <span className="tabular-nums text-muted">{item.count.toLocaleString('en')}</span>
          </div>
          <div className={`h-2.5 rounded-r-sm ${item.fill ?? 'bg-ink'}`} style={{ width: `${(item.count / max) * 100}%` }} />
        </li>
      ))}
    </ul>
  );
}

/** Counts over time, with the value above each column. */
export function Columns({ items, format, label }: { items: Count[]; format: (label: string) => string; label: string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ol aria-label={label} className="flex text-center text-xs">
      {items.map((item) => (
        <li key={item.label} className="group min-w-0 flex-1" title={`${item.label}: ${item.count.toLocaleString('en')}`}>
          <div className="flex h-48 flex-col justify-end border-b border-line px-px">
            <span className="mb-1 tabular-nums text-muted group-hover:text-ink">{item.count.toLocaleString('en')}</span>
            <div
              className="mx-auto w-full max-w-10 shrink-0 rounded-t-sm bg-ink group-hover:bg-ink/75"
              style={{ height: `${(item.count / max) * 85}%` }}
            />
          </div>
          <span className="mt-1.5 block truncate text-muted">{format(item.label)}</span>
        </li>
      ))}
    </ol>
  );
}
