import InfoPage from "@/components/info-page";

export default function HowItWorksPage() {
  return <InfoPage
    eyebrow="HOW CLANKOHM WORKS"
    title="Follow the data from source to screen."
    intro="ClankOHM combines public Clanker endpoints, Base RPC reads, and an optional R0-powered AI workspace. The current onchain tools are read-only."
    sections={[
      { title: "Explore Clanker markets", body: ["The token discovery feed requests Base token records from Clanker's public API, including market fields where provided. The homepage refreshes its feed periodically; token profiles may also show historical candles, recent trades, and holder distribution when indexed data is available."] },
      { title: "Inspect a Base address", body: ["Enter a 0x address to query Base RPC for its native ETH balance, transaction count, and whether bytecode is present. ClankOHM separately asks Clanker's index for token deployments associated with that address. The returned association is labelled as index data, not an ownership guarantee."] },
      { title: "Review a token profile", body: ["Open a token to inspect its contract identity and the available market, chart, trade, and holder records. Each data group can be unavailable independently when the upstream provider has not indexed it or cannot respond."] },
      { title: "Use the AI workspace", body: ["Public mode can answer supported address lookups and token-discovery prompts using live API data. Open-ended AI inference, model checks, and R0 receipt verification require the user's own R0 access. A public-data lookup is never labelled as an AI verification."] },
      { title: "Connect a wallet", body: ["Wallet login is handled by Privy. The dashboard reads public information for the connected address. ClankOHM does not ask for seed phrases or private keys, and the current dashboard does not submit transactions."] }
    ]}
  />;
}
