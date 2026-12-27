import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { env } = getCloudflareContext();
    const runtime = env as unknown as {
      DB?: unknown;
      BETTER_AUTH_SECRET?: string;
      GOOGLE_CLIENT_ID?: string;
      GOOGLE_CLIENT_SECRET?: string;
    };
    const configured = Boolean(
      runtime.DB && runtime.BETTER_AUTH_SECRET &&
      runtime.GOOGLE_CLIENT_ID && runtime.GOOGLE_CLIENT_SECRET
    );
    return Response.json({ configured }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ configured: false }, { headers: { "Cache-Control": "no-store" } });
  }
}
