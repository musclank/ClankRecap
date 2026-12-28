"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number | null };
type Trade = { id: string; txHash: string; timestamp: number; maker: string; side: "buy" | "sell"; amount: number; priceUsd: number | null; valueUsd: number | null };
type Holder = { address: string; amount: number; percent: number; label: string | null };
type Market = { marketCap: number; priceUsd: number; volume24h: number; priceChangePercent1h: number; priceChangePercent24h: number; liquidityUsd: number; marketDataUpdatedAt: string };
type TokenMeta = { name?: string; symbol?: string; image?: string };
type Detail = {
  market: { market: Market | null; holders: number | null } | null;
  trades: { available: boolean; trades: Trade[]; cursor: string | null } | null;
  holders: { status: string; count: number; top10Percent: number; holders: Holder[] } | null;
  availability: { market: boolean; trades: boolean; holders: boolean };
};

function usd(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 3 }).format(value);
}
function precisePrice(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 20,
    useGrouping: true,
  }).format(value);
}
function addressShort(value: string) { return value.slice(0, 6) + "…" + value.slice(-4); }
function timeAgo(timestamp: number) {
  const seconds = Math.max(0, Math.floor(Date.now() / 1000 - timestamp));
  if (seconds < 60) return seconds + "s ago";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
  return Math.floor(seconds / 86400) + "d ago";
}
function Sparkline({ bars }: { bars: Bar[] }) {
  if (bars.length < 2) return <div className="token-chart-empty">Not enough historical candles to draw a chart.</div>;
  const values = bars.map(bar => bar.close);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 100},${94 - ((value - min) / range) * 84}`).join(" ");
  const positive = values[values.length - 1] >= values[0];
  return <div className="token-chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Historical token price chart"><polyline points={points} fill="none" stroke={positive ? "#55b99a" : "#e58d80"} strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/></svg><div className="token-chart-labels"><span>{new Date(bars[0].time * 1000).toLocaleDateString()}</span><span>{new Date(bars[bars.length - 1].time * 1000).toLocaleDateString()}</span></div></div>;
}

export default function TokenDetailPage({ params }: { params: Promise<{ address: string }> }) {
  const [address, setAddress] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [tokenMeta, setTokenMeta] = useState<TokenMeta | null>(null);
  const [bars, setBars] = useState<Bar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chartMessage, setChartMessage] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => { void params.then(value => setAddress(value.address)); }, [params]);

  const load = useCallback(async (tokenAddress: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/onchain/token/" + encodeURIComponent(tokenAddress));
      const payload = await response.json() as Detail & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not load token details.");
      setDetail(payload);
      setTokenMeta(null);
      setBars([]);
      setChartMessage("");
      const market = payload.market?.market;
      if (!payload.availability.market || !market) {
        setChartMessage("Market data is temporarily unavailable. Other token sections may still load.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load token details.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (/^0x[a-fA-F0-9]{40}$/.test(address)) void load(address); }, [address, load]);

  useEffect(() => {
    if (!address || !detail) return;
    let pool = "";
    // Pool addresses are resolved from the Clanker token record by the listing API.
    const fetchChart = async () => {
      try {
        const lookup = await fetch("/api/onchain/tokens?q=" + encodeURIComponent(address));
        const listing = await lookup.json() as { tokens?: { address: string; poolAddress: string; name?: string; symbol?: string; image?: string }[] };
        const listedToken = listing.tokens?.find(token => token.address.toLowerCase() === address.toLowerCase());
        pool = listedToken?.poolAddress ?? "";
        if (listedToken) setTokenMeta(current => current?.image ? current : { name: listedToken.name, symbol: listedToken.symbol, image: listedToken.image });
        if (!/^0x(?:[a-fA-F0-9]{40}|[a-fA-F0-9]{64})$/.test(pool)) {
          setChartMessage("Chart data is not available because Clanker did not return a pool identifier for this token.");
          return;
        }
        const chart = await fetch("/api/onchain/chart?" + new URLSearchParams({ token: address, pool, resolution: "60", countback: "168" }));
        const payload = await chart.json() as { bars?: Bar[]; error?: string };
        if (!chart.ok || !Array.isArray(payload.bars)) throw new Error(payload.error || "Chart data is unavailable.");
        setBars(payload.bars);
        if (!payload.bars.length) setChartMessage("No hourly candles are available for this token yet.");
      } catch (reason) {
        setChartMessage(reason instanceof Error ? reason.message : "Chart data is unavailable.");
      }
    };
    void fetchChart();
  }, [address, detail]);

  if (!address) return <main className="shell token-detail-shell"><div className="token-detail-empty">Loading token…</div></main>;

  const market = detail?.market?.market ?? null;
  const tradeRows = detail?.trades?.trades ?? [];
  const holderData = detail?.holders ?? null;
  const holderRows = holderData?.holders ?? [];
  const change = market?.priceChangePercent24h;
  const positive = typeof change === "number" && change >= 0;

  return (
    <main className="shell token-detail-shell">
      <header className="topbar">
        <Link className="brand" href="/"><img className="brand-logo" src="https://avatarsapi.com/x/ClankOHM?size=400" alt="" width="32" height="32"/><span>ClankOHM</span></Link>
        <nav className="topnav"><Link href="/onchain">Onchain</Link><Link href="/">Home</Link><a href="https://x.com/ClankOHM" target="_blank" rel="noopener noreferrer">X / Twitter</a></nav>
      </header>
      <div className="token-detail-back"><Link href="/onchain">← Back to Onchain</Link><span>BASE MAINNET · CHAIN ID 8453</span></div>
      {loading ? <div className="token-detail-empty">Loading token intelligence…</div> : error ? <div className="onchain-error" role="alert">{error}</div> : <>
        <section className="token-detail-hero">
          <span className="kicker">CLANKER TOKEN PROFILE</span>
          <div className="token-profile-identity">
            {tokenMeta?.image ? <img className="token-profile-logo" src={tokenMeta.image} alt={tokenMeta.name ? tokenMeta.name + " logo" : "Token logo"} onError={() => setTokenMeta(current => current ? { ...current, image: undefined } : current)} /> : <div className="token-profile-logo token-profile-logo-fallback">{(tokenMeta?.symbol || tokenMeta?.name || "C").slice(0, 1).toUpperCase()}</div>}
            <div className="token-profile-title">
              <h1>{tokenMeta?.name || "Token profile"}</h1>
              <div className="token-profile-meta">{tokenMeta?.symbol ? <strong>${tokenMeta.symbol}</strong> : null}<span>{addressShort(address)}</span></div>
            </div>
          </div>
          <p>Public token intelligence indexed by Clanker and market data providers. Figures may be delayed or unavailable.</p>
          <div className="token-detail-actions"><button className="onchain-secondary" onClick={() => void navigator.clipboard?.writeText(address).then(() => setCopied(true))}>{copied ? "Copied" : "Copy contract"}</button><a className="onchain-primary token-link-button" href={`https://basescan.org/token/${address}`} target="_blank" rel="noreferrer">Open BaseScan</a><a className="onchain-secondary token-link-button" href={`https://www.clanker.world/clanker/${address}`} target="_blank" rel="noreferrer">Clanker profile</a></div>
        </section>
        {!detail?.availability.market && <p className="token-chart-empty" role="status">Market data provider is unavailable. Price, market cap, volume, and liquidity are hidden until fresh data is available.</p>}
        <section className="token-detail-metrics">
          <div><span>MARKET CAP</span><strong>{usd(market?.marketCap)}</strong></div>
          <div><span>PRICE USD</span><strong>{precisePrice(market?.priceUsd)}</strong></div>
          <div><span>24H VOLUME</span><strong>{usd(market?.volume24h)}</strong></div>
          <div><span>LIQUIDITY</span><strong>{usd(market?.liquidityUsd)}</strong></div>
          <div><span>HOLDERS</span><strong>{detail?.market?.holders?.toLocaleString() ?? "—"}</strong></div>
          <div><span>24H CHANGE</span><strong className={positive ? "token-positive" : "token-negative"}>{typeof change === "number" ? (change > 0 ? "+" : "") + change.toFixed(2) + "%" : "—"}</strong></div>
        </section>
        <section className="token-detail-section">
          <div className="token-detail-section-heading"><div><span className="kicker">PRICE HISTORY</span><h2>Hourly performance</h2></div><span>LAST 7 DAYS · USD</span></div>
          {chartMessage && <p className="token-chart-empty">{chartMessage}</p>}
          {bars.length > 0 && <><Sparkline bars={bars}/><div className="token-chart-summary"><span>START {usd(bars[0].close)}</span><span>LATEST {usd(bars[bars.length - 1].close)}</span></div></>}
          {!chartMessage && bars.length === 0 && !loading && <div className="token-chart-empty">Loading historical market data…</div>}
        </section>
        <section className="token-detail-section">
          <div className="token-detail-section-heading"><div><span className="kicker">RECENT ACTIVITY</span><h2>Latest trades</h2></div><span>{tradeRows.length} RECORDS</span></div>
          {!detail?.availability.trades ? <p className="token-chart-empty">Trade history is currently unavailable for this token.</p> : tradeRows.length === 0 ? <p className="token-chart-empty">No recent trades returned by the data provider.</p> : <div className="token-table-wrap"><table className="token-table"><thead><tr><th>TYPE</th><th>AMOUNT</th><th>VALUE</th><th>TRADER</th><th>TIME</th></tr></thead><tbody>{tradeRows.slice(0, 12).map(trade => <tr key={trade.id}><td className={trade.side === "buy" ? "token-positive" : "token-negative"}>{trade.side.toUpperCase()}</td><td>{trade.amount.toLocaleString("en-US", { maximumFractionDigits: 3 })}</td><td>{usd(trade.valueUsd)}</td><td><a href={`https://basescan.org/address/${trade.maker}`} target="_blank" rel="noreferrer">{addressShort(trade.maker)}</a></td><td>{timeAgo(trade.timestamp)}</td></tr>)}</tbody></table></div>}
        </section>
        <section className="token-detail-section">
          <div className="token-detail-section-heading"><div><span className="kicker">HOLDER DISTRIBUTION</span><h2>Largest holders</h2></div><span>{holderData?.count?.toLocaleString() ?? "—"} HOLDERS</span></div>
          {!holderData || holderData.status !== "enabled" ? <p className="token-chart-empty">Holder data is not currently indexed for this token.</p> : <><div className="holder-concentration"><span>TOP 10 SHARE</span><strong>{typeof holderData.top10Percent === "number" ? holderData.top10Percent.toFixed(2) + "%" : "—"}</strong><span>Share of reported token supply held by the ten largest addresses.</span></div><div className="token-holder-list">{holderRows.slice(0, 10).map((holder, index) => <div className="token-holder-row" key={holder.address}><span>{index + 1}</span><a href={`https://basescan.org/address/${holder.address}`} target="_blank" rel="noreferrer">{holder.label || addressShort(holder.address)}</a><strong>{holder.percent.toFixed(3)}%</strong></div>)}</div></>}
        </section>
        <section className="token-detail-disclaimer"><strong>How to read this page</strong><p>Market figures, trades, and holder distribution come from Clanker’s public API and its market-data providers. They can be delayed, incomplete, or unavailable. Holder concentration alone does not establish manipulation or risk. This page is informational and does not provide investment advice.</p><p>Market data timestamp: {market?.marketDataUpdatedAt ? new Date(market.marketDataUpdatedAt).toLocaleString() : "Not supplied"}.</p></section>
      </>}
      <footer className="home-footer"><Link className="brand footer-brand" href="/"><img className="brand-logo" src="https://avatarsapi.com/x/ClankOHM?size=400" alt="" width="27" height="27"/><span>ClankOHM</span></Link><a className="onchain-social-link" href="https://x.com/ClankOHM" target="_blank" rel="noopener noreferrer">X / @ClankOHM</a><span>CLANKOHM ONCHAIN</span><span>© 2026 CLANKOHM</span></footer>
    </main>
  );
}
