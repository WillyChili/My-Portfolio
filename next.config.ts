import type { NextConfig } from "next";

// Undertone (the design system) is its own project, served under
// /design-system. Set UNDERTONE_URL to point at a local copy.
const UNDERTONE_URL =
  process.env.UNDERTONE_URL ?? "https://design-system-sandy-one.vercel.app";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/design-system",
        destination: `${UNDERTONE_URL}/design-system`,
      },
      {
        source: "/design-system/:path+",
        destination: `${UNDERTONE_URL}/design-system/:path+`,
      },
    ];
  },
};

export default nextConfig;
