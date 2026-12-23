/**
 * Vendors that publish their own CVE records. Several of them block automated
 * access to their bulletins, but their records can be read from NVD and ENISA.
 */
export type Publisher = {
  id: string;
  /** The address NVD lists as the source of the vendor's records. */
  email: string;
  /** The vendor's name in ENISA's database. */
  assigner: string;
  /** Searching for any of these also loads the vendor's newest records. */
  words: string[];
  bulletins: string;
};

export const PUBLISHERS: Publisher[] = [
  { id: 'APPLE', assigner: 'apple', email: 'product-security@apple.com', words: ['apple'], bulletins: 'https://support.apple.com/en-us/100100' },
  { id: 'ANDROID', assigner: 'google_android', email: 'security@android.com', words: ['android'], bulletins: 'https://source.android.com/docs/security/bulletin' },
  { id: 'SAMSUNG', assigner: 'SamsungMobile', email: 'mobile.security@samsung.com', words: ['samsung', 'galaxy'], bulletins: 'https://security.samsungmobile.com/securityUpdate.smsb' },
  { id: 'QUALCOMM', assigner: 'qualcomm', email: 'product-security@qualcomm.com', words: ['qualcomm', 'snapdragon'], bulletins: 'https://www.qualcomm.com/company/product-security/bulletins' },
  { id: 'MEDIATEK', assigner: 'mediatek', email: 'security@mediatek.com', words: ['mediatek', 'dimensity'], bulletins: 'https://www.mediatek.com/product-security-bulletin' },
  { id: 'UNISOC', assigner: 'unisoc', email: 'security@unisoc.com', words: ['unisoc'], bulletins: 'https://www.unisoc.com/en/support/product-security-bulletin' },
  { id: 'HUAWEI', assigner: 'huawei', email: 'psirt@huawei.com', words: ['huawei', 'harmonyos'], bulletins: 'https://consumer.huawei.com/en/support/bulletin/' },
  { id: 'LENOVO', assigner: 'lenovo', email: 'psirt@lenovo.com', words: ['lenovo', 'thinkpad'], bulletins: 'https://support.lenovo.com/us/en/product_security/home' },
  { id: 'INTEL', assigner: 'intel', email: 'secure@intel.com', words: ['intel'], bulletins: 'https://www.intel.com/content/www/us/en/security-center/default.html' },
  { id: 'AMD', assigner: 'amd', email: 'psirt@amd.com', words: ['amd', 'ryzen'], bulletins: 'https://www.amd.com/en/resources/product-security.html' },
  { id: 'NVIDIA', assigner: 'nvidia', email: 'psirt@nvidia.com', words: ['nvidia'], bulletins: 'https://www.nvidia.com/en-us/security/' },
];

export const publisherByEmail = new Map(PUBLISHERS.map((p) => [p.email, p]));
