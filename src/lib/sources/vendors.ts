import { cached, getJson, getText, mapLimit, orNull } from '../http';
import { extractCves, isoDate, plainText, safeUrl, unique } from '../text';
import { severityFromScore, severityFromWord, type SourceRecord } from '../types';

/** Red Hat, GitHub and OSV search by package name, so only single words are worth sending. */
export const isPackageName = (keyword: string) => /^[\w.@/+-]+$/.test(keyword);

type RedHatItem = {
  CVE: string;
  severity: string;
  public_date: string;
  bugzilla_description?: string;
  cvss3_score?: string;
  CWE?: string;
};
type RedHatDetail = {
  threat_severity?: string;
  public_date?: string;
  bugzilla?: { description?: string };
  cvss3?: { cvss3_base_score?: string };
  package_state?: { product_name: string; package_name: string }[];
};

const REDHAT = 'https://access.redhat.com/hydra/rest/securitydata';
const redHatUrl = (id: string) => `https://access.redhat.com/security/cve/${id}`;

/** Newest first. Leave the package out to list everything. */
export function searchRedHat(pkg?: string): Promise<SourceRecord[]> {
  return cached(`redhat:q:${pkg ?? ''}`, 1800, async () => {
    const items = await getJson<RedHatItem[]>(
      `${REDHAT}/cve.json?${new URLSearchParams({ per_page: '200', ...(pkg && { package: pkg }) })}`,
    );
    return items.map((item) => ({
      id: item.CVE,
      source: 'REDHAT',
      url: redHatUrl(item.CVE),
      description: item.bugzilla_description?.trim(),
      score: Number(item.cvss3_score) || undefined,
      severity: severityFromWord(item.severity),
      published: isoDate(item.public_date) ?? undefined,
      cwes: item.CWE?.match(/CWE-\d+/g) ?? [],
    }));
  });
}

export function lookupRedHat(id: string): Promise<SourceRecord[]> {
  return cached(`redhat:id:${id}`, 3600, async () => {
    const cve = await orNull(getJson<RedHatDetail>(`${REDHAT}/cve/${id}.json`));
    if (!cve) return [];
    return [
      {
        id,
        source: 'REDHAT',
        url: redHatUrl(id),
        description: cve.bugzilla?.description?.trim(),
        score: Number(cve.cvss3?.cvss3_base_score) || undefined,
        severity: severityFromWord(cve.threat_severity),
        published: isoDate(cve.public_date) ?? undefined,
      },
    ];
  });
}

type GitHubAdvisory = {
  cve_id: string | null;
  ghsa_id: string;
  html_url: string;
  summary: string;
  severity: string;
  published_at: string;
  withdrawn_at: string | null;
  references?: string[];
  cwes?: { cwe_id: string }[];
  cvss_severities?: Record<string, { score: number | null } | null>;
  vulnerabilities?: { package?: { ecosystem: string; name: string } }[];
};

function gitHub(params: Record<string, string>): Promise<SourceRecord[]> {
  const search = String(new URLSearchParams({ per_page: '100', ...params }));
  return cached(`github:${search}`, 1800, async () => {
    const token = process.env.GITHUB_TOKEN;
    const items = await getJson<GitHubAdvisory[]>(`https://api.github.com/advisories?${search}`, {
      headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: `Bearer ${token}` }) },
    });
    return items
      .filter((a) => !a.withdrawn_at)
      .map((a) => ({
        id: a.cve_id ?? a.ghsa_id,
        source: 'GITHUB',
        url: a.html_url,
        description: a.summary,
        score: a.cvss_severities?.cvss_v4?.score || a.cvss_severities?.cvss_v3?.score || undefined,
        severity: severityFromWord(a.severity),
        published: isoDate(a.published_at) ?? undefined,
        cwes: (a.cwes ?? []).map((c) => c.cwe_id),
        affected: unique((a.vulnerabilities ?? []).map((v) => v.package && `${v.package.name} (${v.package.ecosystem})`)),
        references: unique((a.references ?? []).map(safeUrl)),
      }));
  });
}
export const searchGitHub = (pkg: string) => gitHub({ affects: pkg });
export const latestGitHub = () => gitHub({ type: 'reviewed', sort: 'published' });
export const lookupGitHub = (id: string) => gitHub({ cve_id: id });

type OsvEntry = {
  id: string;
  aliases?: string[];
  upstream?: string[];
  summary?: string;
  details?: string;
  published?: string;
  withdrawn?: string;
  database_specific?: { severity?: string };
  affected?: { package?: { name: string; ecosystem: string } }[];
};

const OSV_ECOSYSTEMS = ['npm', 'PyPI', 'Go', 'Maven', 'crates.io', 'RubyGems', 'NuGet', 'Packagist'];

const toOsvRecord = (vuln: OsvEntry): SourceRecord => ({
  id: extractCves([vuln.id, ...(vuln.aliases ?? []), ...(vuln.upstream ?? [])].join(' '))[0] ?? vuln.id,
  source: 'OSV',
  url: `https://osv.dev/vulnerability/${encodeURIComponent(vuln.id)}`,
  description: vuln.summary || vuln.details?.slice(0, 1000),
  severity: severityFromWord(vuln.database_specific?.severity),
  published: isoDate(vuln.published) ?? undefined,
  affected: unique((vuln.affected ?? []).map((a) => a.package && `${a.package.name} (${a.package.ecosystem})`)).slice(0, 20),
});

export function searchOsv(name: string): Promise<SourceRecord[]> {
  return cached(`osv:q:${name}`, 1800, async () => {
    const pages = await Promise.all(
      OSV_ECOSYSTEMS.map((ecosystem) =>
        getJson<{ vulns?: OsvEntry[] }>('https://api.osv.dev/v1/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ package: { name, ecosystem } }),
        }),
      ),
    );
    return pages.flatMap((p) => p.vulns ?? []).filter((v) => !v.withdrawn).map(toOsvRecord);
  });
}

/** OSV has no "newest" query, but its change log lists the latest edits first. */
export function latestOsv(): Promise<SourceRecord[]> {
  return cached('osv:latest', 1800, async () => {
    const log = await getText('https://osv-vulnerabilities.storage.googleapis.com/modified_id.csv', {
      headers: { Range: 'bytes=0-600000' },
    });
    // Skip the distributions, which repeat the same CVEs under their own IDs.
    const wanted = new RegExp(`^(CVE-${new Date().getUTCFullYear()}|GHSA|GO|PYSEC|RUSTSEC)-`);
    const ids = unique(log.split('\n').slice(0, -1).map((line) => line.split('/').pop())).filter((id) => wanted.test(id));
    const entries = await mapLimit(ids.slice(0, 150), 15, (id) =>
      getJson<OsvEntry>(`https://api.osv.dev/v1/vulns/${id}`).catch(() => null),
    );
    return entries.filter((v) => v !== null && !v.withdrawn).map((v) => toOsvRecord(v!));
  });
}

/** Debian and Ubuntu publish their trackers through OSV under prefixed IDs. */
export function lookupOsv(id: string): Promise<SourceRecord[]> {
  return cached(`osv:id:${id}`, 3600, async () => {
    const found = await Promise.all(
      [id, `DEBIAN-${id}`, `UBUNTU-${id}`].map((name) =>
        orNull(getJson<OsvEntry>(`https://api.osv.dev/v1/vulns/${name}`)),
      ),
    );
    return found.filter((v) => v !== null).map((v) => ({ ...toOsvRecord(v), id }));
  });
}

type MsrcItem = {
  cveNumber: string;
  cveTitle: string;
  releaseDate: string;
  description?: string;
  severity?: string;
  baseScore?: string;
  tag?: string;
  cweList?: string[];
};

const MSRC = 'https://api.msrc.microsoft.com/sug/v2.0/en-US/vulnerability';

const toMsrcRecord = (item: MsrcItem): SourceRecord => ({
  id: item.cveNumber,
  source: 'MSRC',
  url: `https://msrc.microsoft.com/update-guide/vulnerability/${item.cveNumber}`,
  description: [item.cveTitle, plainText(item.description ?? '')].filter(Boolean).join('. '),
  score: Number(item.baseScore) || undefined,
  severity: Number(item.baseScore) ? severityFromScore(Number(item.baseScore)) : severityFromWord(item.severity),
  published: isoDate(item.releaseDate) ?? undefined,
  cwes: (item.cweList ?? []).flatMap((c) => c.match(/CWE-\d+/) ?? []),
  affected: item.tag ? [`Microsoft ${item.tag}`] : [],
});

/** Newest first. Leave the keyword out to list everything. */
export function searchMsrc(keyword?: string): Promise<SourceRecord[]> {
  return cached(`msrc:q:${keyword ?? ''}`, 1800, async () => {
    const params = new URLSearchParams({
      ...(keyword && { $filter: `contains(cveTitle,'${keyword.replaceAll("'", "''")}')` }),
      $orderby: 'releaseDate desc',
      $top: '200',
    });
    const { value } = await getJson<{ value: MsrcItem[] }>(`${MSRC}?${params}`);
    return value.filter((v) => /^CVE-/.test(v.cveNumber)).map(toMsrcRecord);
  });
}

export function lookupMsrc(id: string): Promise<SourceRecord[]> {
  return cached(`msrc:id:${id}`, 3600, async () => {
    const item = await orNull(getJson<MsrcItem>(`${MSRC}/${id}`));
    return item?.cveNumber ? [toMsrcRecord(item)] : [];
  });
}
