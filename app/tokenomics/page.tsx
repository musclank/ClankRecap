import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "cOHM Tokenomics",
  description: "ClankOHM cOHM contract, launch details and market dashboard on Base.",
};

const metrics = [
  { label: "Token price", value: "Unavailable", note: "Waiting for indexed market data" },
  { label: "Market cap", value: "Unavailable", note: "Waiting for indexed market data" },
  { label: "Liquidity", value: "Unavailable", note: "Pool data not yet indexed" },
  { label: "24h volume", value: "Unavailable", note: "Waiting for indexed market data" },
];

function MetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return <article className="tok-metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function ChartPlaceholder({ title, description, tag }: { title: string; description: string; tag: string }) {
  return (
    <article className="tok-chart-card">
      <div className="tok-card-heading"><div><span className="tok-overline">{tag}</span><h3>{title}</h3></div><span className="tok-awaiting">Awaiting pool data</span></div>
      <div className="tok-chart-space" aria-label={title + " chart will be available after token launch"}>
        <div className="tok-chart-grid"><i/><i/><i/><i/></div>
        <div className="tok-chart-empty"><span className="tok-chart-icon">⌁</span><b>Chart data will appear here</b><small>Live data will be connected after the cOHM pool is created.</small></div>
      </div>
      <p className="tok-chart-description">{description}</p>
    </article>
  );
}

const TOKEN_ADDRESS = "0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc";
const CLANKER_URL = "https://www.clanker.world/clanker/0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc";
const BASESCAN_URL = "https://basescan.org/token/0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc";

export default function TokenomicsPage() {
  return (
    <main className="tok-page">
      <div className="tok-container">
        <header className="tok-header">
          <Link className="tok-brand" href="/"><img src="https://unavatar.io/x/ClankOHM" alt="ClankOHM profile logo" /><span>ClankOHM</span></Link>
          <nav><Link href="/">Home</Link><Link href="/onchain">Onchain</Link><Link className="tok-nav-active" href="/tokenomics">Tokenomics</Link><Link href="https://x.com/ClankOHM" target="_blank" rel="noreferrer">X / Twitter</Link></nav>
        </header>

        <section className="tok-hero">
          <div className="tok-hero-copy">
            <span className="tok-eyebrow"><i/> TOKEN ECONOMICS · BASE NETWORK</span>
            <h1>Built for the <em>long game.</em></h1>
            <p>Transparent token parameters and a dedicated market dashboard for ClankOHM. Planned launch details are clearly separated from live onchain data.</p>
            <div className="tok-hero-tags"><span>BASE · CHAIN ID 8453</span><span>CLANKER LAUNCH</span><span>cOHM</span></div>
          </div>
          <aside className="tok-token-card">
            <div className="tok-token-top"><div className="tok-token-avatar"><img src="https://unavatar.io/x/ClankOHM" alt="ClankOHM logo" /></div><span className="tok-status-planned">DEPLOYED</span></div>
            <span className="tok-token-name">ClankOHM</span>
            <strong className="tok-token-symbol">$cOHM</strong>
            <div className="tok-token-rule"/>
            <div className="tok-token-facts"><div><span>NETWORK</span><b>Base · 8453</b></div><div><span>LAUNCH PLATFORM</span><b>Clanker</b></div></div><div className="tok-contract-inline"><span>CONTRACT ADDRESS</span><code>{TOKEN_ADDRESS}</code><a href={BASESCAN_URL} target="_blank" rel="noreferrer">View on BaseScan</a></div><div className="tok-launch-actions"><a href={CLANKER_URL} target="_blank" rel="noreferrer">Clanker launch page</a><Link href={"/swap?buy="+TOKEN_ADDRESS}>Buy cOHM</Link></div>
          </aside>
        </section>

        <section className="tok-section">
          <div className="tok-section-heading"><div><span className="tok-overline">INITIAL PARAMETERS</span><h2>Tokenomics overview</h2><p>These are the intended launch settings. Final values must be checked against the Clanker deployment configuration before launch.</p></div><span className="tok-planned-pill">PLANNED CONFIGURATION</span></div>
          <div className="tok-parameter-grid">
            <article className="tok-parameter tok-supply-card"><span className="tok-parameter-label">TOTAL SUPPLY</span><strong>1,000,000,000</strong><b>cOHM</b><small>One billion tokens planned at launch</small><div className="tok-supply-bar"><i/></div><div className="tok-supply-foot"><span>100% intended public distribution</span><span>1B / 1B</span></div></article>
            <article className="tok-parameter"><span className="tok-parameter-label">BUY TAX</span><strong>2<span>%</span></strong><small>Planned buy transaction tax</small><div className="tok-tax-track"><i/></div><span className="tok-parameter-foot">Subject to final Clanker settings</span></article>
            <article className="tok-parameter"><span className="tok-parameter-label">SELL TAX</span><strong>2<span>%</span></strong><small>Planned sell transaction tax</small><div className="tok-tax-track"><i/></div><span className="tok-parameter-foot">Subject to final Clanker settings</span></article>
          </div>
          <div className="tok-distribution">
            <div className="tok-distribution-icon">◎</div><div><b>Public distribution</b><p>The planned supply is intended for public distribution through Clanker launch mechanics, with no hidden team allocation.</p></div><span className="tok-distribution-value">1B cOHM</span>
          </div>
          <div className="tok-distribution">
            <div className="tok-distribution-icon">⇄</div><div><b>Planned pairing · Official Clanker / Tokenbot token</b><p>cOHM is planned to be paired directly with the official Clanker / Tokenbot token on Base. Paired token contract address: 0x1bc0c42215582d5A085795f4baDbaC3ff36d1Bcb. The liquidity pool will be created with this exact paired asset, subject to final confirmation in Clanker before launch.</p></div><span className="tok-distribution-value">BASE PAIR</span>
          </div>
        </section>

        <section className="tok-section tok-live-section">
          <div className="tok-section-heading"><div><span className="tok-overline">POST-LAUNCH MONITOR</span><h2>Live token dashboard</h2><p>The cOHM contract is deployed. Market values will appear when a verified trading pair and indexed data are available.</p></div><span className="tok-live-pill"><i/> CONTRACT DEPLOYED · MARKET DATA PENDING</span></div>
          <div className="tok-metric-grid">{metrics.map(item => <MetricCard key={item.label} {...item}/>)}</div>
          <div className="tok-chart-grid-layout">
            <ChartPlaceholder tag="MARKET PERFORMANCE" title="Price chart" description="Price history with selectable time ranges will be displayed here when reliable pool data becomes available."/>
            <ChartPlaceholder tag="TRADING ACTIVITY" title="Volume chart" description="Buy and sell volume over time will be displayed here after launch."/>
          </div>
          <div className="tok-secondary-metrics">
            <MetricCard label="Holders" value="—" note="Unique token holders"/>
            <MetricCard label="Transactions" value="—" note="Onchain transfer activity"/>
            <MetricCard label="Circulating supply" value="—" note="Verified circulating amount"/>
            <MetricCard label="Fully diluted valuation" value="—" note="Calculated from live price and supply"/>
          </div>
        </section>

        <section className="tok-section">
          <div className="tok-section-heading"><div><span className="tok-overline">DEPLOYMENT RECORD</span><h2>Onchain launch details</h2><p>Official cOHM contract and launch references supplied from the Clanker launch page.</p></div><span className="tok-planned-pill">CONTRACT PROVIDED</span></div>
          <div className="tok-detail-table">
            <div><span>Token contract</span><b><a href={BASESCAN_URL} target="_blank" rel="noreferrer">{TOKEN_ADDRESS}</a></b></div>
            <div><span>Liquidity pool</span><b className="tok-pending-value">Will be added after pool creation</b></div>
            <div><span>Clanker launch page</span><b><a href={CLANKER_URL} target="_blank" rel="noreferrer">Open official launch page</a></b></div>
            <div><span>Launch status</span><b>Contract deployed on Base</b></div>
            <div><span>Explorer</span><b><a href="https://basescan.org" target="_blank" rel="noreferrer">BaseScan</a></b></div>
            <div><span>Launch platform</span><b><a href="https://clanker.world" target="_blank" rel="noreferrer">Clanker</a></b></div>
          </div>
        </section>

        <section className="tok-note"><div><span className="tok-overline">TRANSPARENCY FIRST</span><h2>No invented market numbers.</h2><p>The contract address and Clanker launch page are available. Market metrics and pool details remain unavailable until verified data is indexed; this page does not invent prices, liquidity, or holder counts. Supply and tax figures remain the intended parameters until confirmed against the final deployment data.</p></div><span className="tok-note-mark">cOHM</span></section>
        <footer className="tok-footer"><Link className="tok-brand" href="/"><img src="https://unavatar.io/x/ClankOHM" alt="" /><span>ClankOHM</span></Link><span>TOKENOMICS · BASE MAINNET</span><div><Link href="/onchain">Onchain</Link><Link href="/docs">Docs</Link><a href="https://x.com/ClankOHM" target="_blank" rel="noreferrer">X</a></div><small>© 2026 ClankOHM. Planned parameters are not a guarantee of final launch configuration.</small></footer>
      </div>
    </main>
  );
}
