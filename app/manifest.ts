import type { MetadataRoute } from "next";

const brandLogo = "https://iili.io/rZF8K29B.png";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ClankRecap",
    short_name: "ClankRecap",
    description: "Clear recaps, key insights, timelines, and Base onchain intelligence.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#080b18",
    theme_color: "#080b18",
    icons: [
      { src: brandLogo, sizes: "512x512", type: "image/png", purpose: "any" }
    ]
  };
}
