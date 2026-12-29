import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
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

export default async function Icon() {
  const logo = await getLogoDataUrl();
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#ffffff" }}>
      <img src={logo} width="64" height="64" style={{ width: 64, height: 64, objectFit: "contain", borderRadius: 16 }} />
    </div>,
    { ...size }
  );
}
