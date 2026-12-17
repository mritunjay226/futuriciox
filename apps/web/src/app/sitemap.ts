import type { MetadataRoute } from "next";
import { getAllPostSummaries, getAllProductSlugs } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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

  const [slugs, postSummaries] = await Promise.all([
    getAllProductSlugs(),
    getAllPostSummaries(),
  ]);
  const productRoutes = slugs.map((p) => ({
    url: `${baseUrl}/product/${p.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const guideRoutes = postSummaries.map((g) => ({
    url: `${baseUrl}/guides/${g.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...productRoutes, ...guideRoutes];
}
