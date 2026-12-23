import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type RpcResult = { result?: string; error?: { message?: string } };
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const address = (url.searchParams.get("address") ?? "").trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return fail("Enter a valid EVM wallet or contract address.", 400);

    const env = getCloudflareContext().env as unknown as {
      CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter;
      BASE_RPC_URL?: string;
    };
    const limiter = env.CLANKRECAP_ONCHAIN_LIMITER;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!limiter || !clientIp) return fail("Onchain data protection is not configured yet.", 503);
    const limited = await limiter.limit({ key: `onchain-base:${clientIp}` });
    if (!limited.success) return fail("Too many Base lookups. Please wait a minute.", 429);

    // Fall back across public Base RPC providers when the primary endpoint is throttled.
    const rpcUrls = [
      env.BASE_RPC_URL,
      "https://mainnet.base.org",
      "https://base-rpc.publicnode.com",
      "https://base.drpc.org"
    ].filter((value, index, all): value is string => Boolean(value) && all.indexOf(value) === index);

    let balanceHex = "";
    let transactionCountHex = "";
    let code = "";
    let lastRpcError: unknown = null;

    for (const rpcUrl of rpcUrls) {
      try {
        const call = async (method: string, params: unknown[] = [address, "latest"]) => {
          const response = await fetch(rpcUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
            signal: AbortSignal.timeout(7_000)
          });
          if (!response.ok) throw new Error(`Base RPC HTTP ${response.status}`);
          const payload = await response.json() as RpcResult;
          if (payload.error || typeof payload.result !== "string") {
            throw new Error(payload.error?.message || "Base RPC returned an invalid response");
          }
          return payload.result;
        };

        const [chainIdHex, balance, nonce, bytecode] = await Promise.all([
          call("eth_chainId", []),
          call("eth_getBalance"),
          call("eth_getTransactionCount"),
          call("eth_getCode")
        ]);
        if (BigInt(chainIdHex) !== BigInt(8453)) {
          throw new Error("RPC endpoint is not connected to Base mainnet");
        }
        balanceHex = balance;
        transactionCountHex = nonce;
        code = bytecode;
        lastRpcError = null;
        break;
      } catch (error) {
        lastRpcError = error;
      }
    }

    if (lastRpcError || !balanceHex || !transactionCountHex || !code) {
      throw lastRpcError instanceof Error ? lastRpcError : new Error("All Base RPC endpoints failed");
    }

    if (!/^0x[0-9a-fA-F]+$/.test(balanceHex) || !/^0x[0-9a-fA-F]+$/.test(transactionCountHex)) {
      throw new Error("Base RPC returned malformed account data");
    }
    const balanceWei = BigInt(balanceHex);
    const wholeEth = balanceWei / BigInt("1000000000000000000");
    const fractionalWei = (balanceWei % BigInt("1000000000000000000")).toString().padStart(18, "0");
    const balanceEth = (wholeEth.toString() + "." + fractionalWei).replace(/\.?0+$/, "");
    const transactionCount = Number(BigInt(transactionCountHex));
    return NextResponse.json({
      chain: "Base",
      chainId: 8453,
      network: "Base Mainnet",
      address,
      balanceWei: balanceWei.toString(),
      balanceEth,
      transactionCount,
      isContract: code !== "0x" && code !== "0x0",
      bytecodeBytes: code.length >= 2 ? Math.max(0, (code.length - 2) / 2) : 0,
      explorerUrl: `https://basescan.org/address/${address}`
    }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("Base RPC timed out. Please try again.", 504);
    return fail("Could not read this address from Base. Try again later.", 502);
  }
}
