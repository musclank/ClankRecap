import InfoPage from "@/components/info-page";

export default function PrivacyPage() {
  return <InfoPage
    eyebrow="PRIVACY"
    title="Know what is shared when you use ClankOHM."
    intro="This notice describes the main data flows in the current ClankOHM website. Third-party providers process requests under their own terms and privacy policies."
    sections={[
      { title: "Wallet authentication", body: ["Wallet login is provided by Privy. When you connect, the wallet address and authentication data needed to establish your session may be processed by Privy. Never share a seed phrase or private key with ClankOHM or anyone claiming to represent it."] },
      { title: "Public onchain lookups", body: ["When you inspect an address, ClankOHM sends that public address to Base RPC providers and, for deployment discovery, Clanker's public API. Token discovery and token profiles request public token, market, trade, chart, and holder information from Clanker. These are public blockchain or indexed market records."] },
      { title: "Optional R0 workspace", body: ["If you enter your own R0 credit code, the AI workspace uses the R0 SDK to access R0 services. The code is kept in session storage for the current browser tab. R0 processes the requests under its own terms and policies; do not enter credentials you are not authorized to use."] },
      { title: "Hosting and operational data", body: ["The website uses Cloudflare infrastructure and may process technical request data needed for security, rate limiting, and service operation. External RPC, market-data, authentication, and AI providers may process request metadata under their own policies."] },
      { title: "Retention and control", body: ["ClankOHM does not claim that all provider logs or authentication records are deleted when you close the page. You can disconnect your wallet, clear site data in your browser, and review the policies of Privy, Cloudflare, Clanker, and R0 for their respective data handling."] }
    ]}
  />;
}
