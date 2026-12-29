"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { createPublicClient, encodeFunctionData, formatUnits, http, isAddress, type Address } from "viem";
import { base } from "viem/chains";

type Token = {
  address: Address;
  name: string;
  symbol: string;
  decimals: number;
  image?: string;
  priceUsd?: string | null;
  liquidityUsd?: number;
  volume24hUsd?: number;
  change24h?: number | null;
  dex?: string;
  pairUrl?: string;
};
type SearchResponse = { tokens?: Array<Partial<Token> & { address: string }>; error?: string };
type TxRequest = { to: string; data: string; value: string; chainId: number; gasLimit?: string; maxFeePerGas?: string; maxPriorityFeePerGas?: string; gasPrice?: string; from?: string };
type QuoteShape = {
  provider?: "0x" | "Uniswap";
  input?: { token?: string; amount?: string };
  output?: { token?: string; amount?: string };
  transaction?: TxRequest;
  allowance?: { spender?: string; actual?: string } | null;
  route?: unknown[] | null;
  priceImpact?: string | number | null;
  minBuyAmount?: string | null;
  gasFee?: string;
  [key: string]: unknown;
};

const publicClient = createPublicClient({ chain: base, transport: http("https://mainnet.base.org") });
const NATIVE_ETH: Token = { address: "0x0000000000000000000000000000000000000000", name: "Ether", symbol: "ETH", decimals: 18 };
const USDC: Token = { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", name: "USD Coin", symbol: "USDC", decimals: 6 };
const erc20Abi = [
  { type: "function", name: "symbol", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "name", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "owner", type: "address" }], outputs: [{ type: "uint256" }] }
] as const;

const short = (value: string) => value ? value.slice(0, 6) + "…" + value.slice(-4) : "";
const money = (value?: number | null) => value == null || !Number.isFinite(value) ? "—" : value >= 1_000_000 ? "$" + (value / 1_000_000).toFixed(2) + "M" : value >= 1_000 ? "$" + (value / 1_000).toFixed(1) + "K" : "$" + value.toFixed(2);
const amountText = (value: string, decimals: number) => {
  try {
    const [whole, fraction = ""] = formatUnits(BigInt(value), decimals).split(".");
    const grouped = BigInt(whole).toLocaleString("en-US");
    const trimmed = fraction.slice(0, 6).replace(/0+$/, "");
    return trimmed ? grouped + "." + trimmed : grouped;
  } catch { return "—"; }
};

export default function SwapPage() {
  const { ready: privyReady, authenticated, login } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const wallet = wallets.find(item => item.walletClientType !== "privy") ?? wallets[0];
  const account = (wallet?.address ?? "") as Address;
  const [fromToken, setFromToken] = useState<Token>(NATIVE_ETH);
  const [toToken, setToToken] = useState<Token>(USDC);
  const [amount, setAmount] = useState("");
  const [fromBalance, setFromBalance] = useState("—");
  const [toBalance, setToBalance] = useState("—");
  const [fromQuery, setFromQuery] = useState("");
  const [toQuery, setToQuery] = useState("");
  const [fromResults, setFromResults] = useState<Token[]>([]);
  const [toResults, setToResults] = useState<Token[]>([]);
  const [searching, setSearching] = useState<"from" | "to" | "">("");
  const [searchError, setSearchError] = useState("");
  const [activePicker, setActivePicker] = useState<"from" | "to" | "">("");
  const [slippage, setSlippage] = useState("0.5");
  const [quote, setQuote] = useState<QuoteShape | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [tradeLoading, setTradeLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState<"info" | "error" | "success">("info");
  const [txHash, setTxHash] = useState("");

  useEffect(() => {
    const requestedToken = new URLSearchParams(window.location.search).get("buy");
    if (!requestedToken || !isAddress(requestedToken)) return;
    let active = true;
    void Promise.all([
      publicClient.readContract({ address: requestedToken as Address, abi: erc20Abi, functionName: "symbol" }),
      publicClient.readContract({ address: requestedToken as Address, abi: erc20Abi, functionName: "name" }).catch(() => "Custom token"),
      publicClient.readContract({ address: requestedToken as Address, abi: erc20Abi, functionName: "decimals" })
    ]).then(([symbol, name, decimals]) => {
      if (!active) return;
      setToToken({ address: requestedToken as Address, symbol, name, decimals: Number(decimals) });
      setNotice("cOHM selected as the token to receive. A swap route still depends on available liquidity.");
      setNoticeKind("info");
    }).catch(() => {
      if (active) {
        setNotice("Could not verify the requested token contract on Base.");
        setNoticeKind("error");
      }
    });
    return () => { active = false; };
  }, []);

  const connected = Boolean(authenticated && account);
  const quoteOutput = quote?.output?.amount ? amountText(quote.output.amount, toToken.decimals) : "—";
  const lowLiquidity = (fromToken.liquidityUsd ?? 0) > 0 && (fromToken.liquidityUsd ?? 0) < 5000 || (toToken.liquidityUsd ?? 0) > 0 && (toToken.liquidityUsd ?? 0) < 5000;

  const notify = (message: string, kind: "info" | "error" | "success" = "info") => {
    setNotice(message);
    setNoticeKind(kind);
  };

  useEffect(() => {
    setQuote(null);
    setTxHash("");
  }, [fromToken.address, toToken.address, amount, slippage]);

  const searchTokens = useCallback(async (side: "from" | "to", query: string) => {
    if (query.trim().length < 2) {
      if (side === "from") setFromResults([]);
      else setToResults([]);
      return;
    }
    setSearching(side);
    setSearchError("");
    try {
      const response = await fetch("/api/swap/tokens?q=" + encodeURIComponent(query.trim()));
      const payload = await response.json() as SearchResponse;
      if (!response.ok) throw new Error(payload.error || "Token search failed.");
      const found = (payload.tokens ?? []).map(item => ({
        address: item.address as Address,
        name: item.name || "Unknown token",
        symbol: item.symbol || "—",
        decimals: 18,
        image: item.image,
        priceUsd: item.priceUsd,
        liquidityUsd: Number(item.liquidityUsd ?? 0),
        volume24hUsd: Number(item.volume24hUsd ?? 0),
        change24h: item.change24h == null ? null : Number(item.change24h),
        dex: item.dex,
        pairUrl: item.pairUrl
      }));
      if (side === "from") setFromResults(found);
      else setToResults(found);
      if (!found.length) setSearchError("No indexed Base pools found. You can still import a token by contract address.");
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : "Token search is unavailable.");
    } finally {
      setSearching("");
    }
  }, []);

  useEffect(() => {
    if (!activePicker) return;
    const query = activePicker === "from" ? fromQuery : toQuery;
    const timer = window.setTimeout(() => void searchTokens(activePicker, query), 300);
    return () => window.clearTimeout(timer);
  }, [activePicker, fromQuery, toQuery, searchTokens]);

  useEffect(() => {
    let cancelled = false;
    async function loadBalances() {
      if (!connected) {
        setFromBalance("—");
        setToBalance("—");
        return;
      }
      try {
        const [from, to] = await Promise.all([
          fromToken.address.toLowerCase() === NATIVE_ETH.address
            ? publicClient.getBalance({ address: account })
            : publicClient.readContract({ address: fromToken.address, abi: erc20Abi, functionName: "balanceOf", args: [account] }),
          toToken.address.toLowerCase() === NATIVE_ETH.address
            ? publicClient.getBalance({ address: account })
            : publicClient.readContract({ address: toToken.address, abi: erc20Abi, functionName: "balanceOf", args: [account] })
        ]);
        if (!cancelled) {
          setFromBalance(Number(formatUnits(from, fromToken.decimals)).toLocaleString("en-US", { maximumFractionDigits: 6 }));
          setToBalance(Number(formatUnits(to, toToken.decimals)).toLocaleString("en-US", { maximumFractionDigits: 6 }));
        }
      } catch {
        if (!cancelled) {
          setFromBalance("Unavailable");
          setToBalance("Unavailable");
        }
      }
    }
    void loadBalances();
    return () => { cancelled = true; };
  }, [account, connected, fromToken, toToken]);

  async function importToken(side: "from" | "to") {
    const query = (side === "from" ? fromQuery : toQuery).trim();
    if (!isAddress(query)) {
      setSearchError("Enter a valid 0x contract address to import a custom token.");
      return;
    }
    setSearching(side);
    setSearchError("");
    try {
      const [symbol, name, decimals] = await Promise.all([
        publicClient.readContract({ address: query, abi: erc20Abi, functionName: "symbol" }),
        publicClient.readContract({ address: query, abi: erc20Abi, functionName: "name" }).catch(() => "Custom token"),
        publicClient.readContract({ address: query, abi: erc20Abi, functionName: "decimals" })
      ]);
      const token: Token = { address: query, symbol, name, decimals: Number(decimals), liquidityUsd: 0 };
      if (side === "from") { setFromToken(token); setFromQuery(""); setFromResults([]); }
      else { setToToken(token); setToQuery(""); setToResults([]); }
      setActivePicker("");
      notify("Token imported from its Base contract. Verify the address before trading.");
    } catch {
      setSearchError("Could not read ERC-20 token metadata on Base. Check the contract address.");
    } finally {
      setSearching("");
    }
  }

  async function selectToken(side: "from" | "to", token: Token) {
    try {
      const decimals = await publicClient.readContract({ address: token.address, abi: erc20Abi, functionName: "decimals" });
      const verified = { ...token, decimals: Number(decimals) };
      if (side === "from") setFromToken(verified);
      else setToToken(verified);
      setActivePicker("");
      if (side === "from") { setFromQuery(""); setFromResults([]); }
      else { setToQuery(""); setToResults([]); }
      notify("Token selected. Always verify the contract address before trading.");
    } catch {
      setSearchError("Could not verify token decimals on Base.");
    }
  }

  function switchTokens() {
    setFromToken(toToken);
    setToToken(fromToken);
    setAmount("");
  }

  async function getQuote() {
    if (!connected) {
      login();
      return;
    }
    if (!amount || !/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) {
      notify("Enter a valid amount to get a quote.", "error");
      return;
    }
    if (fromToken.address.toLowerCase() === toToken.address.toLowerCase()) {
      notify("Choose two different tokens.", "error");
      return;
    }
    setQuoteLoading(true);
    setQuote(null);
    setTxHash("");
    notify("Finding the best available Base route…");
    try {
      const response = await fetch("/api/swap/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tokenIn: fromToken.address,
          tokenOut: toToken.address,
          swapper: account,
          amount,
          decimalsIn: fromToken.decimals,
          slippageTolerance: Number(slippage)
        })
      });
      const payload = await response.json() as { quote?: QuoteShape; error?: string };
      if (!response.ok) throw new Error(payload.error || "No swap quote is available.");
      if (!payload.quote?.output?.amount) throw new Error("The provider did not return a usable quote.");
      setQuote(payload.quote);
      notify("Quote ready. Review the amount and slippage before swapping.", "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not calculate a quote.", "error");
    } finally {
      setQuoteLoading(false);
    }
  }

  async function sendWalletTransaction(tx: TxRequest) {
    if (!wallet) throw new Error("Connect a wallet first.");
    if (Number(tx.chainId) !== 8453) throw new Error("The transaction is not on Base. It was stopped for your safety.");
    if (!tx.to || !tx.data || !tx.data.startsWith("0x")) throw new Error("The transaction data is incomplete.");
    await wallet.switchChain(8453);
    const provider = await wallet.getEthereumProvider() as unknown as { request(args: { method: string; params?: unknown[] }): Promise<unknown> };
    const params: Record<string, string> = {
      from: account,
      to: tx.to,
      data: tx.data,
      value: tx.value || "0"
    };
    if (tx.gasLimit) params.gas = tx.gasLimit;
    if (tx.maxFeePerGas) params.maxFeePerGas = tx.maxFeePerGas;
    if (tx.maxPriorityFeePerGas) params.maxPriorityFeePerGas = tx.maxPriorityFeePerGas;
    if (tx.gasPrice) params.gasPrice = tx.gasPrice;
    const hash = await provider.request({ method: "eth_sendTransaction", params: [params] });
    if (typeof hash !== "string") throw new Error("Wallet did not return a transaction hash.");
    const receipt = await publicClient.waitForTransactionReceipt({ hash: hash as `0x${string}`, confirmations: 1, timeout: 180_000 });
    if (receipt.status !== "success") throw new Error("The transaction reverted on Base.");
    return hash;
  }

  async function executeSwap() {
    if (!quote || !connected) return;
    setTradeLoading(true);
    setTxHash("");
    try {
      notify("Checking token approval…");
      let swapTransaction: TxRequest | undefined;
      if (quote.provider === "0x") {
        const allowance = quote.allowance;
        const spender = allowance?.spender;
        const actual = BigInt(allowance?.actual ?? "0");
        const required = BigInt(quote.input?.amount ?? "0");
        if (fromToken.address.toLowerCase() !== NATIVE_ETH.address && spender && actual < required) {
          notify("Approve the token allowance in your wallet. Review the spender and amount before signing.");
          const approvalData = encodeFunctionData({
            abi: [{ type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] }],
            functionName: "approve",
            args: [spender as Address, required]
          });
          await sendWalletTransaction({ to: fromToken.address, data: approvalData, value: "0", chainId: 8453 });
        }
        swapTransaction = quote.transaction;
      } else {
        if (fromToken.address.toLowerCase() !== NATIVE_ETH.address) {
          const approvalResponse = await fetch("/api/swap/approval", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ walletAddress: account, quote })
          });
          const approvalData = await approvalResponse.json() as { approval?: TxRequest | null; cancel?: TxRequest | null; error?: string };
          if (!approvalResponse.ok) throw new Error(approvalData.error || "Approval check failed.");
          if (approvalData.cancel) {
            notify("A previous token allowance must be reset. Confirm the reset in your wallet.");
            await sendWalletTransaction(approvalData.cancel);
          }
          if (approvalData.approval) {
            notify("Approve token spending in your wallet. This is a separate onchain transaction.");
            await sendWalletTransaction(approvalData.approval);
          }
        }
        notify("Building the final swap transaction…");
        const swapResponse = await fetch("/api/swap/transaction", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quote })
        });
        const swapData = await swapResponse.json() as { swap?: TxRequest; error?: string };
        if (!swapResponse.ok || !swapData.swap) throw new Error(swapData.error || "Could not prepare the swap.");
        swapTransaction = swapData.swap;
      }
      if (!swapTransaction) throw new Error("The aggregator did not return a transaction.");
      notify("Review and confirm the swap in your wallet.");
      const hash = await sendWalletTransaction(swapTransaction);
      setTxHash(hash);
      setQuote(null);
      notify("Swap confirmed on Base.", "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Swap was not completed.", "error");
    } finally {
      setTradeLoading(false);
    }
  }

  const routeLabel = quote ? (quote.provider === "0x" ? "0x · multi-DEX" : "Uniswap AMM") : "Not quoted";
  const pickerResults = activePicker === "from" ? fromResults : toResults;
  const pickerQuery = activePicker === "from" ? fromQuery : toQuery;
  const pickerBusy = searching === activePicker;

  return <main className="swap-page"><div className="swap-wrap">
    <header className="swap-header">
      <Link href="/clankohm.html" className="swap-brand"><img src="https://unavatar.io/twitter/ClankOHM" alt="" /><span>ClankOHM</span></Link>
      <nav><Link href="/clankohm.html">Home</Link><Link href="/onchain">Onchain</Link><Link href="/tokenomics">Tokenomics</Link></nav>
    </header>

    <section className="swap-intro">
      <div className="swap-eyebrow">BASE NETWORK · NON-CUSTODIAL SWAPS</div>
      <h1>Base <em>DexSwap.</em></h1>
      <p>Search Base assets by name, ticker or contract address. Compare routes across connected liquidity sources, then approve and sign directly in your wallet.</p>
    </section>

    <section className="swap-layout" aria-label="Base token swap">
      <div className="swap-card">
        <div className="swap-card-head">
          <div><span className="swap-overline">UNIVERSAL TOKEN SWAPPER</span><h2>Swap tokens</h2></div>
          <span className="swap-network"><i /> BASE · 8453</span>
        </div>

        <div className="swap-field">
          <div className="swap-field-label"><span>You pay</span><span>Balance: {fromBalance}</span></div>
          <div className="swap-amount-row">
            <input aria-label="Amount to pay" inputMode="decimal" placeholder="0.00" value={amount} onChange={event => setAmount(event.target.value.replace(/[^0-9.]/g, ""))} />
            <button type="button" className="swap-token-select" onClick={() => { setActivePicker(activePicker === "from" ? "" : "from"); setSearchError(""); }}> <span>{fromToken.symbol}</span><span className="swap-token-caret">⌄</span></button>
          </div>
          <div className="swap-field-foot"><span>{fromToken.name}</span><span>{fromToken.priceUsd ? "$" + Number(fromToken.priceUsd).toPrecision(5) : "Price unavailable"}</span></div>
        </div>

        <div className="swap-direction"><span /><button type="button" aria-label="Switch tokens" onClick={switchTokens}>⇅</button><span /></div>

        <div className="swap-field swap-receive">
          <div className="swap-field-label"><span>You receive</span><span>Balance: {toBalance}</span></div>
          <div className="swap-amount-row">
            <div className="swap-output">{quote ? quoteOutput : "—"}</div>
            <button type="button" className="swap-token-select" onClick={() => { setActivePicker(activePicker === "to" ? "" : "to"); setSearchError(""); }}><span>{toToken.symbol}</span><span className="swap-token-caret">⌄</span></button>
          </div>
          <div className="swap-field-foot"><span>{toToken.name}</span><span>{toToken.priceUsd ? "$" + Number(toToken.priceUsd).toPrecision(5) : "Price unavailable"}</span></div>
        </div>

        {activePicker && <div className="swap-picker" aria-label={activePicker === "from" ? "Select payment token" : "Select receive token"}>
          <div className="swap-picker-head"><strong>Select a Base token</strong><button type="button" onClick={() => setActivePicker("")} aria-label="Close token search">×</button></div>
          <input className="swap-search-input" value={pickerQuery} onChange={event => activePicker === "from" ? setFromQuery(event.target.value) : setToQuery(event.target.value)} placeholder="Search name, ticker or 0x address" autoComplete="off" />
          <div className="swap-picker-hint">Search indexed Base pools or import a token contract.</div>
          {pickerBusy && <div className="swap-search-state">Searching Base tokens…</div>}
          {pickerResults.map(token => <button type="button" className="swap-result" key={token.address} onClick={() => void selectToken(activePicker, token)}>
            <span className="swap-result-icon">{token.image ? <img src={token.image} alt="" /> : token.symbol.slice(0, 1)}</span>
            <span className="swap-result-main"><strong>{token.symbol}</strong><small>{token.name} · {short(token.address)}</small></span>
            <span className="swap-result-meta"><strong>{money(token.liquidityUsd)}</strong><small>liquidity</small></span>
          </button>)}
          {searchError && <p className="swap-search-state swap-search-error">{searchError}</p>}
          {isAddress(pickerQuery.trim()) && <button type="button" className="swap-import-button" onClick={() => void importToken(activePicker)} disabled={pickerBusy}>Import token from contract</button>}
          {!pickerQuery && <div className="swap-search-state">Try ETH, USDC, DEGEN, BRETT or paste a token address.</div>}
        </div>}

        {quote?.provider !== "0x" && <div className="swap-controls">
          <label htmlFor="swap-slippage">Slippage tolerance</label>
          <select id="swap-slippage" value={slippage} onChange={event => setSlippage(event.target.value)}>
            <option value="0.1">0.1%</option><option value="0.5">0.5%</option><option value="1">1.0%</option><option value="2">2.0%</option><option value="3">3.0%</option><option value="5">5.0%</option>
          </select>
        </div>}

        {quote && <div className="swap-quote-details">
          <div><span>Estimated receive</span><strong>{quoteOutput} {toToken.symbol}</strong></div>
          {quote.provider === "0x" && quote.minBuyAmount && <div><span>Minimum received</span><strong>{amountText(quote.minBuyAmount, toToken.decimals)} {toToken.symbol}</strong></div>}
          <div><span>Route</span><strong>{routeLabel}</strong></div>
          {quote.provider !== "0x" && <div><span>Slippage</span><strong>{slippage}%</strong></div>}
          <div><span>Network</span><strong>Base</strong></div>
          {lowLiquidity && <p className="swap-warning">One selected token has less than $5,000 indexed liquidity. Price impact and execution risk may be high.</p>}
        </div>}

        {!connected ? <button className="swap-main-button" onClick={() => login()} disabled={!privyReady || !walletsReady}>{!privyReady || !walletsReady ? "Loading wallet options…" : "Connect wallet"}</button> :
          quote ? <button className="swap-main-button" onClick={() => void executeSwap()} disabled={tradeLoading}>{tradeLoading ? "Waiting for wallet…" : "Review & swap"}</button> :
          <button className="swap-main-button" onClick={() => void getQuote()} disabled={quoteLoading || !amount}>{quoteLoading ? "Finding best route…" : "Get swap quote"}</button>}
        <p className="swap-wallet-caption">{connected ? short(account) + " · Base wallet" : "MetaMask · Coinbase Wallet · Rainbow · Other wallets"}</p>
        {notice && <p className={"swap-notice " + (noticeKind === "error" ? "is-error" : noticeKind === "success" ? "is-success" : "")} role="status">{notice}</p>}
        {txHash && <a className="swap-tx-link" href={"https://basescan.org/tx/" + txHash} target="_blank" rel="noreferrer">View confirmed transaction on BaseScan</a>}
      </div>

      <aside className="swap-side">
        <div className="swap-side-card"><span className="swap-overline">ROUTE DISCOVERY</span><div className="swap-status-line"><i /> Live quote when available</div><p>Quotes use 0x multi-DEX routing when configured, with Uniswap AMM routing as a fallback. A token is tradable only when a valid route and sufficient liquidity are available.</p></div>
        <div className="swap-side-card"><span className="swap-overline">SUPPORTED ASSETS</span>
          <div className="swap-asset-row"><span className="swap-asset-icon clanker-icon">B</span><div><strong>Base ERC-20 tokens</strong><small>Search by name, symbol or address</small></div></div>
          <div className="swap-asset-row"><span className="swap-asset-icon eth-icon">⌕</span><div><strong>Custom token import</strong><small>Read metadata directly from Base</small></div></div>
        </div>
        <div className="swap-side-card swap-safety"><span className="swap-overline">TRADE SAFELY</span><ul><li>Verify contract addresses before selecting tokens.</li><li>Check indexed liquidity and the quote before signing.</li><li>Token search is not an audit or safety certification.</li><li>Approval and swap transactions are confirmed in your wallet.</li></ul></div>
      </aside>
    </section>

    <section className="swap-info-grid">
      <article><h3>Find any indexed Base token</h3><p>Search names and tickers, or import an ERC-20 by its contract address.</p></article>
      <article><h3>Compare the live route</h3><p>Uniswap checks available liquidity and returns a quote when a route can be executed.</p></article>
      <article><h3>Sign from your wallet</h3><p>Token approval and swap execution remain under your wallet&apos;s control.</p></article>
    </section>
    <footer className="swap-footer"><span>CLANKOHM · BASE</span><Link href="/clankohm.html">Back to ClankOHM</Link></footer>
  </div></main>;
}
