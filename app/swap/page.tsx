"use client";

import Link from "next/link";
import { useState } from "react";

type WalletProvider = { request(args: { method: string; params?: unknown[] }): Promise<unknown> };
declare global { interface Window { ethereum?: WalletProvider } }

const BASE = "0x2105";
const short = (v: string) => v.slice(0, 6) + "…" + v.slice(-4);

export default function SwapPage() {
  const [account, setAccount] = useState("");
  const [asset, setAsset] = useState("CLANKER");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function connect() {
    if (!window.ethereum) {
      setNotice("No injected wallet detected. Open this page in a Base-compatible wallet browser.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" }) as string[];
      if (!accounts?.[0]) throw new Error("Wallet did not return an account.");
      const chain = await window.ethereum.request({ method: "eth_chainId" }) as string;
      if (chain.toLowerCase() !== BASE) {
        try {
          await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BASE }] });
        } catch (err) {
          if ((err as { code?: number }).code !== 4902) throw err;
          await window.ethereum.request({ method: "wallet_addEthereumChain", params: [{
            chainId: BASE, chainName: "Base",
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://mainnet.base.org"], blockExplorerUrls: ["https://basescan.org"]
          }] });
        }
      }
      setAccount(accounts[0]);
      setNotice("Wallet connected. Live quotes will be enabled after the official cOHM token and pool are verified.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Wallet connection was not completed.");
    } finally { setBusy(false); }
  }

  const valid = Number(amount) > 0 && Number.isFinite(Number(amount));

  return <main className="swap-page"><div className="swap-wrap">
    <header className="swap-header">
      <Link href="/clankohm.html" className="swap-brand"><img src="https://avatarsapi.com/x/ClankOHM?size=400" alt="" /><span>ClankOHM</span></Link>
      <nav><Link href="/clankohm.html">Home</Link><Link href="/onchain">Onchain</Link></nav>
    </header>
    <section className="swap-intro"><div className="swap-eyebrow">BASE NETWORK · NON-CUSTODIAL TRADING</div><h1>Swap <em>cOHM.</em></h1><p>Trade through your own wallet. Review the route and transaction details before confirming.</p></section>
    <section className="swap-layout" aria-label="ClankOHM swap">
      <div className="swap-card">
        <div className="swap-card-head"><div><span className="swap-overline">TRADE</span><h2>Swap tokens</h2></div><span className="swap-network"><i /> BASE</span></div>
        <div className="swap-field">
          <div className="swap-field-label"><span>You pay</span><span>Balance: —</span></div>
          <div className="swap-amount-row"><input aria-label="Amount to pay" inputMode="decimal" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} /><select aria-label="Payment asset" value={asset} onChange={e => setAsset(e.target.value)}><option value="CLANKER">CLANKER</option><option value="ETH">ETH</option></select></div>
          <div className="swap-field-foot"><span>{asset === "CLANKER" ? "Selected ecosystem asset" : "Base native asset"}</span><span>≈ — USD</span></div>
        </div>
        <div className="swap-direction"><span /><div>↓</div><span /></div>
        <div className="swap-field swap-receive">
          <div className="swap-field-label"><span>You receive</span><span>cOHM balance: —</span></div>
          <div className="swap-amount-row"><div className="swap-output">{valid ? "—" : "0.00"}</div><div className="swap-token"><span className="swap-token-mark">c</span><span>cOHM</span></div></div>
          <div className="swap-field-foot"><span>ClankOHM token</span><span>≈ — USD</span></div>
        </div>
        <div className="swap-details">
          <div><span>Rate</span><strong>—</strong></div><div><span>Price impact</span><strong>—</strong></div><div><span>Network fee</span><strong>—</strong></div><div><span>Route</span><strong>Awaiting verified pool</strong></div>
        </div>
        <button className="swap-main-button" onClick={connect} disabled={busy}>{busy ? "Connecting…" : account ? "Wallet connected" : "Connect wallet"}</button>
        <p className="swap-wallet-caption">{account ? short(account) : "Coinbase Wallet · MetaMask · Base-compatible wallets"}</p>
        {notice && <p className="swap-notice" role="status">{notice}</p>}
      </div>
      <aside className="swap-side">
        <div className="swap-side-card"><span className="swap-overline">TRADING STATUS</span><div className="swap-status-line"><i /> Preparation phase</div><p>The interface is ready. Live trading remains locked until the official cOHM contract and its Base liquidity pool are confirmed.</p></div>
        <div className="swap-side-card"><span className="swap-overline">PAYMENT ASSETS</span>
          <div className="swap-asset-row"><span className="swap-asset-icon clanker-icon">C</span><div><strong>CLANKER</strong><small>Selected ecosystem pairing</small></div><span className="swap-asset-network">BASE</span></div>
          <div className="swap-asset-row"><span className="swap-asset-icon eth-icon">Ξ</span><div><strong>ETH</strong><small>Alternative payment asset</small></div><span className="swap-asset-network">BASE</span></div>
        </div>
        <div className="swap-side-card swap-safety"><span className="swap-overline">BEFORE YOU TRADE</span><ul><li>Confirm the token address and pool.</li><li>Review quote, slippage and price impact.</li><li>Approve transactions only in your wallet.</li><li>ClankOHM never asks for your seed phrase.</li></ul></div>
      </aside>
    </section>
    <section className="swap-info-grid">
      <article><span>01</span><h3>Connect</h3><p>Connect a Base-compatible wallet. Your keys stay in your wallet.</p></article>
      <article><span>02</span><h3>Review</h3><p>See the live quote, route, minimum received and network fee.</p></article>
      <article><span>03</span><h3>Confirm</h3><p>Sign the swap in your wallet after reviewing the transaction.</p></article>
    </section>
    <footer className="swap-footer"><span>CLANKOHM · BASE</span><Link href="/clankohm.html">Back to ClankOHM</Link></footer>
  </div></main>;
}
