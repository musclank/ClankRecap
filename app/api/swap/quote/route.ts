import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isAddress, parseUnits } from "viem";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type Env = { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter; UNISWAP_API_KEY?: string; ZERO_EX_API_KEY?: string };

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers });
}

export async function POST(request: Request) {
  try {
    const env = getCloudflareContext().env as unknown as Env;
    // Cloudflare secrets are exposed as Worker bindings; OpenNext/Node compatibility may also expose them on process.env.
    const zeroExApiKey = env.ZERO_EX_API_KEY || process.env.ZERO_EX_API_KEY;
    const uniswapApiKey = env.UNISWAP_API_KEY || process.env.UNISWAP_API_KEY;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!env.CLANKRECAP_ONCHAIN_LIMITER || !clientIp) return fail("Quote protection is not configured.", 503);
    const limited = await env.CLANKRECAP_ONCHAIN_LIMITER.limit({ key: `swap-quote:${clientIp}` });
    if (!limited.success) return fail("Too many quote requests. Please wait a moment.", 429);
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
    if (baseUnits <= BigInt(0)) return fail("The amount is too small for this token.", 400);

    const native = "0x0000000000000000000000000000000000000000";
    const zeroExNative = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";
    if (zeroExApiKey) {
      const params = new URLSearchParams({
        chainId: "8453",
        sellToken: tokenIn.toLowerCase() === native ? zeroExNative : tokenIn,
        buyToken: tokenOut.toLowerCase() === native ? zeroExNative : tokenOut,
        sellAmount: baseUnits.toString(),
        taker: swapper
      });
      const zeroEx = await fetch("https://api.0x.org/swap/allowance-holder/quote?" + params.toString(), {
        headers: { "0x-api-key": zeroExApiKey, "0x-version": "v2", Accept: "application/json" },
        signal: AbortSignal.timeout(12_000)
      });
      if (zeroEx.ok) {
        const result = await zeroEx.json() as Record<string, unknown>;
        const transaction = result.transaction as Record<string, unknown> | undefined;
        if (result.liquidityAvailable === true && transaction && typeof transaction.to === "string" && typeof transaction.data === "string" && transaction.data.startsWith("0x") && typeof result.buyAmount === "string") {
          const issues = result.issues as Record<string, unknown> | undefined;
          const allowance = issues?.allowance as Record<string, unknown> | undefined;
          const quote = {
            provider: "0x",
            input: { token: tokenIn, amount: baseUnits.toString() },
            output: { token: tokenOut, amount: result.buyAmount },
            swapper,
            transaction: {
              to: transaction.to,
              data: transaction.data,
              value: typeof transaction.value === "string" ? transaction.value : "0",
              chainId: 8453,
              gasLimit: typeof transaction.gas === "string" ? transaction.gas : undefined,
              gasPrice: typeof transaction.gasPrice === "string" ? transaction.gasPrice : undefined,
              maxFeePerGas: typeof transaction.maxFeePerGas === "string" ? transaction.maxFeePerGas : undefined,
              maxPriorityFeePerGas: typeof transaction.maxPriorityFeePerGas === "string" ? transaction.maxPriorityFeePerGas : undefined
            },
            allowance: allowance ? { spender: allowance.spender ?? result.allowanceTarget, actual: allowance.actual } : null,
            priceImpact: result.estimatedPriceImpact ?? null,
            minBuyAmount: result.minBuyAmount ?? null,
            route: result.route ?? null
          };
          return NextResponse.json({ chainId: 8453, provider: "0x", quote }, { headers });
        }
      }
    }

    if (!uniswapApiKey) return fail(zeroExApiKey ? "0x could not find an executable route for this pair. Try another token pair or configure UNISWAP_API_KEY as a fallback." : "No swap aggregator is configured. Add ZERO_EX_API_KEY or UNISWAP_API_KEY to Cloudflare Worker secrets.", 503);
    const upstream = await fetch("https://trade-api.gateway.uniswap.org/v1/quote", {
      method: "POST",
      headers: {
        "x-api-key": uniswapApiKey,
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
    return NextResponse.json({ chainId: 8453, provider: "Uniswap", ...result, quote: { ...(result.quote as Record<string, unknown>), provider: "Uniswap" } }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Quote request timed out. Try again.", 504);
    if (error instanceof Error && error.message.includes("parseUnits")) return fail("The amount has more decimal places than the token supports.", 400);
    return fail("Could not calculate a swap quote.", 502);
  }
}
