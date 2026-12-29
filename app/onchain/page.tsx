"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";

type Token = {
  address: string;
  name: string;
  symbol: string;
  image: string;
  description: string;
  websiteUrl: string;
  poolAddress: string;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  liquidityUsd: number | null;
  priceUsd: number | null;
  change24h: number | null;
  creator: string;
  deployedAt: string;
};

type BaseLookup = {
  address: string;
  network: string;
  balanceEth: string;
  transactionCount: number;
  isContract: boolean;
  bytecodeBytes: number;
  explorerUrl: string;
};

type DeployedToken = {
  address: string;
  name: string;
  symbol: string;
  image: string;
  websiteUrl: string;
  deployedAt: string;
  creator: string;
  admin: string;
  deployer: string;
  relationship: string;
  source: string;
};

function money(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 }).format(value);
}

function precisePrice(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 20,
    useGrouping: true,
  }).format(value);
}

function shortAddress(value: string) {
  return value ? value.slice(0, 6) + "…" + value.slice(-4) : "—";
}

function tokenImageCandidates(source: string) {
  const value = source.trim();
  if (!value) return [];
  let ipfsPath = "";
  if (value.startsWith("ipfs://")) ipfsPath = value.slice(7).replace(/^ipfs\//, "");
  else {
    try {
      const url = new URL(value.startsWith("//") ? "https:" + value : value);
      const match = url.pathname.match(/\/ipfs\/(.+)$/);
      if (match) ipfsPath = match[1];
    } catch {
      return [];
    }
  }
  if (ipfsPath) {
    const path = ipfsPath.split("/").map(part => encodeURIComponent(decodeURIComponent(part))).join("/");
    return [
      "https://gateway.pinata.cloud/ipfs/" + path,
      "https://cloudflare-ipfs.com/ipfs/" + path,
      "https://ipfs.io/ipfs/" + path,
      "https://dweb.link/ipfs/" + path
    ];
  }
  if (value.startsWith("ar://")) return ["https://arweave.net/" + value.slice(5)];
  if (value.startsWith("//")) return ["https:" + value];
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? [url.toString()] : [];
  } catch {
    return [];
  }
}

function TokenLogo({ source, symbol }: { source: string; symbol: string }) {
  const candidates = tokenImageCandidates(source);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { setAttempt(0); }, [source]);
  const current = candidates[attempt];
  return (
    <span className="onchain-token-avatar">
      {current ? (
        <img
          key={current}
          src={current}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setAttempt(value => value + 1)}
        />
      ) : (
        <span className="onchain-token-placeholder" aria-label={symbol + " logo unavailable"}>
          {symbol.slice(0, 1).toUpperCase() || "?"}
        </span>
      )}
    </span>
  );
}

export default function OnchainPage() {
  const [query, setQuery] = useState("");
  const [tokens, setTokens] = useState<Token[]>([]);
  const [total, setTotal] = useState(0);
  const [mode, setMode] = useState<"trending" | "search">("trending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [address, setAddress] = useState("");
  const [lookup, setLookup] = useState<BaseLookup | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [deployedTokens, setDeployedTokens] = useState<DeployedToken[]>([]);
  const [deployedLoading, setDeployedLoading] = useState(false);
  const [deployedError, setDeployedError] = useState("");

  const loadTokens = useCallback(async (search = "") => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/onchain/tokens" + (search ? "?q=" + encodeURIComponent(search) : ""));
      const payload = await response.json() as { tokens?: Token[]; total?: number; error?: string; mode?: "search" | "trending" };
      if (!response.ok || !Array.isArray(payload.tokens)) throw new Error(payload.error || "Could not load token data.");
      setTokens(payload.tokens);
      setTotal(payload.total ?? payload.tokens.length);
      setMode(payload.mode ?? (search ? "search" : "trending"));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load token data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadTokens(); }, [loadTokens]);

  async function searchTokens(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2) {
      setError("Enter at least two characters, or use the trending list.");
      return;
    }
    await loadTokens(value);
  }

  async function loadDeployedTokens(walletAddress: string) {
    setDeployedLoading(true);
    setDeployedError("");
    try {
      const response = await fetch("/api/onchain/deployed?address=" + encodeURIComponent(walletAddress));
      const payload = await response.json() as { tokens?: DeployedToken[]; error?: string };
      if (!response.ok || !Array.isArray(payload.tokens)) {
        throw new Error(payload.error || "Could not load Clanker deployment history.");
      }
      setDeployedTokens(payload.tokens);
    } catch (reason) {
      setDeployedError(reason instanceof Error ? reason.message : "Could not load Clanker deployment history.");
    } finally {
      setDeployedLoading(false);
    }
  }

  async function lookupAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const walletAddress = address.trim();
    setLookupLoading(true);
    setLookupError("");
    setLookup(null);
    setDeployedTokens([]);
    setDeployedError("");
    try {
      const response = await fetch("/api/onchain/base?address=" + encodeURIComponent(walletAddress));
      const payload = await response.json() as BaseLookup & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not read this Base address.");
      setLookup(payload);
      await loadDeployedTokens(walletAddress);
    } catch (reason) {
      setLookupError(reason instanceof Error ? reason.message : "Could not read this Base address.");
      setDeployedLoading(false);
    } finally {
      setLookupLoading(false);
    }
  }

  return (
    <main className="shell onchain-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="ClankOHM home">
          <img className="brand-logo" src="https://unavatar.io/twitter/ClankOHM" alt="" width="32" height="32" />
          <span>ClankOHM</span>
        </Link>
        <nav className="topnav"><Link href="/">Home</Link><a href="https://x.com/ClankOHM" target="_blank" rel="noopener noreferrer">X / Twitter</a></nav>
      </header>

      <section className="onchain-hero">
        <span className="kicker">BASE NETWORK · CLANKER PROTOCOL</span>
        <h1>Onchain, <em>made clear.</em></h1>
        <p>Explore Clanker tokens on Base and read public onchain address data, with clear context and no wallet connection.</p>
        <div className="onchain-tags"><span>BASE MAINNET</span><span>CHAIN ID 8453</span><span>READ ONLY</span></div>
      </section>

      <div className="onchain-bento-grid">
      <section className="onchain-section base-lookup-section">
        <a className="official-token-slot" href="https://www.clanker.world/clanker/0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc" target="_blank" rel="noreferrer" aria-label="Open official ClankOHM cOHM token on Clanker"><span className="official-token-label">OFFICIAL CLANKOHM TOKEN · BASE</span><strong>$cOHM</strong><span className="official-token-address">0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc</span><span className="official-token-link">View token on Clanker</span></a>
        <div className="onchain-heading"><div><span className="kicker">BASE NETWORK</span><h2>Address inspector</h2></div></div>
        <p className="onchain-intro">Read the public ETH balance, transaction count, and contract bytecode directly from Base mainnet.</p>
        <label htmlFor="base-address-lookup">Base wallet or contract address</label>
        <form className="onchain-search" onSubmit={lookupAddress}>
          <input id="base-address-lookup" value={address} onChange={event => setAddress(event.target.value)} placeholder="0x… wallet or contract address" aria-label="Base wallet or contract address" maxLength={42} />
          <button className="onchain-primary" type="submit" disabled={lookupLoading || address.trim().length !== 42}>{lookupLoading ? "Reading…" : "Inspect"}</button>
        </form>
        {lookupError && <p className="onchain-error" role="alert">{lookupError}</p>}
        {lookup && <div className="onchain-lookup-result">
          <div className="onchain-lookup-address"><strong>{shortAddress(lookup.address)}</strong><a href={lookup.explorerUrl} target="_blank" rel="noreferrer">Open in BaseScan</a></div>
          <div className="onchain-metrics">
            <div><span>NETWORK</span><strong>{lookup.network}</strong></div>
            <div><span>ETH BALANCE</span><strong>{lookup.balanceEth} ETH</strong></div>
            <div><span>ACCOUNT NONCE</span><strong>{lookup.transactionCount.toLocaleString("en-US")}</strong></div>
            <div><span>ADDRESS TYPE</span><strong>{lookup.isContract ? "Smart contract" : "Wallet / EOA"}</strong></div>
          </div>
          {lookup.isContract && <p className="onchain-intro">Contract bytecode: {lookup.bytecodeBytes.toLocaleString("en-US")} bytes.</p>}
          <div className="onchain-deployed">
            <div className="onchain-list-heading"><span>CLANKER TOKENS DEPLOYED / ADMINISTERED</span><span className="onchain-deployed-status">{deployedLoading ? "LOADING" : deployedTokens.length.toLocaleString("en-US") + " TOKENS"}{deployedError && <button className="onchain-retry" type="button" onClick={() => void loadDeployedTokens(lookup.address)} disabled={deployedLoading}>Retry</button>}</span></div>
            <p className="onchain-intro">Tokens linked to this wallet by Clanker’s public deployment index on Base. This includes supported legacy factory deployments and tokens where the wallet is recorded as admin.</p>
            {deployedError && <p className="onchain-error" role="alert">{deployedError}</p>}
            {deployedLoading ? <div className="onchain-empty">Checking Clanker deployment history…</div> : deployedTokens.length ? (
              <div className="onchain-deployed-list">
                {deployedTokens.map(token => (
                  <article className="onchain-deployed-token" key={token.address}>
                    <div className="onchain-token-top">
                      <TokenLogo source={token.image} symbol={token.symbol} />
                      <div><h3><Link className="onchain-token-title-link" href={`/onchain/${token.address}`}>{token.name}</Link></h3><span>${token.symbol}</span></div>
                      {token.websiteUrl && <a className="onchain-external" href={token.websiteUrl} target="_blank" rel="noopener noreferrer">Official Website</a>}<a className="onchain-external" href={`https://dexscreener.com/base/${token.address}`} target="_blank" rel="noreferrer">DexScreener</a>
                      <a className="onchain-external" href={`https://basescan.org/token/${token.address}`} target="_blank" rel="noreferrer">BaseScan</a>
                    </div>
                    <div className="onchain-deployed-meta"><span className="onchain-role">{token.relationship || "Indexed association"}</span>{token.deployer && <span>DEPLOYER <a href={`https://basescan.org/address/${token.deployer}`} target="_blank" rel="noreferrer">{shortAddress(token.deployer)}</a></span>}{token.admin && <span>ADMIN <a href={`https://basescan.org/address/${token.admin}`} target="_blank" rel="noreferrer">{shortAddress(token.admin)}</a></span>}</div>
                    <div className="onchain-token-address"><span>{shortAddress(token.address)}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(token.address)}>Copy address</button></div>
                    <div className="onchain-deployed-actions"><Link href={`/onchain/${token.address}`}>Open token intelligence</Link><a href={`https://dexscreener.com/base/${token.address}`} target="_blank" rel="noreferrer">Market on DexScreener</a></div>
                    {token.deployedAt && <p className="onchain-intro">Deployed: {Number.isNaN(Date.parse(token.deployedAt)) ? token.deployedAt : new Date(token.deployedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</p>}
                  </article>
                ))}
              </div>
            ) : !deployedError ? <div className="onchain-empty">No Clanker tokens were found for this address in the public index.</div> : null}
          </div>
        </div>}
      </section>

      <section className="onchain-section token-discovery-section">
        <div className="onchain-heading">
          <div className="token-discovery-title"><span className="kicker">CLANKER TOKEN DISCOVERY</span><h2>Trending on Base</h2><p>Discover Clanker tokens and explore their live market data on Base.</p></div>
          <button className="onchain-secondary" onClick={() => void loadTokens()} disabled={loading}>Refresh</button>
        </div>
        <label className="token-search-label" htmlFor="onchain-token-search">SEARCH THE CLANKER ECOSYSTEM</label>
        <form className="onchain-search" onSubmit={searchTokens}>
          <input id="onchain-token-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search token name, ticker, or contract address" maxLength={100} aria-label="Search Clanker tokens" />
          <button className="onchain-primary" type="submit" disabled={loading || query.trim().length < 2}>Search</button>
        </form>
        {error && <p className="onchain-error" role="alert">{error}</p>}
        <div className="onchain-list-heading"><span>{mode === "search" ? "SEARCH RESULTS" : "TRENDING TOKENS"}</span><span>{total.toLocaleString("en-US")} MATCHES</span></div>
        {loading ? <div className="onchain-empty">Loading Base token data…</div> : tokens.length ? (
          <div className="onchain-token-grid">
            {tokens.map(token => (
              <article className="onchain-token" key={token.address}>
                <div className="onchain-token-top">
                  <TokenLogo source={token.image} symbol={token.symbol} />
                  <div><h3><Link className="onchain-token-title-link" href={`/onchain/${token.address}`}>{token.name}</Link></h3><span>${token.symbol}</span></div>
                  <Link className="onchain-external" href={`/onchain/${token.address}`}>Details</Link>{token.websiteUrl && <a className="onchain-external" href={token.websiteUrl} target="_blank" rel="noopener noreferrer">Official Website</a>}<a className="onchain-external" href={`https://basescan.org/token/${token.address}`} target="_blank" rel="noreferrer">BaseScan</a>
                </div>
                {token.description && <p className="onchain-description">{token.description}</p>}
                <div className="onchain-token-metrics">
                  <div><span>MARKET CAP</span><strong>{money(token.marketCapUsd)}</strong></div>
                  <div><span>PRICE USD</span><strong>{precisePrice(token.priceUsd)}</strong></div>
                  <div><span>24H VOLUME</span><strong>{money(token.volume24hUsd)}</strong></div>
                  <div><span>LIQUIDITY</span><strong>{money(token.liquidityUsd)}</strong></div>
                </div>
                <div className="onchain-token-address"><span>{shortAddress(token.address)}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(token.address)}>Copy address</button></div>
              </article>
            ))}
          </div>
        ) : !loading ? <div className="onchain-empty">No tokens to show yet. Try a different search.</div> : null}
      </section>

      </div>

      <section className="onchain-disclaimer">
        <strong>Data and safety</strong>
        <p>Token market fields depend on Clanker’s public index and may be delayed or unavailable. Address inspector reads Base mainnet RPC data. This page is informational only, does not connect wallets, and does not provide trading recommendations.</p>
        <p><a href="https://www.clanker.world" target="_blank" rel="noreferrer">Clanker.world</a> · <a href="https://basescan.org" target="_blank" rel="noreferrer">BaseScan</a> · <Link href="/">Back to ClankOHM</Link></p>
      </section>

      <footer className="home-footer">
        <Link className="brand footer-brand" href="/"><img className="brand-logo" src="https://unavatar.io/twitter/ClankOHM" alt="" width="27" height="27" /><span>ClankOHM</span></Link>
        <a className="onchain-social-link" href="https://x.com/ClankOHM" target="_blank" rel="noopener noreferrer">X / @ClankOHM</a><span>CLANKOHM ONCHAIN</span><span>© 2026 CLANKOHM</span>
      </footer>
    </main>
  );
}
