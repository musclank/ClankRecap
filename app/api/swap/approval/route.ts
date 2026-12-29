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
    if (!(await env.CLANKRECAP_ONCHAIN_LIMITER.limit({ key: `swap-approval:${ip}` })).success) return fail("Too many approval requests. Please wait.", 429);
    if (!env.UNISWAP_API_KEY) return fail("Swap execution is not enabled. Add UNISWAP_API_KEY to Cloudflare Worker secrets.", 503);

    const body = await request.json() as Record<string, unknown>;
    const walletAddress = typeof body.walletAddress === "string" ? body.walletAddress : "";
    const quote = body.quote;
    if (!isAddress(walletAddress) || !quote || typeof quote !== "object") return fail("A valid wallet and quote are required.", 400);
    const q = quote as Record<string, unknown>;
    const input = q.input as Record<string, unknown> | undefined;
    const output = q.output as Record<string, unknown> | undefined;
    if (typeof input?.token !== "string" || typeof input.amount !== "string" || typeof output?.token !== "string") return fail("The quote is incomplete. Request a fresh quote.", 400);
    if (input.token.toLowerCase() === "0x0000000000000000000000000000000000000000") {
      return NextResponse.json({ approval: null, cancel: null }, { headers: { "Cache-Control": "no-store" } });
    }

    const upstream = await fetch("https://trade-api.gateway.uniswap.org/v1/check_approval", {
      method: "POST",
      headers: {
        "x-api-key": env.UNISWAP_API_KEY,
        "x-universal-router-version": "2.1.2",
        "x-permit2-disabled": "true",
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        walletAddress,
        token: input.token,
        amount: input.amount,
        chainId: 8453,
        tokenOut: output.token,
        tokenOutChainId: 8453
      }),
      signal: AbortSignal.timeout(12_000)
    });
    const result = await upstream.json() as Record<string, unknown>;
    if (!upstream.ok) return fail("Could not verify token approval. Request a new quote and try again.", upstream.status === 429 ? 429 : 422);
    return NextResponse.json({ approval: result.approval ?? null, cancel: result.cancel ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Approval check timed out.", 504);
    return fail("Could not check token approval.", 502);
  }
}
