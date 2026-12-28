import InfoPage from "@/components/info-page";

export default function FAQPage() {
  return <InfoPage
    eyebrow="CLANKOHM FAQ"
    title="What the product does today."
    intro="Answers about the live Base and Clanker integrations, wallet connection, and the limits of the current AI workspace."
    sections={[
      { title: "What is ClankOHM?", body: ["A Base-focused onchain research workspace for Clanker token discovery, token market inspection, public address lookups, and optional R0-powered AI assistance."] },
      { title: "Are the market numbers real?", body: ["The token feed requests live records from Clanker's public API. Values are displayed only when returned by the provider. They may be delayed or incomplete, and missing values are shown as unavailable rather than estimated."] },
      { title: "What does Address Inspector check?", body: ["It reads an address's native ETH balance, transaction count, and contract bytecode status through Base RPC. It also requests Clanker deployment records associated with the address. These reads do not establish legal or beneficial ownership."] },
      { title: "Does wallet connection let ClankOHM move my funds?", body: ["No. Privy handles wallet authentication, while the current dashboard and onchain explorer are read-only. They do not submit swaps, transfers, approvals, or token launches."] },
      { title: "Why are some token metrics missing?", body: ["Clanker or its upstream providers may not have indexed a metric, pool, trade, or holder record. Each data section can fail independently; unavailable data is not replaced with sample values."] },
      { title: "Is ClankOHM AI fully active without an R0 code?", body: ["No. Public mode can retrieve supported live Base and Clanker data, but it does not perform open-ended AI inference. R0 model access, model checks, and receipt verification require the user's own R0 access."] },
      { title: "Does ClankOHM launch or trade tokens?", body: ["Not in the current onchain research workspace. The existing market and address tools are read-only. Do not interpret a planned feature or an interface element as a deployed transaction capability."] },
      { title: "Which network is supported?", body: ["Base mainnet, chain ID 8453, is the primary network for the current onchain integrations."] }
    ]}
  />;
}
