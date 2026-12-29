"use client";

import AgentWorkspace from "@/app/agents/agent-workspace";

import Link from "next/link";
import { useEffect, useState } from "react";

type MarketToken = { address: string; name: string; symbol: string; image?: string | null; marketCapUsd: number | null; volume24hUsd: number | null; liquidityUsd: number | null; priceUsd: number | null; change24h: number | null };

function money(value: number | null, digits = 2) {
  if (value === null || !Number.isFinite(value)) return "Unavailable";
  if (value !== 0 && Math.abs(value) < 0.000001) return value.toExponential(4);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits, minimumFractionDigits: value > 0 && value < 1 ? Math.min(8, Math.max(2, digits)) : 2 }).format(value);
}
function change(value: number | null) {
  return value === null || !Number.isFinite(value) ? "Unavailable" : `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}
function Brand(){return <Link className="cl-brand" href="/"><img className="cl-logo" src="https://unavatar.io/twitter/ClankOHM" alt="ClankOHM logo"/><span>ClankOHM</span></Link>}
function Nav(){return <header className="cl-nav wrap"><Brand/><nav><Link href="/#clankohm-ai">AI Workspace</Link><Link href="/tokenomics">Tokenomics</Link><Link className="cl-login" href="/login">Connect / Login</Link></nav></header>}
function Tape({tokens,state}:{tokens:MarketToken[];state:"loading"|"live"|"unavailable"}){const items=tokens.slice(0,6);return <div className="cl-tape"><div className="cl-tape-track">{state==="live"&&items.length?[...items,...items].map((x,i)=><div className="cl-tape-item" key={x.address+"-"+i}><b>${x.symbol}</b><span>{money(x.priceUsd,8)}</span><em>{change(x.change24h)}</em><small>BASE · CLANKER API</small></div>):<div className="cl-tape-item"><b>BASE MARKET</b><span>{state==="loading"?"Loading live quotes…":"Prices unavailable"}</span><small>Clanker public API</small></div>}</div></div>}
function MarketPulse({tokens,state}:{tokens:MarketToken[];state:"loading"|"live"|"unavailable"}){return <div className="cl-demo"><div className="cl-demo-head"><div className="cl-avatar cl-base-avatar"><img src="https://unavatar.io/twitter/base" alt="Base network logo" /></div><div><b>Base market pulse</b><small>Clanker public market feed</small></div><span className={state==="live"?"cl-live":"cl-paused"}><i/>{state==="live"?"LIVE SOURCE":state==="loading"?"LOADING":"UNAVAILABLE"}</span></div><div className="cl-claim"><small>MARKET SNAPSHOT</small><p>{state==="live"?"Token metrics returned by Clanker for Base mainnet.":"Live market records are not available right now."}</p></div>{state==="live"&&tokens.length?tokens.slice(0,4).map(token=><div className="cl-check" key={token.address}><span className="cl-check-icon">●</span><b>${token.symbol}</b><span>{money(token.priceUsd,8)}</span><small>MCAP {money(token.marketCapUsd)}</small></div>):<div className="cl-held">{state==="loading"?"Fetching current market records…":"No sample values are substituted for missing market data."}</div>}<div className="cl-demo-foot"><span>BASE · CHAIN ID 8453</span><span>CLANKER API</span></div><div className="cl-policy"><span>DATA MODE</span><b>Read-only · source-labelled</b></div></div>}
function SectionTitle({eyebrow,title,copy}:{eyebrow:string,title:string,copy?:string}){return <div className="cl-section-title"><span className="cl-eyebrow">{eyebrow}</span><h2>{title}</h2>{copy&&<p>{copy}</p>}</div>}
export default function ClankHome(){
 const [marketTokens,setMarketTokens]=useState<MarketToken[]>([]);
 const [marketState,setMarketState]=useState<"loading"|"live"|"unavailable">("loading");
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   try{
    const response=await fetch("/api/onchain/tokens",{cache:"no-store"});
    if(!response.ok) throw new Error("Market data unavailable");
    const payload=await response.json() as {tokens?:MarketToken[]};
    if(!Array.isArray(payload.tokens)) throw new Error("Unexpected market response");
    if(active){setMarketTokens(payload.tokens);setMarketState("live");}
   }catch{if(active){setMarketTokens([]);setMarketState("unavailable");}}
  };
  void load();
  const timer=window.setInterval(()=>void load(),60000);
  return()=>{active=false;window.clearInterval(timer)};
 },[]);
 return <main className="cl-site"><Tape tokens={marketTokens} state={marketState}/><div className="cl-wrap"><Nav/><div className="cl-hero-grid"><div className="cl-hero-copy"><div className="cl-status"><i/> BASE MAINNET <span>·</span> {marketState==="live"?"LIVE MARKET DATA":marketState==="loading"?"LOADING MARKET DATA":"MARKET DATA UNAVAILABLE"}</div><h1>Clanker intelligence, backed by <span>Base data.</span></h1><p>Explore Clanker assets, inspect Base addresses, and use an AI research workspace with clearly identified data sources.</p><div className="cl-points"><span>Base mainnet</span><span>Clanker token data</span><span>Transparent sources</span></div><div className="cl-hero-actions"><Link className="cl-btn-primary" href="#clankohm-ai">Open ClankOHM AI</Link><Link className="cl-btn-quiet" href="/docs">Read the docs</Link></div></div><MarketPulse tokens={marketTokens} state={marketState}/></div>
 <section className="cl-token-launch"><div className="cl-token-launch-identity"><img src="https://unavatar.io/x/ClankOHM" alt="ClankOHM logo"/><div><span>OFFICIAL TOKEN · BASE</span><h2>ClankOHM <b>$cOHM</b></h2><small>Contract deployed · 1B intended supply</small></div></div><code>0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc</code><div className="cl-token-launch-actions"><Link href="/tokenomics">Tokenomics</Link><Link href="/swap?buy=0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc">Buy cOHM</Link><a href="https://www.clanker.world/clanker/0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc" target="_blank" rel="noreferrer">Clanker</a><a href="https://basescan.org/token/0xb7b82f1d35CA0AD17aC562464D91d86D09C5ccCc" target="_blank" rel="noreferrer">BaseScan</a></div></section>
 <section className="cl-section" id="clankohm-ai"><SectionTitle eyebrow="CLANKOHM AI · POWERED BY R0" title="Your onchain AI workspace." copy="Ask questions about Base and Clanker. The workspace can retrieve live public data; AI inference and R0 verification require your own R0 access."/><AgentWorkspace embedded/></section>
 <section className="cl-section cl-assets"><div><SectionTitle eyebrow="CLANKER TOKENS · BASE" title="Live market intelligence." copy=""/><div className="cl-market-grid">{marketState==="live"&&marketTokens.length?marketTokens.slice(0,8).map((t,index)=><article className="cl-market-card" key={t.address}>
 <div className="cl-market-card-head"><div className="cl-market-identity"><span className="cl-market-logo">{t.image?<img src={t.image} alt={`${t.name||t.symbol} token logo`} loading="lazy" onError={event=>{event.currentTarget.style.display="none";}}/>:<b>{(t.symbol||"T").slice(0,2).toUpperCase()}</b>}</span><div><b>{`${t.symbol}`}</b><small>{t.name||"Clanker token"}</small></div></div><span className={"cl-market-change "+(typeof t.change24h==="number"&&t.change24h<0?"is-negative":"is-positive")}>{change(t.change24h)}</span></div>
 <div className="cl-market-price">{money(t.priceUsd,8)}<small>USD PRICE</small></div>
 <div className="cl-market-stats"><div><span>MARKET CAP</span><b>{money(t.marketCapUsd)}</b></div><div><span>24H VOLUME</span><b>{money(t.volume24hUsd)}</b></div><div><span>LIQUIDITY</span><b>{money(t.liquidityUsd)}</b></div></div>
 <div className="cl-market-card-foot"><span>BASE · CLANKER</span><Link href={"/onchain/"+t.address}>View token profile</Link></div>
 </article>):<div className="cl-market-empty"><b>{marketState==="loading"?"Loading live market feed":"Market data unavailable"}</b><p>{marketState==="loading"?"Connecting to Clanker public API…":"No sample prices are displayed. Please try again later."}</p></div>}</div></div></section>
 <section className="cl-final"><span className="cl-eyebrow">CLANKOHM · ONCHAIN RESEARCH DESK</span><h2>Give your token an agent that <span>shows its work.</span></h2><p>Inspect a wallet, review its Clanker deployments, and explore live token market records.</p><Link className="cl-btn-primary" href="/dashboard">Open Onchain Desk</Link></section>
 <footer className="cl-footer"><Brand/><span>ONCHAIN INTELLIGENCE · BASE</span><div><a href="https://base.org" target="_blank" rel="noreferrer">Base</a><a href="https://clanker.world" target="_blank" rel="noreferrer">Clanker</a><a href="https://x.com/ClankOHM" target="_blank" rel="noreferrer">X</a><Link href="/docs">Docs</Link><Link href="/tokenomics">Tokenomics</Link></div><small>© 2026 ClankOHM. Live market fields are sourced from Clanker public API; unavailable data is not fabricated.</small></footer>
 </div></main>
}
