import { cached, getJson } from './http';

export type KevEntry = {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  knownRansomwareCampaignUse: string;
};

const URL = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

export function getKev(): Promise<Map<string, KevEntry>> {
  return cached('kev', 3600, async () => {
    const data = await getJson<{ vulnerabilities: KevEntry[] }>(URL);
    return new Map(data.vulnerabilities.map((v) => [v.cveID, v]));
  });
}
