/** @type {import('next').NextConfig} */

const nextConfig = {

  reactStrictMode: false,

  // 🚫 Disable the red error popup / overlay
  onDemandEntries: {
    // Prevent Next from showing dev overlays
    overlay: false,
  },

  devIndicators: {
    buildActivity: false,
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  typescript: {
    ignoreBuildErrors: true,
  },

  webpack: (config) => {
    // Fully disable React error overlay
    config.infrastructureLogging = { level: 'error' };
    return config;
  },
};

module.exports = nextConfig;
