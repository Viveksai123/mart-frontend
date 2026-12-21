import type { NextConfig } from "next";

// ── Fail the build early if production env vars are missing (NEXT_PUBLIC_* are baked in at build time) ──
const isHostedBuild = !!(process.env.VERCEL || process.env.CI || process.env.RENDER || process.env.NETLIFY);
if (isHostedBuild && process.env.npm_lifecycle_event === "build") {
  const api = process.env.NEXT_PUBLIC_API_URL || "";
  const problems: string[] = [];
  if (!api) problems.push("NEXT_PUBLIC_API_URL is missing (your deployed backend URL, e.g. https://familymart-api.onrender.com/api)");
  else if (/localhost|127\.0\.0\.1/.test(api)) problems.push("NEXT_PUBLIC_API_URL points to localhost – use the deployed backend URL");
  else if (!api.startsWith("https://")) problems.push("NEXT_PUBLIC_API_URL must start with https://");
  if (!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.endsWith(".apps.googleusercontent.com"))
    problems.push("NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing or invalid");
  if (problems.length) throw new Error(`\n\n❌ Missing/invalid environment variables:\n  - ${problems.join("\n  - ")}\n`);
}

const nextConfig: NextConfig = {
  // Mostly per-user client dashboards → classic rendering (no Cache Components)
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: { remotePatterns: [{ protocol: "https", hostname: "lh3.googleusercontent.com" }] },
  poweredByHeader: false,
};

export default nextConfig;
