import { warningRegions } from './sources/meta';
import type { Severity, Vulnerability } from './types';

export const SEVERITY_FILL: Record<Severity, string> = {
  CRITICAL: 'bg-critical', HIGH: 'bg-high', MEDIUM: 'bg-medium', LOW: 'bg-low', UNKNOWN: 'bg-unknown',
};

/** English dates put the day first, to match the ISO-style order used everywhere else. */
export const localeOf = (language: string) => (language === 'en' ? 'en-GB' : language);

export function formatDate(iso: string | null, language: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(localeOf(language), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatEpss(epss: number): string {
  const percent = epss * 100;
  if (percent > 99) return '>99%';
  return percent < 0.1 ? '<0.1%' : `${percent.toFixed(percent < 10 ? 1 : 0)}%`;
}

export const placeName = (code: string, language: string) =>
  new Intl.DisplayNames([language], { type: 'region', style: 'short' }).of(code) ?? code;

/** Codes of the places whose agencies have warned about a CVE. */
export function regionsFor(v: Vulnerability): Set<string> {
  return warningRegions([...v.sources, ...v.advisories].map((s) => s.source));
}
