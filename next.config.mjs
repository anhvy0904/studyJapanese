import { createHash } from 'node:crypto';

const deployment = process.env.VERCEL_DEPLOYMENT_ID;
const release = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ||
  (deployment ? createHash('sha256').update(deployment).digest('hex').slice(0, 12) : 'local');

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_RELEASE: release,
  },
  reactStrictMode: false,
  experimental: { serverComponentsExternalPackages: ["@libsql/client"] },
  webpack: (config, { dev }) => {
    if (dev) {
      // Khắc phục triệt để lỗi Windows file locking khi rename .pack.gz_ trong Webpack PackFileCacheStrategy
      config.cache = {
        type: "memory",
      };
    }
    return config;
  },
};

export default nextConfig;

