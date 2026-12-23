export const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** What a single source says about a single vulnerability. */
export type SourceRecord = {
  id: string;
  source: string;
  url: string;
  description?: string;
  severity?: Severity;
  score?: number;
  published?: string;
  cwes?: string[];
  affected?: string[];
  references?: string[];
  /** Extra words this record should be found by, such as the vendor's name. */
  keywords?: string[];
};

/** A bulletin from a national CERT or vendor. One advisory can cover many CVEs. */
export type Advisory = {
  id: string;
  source: string;
  title: string;
  /** English version of the title, when the original is in another language. */
  titleEn?: string;
  url: string;
  published: string | null;
  severity: Severity;
  cves: string[];
  products: string[];
};

export type KevInfo = {
  dateAdded: string;
  dueDate: string;
  ransomware: boolean;
  requiredAction: string;
};

export type Exploit = { url: string; title: string; published: string | null };

/** All source records for one ID, merged. */
export type Vulnerability = {
  id: string;
  description: string;
  severity: Severity;
  score: number | null;
  published: string | null;
  /** When browsing a source that lists CVEs some time after publication: when it did. */
  listed?: string;
  /** Highest-priority source, kept for API compatibility. */
  source: string;
  sources: { source: string; url: string }[];
  kev: boolean;
  kevInfo: KevInfo | null;
  exploits: Exploit[];
  epss: number | null;
  cwes: string[];
  affected: string[];
  references: string[];
  advisories: Pick<Advisory, 'id' | 'source' | 'title' | 'url'>[];
};

export type SourceStatus = {
  source: string;
  ok: boolean;
  count: number;
  /** Matches the source has in total, when that is more than we loaded. */
  available?: number;
  error?: string;
};

export function severityFromScore(score: number | null | undefined): Severity {
  if (typeof score !== 'number' || !(score > 0)) return 'UNKNOWN';
  if (score >= 9) return 'CRITICAL';
  if (score >= 7) return 'HIGH';
  if (score >= 4) return 'MEDIUM';
  return 'LOW';
}

const SEVERITY_WORDS: Record<string, Severity> = {
  critical: 'CRITICAL', kritisch: 'CRITICAL',
  high: 'HIGH', important: 'HIGH', hoch: 'HIGH',
  medium: 'MEDIUM', moderate: 'MEDIUM', mittel: 'MEDIUM',
  low: 'LOW', niedrig: 'LOW',
  高: 'HIGH', 中: 'MEDIUM', 低: 'LOW',
};

export function severityFromWord(word: string | null | undefined): Severity {
  return SEVERITY_WORDS[word?.trim().toLowerCase() ?? ''] ?? 'UNKNOWN';
}
