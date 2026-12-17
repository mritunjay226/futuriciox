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
  storageId?: string;
}

export interface Category {
  slug: string;
  name: string;
  short: string;
  description: string;
  count: number;
  order?: number;
}

export type PostStatus = "published" | "draft";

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
  order?: number;
  status?: PostStatus;
  linkedSkus?: string[];
}

export type PostSummary = Omit<BlogPost, "contentHtml">;

export interface CartItem {
  sku: string;
  qty: number;
}

export interface SpotlightProduct {
  order?: number;
  sku: string;
  slug: string;
  shortTab: string;
  titleLines: [string, string, string];
  name: string;
  price: number;
  tag: string;
  stockLabel: string;
  desc: string;
  heroImage: string;
  specs: string[];
  storageId?: string;
}

export type AdminRole = "owner" | "admin";

export interface AdminUserProfile {
  id: string;
  username: string | null;
  email?: string | null;
  displayName: string;
  role: AdminRole;
  active: boolean;
  lastSignInAt?: number;
}

export interface ReadyProjectItem {
  sno: number;
  title: string;
  description: string;
  tags: string[];
}

export interface EcosystemPartnerItem {
  service: string;
  partner: string;
  location: string;
  phone: string;
  href: string;
  description: string;
}

export interface StoreSettings {
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref?: string;
  whatsappNumber: string;
  phoneDisplay: string;
  email: string;
  location: string;
  readyProjects: ReadyProjectItem[];
  ecosystemPartners: EcosystemPartnerItem[];
}

export type QuoteStatus =
  | "pending"
  | "quoted"
  | "confirmed"
  | "packed"
  | "dispatched"
  | "completed"
  | "cancelled";

export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

export type PaymentMethod =
  | "upi"
  | "bank_transfer"
  | "cash"
  | "cod"
  | "other";

export type OrderSource = "storefront" | "admin";

export type InquiryStatus = "new" | "replied" | "resolved";
