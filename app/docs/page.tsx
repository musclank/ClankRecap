import Link from "next/link";

const groups = [
  { name: "Onchain data", items: ["Market discovery", "Address inspection", "Token profiles"] },
  { name: "Wallet", items: ["Connect wallet", "Read-only access"] },
  { name: "AI workspace", items: ["Public data mode", "R0 access"] },
];
export default function DocsPage() {
  return <main className="cl-docs">
    <header className="cl-doc-nav"><Link href="/" className="cl-brand"><img className="cl-logo" src="https://unavatar.io/twitter/ClankOHM" alt="ClankOHM logo"/>ClankOHM</Link><div><Link href="/onchain">Onchain</Link><Link href="/dashboard">Onchain Desk</Link></div></header>
    <div className="cl-doc-layout">
      <aside className="cl-doc-sidebar"><span className="cl-eyebrow">DOCUMENTATION</span>{groups.map(group=><div key={group.name}><b>{group.name}</b>{group.items.map(item=><a href={"#"+item.toLowerCase().replaceAll(" ","-")} key={item}>{item}</a>)}</div>)}</aside>
      <article className="cl-doc-content">
        <span className="cl-eyebrow">CLANKOHM · BASE MAINNET</span><h1>Product documentation.</h1>
        <p className="cl-doc-lead">A practical guide to the features currently connected to public Base and Clanker data.</p>
        <section id="market-discovery"><h2>Market discovery</h2><p>The market feed calls Clanker&apos;s public token API for Base (chain ID 8453). It requests trending token records and market fields such as price, market capitalization, 24-hour volume, liquidity, and price change when the provider supplies them.</p><p>Missing fields are not estimated. Market records can be delayed or incomplete and should be checked against the original source before making decisions.</p></section>
        <section id="address-inspection"><h2>Address inspection</h2><p>Enter a valid EVM address to read its native ETH balance, transaction count, and bytecode status from Base RPC. The explorer also queries Clanker&apos;s deployment index for tokens associated with the address.</p><p>An indexed association is not proof of beneficial ownership or control. Use BaseScan to inspect the underlying transactions and contract records.</p></section>
        <section id="token-profiles"><h2>Token profiles</h2><p>Token profiles request market snapshots, historical OHLCV candles, recent trades, and holder information from Clanker&apos;s public API. Availability is independent for each data group; a missing chart or holder table does not mean the token has no activity or holders.</p></section>
        <section id="connect-wallet"><h2>Connect wallet</h2><p>Privy provides wallet authentication. The Onchain Desk uses the connected address to retrieve public account and Clanker index data. The current dashboard is read-only and does not request transaction signatures or approvals.</p></section>
        <section id="read-only-access"><h2>Read-only access</h2><p>Connecting a wallet does not grant ClankOHM permission to move assets. Current research endpoints only retrieve public information. Do not share a seed phrase or private key.</p></section>
        <section id="public-data-mode"><h2>Public data mode</h2><p>Without R0 access, the AI workspace can perform supported live address lookups and token discovery. These responses are direct API summaries, not open-ended AI inference, enclave verification, or signed proof receipts.</p></section>
        <section id="r0-access"><h2>R0 access</h2><p>Open-ended AI inference, model listing and verification, and receipt verification require the user&apos;s own R0 access. ClankOHM does not claim that a response is R0-verified unless the R0 SDK returns the corresponding verification result. Never share an R0 credit code with anyone else.</p></section>
        <section><h2>Data sources and limitations</h2><ul><li>Base mainnet RPC: account balance, transaction count, and bytecode.</li><li>Clanker public API: token discovery, deployment associations, market metrics, candles, trades, and holders.</li><li>Privy: wallet authentication.</li><li>R0: optional AI model access and receipt-related features.</li></ul><p>Provider outages, rate limits, indexing delays, and schema changes can affect results. Unavailable data is shown as unavailable rather than replaced with sample values.</p></section>
        <Link className="cl-btn-primary" href="/onchain">Open Onchain Explorer</Link>
      </article>
    </div>
  </main>;
}
