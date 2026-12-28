"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";

type WalletSnapshot = { address: string; network: string; balanceEth: string; transactionCount: number; isContract: boolean; bytecodeBytes: number; explorerUrl: string };
type DeployedToken = { address: string; name: string; symbol: string; image: string; deployedAt: string; relationship: string };
type MarketToken = { address: string; name: string; symbol: string; priceUsd: number | null; marketCapUsd: number | null; volume24hUsd: number | null; liquidityUsd: number | null };

function usd(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "Unavailable";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: value > 0 && value < 1 ? 8 : 2 }).format(value);
}
function short(value: string) { return value ? value.slice(0, 6) + "…" + value.slice(-4) : "—"; }

export default function DashboardPage() {
  const { ready, authenticated, login, logout } = usePrivy();
  const { wallets } = useWallets();
  const wallet = wallets.find(item => item.walletClientType !== "privy") ?? wallets[0];
  const address = wallet?.address ?? "";
  const [snapshot, setSnapshot] = useState<WalletSnapshot | null>(null);
  const [deployments, setDeployments] = useState<DeployedToken[]>([]);
  const [markets, setMarkets] = useState<MarketToken[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    if (!address) return;
    setLoading(true);
    setErrors([]);
    const results = await Promise.allSettled([
      fetch("/api/onchain/base?address=" + encodeURIComponent(address), { cache: "no-store" }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Base wallet lookup failed.");
        return data as WalletSnapshot;
      }),
      fetch("/api/onchain/deployed?address=" + encodeURIComponent(address), { cache: "no-store" }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Clanker deployment lookup failed.");
        return data as { tokens?: DeployedToken[] };
      }),
      fetch("/api/onchain/tokens", { cache: "no-store" }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Clanker market feed failed.");
        return data as { tokens?: MarketToken[] };
      })
    ]);
    const nextErrors: string[] = [];
    if (results[0].status === "fulfilled") setSnapshot(results[0].value);
    else { setSnapshot(null); nextErrors.push(results[0].reason instanceof Error ? results[0].reason.message : "Wallet snapshot unavailable."); }
    if (results[1].status === "fulfilled") setDeployments(results[1].value.tokens || []);
    else { setDeployments([]); nextErrors.push(results[1].reason instanceof Error ? results[1].reason.message : "Deployment history unavailable."); }
    if (results[2].status === "fulfilled") setMarkets(results[2].value.tokens || []);
    else { setMarkets([]); nextErrors.push(results[2].reason instanceof Error ? results[2].reason.message : "Market feed unavailable."); }
    setErrors(nextErrors);
    setLoading(false);
  }, [address]);

  useEffect(() => { void refresh(); }, [refresh, refreshKey]);

  return (
    <main className="cl-dashboard">
      <header className="cl-dash-nav">
        <Link href="/" className="cl-brand"><img className="cl-logo" src="https://unavatar.io/twitter/ClankOHM" alt="ClankOHM logo"/>ClankOHM</Link>
        <div><Link href="/onchain">Onchain explorer</Link><Link href="/docs">Docs</Link><Link href="/">Back to site</Link>{authenticated && <button className="cl-dash-text-button" onClick={() => logout()}>Disconnect</button>}</div>
      </header>
      <div className="cl-dash-shell">
        <div className="cl-dash-heading">
          <div><span className="cl-eyebrow">CLANKOHM · BASE MAINNET</span><h1>Onchain desk.</h1><p>A live, read-only view of your connected wallet and Clanker market data.</p></div>
          {authenticated && <button className="cl-dash-refresh" onClick={() => setRefreshKey(value => value + 1)} disabled={loading}>{loading ? "Refreshing…" : "Refresh data"}</button>}
        </div>
        {!ready ? <section className="cl-dash-panel"><h2>Preparing wallet connection</h2><p>Connecting securely to Privy…</p></section> :
          !authenticated ? <section className="cl-dash-panel cl-dash-connect"><span className="cl-eyebrow">WALLET ACCESS</span><h2>Connect a wallet to personalize your onchain desk.</h2><p>ClankOHM reads public Base data for the wallet you connect. It does not request your seed phrase or private key.</p><button className="cl-btn-primary" onClick={() => login()}>Connect Wallet</button><p className="cl-mock-note">Read-only access. No transaction will be submitted.</p></section> :
          <><div className="cl-dash-wallet-bar"><div><small>CONNECTED WALLET</small><b>{address || "Wallet not detected"}</b></div><a href={address ? "https://basescan.org/address/" + address : "https://basescan.org"} target="_blank" rel="noreferrer">View on BaseScan</a></div>
          <div className="cl-dash-stats">
            <div><small>Native ETH balance</small><b>{snapshot ? Number(snapshot.balanceEth).toLocaleString("en-US",{maximumFractionDigits:8}) + " ETH" : loading ? "Loading…" : "Unavailable"}</b></div>
            <div><small>Transaction count</small><b>{snapshot ? snapshot.transactionCount.toLocaleString("en-US") : loading ? "Loading…" : "Unavailable"}</b></div>
            <div><small>Clanker deployments</small><b>{loading && !deployments.length ? "Loading…" : deployments.length}</b></div>
            <div><small>Address type</small><b>{snapshot ? snapshot.isContract ? "Contract" : "EOA" : loading ? "Loading…" : "Unavailable"}</b></div>
          </div>
          {errors.length > 0 && <div className="cl-dash-warning">{errors.join(" ")}</div>}
          <div className="cl-dash-grid">
            <section className="cl-dash-panel">
              <div className="cl-dash-panel-head"><div><span className="cl-eyebrow">WALLET ACTIVITY</span><h2>Base account snapshot</h2></div><span>RPC DATA</span></div>
              {snapshot ? <><div className="cl-binding-row"><span>Network</span><b>{snapshot.network}</b></div><div className="cl-binding-row"><span>Bytecode size</span><b>{snapshot.bytecodeBytes.toLocaleString("en-US")} bytes</b></div><div className="cl-binding-row"><span>Native balance</span><b>{snapshot.balanceEth} ETH</b></div><a className="cl-dash-external" href={snapshot.explorerUrl} target="_blank" rel="noreferrer">Inspect address on BaseScan</a></> : <p>{loading ? "Reading account data from Base RPC…" : "Wallet snapshot is unavailable. Refresh to retry."}</p>}
            </section>
            <section className="cl-dash-panel">
              <div className="cl-dash-panel-head"><div><span className="cl-eyebrow">CLANKER INDEX</span><h2>Deployments by this address</h2></div><span>{deployments.length} FOUND</span></div>
              {deployments.length ? deployments.map(token => <div className="cl-dash-agent" key={token.address}><div className="cl-avatar">{token.symbol.slice(0,1) || "T"}</div><div><b>{token.name} · ${token.symbol}</b><small>{short(token.address)} · {token.relationship}</small></div><a href={"https://basescan.org/address/" + token.address} target="_blank" rel="noreferrer">BaseScan</a></div>) : <p>{loading ? "Checking Clanker deployment index…" : "No indexed Clanker deployments were returned for this wallet."}</p>}
            </section>
            <section className="cl-dash-panel cl-chat-panel">
              <div className="cl-dash-panel-head"><div><span className="cl-eyebrow">LIVE MARKET FEED</span><h2>Trending Clanker assets</h2></div><span>BASE · CLANKER API</span></div>
              {markets.length ? <div className="cl-dash-market-list">{markets.slice(0,8).map(token => <div className="cl-dash-market-row" key={token.address}><div><b>${token.symbol}</b><small>{token.name}</small></div><div><b>{usd(token.priceUsd)}</b><small>Price</small></div><div><b>{usd(token.marketCapUsd)}</b><small>Market cap</small></div><a href={"/onchain/" + token.address}>Details</a></div>)}</div> : <p>{loading ? "Loading Clanker market records…" : "Market records are unavailable. No sample metrics are displayed."}</p>}
            </section>
          </div>
          <footer className="cl-dash-footer"><Link href="/onchain">Open full Onchain Explorer</Link><span>PUBLIC DATA · READ ONLY · BASE CHAIN ID 8453</span></footer></>}
      </div>
    </main>
  );
}
