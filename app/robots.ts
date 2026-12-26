import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"]
    },
    sitemap: "https://clank-recap.vercel.app/sitemap.xml",
    host: "https://clank-recap.vercel.app"
  };
}
