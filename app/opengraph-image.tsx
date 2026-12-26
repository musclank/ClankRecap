import { ImageResponse } from "next/og";
import SocialCard from "@/components/social-card";

export const runtime = "edge";
export const alt = "ClankRecap — Less scrolling. More understanding.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<SocialCard />, { ...size });
}
