import type { NextConfig } from "next";
import path from "node:path";
import withBundleAnalyzer from "@next/bundle-analyzer";

const supabaseImageHostname = (() => {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (raw) {
    try {
      return new URL(raw).hostname;
    } catch {
      // Fall back to default hostname below if env var is malformed
    }
  }
  return "xzwjlkngxuxttvqbboea.supabase.co";
})();

const nextConfig: NextConfig = {
  transpilePackages: ["unsys-canvas"],
  // Isolated dist dir for parallel `next dev` (e.g. pilot servers) without fighting .next/dev/lock
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // A package-lock.json in the parent UncertainSystems folder otherwise becomes
  // the Turbopack workspace root, and CSS cannot resolve tailwindcss.
  turbopack: {
    root: path.resolve(process.cwd()),
  },
  async redirects() {
    return [
      {
        source: "/favicon.ico",
        destination: "/unsyslogo.jpeg",
        permanent: true,
      },
      { source: "/dashboard", destination: "/", permanent: true },
      { source: "/dashboard/:path*", destination: "/", permanent: true },
      { source: "/login", destination: "/", permanent: true },
      { source: "/register", destination: "/", permanent: true },
      { source: "/reset-password", destination: "/", permanent: true },
      { source: "/invite/:path*", destination: "/", permanent: true },
      { source: "/organization", destination: "/", permanent: true },
      { source: "/protocols", destination: "/", permanent: true },
      { source: "/protocols/:path*", destination: "/", permanent: true },
      { source: "/regions", destination: "/", permanent: true },
      { source: "/regions/:path*", destination: "/", permanent: true },
      { source: "/editor/:path*", destination: "/author/:path*", permanent: false },
      { source: "/lti/regions/:path*", destination: "/lti/deep-link", permanent: false },
      { source: "/demo/region", destination: "/demo", permanent: false },
      { source: "/demo/region/:path*", destination: "/demo", permanent: false },
      { source: "/demo/canvas", destination: "/demo", permanent: false },
      { source: "/demo/results/lti", destination: "/demo/results", permanent: false },
      {
        source: "/demo/results/lti/people/:id",
        destination: "/demo/results/signed/people/:id",
        permanent: false,
      },
      { source: "/skill-verification", destination: "/", permanent: false },
      { source: "/pricing/success", destination: "/pricing", permanent: true },
      { source: "/science/learning-model", destination: "/science", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/pitch", destination: "/pitch.pdf" },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseImageHostname,
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

const enableAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

export default enableAnalyzer(nextConfig);