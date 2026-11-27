import type { NextConfig } from "next";

const contentPolicy = "base-uri 'none'; object-src 'none'; form-action 'self'";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfjs-dist"],
  poweredByHeader: false,
  async headers() {
    const shareHeaders = [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];

    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
        ],
      },
      {
        // Preserve cross-origin access for the PDF viewer and portfolio API.
        source: "/((?!p/[^/]+/pdf/?$|api/public/resume(?:/|$)).*)",
        headers: [
          { key: "Content-Security-Policy", value: `${contentPolicy}; frame-ancestors 'none'` },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
        ],
      },
      { source: "/p/:path*", headers: shareHeaders },
      { source: "/api/public/resume/:path*", headers: shareHeaders },
    ];
  },
};

export default nextConfig;
