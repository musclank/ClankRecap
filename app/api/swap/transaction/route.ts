import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isAddress } from "viem";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type Env = { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter; UNISWAP_API_KEY?: string };
export const dynamic = "force-dynamic";

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const env = getCloudflareContext().env as unknown as Env;
    const ip = request.headers.get("cf-connecting-ip");
    if (!env.CLANKRECAP_ONCHAIN_LIMITER || !ip) return fail("Swap protection is not configured.", 503);
    if (!(await env.CLANKRECAP_ONCHAIN_LIMITER.limit({ key: `swap-transaction:${ip}` })).success) return fail("Too many transaction requests. Please wait.", 429);
    if (!env.UNISWAP_API_KEY) return fail("Swap execution is not enabled. Add UNISWAP_API_KEY to Cloudflare Worker secrets.", 503);

    const body = await request.json() as Record<string, unknown>;
    const quote = body.quote;
    if (!quote || typeof quote !== "object") return fail("A fresh quote is required.", 400);
    const q = quote as Record<string, unknown>;
    const input = q.input as Record<string, unknown> | undefined;
    const output = q.output as Record<string, unknown> | undefined;
    const swapper = typeof q.swapper === "string" ? q.swapper : "";
    if (!isAddress(swapper) || !isAddress(String(input?.token ?? "")) || !isAddress(String(output?.token ?? ""))) return fail("The quote is invalid. Request a fresh quote.", 400);

    const upstream = await fetch("https://trade-api.gateway.uniswap.org/v1/swap", {
      method: "POST",
      headers: {
        "x-api-key": env.UNISWAP_API_KEY,
        "x-universal-router-version": "2.1.2",
        "x-permit2-disabled": "true",
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({ quote, simulateTransaction: true, safetyMode: "SAFE" }),
      signal: AbortSignal.timeout(12_000)
    });
    const result = await upstream.json() as Record<string, unknown>;
    if (!upstream.ok) return fail("Could not build the swap transaction. Request a fresh quote.", upstream.status === 429 ? 429 : 422);
    const swap = result.swap as Record<string, unknown> | undefined;
    if (!swap || typeof swap.to !== "string" || typeof swap.data !== "string" || !swap.data.startsWith("0x") || typeof swap.value !== "string" || Number(swap.chainId) !== 8453) return fail("The swap provider returned an invalid transaction.", 502);
    return NextResponse.json({ swap }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Transaction preparation timed out.", 504);
    return fail("Could not prepare the swap transaction.", 502);
  }
}
