export type SourceMeta = {
  id: string;
  name: string;
  /** ISO code, "EU", or null for vendors and international projects. */
  region: string | null;
  kind: 'database' | 'cert' | 'vendor' | 'enrichment';
  about: string;
  home: string;
};

export const SOURCES: SourceMeta[] = [
  { id: 'NVD', name: 'NVD', region: 'US', kind: 'database', about: 'National Vulnerability Database', home: 'https://nvd.nist.gov' },
  { id: 'EUVD', name: 'EUVD', region: 'EU', kind: 'database', about: 'ENISA European Vulnerability Database', home: 'https://euvd.enisa.europa.eu' },
  { id: 'CVE.ORG', name: 'CVE.org', region: null, kind: 'database', about: 'Original CVE records, by ID', home: 'https://www.cve.org' },
  { id: 'CIRCL', name: 'CIRCL', region: 'LU', kind: 'database', about: 'Used by ID when CVE.org is unreachable', home: 'https://cve.circl.lu' },
  { id: 'JVN', name: 'JVN iPedia', region: 'JP', kind: 'cert', about: 'Japan Vulnerability Notes (JPCERT/CC and IPA)', home: 'https://jvndb.jvn.jp/en/' },
  { id: 'CERT-BUND', name: 'CERT-Bund', region: 'DE', kind: 'cert', about: 'BSI warning and information service', home: 'https://wid.cert-bund.de' },
  { id: 'CERT-FR', name: 'CERT-FR', region: 'FR', kind: 'cert', about: 'ANSSI advisories', home: 'https://www.cert.ssi.gouv.fr' },
  { id: 'NCSC-NL', name: 'NCSC-NL', region: 'NL', kind: 'cert', about: 'Dutch National Cyber Security Centre', home: 'https://advisories.ncsc.nl' },
  { id: 'CSIRT-IT', name: 'CSIRT Italia', region: 'IT', kind: 'cert', about: 'Italian National Cybersecurity Agency', home: 'https://www.acn.gov.it' },
  { id: 'CERT-PL', name: 'CERT Polska', region: 'PL', kind: 'cert', about: 'Polish national CERT', home: 'https://cert.pl/en/' },
  { id: 'CERT-SE', name: 'CERT-SE', region: 'SE', kind: 'cert', about: 'Swedish national CSIRT', home: 'https://www.cert.se' },
  { id: 'CERT-EU', name: 'CERT-EU', region: 'EU', kind: 'cert', about: 'CERT for the EU institutions', home: 'https://cert.europa.eu' },
  { id: 'CCCS', name: 'Cyber Centre', region: 'CA', kind: 'cert', about: 'Canadian Centre for Cyber Security', home: 'https://www.cyber.gc.ca' },
  { id: 'HKCERT', name: 'HKCERT', region: 'HK', kind: 'cert', about: 'Hong Kong CERT', home: 'https://www.hkcert.org' },
  { id: 'REDHAT', name: 'Red Hat', region: null, kind: 'vendor', about: 'Security Data API', home: 'https://access.redhat.com/security/' },
  { id: 'MSRC', name: 'Microsoft', region: null, kind: 'vendor', about: 'Security Update Guide', home: 'https://msrc.microsoft.com/update-guide' },
  { id: 'CISCO', name: 'Cisco', region: null, kind: 'vendor', about: 'Security advisories', home: 'https://sec.cloudapps.cisco.com/security/center/publicationListing.x' },
  { id: 'GITHUB', name: 'GitHub', region: null, kind: 'vendor', about: 'Reviewed package advisories', home: 'https://github.com/advisories' },
  { id: 'OSV', name: 'OSV', region: null, kind: 'vendor', about: 'Open source packages, Debian and Ubuntu', home: 'https://osv.dev' },
  { id: 'KEV', name: 'CISA KEV', region: 'US', kind: 'enrichment', about: 'Known exploited vulnerabilities', home: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
  { id: 'EXPLOITDB', name: 'ExploitDB', region: null, kind: 'enrichment', about: 'Public exploits, from a bundled index', home: 'https://www.exploit-db.com' },
  { id: 'EPSS', name: 'EPSS', region: null, kind: 'enrichment', about: 'Exploitation probability from FIRST', home: 'https://www.first.org/epss/' },
];

const byId = new Map(SOURCES.map((s) => [s.id, s]));

export const sourceName = (id: string): string => byId.get(id)?.name ?? id;
export const sourceMeta = (id: string): SourceMeta | undefined => byId.get(id);
