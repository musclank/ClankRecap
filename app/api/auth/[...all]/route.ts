import { toNextJsHandler } from "better-auth/next-js";
import { createAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function handle(request: Request) {
  try {
    const handlers = toNextJsHandler(createAuth());
    return request.method === "GET" ? handlers.GET(request) : handlers.POST(request);
  } catch {
    return Response.json(
      { error: "Google sign-in is not configured yet. Complete the secure setup steps first." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export const GET = handle;
export const POST = handle;
