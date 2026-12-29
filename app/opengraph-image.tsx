import { ImageResponse } from "next/og";

export const alt = "ClankOHM — Verified agents for Clanker and token intelligence on Base";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function getLogoDataUrl() {
  const response = await fetch("https://unavatar.io/twitter/ClankOHM");
  if (!response.ok) throw new Error("Unable to load the official ClankOHM logo");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${response.headers.get("content-type") || "image/png"};base64,${btoa(binary)}`;
}

export default async function OpenGraphImage() {
  const logo = await getLogoDataUrl();
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "66px 76px", background: "#f7f8ff", color: "#101326", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 560, height: 560, borderRadius: 280, background: "#e6eaff", right: -110, top: -190, display: "flex" }} />
      <div style={{ position: "absolute", width: 360, height: 360, borderRadius: 180, background: "#eef0ff", right: 170, bottom: -230, display: "flex" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 20, zIndex: 1 }}>
        <div style={{ width: 88, height: 88, borderRadius: 20, background: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <img src={logo} width="88" height="88" style={{ width: 88, height: 88, objectFit: "contain" }} />
        </div>
        <div style={{ fontSize: 34, fontWeight: 750, letterSpacing: -1 }}>ClankOHM</div>
        <div style={{ marginLeft: 12, border: "1px solid #d8dcff", borderRadius: 30, padding: "9px 18px", color: "#0000cc", fontSize: 17 }}>BASE ECOSYSTEM</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 900, zIndex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 68, lineHeight: 1.08, fontWeight: 750, letterSpacing: -3 }}><div>Verified agents.</div><div>Clear onchain intelligence.</div></div>
        <div style={{ fontSize: 27, color: "#555d78" }}>Clanker token intelligence and AI workspace on Base.</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 1, fontSize: 19, color: "#5d6480" }}>
        <div>clankohm.xyz</div><div style={{ color: "#0000cc", fontWeight: 650 }}>cOHM</div>
      </div>
    </div>,
    { ...size }
  );
}
