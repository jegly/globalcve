/**
 * Vendors that publish their own CVE records. Several of them block automated
 * access to their bulletins, but their records can be read from NVD and ENISA.
 */
export type Publisher = {
  id: string;
  /** The addresses NVD lists as the source of the vendor's records. */
  emails: string[];
  /** The vendor's names in ENISA's database. */
  assigners: string[];
  /** Searching for any of these also loads the vendor's newest records. */
  words: string[];
  bulletins: string;
};

export const PUBLISHERS: Publisher[] = [
  { id: 'APPLE', assigners: ['apple'], emails: ['product-security@apple.com'], words: ['apple'], bulletins: 'https://support.apple.com/en-us/100100' },
  { id: 'ANDROID', assigners: ['google_android'], emails: ['security@android.com'], words: ['android'], bulletins: 'https://source.android.com/docs/security/bulletin' },
  { id: 'CHROME', assigners: ['Chrome'], emails: ['chrome-cve-admin@google.com'], words: ['chrome', 'chromium'], bulletins: 'https://chromereleases.googleblog.com' },
  {
    id: 'GOOGLE',
    // Google itself, Google Cloud, Pixel and other devices, and Mandiant's findings.
    assigners: ['Google', 'GoogleCloud', 'Google_Devices', 'Mandiant'],
    emails: [
      'cve-coordination@google.com', 'f45cbf4e-4146-4068-b7e1-655ffc2c548c', 'dsap-vuln-management@google.com', 'mandiant-cve@google.com',
    ],
    words: ['google', 'pixel'],
    bulletins: 'https://cloud.google.com/support/bulletins',
  },
  { id: 'SAMSUNG', assigners: ['SamsungMobile'], emails: ['mobile.security@samsung.com'], words: ['samsung', 'galaxy'], bulletins: 'https://security.samsungmobile.com/securityUpdate.smsb' },
  { id: 'QUALCOMM', assigners: ['qualcomm'], emails: ['product-security@qualcomm.com'], words: ['qualcomm', 'snapdragon'], bulletins: 'https://www.qualcomm.com/company/product-security/bulletins' },
  { id: 'MEDIATEK', assigners: ['mediatek'], emails: ['security@mediatek.com'], words: ['mediatek', 'dimensity'], bulletins: 'https://www.mediatek.com/product-security-bulletin' },
  { id: 'UNISOC', assigners: ['unisoc'], emails: ['security@unisoc.com'], words: ['unisoc'], bulletins: 'https://www.unisoc.com/en/support/product-security-bulletin' },
  { id: 'HUAWEI', assigners: ['huawei'], emails: ['psirt@huawei.com'], words: ['huawei', 'harmonyos'], bulletins: 'https://consumer.huawei.com/en/support/bulletin/' },
  { id: 'LENOVO', assigners: ['lenovo'], emails: ['psirt@lenovo.com'], words: ['lenovo', 'thinkpad'], bulletins: 'https://support.lenovo.com/us/en/product_security/home' },
  { id: 'INTEL', assigners: ['intel'], emails: ['secure@intel.com'], words: ['intel'], bulletins: 'https://www.intel.com/content/www/us/en/security-center/default.html' },
  { id: 'AMD', assigners: ['amd'], emails: ['psirt@amd.com'], words: ['amd', 'ryzen'], bulletins: 'https://www.amd.com/en/resources/product-security.html' },
  { id: 'NVIDIA', assigners: ['nvidia'], emails: ['psirt@nvidia.com'], words: ['nvidia'], bulletins: 'https://www.nvidia.com/en-us/security/' },
];

export const publisherByEmail = new Map(PUBLISHERS.flatMap((p) => p.emails.map((email) => [email, p])));
