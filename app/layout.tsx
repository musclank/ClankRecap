import type { Metadata, Viewport } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import "./globals.css";
import VantaBackground from "@/components/vanta-background";
import ClerkAppProvider from "@/components/clerk-app-provider";

const publicUrl = "https://clankrecap.papahjahat9999.workers.dev";
const brandLogo = "https://avatarsapi.com/x/ClankOHM?size=400";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(publicUrl),
  title: { default: "ClankOHM AI — Verified Onchain Intelligence on Base", template: "%s | ClankOHM" },
  description: "ClankOHM AI is a verified AI workspace for Base and Clanker research, onchain intelligence, and agent workflows, powered by R0.",
  applicationName: "ClankOHM",
  keywords: ["ClankOHM", "Base", "OHM-inspired", "staking model", "game theory"],
  category: "technology",
  alternates: { canonical: "/" },
  icons: { icon: [{ url: brandLogo, type: "image/svg+xml" }], shortcut: [{ url: brandLogo, type: "image/svg+xml" }], apple: [{ url: brandLogo, type: "image/svg+xml" }] },
  openGraph: {
    title: "ClankOHM AI — Verified Onchain Intelligence on Base",
    description: "Explore Base and Clanker with ClankOHM AI, powered by R0 verified computing.",
    siteName: "ClankOHM", type: "website", locale: "en_US", url: publicUrl,
    images: [{ url: brandLogo, alt: "ClankOHM mark" }]
  },
  twitter: { card: "summary_large_image", title: "ClankOHM — An OHM-inspired concept on Base", description: "A verified AI workspace for Base and Clanker, powered by R0.", images: [{ url: brandLogo, alt: "ClankOHM mark" }] },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = { themeColor: "#0000ff", colorScheme: "dark" };

type ClerkRuntimeEnv = { NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let publishableKey: string | undefined;
  try {
    const { env } = getCloudflareContext();
    publishableKey = (env as unknown as ClerkRuntimeEnv).NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  } catch {
    // Local API smoke tests run outside the Cloudflare Workers runtime.
    // Clerk stays disabled until a runtime publishable key is available.
  }
  return <html lang="en"><body><VantaBackground /><ClerkAppProvider publishableKey={publishableKey}>{children}</ClerkAppProvider></body></html>;
}
