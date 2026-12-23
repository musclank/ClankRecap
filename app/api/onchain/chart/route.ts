import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const token = params.get("token") ?? "";
    const pool = params.get("pool") ?? "";
    const resolution = params.get("resolution") ?? "60";
    const countback = Number(params.get("countback") ?? "168");
    const to = Number(params.get("to") ?? Math.floor(Date.now() / 1000));
    if (!/^0x[a-fA-F0-9]{40}$/.test(token)) return fail("Invalid token address.", 400);
    if (!/^0x(?:[a-fA-F0-9]{40}|[a-fA-F0-9]{64})$/.test(pool)) return fail("A valid Clanker pool address is required for chart data.", 400);
    if (!["1", "5", "15", "60", "240", "1D"].includes(resolution)) return fail("Unsupported chart resolution.", 400);
    if (!Number.isInteger(countback) || countback < 1 || countback > 1000) return fail("Invalid candle count.", 400);
    if (!Number.isInteger(to) || to < 1) return fail("Invalid chart timestamp.", 400);

    const env = getCloudflareContext().env as unknown as { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter };
    const limiter = env.CLANKRECAP_ONCHAIN_LIMITER;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!limiter || !clientIp) return fail("Onchain data protection is not configured yet.", 503);
    const limited = await limiter.limit({ key: `onchain-chart:${clientIp}` });
    if (!limited.success) return fail("Too many chart requests. Please wait a minute.", 429);

    const upstream = new URL("https://www.clanker.world/api/tokens/ohlcv");
    upstream.searchParams.set("network", "base");
    upstream.searchParams.set("pool", pool);
    upstream.searchParams.set("token", token);
    upstream.searchParams.set("resolution", resolution);
    upstream.searchParams.set("countback", String(countback));
    upstream.searchParams.set("to", String(to));

    const response = await fetch(upstream, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000)
    });
    if (!response.ok) return fail(response.status === 404 ? "No chart data is available for this token pool." : "Chart data is temporarily unavailable.", response.status === 404 ? 404 : 502);
    const payload = await response.json() as { bars?: unknown; noMore?: unknown };
    if (!Array.isArray(payload.bars)) return fail("Clanker returned an unexpected chart response.", 502);
    const bars = payload.bars.slice(-1000).flatMap(value => {
      if (!value || typeof value !== "object") return [];
      const bar = value as Record<string, unknown>;
      const time = Number(bar.time);
      const open = Number(bar.open);
      const high = Number(bar.high);
      const low = Number(bar.low);
      const close = Number(bar.close);
      const volume = Number(bar.volume);
      if (![time, open, high, low, close].every(Number.isFinite)) return [];
      return [{ time, open, high, low, close, volume: Number.isFinite(volume) ? volume : null }];
    });
    return NextResponse.json({ bars, noMore: payload.noMore === true }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Chart request timed out. Please try again.", 504);
    return fail("Could not retrieve chart data.", 502);
  }
}
