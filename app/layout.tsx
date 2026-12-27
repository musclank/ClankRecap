import type { Metadata, Viewport } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import "./globals.css";
import VantaBackground from "@/components/vanta-background";
import ClerkAppProvider from "@/components/clerk-app-provider";

const publicUrl = "https://clank-recap.vercel.app";
const brandLogo = "https://iili.io/rZF8K29B.png";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(publicUrl),
  title: {
    default: "ClankRecap — Make sense of everything",
    template: "%s | ClankRecap"
  },
  description: "Turn long content into clear recaps, key insights, and timelines. Explore Base and Clanker onchain data in one focused workspace.",
  applicationName: "ClankRecap",
  keywords: ["ClankRecap", "AI recap", "content analysis", "Base", "Clanker", "onchain analytics"],
  category: "technology",
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: brandLogo, type: "image/png" }],
    shortcut: [{ url: brandLogo, type: "image/png" }],
    apple: [{ url: brandLogo, type: "image/png" }]
  },
  openGraph: {
    title: "ClankRecap — Less scrolling. More understanding.",
    description: "Clear recaps, key insights, timelines, and Base onchain intelligence.",
    siteName: "ClankRecap",
    type: "website",
    locale: "en_US",
    url: publicUrl,
    images: [{ url: brandLogo, alt: "ClankRecap official logo" }]
  },
  twitter: {
    card: "summary_large_image",
    title: "ClankRecap — Less scrolling. More understanding.",
    description: "Clear recaps, key insights, timelines, and Base onchain intelligence.",
    images: [{ url: brandLogo, alt: "ClankRecap official logo" }]
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: "#080b18",
  colorScheme: "dark"
};

type ClerkRuntimeEnv = {
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string;
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { env } = getCloudflareContext();
  const publishableKey = (env as unknown as ClerkRuntimeEnv).NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  return (
    <html lang="en">
      <body>
        <VantaBackground />
        <ClerkAppProvider publishableKey={publishableKey}>{children}</ClerkAppProvider>
      </body>
    </html>
  );
}
