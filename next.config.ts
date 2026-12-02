import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: import.meta.dirname },
  // 90 is used for screenshots and covers so they are not squeezed twice
  images: { qualities: [75, 90] },
  // hides the little Next.js badge shown while developing; it is never part of the live site
  devIndicators: false,
};

export default nextConfig;
