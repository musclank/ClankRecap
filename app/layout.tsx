import type { Metadata, Viewport } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import "./globals.css";
import VantaBackground from "@/components/vanta-background";
import ClerkAppProvider from "@/components/clerk-app-provider";

const publicUrl = "https://clank-recap.vercel.app";
const brandLogo = "https://avatarsapi.com/x/ClankOHM?size=400";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(publicUrl),
  title: { default: "ClankOHM — An OHM-inspired concept on Base", template: "%s | ClankOHM" },
  description: "ClankOHM is an OHM-inspired concept on Base. Explore the compounding model, game theory, and protocol mechanics.",
  applicationName: "ClankOHM",
  keywords: ["ClankOHM", "Base", "OHM-inspired", "staking model", "game theory"],
  category: "technology",
  alternates: { canonical: "/" },
  icons: { icon: [{ url: brandLogo, type: "image/svg+xml" }], shortcut: [{ url: brandLogo, type: "image/svg+xml" }], apple: [{ url: brandLogo, type: "image/svg+xml" }] },
  openGraph: {
    title: "ClankOHM — An OHM-inspired concept on Base",
    description: "Explore ClankOHM's illustrative compounding model and protocol mechanics.",
    siteName: "ClankOHM", type: "website", locale: "en_US", url: publicUrl,
    images: [{ url: brandLogo, alt: "ClankOHM mark" }]
  },
  twitter: { card: "summary_large_image", title: "ClankOHM — An OHM-inspired concept on Base", description: "An OHM-inspired concept on Base.", images: [{ url: brandLogo, alt: "ClankOHM mark" }] },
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
