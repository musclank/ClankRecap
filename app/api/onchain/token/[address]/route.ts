import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type RouteContext = { params: Promise<{ address: string }> };
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

export const dynamic = "force-dynamic";

async function readJson(url: URL) {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(7_000)
    });
    if (!response.ok) return { ok: false, status: response.status, data: null };
    const data = await response.json() as unknown;
    return { ok: true, status: response.status, data };
  } catch {
    // Each provider is independent: a timeout or malformed response must not
    // take down the other token intelligence sections.
    return { ok: false, status: 0, data: null };
  }
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { address: rawAddress } = await context.params;
    const address = rawAddress.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return fail("Enter a valid token contract address.", 400);

    const env = getCloudflareContext().env as unknown as { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter };
    const limiter = env.CLANKRECAP_ONCHAIN_LIMITER;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!limiter || !clientIp) return fail("Onchain data protection is not configured yet.", 503);
    const limited = await limiter.limit({ key: `onchain-token-detail:${clientIp}` });
    if (!limited.success) return fail("Too many token detail requests. Please wait a minute.", 429);

    const base = "https://www.clanker.world/api/tokens/" + address;
    const [market, trades, holders] = await Promise.all([
      readJson(new URL(base + "/market?chainId=8453")),
      readJson(new URL(base + "/trades")),
      readJson(new URL(base + "/holders"))
    ]);

    return NextResponse.json({
      chain: "Base",
      chainId: 8453,
      address,
      market: market.ok ? market.data : null,
      trades: trades.ok ? trades.data : null,
      holders: holders.ok ? holders.data : null,
      availability: {
        market: market.ok,
        trades: trades.ok,
        holders: holders.ok
      }
    }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Clanker token data timed out. Please try again.", 504);
    return fail("Could not retrieve this token's Clanker data.", 502);
  }
}
