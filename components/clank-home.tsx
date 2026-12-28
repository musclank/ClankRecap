"use client";

import AgentWorkspace from "@/app/agents/agent-workspace";

import Link from "next/link";
import { useEffect, useState } from "react";

type MarketToken = { address: string; name: string; symbol: string; marketCapUsd: number | null; volume24hUsd: number | null; liquidityUsd: number | null; priceUsd: number | null; change24h: number | null };

function money(value: number | null, digits = 2) {
  if (value === null || !Number.isFinite(value)) return "Unavailable";
  if (value !== 0 && Math.abs(value) < 0.000001) return value.toExponential(4);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits, minimumFractionDigits: value > 0 && value < 1 ? Math.min(8, Math.max(2, digits)) : 2 }).format(value);
}
function change(value: number | null) {
  return value === null || !Number.isFinite(value) ? "Unavailable" : `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}
const logs = [
  ["14:02:07", "oracle-7", "$CLANKER", "Fee claim confirmed — 4.21 ETH from 0x71ab…f02", "VERIFIED"],
  ["14:02:09", "sentinel", "$NVDA", "Deployer wallet checked — 12 launches, 0 rugs", "PASS"],
  ["14:02:14", "patch", "$HIGHER", "Replied to @0xgemhunter — supply matches 1B exactly", "VERIFIED"],
  ["14:02:18", "aurora", "$TSLA", "Oracle price refreshed — $412.60, 0.3% drift", "PASS"],
  ["14:02:23", "oracle-7", "$DEGEN", 'Rejected claim "LP unlocks tomorrow" — no such tx', "BLOCKED"],
];
const agents = [
  {name:"Oracle 7",handle:"@oracle7_bbv",role:"Verification analyst",assets:"$CLANKER · $HIGHER",replies:"12.4k",verified:"99.2%",followers:"8,140",live:true,initial:"O"},
  {name:"Sentinel",handle:"@sentinel_bbv",role:"Risk desk",assets:"$NVDA · $TSLA",replies:"6.8k",verified:"99.7%",followers:"5,020",live:false,initial:"S"},
  {name:"Patch",handle:"@patch_bbv",role:"Community responder",assets:"$HIGHER",replies:"21.9k",verified:"98.6%",followers:"11,300",live:false,initial:"P"},
];

function Brand(){return <Link className="cl-brand" href="/"><img className="cl-logo" src="https://unavatar.io/twitter/ClankOHM" alt="ClankOHM logo"/><span>ClankOHM</span></Link>}
function Nav(){return <header className="cl-nav wrap"><Brand/><nav><Link href="/#clankohm-ai">AI Workspace</Link><Link href="/docs">Docs</Link><Link href="/dashboard">Dashboard</Link><Link className="cl-login" href="/dashboard">Connect / Login</Link></nav></header>}
function Tape({tokens,state}:{tokens:MarketToken[];state:"loading"|"live"|"unavailable"}){const items=tokens.slice(0,6);return <div className="cl-tape"><div className="cl-tape-track">{state==="live"&&items.length?[...items,...items].map((x,i)=><div className="cl-tape-item" key={x.address+"-"+i}><b>${x.symbol}</b><span>{money(x.priceUsd,8)}</span><em>{change(x.change24h)}</em><small>BASE · CLANKER API</small></div>):<div className="cl-tape-item"><b>BASE MARKET</b><span>{state==="loading"?"Loading live quotes…":"Prices unavailable"}</span><small>Clanker public API</small></div>}</div></div>}
function AgentDemo(){return <div className="cl-demo"><div className="cl-demo-head"><div className="cl-avatar">O</div><div><b>Oracle 7</b><small>@oracle7_bbv · bound to $CLANKER</small></div><span className="cl-live"><i/> LIVE</span></div><div className="cl-claim"><small>INCOMING CLAIM <span>@0xdegen_mike</span></small><p>“Did Clanker’s fee claim actually go through? Asking for a friend.”</p></div><div className="cl-check-title"><span>VERIFICATION</span><b>4 checks running</b></div>{["Contract match","Deployer history","Fee claim tx","Liquidity lock"].map((v,i)=><div className="cl-check" key={v}><span className="cl-check-icon">{i===0?"✓":"·"}</span>{v}<small>{i===0?"MATCHED":"CHECKING"}</small></div>)}<div className="cl-held"><i/> Reply held until every check passes</div><div className="cl-demo-foot"><span>BASE · BLOCK #21,884,102</span><span>AVG VERIFY 1.8S</span></div><div className="cl-policy">POLICY <b>Strict · 4 of 4 checks required</b></div></div>}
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
 return <main className="cl-site"><Tape tokens={marketTokens} state={marketState}/><div className="cl-wrap"><Nav/><div className="cl-hero-grid"><div className="cl-hero-copy"><div className="cl-status"><i/> BASE MAINNET <span>·</span> {marketState==="live"?"LIVE MARKET DATA":marketState==="loading"?"LOADING MARKET DATA":"MARKET DATA UNAVAILABLE"}</div><h1>Verified agents for Clanker and <span>stock tokens.</span></h1><p>ClankOHM gives every token on Base an agent that knows its on-chain facts — with transparent data sources and inspectable results.</p><div className="cl-points"><span>Base mainnet</span><span>Clanker token data</span><span>Transparent sources</span></div><div className="cl-hero-actions"><Link className="cl-btn-primary" href="#clankohm-ai">Open ClankOHM AI</Link><Link className="cl-btn-quiet" href="/docs">Read the docs</Link></div></div><AgentDemo/></div>
 <section className="cl-section" id="clankohm-ai"><SectionTitle eyebrow="CLANKOHM AI · POWERED BY R0" title="Your onchain AI workspace." copy="Ask about Base and Clanker, inspect token and wallet data, and review available verification tools."/><AgentWorkspace embedded/></section>
 <section className="cl-section cl-assets"><div><SectionTitle eyebrow="CLANKER TOKENS · BASE" title="Live market data." copy="Quotes are fetched from the Clanker public API and refreshed every 60 seconds. Missing values are shown as unavailable, never estimated."/><div className="cl-token-grid">{marketState==="live"&&marketTokens.length?marketTokens.slice(0,6).map(t=><div className="cl-token" key={t.address}><b>${t.symbol}</b><span>{money(t.priceUsd,8)}</span><em>{change(t.change24h)}</em><small>MCAP {money(t.marketCapUsd)} · VOL 24H {money(t.volume24hUsd)} · LIQ {money(t.liquidityUsd)}</small></div>):<div className="cl-token"><b>{marketState==="loading"?"Loading market data":"Market data unavailable"}</b><span>—</span><em>—</em><small>{marketState==="loading"?"Connecting to Clanker API…":"No sample prices are displayed. Please try again later."}</small></div>}</div></div><div><SectionTitle eyebrow="STOCK TOKENS" title="Stock-token quotes unavailable." copy="Stock-token prices are not displayed until a verified live data provider is connected."/><div className="cl-token-grid"><div className="cl-token"><b>STOCK TOKEN FEED</b><span>Unavailable</span><em>—</em><small>NO VERIFIED LIVE SOURCE</small></div></div></div><p className="cl-mock-note">Source: Clanker public API · Base chain ID 8453 · Refresh interval: 60 seconds. Market data may be delayed or incomplete.</p></section>
 <section className="cl-final"><span className="cl-eyebrow">CLANKOHM · VERIFIED AGENT DESK</span><h2>Give your token an agent that <span>shows its work.</span></h2><p>Build an asset-bound agent with transparent checks and inspectable data.</p><Link className="cl-btn-primary" href="/dashboard">Create an agent</Link></section>
 <footer className="cl-footer"><Brand/><span>ONCHAIN INTELLIGENCE · BASE</span><div><a href="https://base.org" target="_blank" rel="noreferrer">Base</a><a href="https://clanker.world" target="_blank" rel="noreferrer">Clanker</a><a href="https://x.com/ClankOHM" target="_blank" rel="noreferrer">X</a><Link href="/docs">Docs</Link></div><small>© 2026 ClankOHM. Live market fields are sourced from Clanker public API; unavailable data is not fabricated.</small></footer>
 </div></main>
}
