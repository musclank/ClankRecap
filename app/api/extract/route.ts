import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";

type RateLimiter = { limit(input: { key: string }): Promise<{ success: boolean }> };
type ArticleData = { title?: string; body?: string };
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

function allowedUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!host.includes(".") || host.length > 253 || host === "localhost"
      || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")
      || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(":")
      || !/^[a-z0-9.-]+$/.test(host)
      || host.split(".").some(label => !label || label.length > 63 || label.startsWith("-") || label.endsWith("-"))) return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

type DnsAnswer = { type?: number; data?: string };
type DnsResponse = { Status?: number; Answer?: DnsAnswer[] };

function isPublicIPv4(value: string) {
  const parts = value.split(".").map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 0 || b === 168)) return false;
  if (a === 192 && b === 0 && c === 2) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  if (a === 192 && b === 88 && c === 99) return false;
  if (a === 255) return false;
  return true;
}

function isPublicIPv6(value: string) {
  const address = value.toLowerCase().split("%")[0];
  if (!address.includes(":")) return false;
  if (address.startsWith("::ffff:")) {
    const mapped = address.slice(7);
    return mapped.includes(".") && isPublicIPv4(mapped);
  }
  // Publicly routable IPv6 unicast currently uses the 2000::/3 global range.
  if (!/^[23]/.test(address)) return false;
  if (/^2001:(?:0?db8|0{1,4}:(?:0{0,3}(?:0|2|10)|[0-9a-f]{1,4}):)|^2002:|^3fff:/i.test(address)) return false;
  return true;
}

async function hasOnlyPublicDnsAnswers(host: string) {
  const lookup = async (type: "A" | "AAAA") => {
    const url = new URL("https://cloudflare-dns.com/dns-query");
    url.searchParams.set("name", host);
    url.searchParams.set("type", type);
    const response = await fetch(url, {
      headers: { Accept: "application/dns-json" },
      signal: AbortSignal.timeout(4_000)
    });
    if (!response.ok) throw new Error("DNS lookup failed");
    return await response.json() as DnsResponse;
  };

  const [ipv4, ipv6] = await Promise.all([lookup("A"), lookup("AAAA")]);
  if (ipv4.Status !== 0 && ipv4.Status !== 3) return false;
  if (ipv6.Status !== 0 && ipv6.Status !== 3) return false;

  const records = [
    ...(ipv4.Answer ?? []).filter(answer => answer.type === 1),
    ...(ipv6.Answer ?? []).filter(answer => answer.type === 28)
  ];
  if (!records.length) return false;

  return records.every(answer => {
    if (!answer.data) return false;
    return answer.type === 1 ? isPublicIPv4(answer.data) : isPublicIPv6(answer.data);
  });
}

function decodeEntities(value: string) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)));
}

function plainText(html: string) {
  return decodeEntities(html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|button|iframe|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/section|\/article)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*/g, "\n")
    .replace(/\n{3,}/g, "\n\n"))
    .split("\n").map(line => line.trim()).filter(Boolean).join("\n")
    .slice(0, 20_000);
}

function metadata(html: string, key: string) {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const name = tag.match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (name !== key.toLowerCase()) continue;
    const value = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1];
    if (value) return decodeEntities(value).trim();
  }
  return "";
}

function fromJsonLd(html: string): ArticleData {
  const scripts = html.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) ?? [];
  const candidates: ArticleData[] = [];
  function visit(value: unknown, depth = 0) {
    if (depth > 8 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    const item = value as Record<string, unknown>;
    const types = Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]];
    const isArticle = types.some(type => typeof type === "string" && /article|blogposting|report|review/i.test(type));
    if (isArticle) {
      const headline = typeof item.headline === "string" ? item.headline
        : typeof item.name === "string" ? item.name : "";
      const body = typeof item.articleBody === "string" ? item.articleBody : "";
      if (headline || body) candidates.push({ title: headline, body });
    }
    for (const nested of Object.values(item)) visit(nested, depth + 1);
  }
  for (const script of scripts) {
    const json = script.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "").trim();
    try { visit(JSON.parse(json)); } catch { /* Ignore malformed structured metadata. */ }
  }
  return candidates.sort((a, b) => (b.body?.length ?? 0) - (a.body?.length ?? 0))[0] ?? {};
}

async function readHtml(response: Response, maxBytes: number) {
  if (!response.body) return null;

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let html = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }

      html += decoder.decode(value, { stream: true });
    }

    html += decoder.decode();
    return html;
  } finally {
    reader.releaseLock();
  }
}

function extractArticle(html: string, fallbackTitle: string) {
  const structured = fromJsonLd(html);
  const title = structured.title
    || metadata(html, "og:title")
    || metadata(html, "twitter:title")
    || html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, " ").trim()
    || fallbackTitle;
  const description = metadata(html, "og:description") || metadata(html, "description");
  const containers = [
    html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1],
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1],
    html
  ].filter((value): value is string => Boolean(value));
  const htmlText = containers.map(plainText).sort((a, b) => b.length - a.length)[0] ?? "";
  const structuredText = (structured.body ?? "").trim().slice(0, 20_000);
  const content = structuredText.length > htmlText.length ? structuredText : htmlText;
  const combined = description && content.length < 500 ? `${description}\n\n${content}` : content;
  return { title: decodeEntities(title).replace(/\s+/g, " ").trim().slice(0, 160), content: combined.slice(0, 20_000) };
}

async function readBoundedRequestBody(request: Request, maxBytes: number) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    return body + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return fail("Cross-origin requests are not allowed.", 403);
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) return fail("Send the article URL as JSON.", 415);
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 4_000) return fail("The URL request is too large.", 413);
    const rawBody = await readBoundedRequestBody(request, 4_000);
    if (rawBody === null) return fail("The URL request is too large.", 413);
    let body: { url?: unknown };
    try {
      body = JSON.parse(rawBody) as { url?: unknown };
    } catch {
      return fail("The request body must contain valid JSON.", 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.url !== "string" || body.url.length > 2_000) return fail("Enter a valid article URL.", 400);
    let target = allowedUrl(body.url.trim());
    if (!target) return fail("Use a public HTTP or HTTPS article URL without a custom port.", 400);

    // Resolve every destination, including redirects, and reject non-public address records.
    // The platform fetch still performs its own DNS resolution; this is defense in depth.
    try {
      if (!await hasOnlyPublicDnsAnswers(target.hostname)) {
        return fail("This address does not resolve exclusively to public IP addresses.", 400);
      }
    } catch {
      return fail("The article address could not be safely verified. Please try again.", 502);
    }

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
        headers: { Accept: "text/html,application/xhtml+xml", "User-Agent": "ClankRecap/1.0" }
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location || attempt === 3) return fail("This article redirects too many times.", 422);
        const next = allowedUrl(new URL(location, target).toString());
        if (!next) return fail("The article redirects to an unsupported address.", 422);
        try {
          if (!await hasOnlyPublicDnsAnswers(next.hostname)) {
            return fail("The article redirects to an address that is not publicly routable.", 422);
          }
        } catch {
          return fail("The redirect address could not be safely verified.", 502);
        }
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
    const html = await readHtml(response, 1_500_000);
    if (html === null) return fail("This article page is too large to import.", 413);

    const article = extractArticle(html, target.hostname);
    if (article.content.replace(/\s/g, "").length < 200) return fail("Not enough readable article text was found. Try importing a different page or paste the text manually.", 422);
    return NextResponse.json({
      title: article.title,
      content: article.content,
      source: `Web article · ${target.hostname}`
    }, { headers });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return fail("The article took too long to respond. Please try again.", 504);
    return fail("Could not read this article right now. Please try again.", 502);
  }
}
