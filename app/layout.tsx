import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClankRecap — Make sense of everything",
  description: "Turn long content into clear recaps, key insights, and timelines.",
  applicationName: "ClankRecap",
  metadataBase: new URL("https://clankrecap.papahjahat9999.workers.dev"),
  openGraph: {
    title: "ClankRecap",
    description: "Less scrolling. More understanding.",
    siteName: "ClankRecap",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "ClankRecap",
    description: "Less scrolling. More understanding."
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}