import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isAddress, parseUnits } from "viem";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type Env = { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter; UNISWAP_API_KEY?: string };

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers });
}

export async function POST(request: Request) {
  try {
    const env = getCloudflareContext().env as unknown as Env;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!env.CLANKRECAP_ONCHAIN_LIMITER || !clientIp) return fail("Quote protection is not configured.", 503);
    const limited = await env.CLANKRECAP_ONCHAIN_LIMITER.limit({ key: `swap-quote:${clientIp}` });
    if (!limited.success) return fail("Too many quote requests. Please wait a moment.", 429);
    if (!env.UNISWAP_API_KEY) return fail("Swap quotes are not enabled yet. The site owner must add the Uniswap Trading API key to Cloudflare as UNISWAP_API_KEY.", 503);

    const body = await request.json() as Record<string, unknown>;
    const tokenIn = typeof body.tokenIn === "string" ? body.tokenIn : "";
    const tokenOut = typeof body.tokenOut === "string" ? body.tokenOut : "";
    const swapper = typeof body.swapper === "string" ? body.swapper : "";
    const amount = typeof body.amount === "string" ? body.amount : "";
    const decimalsIn = Number(body.decimalsIn);
    const slippage = Number(body.slippageTolerance ?? 0.5);

    if (!isAddress(tokenIn) || !isAddress(tokenOut) || tokenIn.toLowerCase() === tokenOut.toLowerCase()) return fail("Choose two different valid Base token addresses.", 400);
    if (!isAddress(swapper)) return fail("Connect a valid wallet before requesting a quote.", 400);
    if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) return fail("Enter a valid swap amount.", 400);
    if (!Number.isInteger(decimalsIn) || decimalsIn < 0 || decimalsIn > 36) return fail("The input token decimals are invalid.", 400);
    if (!Number.isFinite(slippage) || slippage < 0.1 || slippage > 5) return fail("Slippage must be between 0.1% and 5%.", 400);

    const baseUnits = parseUnits(amount, decimalsIn);
    if (baseUnits <= 0n) return fail("The amount is too small for this token.", 400);

    const upstream = await fetch("https://trade-api.gateway.uniswap.org/v1/quote", {
      method: "POST",
      headers: {
        "x-api-key": env.UNISWAP_API_KEY,
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-universal-router-version": "2.1.2",
        "x-permit2-disabled": "true"
      },
      body: JSON.stringify({
        tokenIn,
        tokenOut,
        tokenInChainId: 8453,
        tokenOutChainId: 8453,
        type: "EXACT_INPUT",
        amount: baseUnits.toString(),
        swapper,
        slippageTolerance: slippage,
        routingPreference: "BEST_PRICE",
        protocols: ["V2", "V3", "V4"]
      }),
      signal: AbortSignal.timeout(12_000)
    });

    const result = await upstream.json() as Record<string, unknown>;
    if (!upstream.ok) {
      const message = typeof result.detail === "string" ? result.detail : typeof result.errorCode === "string" ? result.errorCode : "No executable route was found for this token pair and amount.";
      return fail(message.slice(0, 240), upstream.status === 429 ? 429 : 422);
    }
    return NextResponse.json({ chainId: 8453, provider: "Uniswap Trading API", ...result }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Quote request timed out. Try again.", 504);
    if (error instanceof Error && error.message.includes("parseUnits")) return fail("The amount has more decimal places than the token supports.", 400);
    return fail("Could not calculate a swap quote.", 502);
  }
}
