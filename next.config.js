/** @type {import('next').NextConfig} */
module.exports = {
  output: 'standalone',
  // Read at runtime, so the bundler can't see that the API needs it.
  outputFileTracingIncludes: { '/*': ['./data/exploitdb/files_exploits.csv'] },
};
