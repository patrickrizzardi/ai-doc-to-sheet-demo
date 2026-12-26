import type { NextConfig } from 'next';

const repositoryRoot = process.cwd();

const nextConfig: NextConfig = {
  agentRules: false,
  outputFileTracingRoot: repositoryRoot,
  turbopack: { root: repositoryRoot },
  experimental: { agentUpgrade: false, externalDir: true },
};

export default nextConfig;
