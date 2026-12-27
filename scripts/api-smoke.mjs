import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const port = Number(process.env.API_SMOKE_PORT || 3187);
const base = `http://127.0.0.1:${port}`;
const server = spawn("npm", ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", String(port)], {
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: "development", SKIP_CLOUDFLARE_DEV_INIT: "1", PORT: String(port) }
});

async function waitForServer() {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Next.js server exited with code ${server.exitCode}`);
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 750));
  }
  throw new Error("Next.js server did not become ready within 45 seconds.");
}

async function check(name, request, expectedStatus) {
  const response = await fetch(base + request.path, request.options);
  assert.equal(response.status, expectedStatus, `${name}: expected HTTP ${expectedStatus}, received ${response.status}`);
  const cache = response.headers.get("cache-control") || "";
  if (request.path.startsWith("/api/")) assert.match(cache, /no-store/i, `${name}: API response must not be cached`);
  console.log(`PASS ${name} (HTTP ${response.status})`);
}

try {
  await waitForServer();

  await check("Recap rejects unsupported content type", {
    path: "/api/recap",
    options: { method: "POST", headers: { "content-type": "text/plain" }, body: "invalid" }
  }, 415);

  await check("Recap rejects malformed JSON", {
    path: "/api/recap",
    options: { method: "POST", headers: { "content-type": "application/json" }, body: "{" }
  }, 400);

  await check("Article import rejects unsupported content type", {
    path: "/api/extract",
    options: { method: "POST", headers: { "content-type": "text/plain" }, body: "https://example.com" }
  }, 415);

  await check("Article import rejects non-web protocols", {
    path: "/api/extract",
    options: { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: "file:///etc/passwd" }) }
  }, 400);

  await check("Base inspector rejects malformed addresses", {
    path: "/api/onchain/base?address=invalid",
    options: {}
  }, 400);

  await check("Token detail rejects malformed contract addresses", {
    path: "/api/onchain/token/not-an-address",
    options: {}
  }, 400);

  console.log("All API contract smoke tests passed.");
} finally {
  server.kill("SIGTERM");
}
