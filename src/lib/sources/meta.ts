export type SourceMeta = {
  id: string;
  name: string;
  /** ISO code, "EU", or null for vendors and international projects. */
  region: string | null;
  kind: 'database' | 'cert' | 'vendor' | 'enrichment';
  about: string;
  home: string;
  /** What its bulletins are written in, when that isn't English. */
  language?: string;
  /** False for sources that can't list their newest CVEs. */
  browsable: boolean;
};

const LOOKUP_ONLY = ['CVE.ORG', 'CIRCL', 'EPSS'];

const LIST: Omit<SourceMeta, 'browsable'>[] = [
  { id: 'NVD', name: 'NVD', region: 'US', kind: 'database', about: 'National Vulnerability Database', home: 'https://nvd.nist.gov' },
  { id: 'EUVD', name: 'EUVD', region: 'EU', kind: 'database', about: 'ENISA European Vulnerability Database', home: 'https://euvd.enisa.europa.eu' },
  { id: 'CVE.ORG', name: 'CVE.org', region: null, kind: 'database', about: 'Original CVE records, by ID', home: 'https://www.cve.org' },
  { id: 'CIRCL', name: 'CIRCL', region: 'LU', kind: 'database', about: 'Used by ID when CVE.org is unreachable', home: 'https://cve.circl.lu' },
  { id: 'CNVD', language: 'zh', name: 'CNVD', region: 'CN', kind: 'cert', about: 'China National Vulnerability Database, read through CIRCL', home: 'https://www.cnvd.org.cn' },
  { id: 'JVN', name: 'JVN iPedia', region: 'JP', kind: 'cert', about: 'Japan Vulnerability Notes (JPCERT/CC and IPA)', home: 'https://jvndb.jvn.jp/en/' },
  { id: 'CERT-BUND', language: 'de', name: 'CERT-Bund', region: 'DE', kind: 'cert', about: 'BSI warning and information service', home: 'https://wid.cert-bund.de' },
  { id: 'CERT-FR', language: 'fr', name: 'CERT-FR', region: 'FR', kind: 'cert', about: 'ANSSI advisories', home: 'https://www.cert.ssi.gouv.fr' },
  { id: 'NCSC-NL', language: 'nl', name: 'NCSC-NL', region: 'NL', kind: 'cert', about: 'Dutch National Cyber Security Centre', home: 'https://advisories.ncsc.nl' },
  { id: 'CSIRT-IT', language: 'it', name: 'CSIRT Italia', region: 'IT', kind: 'cert', about: 'Italian National Cybersecurity Agency', home: 'https://www.acn.gov.it' },
  { id: 'CERT-PL', name: 'CERT Polska', region: 'PL', kind: 'cert', about: 'Polish national CERT', home: 'https://cert.pl/en/' },
  { id: 'CERT-SE', language: 'sv', name: 'CERT-SE', region: 'SE', kind: 'cert', about: 'Swedish national CSIRT', home: 'https://www.cert.se' },
  { id: 'CERT-EU', name: 'CERT-EU', region: 'EU', kind: 'cert', about: 'CERT for the EU institutions', home: 'https://cert.europa.eu' },
  { id: 'CCCS', name: 'Cyber Centre', region: 'CA', kind: 'cert', about: 'Canadian Centre for Cyber Security', home: 'https://www.cyber.gc.ca' },
  { id: 'HKCERT', name: 'HKCERT', region: 'HK', kind: 'cert', about: 'Hong Kong CERT', home: 'https://www.hkcert.org' },
  { id: 'REDHAT', name: 'Red Hat', region: null, kind: 'vendor', about: 'Security Data API', home: 'https://access.redhat.com/security/' },
  { id: 'MSRC', name: 'Microsoft', region: null, kind: 'vendor', about: 'Security Update Guide', home: 'https://msrc.microsoft.com/update-guide' },
  { id: 'CISCO', name: 'Cisco', region: null, kind: 'vendor', about: 'Security advisories', home: 'https://sec.cloudapps.cisco.com/security/center/publicationListing.x' },
  { id: 'APPLE', name: 'Apple', region: null, kind: 'vendor', about: 'Security releases and CVE records', home: 'https://support.apple.com/en-us/100100' },
  { id: 'ANDROID', name: 'Android', region: null, kind: 'vendor', about: 'Monthly bulletins and CVE records', home: 'https://source.android.com/docs/security/bulletin' },
  { id: 'CHROME', name: 'Chrome and Chromium', region: null, kind: 'vendor', about: 'Chrome release notes and CVE records', home: 'https://chromereleases.googleblog.com' },
  { id: 'GOOGLE', name: 'Google', region: null, kind: 'vendor', about: 'Google Cloud and Pixel bulletins, and CVE records from Google and Mandiant', home: 'https://cloud.google.com/support/bulletins' },
  { id: 'SAMSUNG', name: 'Samsung', region: null, kind: 'vendor', about: 'Samsung Mobile CVE records', home: 'https://security.samsungmobile.com/securityUpdate.smsb' },
  { id: 'QUALCOMM', name: 'Qualcomm', region: null, kind: 'vendor', about: 'CVE records', home: 'https://www.qualcomm.com/company/product-security/bulletins' },
  { id: 'MEDIATEK', name: 'MediaTek', region: null, kind: 'vendor', about: 'Monthly bulletins and CVE records', home: 'https://www.mediatek.com/product-security-bulletin' },
  { id: 'UNISOC', name: 'Unisoc', region: null, kind: 'vendor', about: 'CVE records', home: 'https://www.unisoc.com/en/support/product-security-bulletin' },
  { id: 'HUAWEI', name: 'Huawei', region: null, kind: 'vendor', about: 'CVE records', home: 'https://consumer.huawei.com/en/support/bulletin/' },
  { id: 'LENOVO', name: 'Lenovo', region: null, kind: 'vendor', about: 'CVE records', home: 'https://support.lenovo.com/us/en/product_security/home' },
  { id: 'INTEL', name: 'Intel', region: null, kind: 'vendor', about: 'CVE records', home: 'https://www.intel.com/content/www/us/en/security-center/default.html' },
  { id: 'AMD', name: 'AMD', region: null, kind: 'vendor', about: 'CVE records', home: 'https://www.amd.com/en/resources/product-security.html' },
  { id: 'NVIDIA', name: 'NVIDIA', region: null, kind: 'vendor', about: 'CVE records', home: 'https://www.nvidia.com/en-us/security/' },
  { id: 'GITHUB', name: 'GitHub', region: null, kind: 'vendor', about: 'Reviewed package advisories', home: 'https://github.com/advisories' },
  { id: 'OSV', name: 'OSV', region: null, kind: 'vendor', about: "Google's open source database, with Debian and Ubuntu", home: 'https://osv.dev' },
  { id: 'KEV', name: 'CISA KEV', region: 'US', kind: 'enrichment', about: 'Known exploited vulnerabilities', home: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
  { id: 'EXPLOITDB', name: 'ExploitDB', region: null, kind: 'enrichment', about: 'Public exploits, from a bundled index', home: 'https://www.exploit-db.com' },
  { id: 'EPSS', name: 'EPSS', region: null, kind: 'enrichment', about: 'Exploitation probability from FIRST', home: 'https://www.first.org/epss/' },
];

export const SOURCES: SourceMeta[] = LIST.map((s) => ({ ...s, browsable: !LOOKUP_ONLY.includes(s.id) }));

const byId = new Map(SOURCES.map((s) => [s.id, s]));

export const sourceName = (id: string): string => byId.get(id)?.name ?? id;
export const sourceMeta = (id: string): SourceMeta | undefined => byId.get(id);

/**
 * Places whose own agency picks out CVEs to warn about. NVD and EUVD list nearly
 * every CVE, so being in those says nothing; for the US, CISA's catalog counts.
 */
const WARNING_SOURCES = SOURCES.filter((s) => s.region && (s.kind === 'cert' || s.id === 'KEV'));

export const REGIONS = ['US', 'EU', 'CN', 'JP', 'DE', 'FR', 'NL', 'IT', 'PL', 'SE', 'CA', 'HK'];

export function warningRegions(sources: string[]): Set<string> {
  return new Set(WARNING_SOURCES.filter((s) => sources.includes(s.id)).map((s) => s.region!));
}
