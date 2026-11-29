import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@kirana/shared'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
