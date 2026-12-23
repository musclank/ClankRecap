import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
const headers = { "Cache-Control": "no-store" };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers });
}

export const dynamic = "force-dynamic";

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
    if (query) {
      upstream.searchParams.set("q", query);
    } else {
      upstream.searchParams.set("sortBy", "trending");
    }

    const response = await fetch(upstream, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(9_000),
      cf: { cacheTtl: 15, cacheEverything: true } as RequestInitCfProperties
    } as RequestInit);
    if (!response.ok) {
      return fail(response.status === 503 ? "Clanker data is temporarily unavailable. Please try again." : "Could not retrieve Clanker token data.", 502);
    }

    const payload = await response.json() as { data?: unknown; total?: unknown; cursor?: unknown };
    if (!Array.isArray(payload.data)) return fail("Clanker returned an unexpected response.", 502);

    const tokens = payload.data.slice(0, 20).flatMap((value) => {
      if (!value || typeof value !== "object") return [];
      const item = value as Record<string, unknown>;
      const address = typeof item.contract_address === "string" ? item.contract_address : "";
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return [];
      const text = (key: string) => typeof item[key] === "string" ? (item[key] as string).slice(0, 300) : "";
      const numeric = (...keys: string[]) => {
        for (const key of keys) {
          const candidate = item[key];
          if (typeof candidate === "number" && Number.isFinite(candidate)) return candidate;
          if (typeof candidate === "string" && candidate.trim() && Number.isFinite(Number(candidate))) return Number(candidate);
        }
        return null;
      };
      const market = item.market && typeof item.market === "object" ? item.market as Record<string, unknown> : {};
      const marketData = item.market_data && typeof item.market_data === "object" ? item.market_data as Record<string, unknown> : {};
      const marketValue = (...keys: string[]) => {
        for (const key of keys) {
          const candidate = market[key] ?? marketData[key] ?? item[key];
          if (typeof candidate === "number" && Number.isFinite(candidate)) return candidate;
          if (typeof candidate === "string" && candidate.trim() && Number.isFinite(Number(candidate))) return Number(candidate);
        }
        return null;
      };
      return [{
        address,
        name: text("name") || "Unnamed token",
        symbol: text("symbol") || "—",
        image: text("img_url") || text("image_url") || text("image"),
        description: text("description"),
        poolAddress: text("pool_address") || text("pair_address"),
        marketCapUsd: marketValue("marketCap", "market_cap_usd", "marketCapUsd"),
        volume24hUsd: marketValue("volume24h", "volume_24h_usd", "volume24hUsd"),
        liquidityUsd: marketValue("liquidityUsd", "liquidity_usd"),
        priceUsd: marketValue("priceUsd", "price_usd"),
        change24h: marketValue("priceChangePercent24h", "price_change_24h", "priceChange24h"),
        creator: text("token_admin") || text("deployer"),
        deployedAt: text("deployed_at") || text("created_at")
      }];
    });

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
