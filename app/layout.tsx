import type { Metadata } from "next";
import "./globals.css";
import VantaBackground from "@/components/vanta-background";

const brandLogo = "https://iili.io/rZF8K29B.png";

export const metadata: Metadata = {
  title: "ClankRecap — Make sense of everything",
  description: "Turn long content into clear recaps, key insights, and timelines.",
  applicationName: "ClankRecap",
  metadataBase: new URL("https://clankrecap.papahjahat9999.workers.dev"),
  icons: {
    icon: [{ url: brandLogo, type: "image/png" }],
    shortcut: [{ url: brandLogo, type: "image/png" }],
    apple: [{ url: brandLogo, type: "image/png" }]
  },
  openGraph: {
    title: "ClankRecap",
    description: "Less scrolling. More understanding.",
    siteName: "ClankRecap",
    type: "website",
    images: [{ url: brandLogo, width: 1200, height: 630, alt: "ClankRecap" }]
  },
  twitter: {
    card: "summary_large_image",
    title: "ClankRecap",
    description: "Less scrolling. More understanding.",
    images: [brandLogo]
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><VantaBackground />{children}</body>
    </html>
  );
}
