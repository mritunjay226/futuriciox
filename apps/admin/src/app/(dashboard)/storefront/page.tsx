import type { Metadata } from "next";
import { StorefrontSettingsManager } from "@/components/StorefrontSettingsManager";

export const metadata: Metadata = {
  title: "Storefront Content",
};

export default function StorefrontPage() {
  return <StorefrontSettingsManager />;
}
