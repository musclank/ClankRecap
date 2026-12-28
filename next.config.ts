import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.privy.io https://*.privy.systems https://challenges.cloudflare.com; frame-src 'self' https://*.privy.io https://*.privy.systems https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://*.privy.io https://*.privy.systems https://app.r0.computer https://api.r0.computer https://cloudflare-dns.com https://*.clanker.world https://mainnet.base.org https://base-rpc.publicnode.com https://base.drpc.org; upgrade-insecure-requests" }
        ]
      }
    ];
  }
};

if (process.env.NODE_ENV === "development" && process.env.SKIP_CLOUDFLARE_DEV_INIT !== "1") {
  initOpenNextCloudflareForDev();
}

export default nextConfig;
