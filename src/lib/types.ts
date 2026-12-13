export interface Product {
  sno: number;
  sku: string;
  slug: string;
  name: string;
  rawName: string;
  category: string;
  categorySlug: string;
  price: number;
  stock: number;
  imageId: string;
  imageUrl: string;
  thumbUrl: string;
  specs: string[];
  featured: boolean;
}

export interface Category {
  slug: string;
  name: string;
  short: string;
  description: string;
  count: number;
}

export interface BlogPost {
  slug: string;
  title: string;
  published: string;
  topic: string;
  excerpt: string;
  contentHtml: string;
  thumbnail: string;
  youtubeLinks: string[];
  githubLinks: string[];
  originalUrl: string;
}

export type PostSummary = Omit<BlogPost, "contentHtml">;

export interface CartItem {
  sku: string;
  qty: number;
}
