import { betterAuth } from "better-auth";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type AuthEnv = {
  DB?: unknown;
  BETTER_AUTH_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};

const PUBLIC_ORIGIN = "https://clank-recap.vercel.app";
const WORKER_ORIGIN = "https://clankrecap.papahjahat9999.workers.dev";

export function createAuth() {
  const { env } = getCloudflareContext();
  const runtime = env as unknown as AuthEnv;

  if (!runtime.DB || !runtime.BETTER_AUTH_SECRET || !runtime.GOOGLE_CLIENT_ID || !runtime.GOOGLE_CLIENT_SECRET) {
    throw new Error("Google sign-in is not configured.");
  }

  return betterAuth({
    database: runtime.DB as never,
    secret: runtime.BETTER_AUTH_SECRET,
    baseURL: PUBLIC_ORIGIN,
    trustedOrigins: [PUBLIC_ORIGIN, WORKER_ORIGIN],
    socialProviders: {
      google: {
        clientId: runtime.GOOGLE_CLIENT_ID,
        clientSecret: runtime.GOOGLE_CLIENT_SECRET
      }
    },
    session: {
      expiresIn: 60 * 60 * 24 * 14,
      updateAge: 60 * 60 * 24
    },
    advanced: {
      useSecureCookies: true,
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip"]
      }
    }
  });
}
