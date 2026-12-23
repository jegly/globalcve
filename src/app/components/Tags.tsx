import { sourceName, warningRegions } from '@/lib/sources/meta';
import type { Severity, Vulnerability } from '@/lib/types';

export const SEVERITY_LABEL: Record<Severity, string> = {
  CRITICAL: 'Critical', HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low', UNKNOWN: 'Not scored',
};
export const SEVERITY_FILL: Record<Severity, string> = {
  CRITICAL: 'bg-critical', HIGH: 'bg-high', MEDIUM: 'bg-medium', LOW: 'bg-low', UNKNOWN: 'bg-unknown',
};

/** The CVSS score on its severity colour. */
export function Score({ severity, score, large }: { severity: Severity; score: number | null; large?: boolean }) {
  const ink = severity === 'CRITICAL' ? 'text-white' : 'text-coal';
  return (
    <span
      title={SEVERITY_LABEL[severity]}
      className={`inline-grid shrink-0 place-items-center rounded-sm font-bold tabular-nums ${SEVERITY_FILL[severity]} ${ink} ${large ? 'h-16 w-20 text-3xl' : 'h-9 w-12 text-base'}`}
    >
      {score ? score.toFixed(1) : <span aria-hidden>–</span>}
      <span className="sr-only">{SEVERITY_LABEL[severity]}</span>
    </span>
  );
}

export function SeverityTag({ severity }: { severity: Severity }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`size-2.5 rounded-[2px] ${SEVERITY_FILL[severity]}`} aria-hidden />
      {SEVERITY_LABEL[severity]}
    </span>
  );
}

/** Source names as links, one per source. */
export function SourceLinks({ items }: { items: { source: string; url: string }[] }) {
  const unique = items.filter((item, i) => items.findIndex((other) => other.source === item.source) === i);
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {unique.map(({ source, url }) => (
        <a key={source} href={url} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap hover:text-ink">
          {sourceName(source)}
        </a>
      ))}
    </span>
  );
}

export function Flag({ children, title }: { children: React.ReactNode; title: string }) {
  return <span title={title} className="whitespace-nowrap text-sm font-semibold text-alarm">{children}</span>;
}

/** Codes of the places whose agencies have warned about a CVE. */
export function regionsFor(v: Vulnerability): Set<string> {
  return warningRegions([...v.sources, ...v.advisories].map((s) => s.source));
}

export function formatDate(iso: string | null): string {
  if (!iso) return 'Date unknown';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatEpss(epss: number): string {
  const percent = epss * 100;
  if (percent > 99) return '>99%';
  return percent < 0.1 ? '<0.1%' : `${percent.toFixed(percent < 10 ? 1 : 0)}%`;
}
