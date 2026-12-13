import type { MetadataRoute } from "next";
import { getAllPostSummaries, getAllProducts } from "@/lib/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://futuristiciox.com";
  const staticRoutes = [
    "",
    "/shop",
    "/guides",
    "/ecosystem",
    "/about",
    "/contact",
    "/return-policy",
    "/checkout",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));

  const productRoutes = getAllProducts().map((p) => ({
    url: `${baseUrl}/product/${p.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const guideRoutes = getAllPostSummaries().map((g) => ({
    url: `${baseUrl}/guides/${g.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...productRoutes, ...guideRoutes];
}
