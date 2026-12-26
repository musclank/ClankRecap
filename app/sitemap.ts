import type { MetadataRoute } from "next";

const baseUrl = "https://clank-recap.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/onchain",
    "/agents",
    "/how-it-works",
    "/faq",
    "/about",
    "/terms",
    "/privacy"
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/onchain" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/onchain" ? 0.9 : 0.6
  }));
}
