import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ClankOHM",
    short_name: "cOHM",
    description: "ClankOHM token intelligence and AI workspace on Base.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f8ff",
    theme_color: "#f5f8ff",
    icons: [
      { src: "/icon", sizes: "64x64", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png", purpose: "any" }
    ]
  };
}
