import type { Metadata } from 'next';
import Link from 'next/link';
import Band from '../components/Band';

export const metadata: Metadata = { title: 'API' };

const PARAMS = [
  ['query', 'A CVE ID or search words. Required.'],
  ['severity', 'critical, high, medium, low or unknown'],
  ['source', 'A source ID, such as NVD, CNVD, CERT-FR or QUALCOMM'],
  ['isKev', 'true for CVEs in the CISA KEV catalog only'],
  ['hasExploit', 'true for CVEs with an ExploitDB entry only'],
  ['within', 'Published in the last this many days'],
  ['startDate, endDate', 'Publication date range, as ISO dates'],
  ['sort', 'newest (default), oldest or score'],
  ['limit, startIndex', 'Page size (50 by default, 100 at most) and offset'],
];

const SYNTAX = [
  ['openssl heap', 'Both words'],
  ['"buffer overflow"', 'The exact phrase'],
  ['nginx|apache', 'Either word'],
  ['linux -android', 'The first word without the second'],
];

function Table({ rows }: { rows: string[][] }) {
  return (
    <dl className="divide-y divide-line border-y border-line text-sm">
      {rows.map(([term, meaning]) => (
        <div key={term} className="grid gap-x-6 gap-y-1 py-2.5 sm:grid-cols-[13rem_1fr]">
          <dt className="font-mono">{term}</dt>
          <dd className="text-muted">{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}

const Code = ({ children }: { children: string }) => (
  <pre className="overflow-x-auto rounded-sm bg-panel p-4 font-mono text-sm">{children}</pre>
);

export default function DocsPage() {
  return (
    <>
      <Band title="API">
        <p className="max-w-[65ch] text-lg leading-relaxed">
          Two read-only JSON endpoints, no key needed. Please run your own copy for anything automated: every request here fans
          out to public services with strict rate limits.
        </p>
      </Band>
      <div className="wrap mt-12 space-y-14 leading-relaxed">
        <section className="max-w-3xl space-y-4">
          <h2 className="heading">Search</h2>
          <Code>GET /api/cves?query=openssl&amp;severity=high</Code>
          <Table rows={PARAMS} />
          <p>Searches on this site and in the API use the same syntax:</p>
          <Table rows={SYNTAX} />
        </section>
        <section className="max-w-3xl space-y-4">
          <h2 className="heading">Latest</h2>
          <Code>GET /api/latest-cves?days=3&amp;sort=score</Code>
          <p>
            CVEs published in the last 1, 3 or 7 <code className="font-mono text-sm">days</code>. The filters above work here too.
          </p>
        </section>
        <section className="max-w-3xl space-y-4">
          <h2 className="heading">Response</h2>
          <Code>{`{
  "query": "openssl",
  "total": 214,
  "results": [{
    "id": "CVE-2014-0160",
    "severity": "HIGH",
    "score": 7.5,
    "published": "2014-04-07T22:55:03.893Z",
    "source": "NVD",
    "sources": [{ "source": "NVD", "url": "https://..." }],
    "kev": true,
    "epss": 0.99,
    ...
  }],
  "advisories": [...],
  "sources": [{ "source": "NVD", "ok": true, "count": 210 }, ...]
}`}</Code>
          <p>
            Check <code className="font-mono text-sm">sources</code> before treating a result as complete. A source that failed has{' '}
            <code className="font-mono text-sm">ok: false</code> and the reason. The full list is on the{' '}
            <Link href="/sources" className="link">sources page</Link>.
          </p>
        </section>
      </div>
    </>
  );
}
