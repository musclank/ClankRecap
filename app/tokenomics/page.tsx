import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "cOHM Tokenomics",
  description: "Planned supply, launch parameters and post-launch market dashboard for ClankOHM on Base.",
};

const metrics = [
  { label: "Token price", value: "Awaiting launch", note: "USD · live market feed" },
  { label: "Market cap", value: "Awaiting launch", note: "USD · live market feed" },
  { label: "Liquidity", value: "Awaiting launch", note: "USD · pool data" },
  { label: "24h volume", value: "Awaiting launch", note: "USD · rolling 24 hours" },
];

function MetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return <article className="tok-metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function ChartPlaceholder({ title, description, tag }: { title: string; description: string; tag: string }) {
  return (
    <article className="tok-chart-card">
      <div className="tok-card-heading"><div><span className="tok-overline">{tag}</span><h3>{title}</h3></div><span className="tok-awaiting">Awaiting launch</span></div>
      <div className="tok-chart-space" aria-label={title + " chart will be available after token launch"}>
        <div className="tok-chart-grid"><i/><i/><i/><i/></div>
        <div className="tok-chart-empty"><span className="tok-chart-icon">⌁</span><b>Chart data will appear here</b><small>Live data will be connected after the cOHM pool is created.</small></div>
      </div>
      <p className="tok-chart-description">{description}</p>
    </article>
  );
}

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
            <div className="tok-token-top"><div className="tok-token-avatar"><img src="https://unavatar.io/x/ClankOHM" alt="ClankOHM logo" /></div><span className="tok-status-planned">PLANNED</span></div>
            <span className="tok-token-name">ClankOHM</span>
            <strong className="tok-token-symbol">$cOHM</strong>
            <div className="tok-token-rule"/>
            <div className="tok-token-facts"><div><span>NETWORK</span><b>Base</b></div><div><span>LAUNCH PLATFORM</span><b>Clanker</b></div></div>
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
          <div className="tok-section-heading"><div><span className="tok-overline">POST-LAUNCH MONITOR</span><h2>Live token dashboard</h2><p>These fields are reserved for verified market and onchain data once the token is deployed and a trading pool is available.</p></div><span className="tok-live-pill"><i/> WAITING FOR LAUNCH</span></div>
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
          <div className="tok-section-heading"><div><span className="tok-overline">DEPLOYMENT RECORD</span><h2>Onchain launch details</h2><p>Official addresses and transaction references will be added here after Clanker confirms the deployment.</p></div></div>
          <div className="tok-detail-table">
            <div><span>Token contract</span><b className="tok-pending-value">Will be added after launch</b></div>
            <div><span>Liquidity pool</span><b className="tok-pending-value">Will be added after pool creation</b></div>
            <div><span>Launch transaction</span><b className="tok-pending-value">Awaiting deployment</b></div>
            <div><span>Launch date</span><b className="tok-pending-value">Not launched</b></div>
            <div><span>Explorer</span><b><a href="https://basescan.org" target="_blank" rel="noreferrer">BaseScan</a></b></div>
            <div><span>Launch platform</span><b><a href="https://clanker.world" target="_blank" rel="noreferrer">Clanker</a></b></div>
          </div>
        </section>

        <section className="tok-note"><div><span className="tok-overline">TRANSPARENCY FIRST</span><h2>No invented market numbers.</h2><p>Until the token is launched and verified data sources are connected, this page intentionally shows placeholders instead of estimated prices, market caps, liquidity, or holder counts.</p></div><span className="tok-note-mark">cOHM</span></section>
        <footer className="tok-footer"><Link className="tok-brand" href="/"><img src="https://unavatar.io/x/ClankOHM" alt="" /><span>ClankOHM</span></Link><span>TOKENOMICS · BASE MAINNET</span><div><Link href="/onchain">Onchain</Link><Link href="/docs">Docs</Link><a href="https://x.com/ClankOHM" target="_blank" rel="noreferrer">X</a></div><small>© 2026 ClankOHM. Planned parameters are not a guarantee of final launch configuration.</small></footer>
      </div>
    </main>
  );
}
