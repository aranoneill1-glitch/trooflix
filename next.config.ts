import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "framer-motion",
    "lucide-react",
    "hls.js",
  ],
  experimental: {
    agentUpgrade: "security",
    staleTimes: {
      dynamic: 300,  // Dynamic routes — 5min client cache for instant tab switches
      static: 300,   // Static routes — 5min client cache
    },
  },
};

export default nextConfig;
