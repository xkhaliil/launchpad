import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Profile pictures from GitHub and Google sign-in (lib/core/avatar.ts).
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "*.googleusercontent.com" },
    ],
  },
  poweredByHeader: false,
  // The place list the location fields search (app/api/places/route.ts
  // reads it at run time, so the build cannot see it on its own).
  outputFileTracingIncludes: {
    "/api/places": ["./lib/server/places.json"],
  },
  // Safe defaults for every response. Vercel adds HSTS itself. Nothing here
  // uses the camera, microphone or location (the photo tool takes a file).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  // Screens merged into others (plan.md, section 7): old links still work.
  async redirects() {
    return [
      { source: "/evaluation", destination: "/dashboard", permanent: false },
      {
        source: "/cover-letters",
        destination: "/jobs?ad=generic",
        permanent: false,
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
