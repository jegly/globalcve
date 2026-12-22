import { sourceMeta, sourceName } from '@/lib/sources/meta';
import type { Severity } from '@/lib/types';

export const SEVERITY_LABEL: Record<Severity, string> = {
  CRITICAL: 'Critical', HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low', UNKNOWN: 'Not scored',
};
export const SEVERITY_FILL: Record<Severity, string> = {
  CRITICAL: 'bg-critical', HIGH: 'bg-high', MEDIUM: 'bg-medium', LOW: 'bg-low', UNKNOWN: 'bg-unknown',
};

export function SeverityTag({ severity, score }: { severity: Severity; score?: number | null }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm">
      <span className={`size-2.5 rounded-sm ${SEVERITY_FILL[severity]}`} aria-hidden />
      {SEVERITY_LABEL[severity]}
      {score ? <span className="tabular-nums text-muted">{score.toFixed(1)}</span> : null}
    </span>
  );
}

export function SourceTag({ source, url }: { source: string; url?: string }) {
  const region = sourceMeta(source)?.region;
  const className = 'inline-flex items-center gap-1 whitespace-nowrap rounded border border-line px-1.5 py-0.5 text-xs';
  const label = (
    <>
      {region && <span className="text-muted">{region}</span>}
      {sourceName(source)}
    </>
  );
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`${className} hover:border-muted hover:no-underline`}>
      {label}
    </a>
  ) : (
    <span className={className}>{label}</span>
  );
}

export function Flag({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <span title={title} className="whitespace-nowrap rounded bg-critical/15 px-1.5 py-0.5 text-xs font-medium text-[#ff9a9d]">
      {children}
    </span>
  );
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
