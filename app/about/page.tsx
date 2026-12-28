import InfoPage from "@/components/info-page";

export default function AboutPage() {
  return <InfoPage
    eyebrow="ABOUT CLANKOHM"
    title="Onchain research, with the source in view."
    intro="ClankOHM is a Base-focused research workspace for exploring Clanker assets, inspecting public wallet activity, and understanding token data without pretending missing evidence is verified."
    sections={[
      { title: "Built around public Base data", body: ["ClankOHM reads token and market records from Clanker's public API and account state from Base RPC providers. Token profiles can expose market snapshots, historical candles, recent trades, and holder data when those records are available from the upstream provider."] },
      { title: "A wallet-aware research desk", body: ["Connect a wallet through Privy to view its public Base balance, transaction count, address type, and indexed Clanker deployments. Connecting a wallet does not authorize ClankOHM to move funds or submit transactions."] },
      { title: "AI with clear boundaries", body: ["The ClankOHM AI workspace can use R0 when a user supplies their own R0 access. Public mode can retrieve supported live Base and Clanker data, but it is not represented as an AI-generated answer or an enclave-verified result."] },
      { title: "No fabricated market claims", body: ["Unavailable fields remain unavailable. A wallet-to-token association returned by an indexer is not, by itself, proof of beneficial ownership, and a market metric is not a guarantee of liquidity, safety, or future performance."] }
    ]}
  />;
}
