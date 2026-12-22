import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

function allowedUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase().replace(/\\.$/, "");
    if (!host.includes(".") || host.length > 253 || host === "localhost"
      || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")
      || /^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(host) || host.includes(":")
      || !/^[a-z0-9.-]+$/.test(host) || host.split(".").some(label => !label || label.length > 63 || label.startsWith("-") || label.endsWith("-"))) return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

function decodeEntities(value: string) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([\\da-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)));
}

function cleanHtml(html: string) {
  const preferred = html.match(/<(?:article|main)\\b[^>]*>([\\s\\S]*?)<\\/(?:article|main)>/i)?.[1] ?? html;
  return decodeEntities(preferred
    .replace(/<!--[\\s\\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|button)\\b[^>]*>[\\s\\S]*?<\\/\\1>/gi, " ")
    .replace(/<(br|\\/p|\\/div|\\/h[1-6]|\\/li|\\/section)[^>]*>/gi, "\\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \\t]+/g, " ")
    .replace(/\\n\\s*/g, "\\n")
    .replace(/\\n{3,}/g, "\\n\\n"))
    .split("\\n").map(line => line.trim()).filter(Boolean).join("\\n")
    .slice(0, 20_000);
}

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return fail("Cross-origin requests are not allowed.", 403);
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) return fail("Send the article URL as JSON.", 415);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 4_000) return fail("The URL request is too large.", 413);
    const body = await request.json() as { url?: unknown };
    if (!body || typeof body.url !== "string" || body.url.length > 2_000) return fail("Enter a valid article URL.", 400);
    let target = allowedUrl(body.url.trim());
    if (!target) return fail("Use a public HTTP or HTTPS article URL without a custom port.", 400);

    const env = getCloudflareContext().env as unknown as { CLANKRECAP_AI_LIMITER?: RateLimiter };
    const limiter = env.CLANKRECAP_AI_LIMITER;
    const clientIp = request.headers.get("cf-connecting-ip");
    if (!limiter || !clientIp) return fail("Article import protection is not configured. Please try again later.", 503);
    const limited = await limiter.limit({ key: `extract:${clientIp}` });
    if (!limited.success) return fail("Too many article imports. Please wait a minute.", 429);

    let response: Response | undefined;
    for (let attempt = 0; attempt < 4; attempt++) {
      response = await fetch(target.toString(), {
        redirect: "manual",
        signal: AbortSignal.timeout(10_000),
        headers: { "Accept": "text/html,application/xhtml+xml", "User-Agent": "ClankRecap/1.0 (+https://clankrecap.com)" }
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location || attempt === 3) return fail("This article redirects too many times.", 422);
        const next = allowedUrl(new URL(location, target).toString());
        if (!next) return fail("The article redirects to an unsupported address.", 422);
        target = next;
        continue;
      }
      break;
    }
    if (!response || !response.ok) return fail("This website could not provide the article. It may block automated access.", 422);
    const type = response.headers.get("content-type")?.toLowerCase() || "";
    if (!type.includes("text/html") && !type.includes("application/xhtml+xml")) return fail("This link does not return an HTML article.", 415);
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > 1_500_000) return fail("This article page is too large to import.", 413);
    const html = await response.text();
    if (new TextEncoder().encode(html).byteLength > 1_500_000) return fail("This article page is too large to import.", 413);

    const titleMatch = html.match(/<title\\b[^>]*>([\\s\\S]*?)<\\/title>/i)
      || html.match(/<meta\\s+[^>]*(?:property|name)=["'](?:og:title|twitter:title)["'][^>]*content=["']([^"']+)/i);
    const title = titleMatch ? decodeEntities(titleMatch[1].replace(/<[^>]+>/g, " ").trim()).slice(0, 160) : target.hostname;
    const content = cleanHtml(html);
    if (content.replace(/\\s/g, "").length < 200) return fail("Not enough readable article text was found. Try importing a different page or paste the text manually.", 422);
    return NextResponse.json({ title, content, source: `Web article · ${target.hostname}` }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("The article took too long to respond. Please try again.", 504);
    return fail("Could not read this article right now. Please try again.", 502);
  }
}
