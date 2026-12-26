import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
const headers = { "Cache-Control": "no-store" };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers });
}

export const dynamic = "force-dynamic";

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function numeric(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function officialWebsite(item: Record<string, unknown>): string {
  const links = record(item.links);
  const socials = record(item.socials);
  const metadata = record(item.metadata);
  const metadataLinks = record(metadata.links);
  const candidates = [item.website_url, item.websiteUrl, item.website, links.website, socials.website, metadata.website_url, metadata.websiteUrl, metadata.website, metadataLinks.website];
  for (const candidate of candidates) {
    if (typeof candidate !== "string" || !candidate.trim()) continue;
    try {
      const parsed = new URL(candidate.trim());
      if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.toString().slice(0, 500);
    } catch {
      // Ignore malformed or non-URL metadata.
    }
  }
  return "";
}

function marketNumber(item: Record<string, unknown>, keys: string[]): number | null {
  const sources = [
    record(item.market), record(item.market_data), record(item.marketData),
    record(item.marketStats), record(item.stats), record(item.metrics),
    record(record(item.market).market), record(record(item.market_data).market)
  ];
  for (const source of sources) {
    for (const key of keys) {
      const value = numeric(source[key]);
      if (value !== null) return value;
    }
  }
  for (const key of keys) {
    const value = numeric(item[key]);
    if (value !== null) return value;
  }
  return null;
}

async function fetchMarket(address: string) {
  try {
    const response = await fetch(`https://www.clanker.world/api/tokens/${address}/market?chainId=8453`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(7_000)
    });
    if (!response.ok) return {};
    const payload = record(await response.json());
    return { ...payload, ...record(payload.market) };
  } catch {
    return {};
  }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
    if (query && query.length < 2) return fail("Enter at least two characters to search.", 400);

    const env = getCloudflareContext().env as unknown as { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter };
    const limiter = env.CLANKRECAP_ONCHAIN_LIMITER;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!limiter || !clientIp) return fail("Onchain data protection is not configured yet.", 503);
    const limited = await limiter.limit({ key: `onchain-tokens:${clientIp}` });
    if (!limited.success) return fail("Too many onchain searches. Please wait a minute.", 429);

    const upstream = new URL("https://www.clanker.world/api/tokens");
    upstream.searchParams.set("chainId", "8453");
    upstream.searchParams.set("limit", "20");
    upstream.searchParams.set("includeMarket", "true");
    upstream.searchParams.set("includeUser", "true");
    if (query) upstream.searchParams.set("q", query);
    else upstream.searchParams.set("sortBy", "trending");

    const response = await fetch(upstream, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(9_000)
    });
    if (!response.ok) return fail(response.status === 503 ? "Clanker data is temporarily unavailable. Please try again." : "Could not retrieve Clanker token data.", 502);

    const payload = await response.json() as { data?: unknown; total?: unknown };
    if (!Array.isArray(payload.data)) return fail("Clanker returned an unexpected response.", 502);

    const baseTokens = payload.data.slice(0, 20).flatMap((value) => {
      if (!value || typeof value !== "object") return [];
      const item = value as Record<string, unknown>;
      const address = typeof item.contract_address === "string" ? item.contract_address : typeof item.address === "string" ? item.address : "";
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return [];
      const text = (...keys: string[]) => {
        for (const key of keys) if (typeof item[key] === "string") return (item[key] as string).slice(0, 300);
        return "";
      };
      return [{
        address,
        name: text("name") || "Unnamed token",
        symbol: text("symbol") || "—",
        image: text("img_url", "image_url", "image"),
        description: text("description"),\n        websiteUrl: officialWebsite(item),
        poolAddress: text("pool_address", "poolAddress", "pair_address"),
        marketCapUsd: marketNumber(item, ["marketCap", "market_cap", "marketCapUsd", "market_cap_usd", "fdv"]),
        volume24hUsd: marketNumber(item, ["volume24h", "volume_24h", "volume24hUsd", "volume_24h_usd", "volume24hUSD"]),
        liquidityUsd: marketNumber(item, ["liquidityUsd", "liquidity", "liquidity_usd", "totalLiquidityUsd"]),
        priceUsd: marketNumber(item, ["priceUsd", "price", "price_usd", "tokenPriceUsd"]),
        change24h: marketNumber(item, ["priceChangePercent24h", "priceChange24h", "price_change_24h", "price_change_24h_percent"]),
        creator: text("token_admin", "deployer"),
        deployedAt: text("deployed_at", "created_at")
      }];
    });

    // The public market endpoint is the source of truth when list records omit market fields.
    const tokens = await Promise.all(baseTokens.map(async token => {
      if (token.marketCapUsd !== null && token.volume24hUsd !== null && token.liquidityUsd !== null && token.priceUsd !== null) return token;
      const market = await fetchMarket(token.address);
      return {
        ...token,
        marketCapUsd: token.marketCapUsd ?? marketNumber(market, ["marketCap", "market_cap", "marketCapUsd", "market_cap_usd"]),
        volume24hUsd: token.volume24hUsd ?? marketNumber(market, ["volume24h", "volume_24h", "volume24hUsd", "volume_24h_usd"]),
        liquidityUsd: token.liquidityUsd ?? marketNumber(market, ["liquidityUsd", "liquidity", "liquidity_usd"]),
        priceUsd: token.priceUsd ?? marketNumber(market, ["priceUsd", "price", "price_usd"]),
        change24h: token.change24h ?? marketNumber(market, ["priceChangePercent24h", "priceChange24h", "price_change_24h"])
      };
    }));

    return NextResponse.json({
      chain: "Base",
      chainId: 8453,
      mode: query ? "search" : "trending",
      total: typeof payload.total === "number" ? payload.total : tokens.length,
      tokens
    }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Clanker took too long to respond. Please try again.", 504);
    return fail("Could not connect to Clanker right now.", 502);
  }
}
