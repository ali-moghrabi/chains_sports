import type { NextConfig } from "next";

// PREVIEW=1 builds a plain static copy that can be opened from any folder.
const preview = process.env.PREVIEW === "1";

const nextConfig: NextConfig = {
  ...(preview
    ? { output: "export" as const }
    : {
        // The browser only talks to this site. /api is passed on to the NestJS backend.
        rewrites: async () => [
          { source: "/api/:path*", destination: `${process.env.API_URL ?? "http://localhost:4000"}/api/:path*` },
        ],
        headers: async () => [
          {
            // No other site may show our pages inside its own, which could trick people into clicking.
            source: "/:path*",
            headers: [
              { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
              { key: "X-Content-Type-Options", value: "nosniff" },
              { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
            ],
          },
        ],
      }),
  images: {
    unoptimized: preview,
    qualities: [75, 85],
    // Product photos, which the backend keeps in Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/products/**" }],
  },
};

export default nextConfig;
