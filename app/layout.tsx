import type { Metadata, Viewport } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import "./globals.css";
import PrivyClientBoundary from "@/components/privy-client-boundary";

export const metadata: Metadata = {
  title: { default: "ClankOHM — Verified agents for Clanker and stock tokens", template: "%s | ClankOHM" },
  description: "Verified agents for Clanker and stock tokens on Base. Asset-bound answers, public checks, and inspectable receipts.",
  applicationName: "ClankOHM",
  metadataBase: new URL("https://clankohm.xyz"),
  openGraph: { title: "ClankOHM — Verified agents on Base", description: "Give your token an agent that shows its work.", siteName: "ClankOHM", type: "website", locale: "en_US", images: [{ url: "https://clankohm.xyz/opengraph-image", width: 1200, height: 630, alt: "ClankOHM — Verified agents and onchain intelligence on Base" }] },
  twitter: { card: "summary_large_image", title: "ClankOHM — Verified agents on Base", description: "Clanker token intelligence and AI workspace on Base.", images: [{ url: "https://clankohm.xyz/twitter-image", alt: "ClankOHM — Verified agents and onchain intelligence on Base" }] },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#f5f8ff", colorScheme: "light" };

type RuntimeEnv = { NEXT_PUBLIC_PRIVY_APP_ID?: string };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID || "cmy7e6sq700760hl9wo2bdxg3";
  try {
    const { env } = getCloudflareContext();
    privyAppId = (env as unknown as RuntimeEnv).NEXT_PUBLIC_PRIVY_APP_ID || privyAppId;
  } catch { /* Local builds can use the public environment variable. */ }
  return <html lang="en"><body><PrivyClientBoundary appId={privyAppId}>{children}</PrivyClientBoundary></body></html>;
}
