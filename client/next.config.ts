import type { NextConfig } from "next";

const preview = process.env.PREVIEW === "1";

const nextConfig: NextConfig = {
  ...(preview
    ? { output: "export" as const }
    : {
        rewrites: async () => [
          {
            source: "/api/:path*",
            destination: `${process.env.API_URL ?? "http://localhost:4000"}/api/:path*`,
          },
        ],
        headers: async () => [
          {
            source: "/:path*",
            headers: [
              {
                key: "Content-Security-Policy",
                value: "frame-ancestors 'none'",
              },
              { key: "X-Content-Type-Options", value: "nosniff" },
              {
                key: "Referrer-Policy",
                value: "strict-origin-when-cross-origin",
              },
            ],
          },
        ],
      }),
  images: {
    unoptimized: preview,
    qualities: [75, 85],
    minimumCacheTTL: 31 * 24 * 60 * 60,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
        pathname: "/products/**",
      },
    ],
  },
};

export default nextConfig;
