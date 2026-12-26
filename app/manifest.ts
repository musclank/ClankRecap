import type { MetadataRoute } from "next";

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
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }
    ]
  };
}
