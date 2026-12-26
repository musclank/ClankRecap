import type { Metadata, Viewport } from "next";
import "./globals.css";
import VantaBackground from "@/components/vanta-background";

const publicUrl = "https://clank-recap.vercel.app";
const brandLogo = "https://iili.io/rZF8K29B.png";
const socialImage = "/clankrecap-social.svg";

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
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: brandLogo, type: "image/png" }]
  },
  openGraph: {
    title: "ClankRecap — Less scrolling. More understanding.",
    description: "Clear recaps, key insights, timelines, and Base onchain intelligence.",
    siteName: "ClankRecap",
    type: "website",
    locale: "en_US",
    url: publicUrl,
    images: [{ url: socialImage, width: 1200, height: 630, alt: "ClankRecap — Less scrolling. More understanding." }]
  },
  twitter: {
    card: "summary_large_image",
    title: "ClankRecap — Less scrolling. More understanding.",
    description: "Clear recaps, key insights, timelines, and Base onchain intelligence.",
    images: [{ url: socialImage, alt: "ClankRecap — Less scrolling. More understanding." }]
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: "#080b18",
  colorScheme: "dark"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><VantaBackground />{children}</body>
    </html>
  );
}
