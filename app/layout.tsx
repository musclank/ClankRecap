import type { Metadata, Viewport } from "next";
import "./globals.css";
import ClerkAppProvider from "@/components/clerk-app-provider";

export const metadata: Metadata = {
  title: { default: "ClankOHM — Verified agents for Clanker and stock tokens", template: "%s | ClankOHM" },
  description: "Verified agents for Clanker and stock tokens on Base. Asset-bound answers, public checks, and inspectable receipts.",
  applicationName: "ClankOHM",
  metadataBase: new URL("https://clankrecap.papahjahat9999.workers.dev"),
  openGraph: { title: "ClankOHM — Verified agents on Base", description: "Give your token an agent that shows its work.", siteName: "ClankOHM", type: "website" },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#080a0d", colorScheme: "dark" };

type ClerkRuntimeEnv = { NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let publishableKey: string | undefined;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = getCloudflareContext();
    publishableKey = (env as unknown as ClerkRuntimeEnv).NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  } catch { /* Clerk remains disabled outside the Worker runtime. */ }
  return <html lang="en"><body><ClerkAppProvider publishableKey={publishableKey}>{children}</ClerkAppProvider></body></html>;
}
