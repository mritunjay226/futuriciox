import type { Product } from "./types";

const LOCAL_HERO_THUMBS: Record<string, string> = {
  F01297: "/images/hero/F01297.png",
  F01298: "/images/hero/F01298.png",
  F01161: "/images/hero/F01161.png",
  F01098: "/images/hero/F01098.png",
};

export interface ProductDisplayMeta {
  imageSrc: string;
  primaryBadge: string;
  secondaryBadge: string | null;
}

export function getProductDisplayMeta(product: Product): ProductDisplayMeta {
  const imageSrc = LOCAL_HERO_THUMBS[product.sku] || product.thumbUrl;

  const primaryBadge =
    product.stock >= 15
      ? `IN STOCK · ${product.stock}`
      : `STOCK · ${product.stock}`;

  let secondaryBadge: string | null = null;
  if (product.sku === "F01297" || product.sku === "F01298") {
    secondaryBadge = "FLAGSHIP";
  } else if (product.categorySlug === "industrial-plc" || product.sku === "F01161") {
    secondaryBadge = "INDUSTRIAL";
  } else if (product.featured) {
    secondaryBadge = "FEATURED";
  }

  return {
    imageSrc,
    primaryBadge,
    secondaryBadge,
  };
}
