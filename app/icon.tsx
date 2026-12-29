import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0000ff", borderRadius: 14 }}>
      <svg width="48" height="48" viewBox="0 0 64 64">
        <path d="M13 16h38v10H25v12h26v10H13z" fill="#fff" />
        <path d="M34 16h17v10H34z" fill="#fff" />
      </svg>
    </div>,
    { ...size }
  );
}
