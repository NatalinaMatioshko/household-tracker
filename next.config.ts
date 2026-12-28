import type { NextConfig } from "next";

/**
 * Static client-only app: data lives in browser localStorage.
 * Optional GitHub Pages basePath when GITHUB_PAGES=true.
 */
const isGitHubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  ...(isGitHubPages
    ? {
        basePath: "/household-tracker",
        assetPrefix: "/household-tracker/",
      }
    : {}),
};

export default nextConfig;
