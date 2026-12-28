import InfoPage from "@/components/info-page";

export default function TermsPage() {
  return <InfoPage
    eyebrow="TERMS OF USE"
    title="Use onchain information responsibly."
    intro="These terms apply to the current ClankOHM website and its read-only research tools."
    sections={[
      { title: "Informational service", body: ["ClankOHM provides public Base and Clanker data for research and informational purposes. Market records may be delayed, incomplete, incorrectly indexed, or unavailable. You are responsible for checking important information against the original provider and blockchain explorer."] },
      { title: "No financial or investment advice", body: ["Nothing on ClankOHM is a recommendation to buy, sell, hold, launch, or provide liquidity to a token. Digital assets are volatile and may lose all value. No market metric, wallet association, or AI response guarantees safety, liquidity, or returns."] },
      { title: "Wallet and transaction responsibility", body: ["Wallet connection is used for authentication and public address lookup in the current dashboard. The current research tools are read-only and do not submit transactions. You remain responsible for the wallets, keys, signatures, and transactions you manage elsewhere."] },
      { title: "Third-party services", body: ["ClankOHM relies on third-party services including Privy, Base RPC providers, Clanker public APIs, and optionally R0. Their availability, accuracy, terms, and privacy practices are outside ClankOHM's control."] },
      { title: "Acceptable use", body: ["Do not attempt to disrupt the service, bypass rate limits, exploit vulnerabilities, misuse third-party credentials, or use the website in violation of applicable laws or third-party rights."] },
      { title: "Availability and changes", body: ["Features and data sources may change or become unavailable. The service is provided on an as-available basis without a guarantee of uninterrupted operation or complete data."] }
    ]}
  />;
}
