import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type AnyRecord = Record<string, unknown>;
const headers = { "Cache-Control": "no-store" };

function record(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as AnyRecord : {};
}

function officialWebsite(item: AnyRecord): string {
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

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers });
}

function text(item: AnyRecord, ...keys: string[]): string {
  for (const key of keys) {
    const value = item[key];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, 500);
  }
  return "";
}

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const address = (url.searchParams.get("address") ?? "").trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return fail("Enter a valid EVM wallet or contract address.", 400);
    }

    const env = getCloudflareContext().env as unknown as { CLANKRECAP_ONCHAIN_LIMITER?: RateLimiter };
    const limiter = env.CLANKRECAP_ONCHAIN_LIMITER;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!limiter || !clientIp) return fail("Onchain data protection is not configured yet.", 503);
    const limited = await limiter.limit({ key: `onchain-deployed:${clientIp}` });
    if (!limited.success) return fail("Too many address lookups. Please wait a minute.", 429);

    const upstream = new URL("https://www.clanker.world/api/tokens/fetch-deployed-by-address");
    upstream.searchParams.set("address", address);
    upstream.searchParams.set("chainId", "8453");

    const response = await fetch(upstream, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12_000)
    });
    if (!response.ok) {
      return fail(response.status === 503
        ? "Clanker deployment data is temporarily unavailable. Please try again."
        : "Could not retrieve this wallet's Clanker deployment data.", 502);
    }

    const payload = await response.json() as unknown;
    const root = record(payload);
    const candidates = Array.isArray(payload) ? payload
      : Array.isArray(root.data) ? root.data
      : Array.isArray(root.tokens) ? root.tokens
      : Array.isArray(root.deployedTokens) ? root.deployedTokens
      : Array.isArray(root.results) ? root.results
      : null;

    if (!candidates) return fail("Clanker returned an unexpected deployment response.", 502);

    const tokens = candidates.flatMap((value) => {
      const item = record(value);
      const address = text(item, "contract_address", "contractAddress", "address", "token_address");
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) return [];
      const admin = text(item, "token_admin", "tokenAdmin", "admin");
      const deployer = text(item, "deployer", "deployer_address", "deployerAddress", "sender", "deployed_by");
      const isAdmin = admin.toLowerCase() === address.toLowerCase();
      const isDeployer = deployer.toLowerCase() === address.toLowerCase();
      const relationship = isAdmin && isDeployer ? "Deployer & Admin" : isAdmin ? "Admin" : isDeployer ? "Deployer" : "Indexed association";
      return [{
        address,
        name: text(item, "name", "token_name") || "Unnamed token",
        symbol: text(item, "symbol", "ticker") || "—",
        image: text(item, "img_url", "image_url", "image"),\n        websiteUrl: officialWebsite(item),
        deployedAt: text(item, "deployed_at", "deployedAt", "created_at", "createdAt"),
        creator: admin || deployer,
        admin,
        deployer,
        relationship,
        source: text(item, "source", "version")
      }];
    });

    return NextResponse.json({
      chain: "Base",
      chainId: 8453,
      address,
      total: tokens.length,
      tokens
    }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return fail("Clanker took too long to respond. Please try again.", 504);
    }
    return fail("Could not connect to Clanker right now.", 502);
  }
}
