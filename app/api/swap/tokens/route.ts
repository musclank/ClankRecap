import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type DexPair = {
  chainId?: string;
  dexId?: string;
  url?: string;
  pairAddress?: string;
  baseToken?: { address?: string; name?: string; symbol?: string };
  quoteToken?: { address?: string; name?: string; symbol?: string };
  priceUsd?: string;
  priceNative?: string;
  liquidity?: { usd?: number };
  fdv?: number;
  marketCap?: number;
  volume?: { h24?: number };
  priceChange?: { h24?: number };
  info?: { imageUrl?: string };
};

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" };
const addressPattern = /^0x[a-fA-F0-9]{40}$/;

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
    if (query.length < 2) return fail("Enter a token name, ticker, or contract address.", 400);

    const env = getCloudflareContext().env as unknown as { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter };
    const limiter = env.CLANKRECAP_ONCHAIN_LIMITER;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!limiter || !clientIp) return fail("Token search protection is not configured.", 503);
    const limited = await limiter.limit({ key: `swap-token-search:${clientIp}` });
    if (!limited.success) return fail("Too many token searches. Please wait a moment.", 429);

    const endpoint = addressPattern.test(query)
      ? `https://api.dexscreener.com/token-pairs/v1/base/${query}`
      : `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(query)}`;
    const response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8_000)
    });
    if (!response.ok) return fail("Token discovery is temporarily unavailable.", 502);

    const payload = await response.json() as { pairs?: DexPair[] } | DexPair[];
    const pairs = Array.isArray(payload) ? payload : Array.isArray(payload.pairs) ? payload.pairs : [];
    const byAddress = new Map<string, {
      address: string; name: string; symbol: string; image: string;
      priceUsd: string | null; liquidityUsd: number; marketCapUsd: number | null;
      volume24hUsd: number; change24h: number | null; pairAddress: string;
      dex: string; pairUrl: string; quoteSymbol: string;
    }>();

    for (const pair of pairs) {
      if (pair.chainId !== "base" || !pair.baseToken?.address) continue;
      const candidates = [pair.baseToken, pair.quoteToken].filter((item): item is NonNullable<typeof item> => !!item?.address)
        .filter(item => addressPattern.test(query) || item.symbol?.toLowerCase().includes(query.toLowerCase()) || item.name?.toLowerCase().includes(query.toLowerCase()));
      for (const token of candidates) {
        const address = token.address!;
        if (!addressPattern.test(address)) continue;
        const key = address.toLowerCase();
        const liquidity = Number(pair.liquidity?.usd ?? 0);
        const current = byAddress.get(key);
        const item = {
          address,
          name: token.name || "Unknown token",
          symbol: token.symbol || "—",
          image: pair.info?.imageUrl || "",
          priceUsd: token.address.toLowerCase() === pair.baseToken.address.toLowerCase()
            ? (pair.priceUsd || null)
            : (Number(pair.priceUsd) > 0 && Number(pair.priceNative) > 0 ? String(Number(pair.priceUsd) / Number(pair.priceNative)) : null),
          liquidityUsd: Number.isFinite(liquidity) ? liquidity : 0,
          marketCapUsd: Number.isFinite(Number(pair.marketCap ?? pair.fdv)) ? Number(pair.marketCap ?? pair.fdv) : null,
          volume24hUsd: Number(pair.volume?.h24 ?? 0) || 0,
          change24h: Number.isFinite(Number(pair.priceChange?.h24)) ? Number(pair.priceChange?.h24) : null,
          pairAddress: pair.pairAddress || "",
          dex: pair.dexId || "DEX",
          pairUrl: pair.url || "",
          quoteSymbol: token.address.toLowerCase() === pair.baseToken.address.toLowerCase() ? (pair.quoteToken?.symbol || "") : (pair.baseToken?.symbol || "")
        };
        if (!current || item.liquidityUsd > current.liquidityUsd) byAddress.set(key, item);
      }
    }

    const tokens = [...byAddress.values()]
      .sort((a, b) => b.liquidityUsd - a.liquidityUsd)
      .slice(0, 30);

    return NextResponse.json({
      chain: "Base",
      chainId: 8453,
      query,
      source: "DexScreener",
      tokens
    }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Token search timed out. Try again.", 504);
    return fail("Could not search Base tokens right now.", 502);
  }
}
