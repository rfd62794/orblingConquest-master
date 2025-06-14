
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  allowedDevOrigins: [
    // This is the origin mentioned in your server logs
    'https://9000-firebase-studio-1749356611313.cluster-hf4yr35cmnbd4vhbxvfvc6cp5q.cloudworkstations.dev',
  ],
  experimental: {
    // Other experimental flags can be placed here
  },
  webpack: (config, { isServer }) => {
    const webpack = require('webpack');
    config.plugins = config.plugins || [];
    config.plugins.push(
      new webpack.IgnorePlugin({
        resourceRegExp: /__archive__/
      })
    );
    return config;
  },
};

export default nextConfig;
