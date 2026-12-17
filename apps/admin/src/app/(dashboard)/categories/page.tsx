import type { Metadata } from "next";
import { CategoriesSpotlightsManager } from "@/components/CategoriesSpotlightsManager";

export const metadata: Metadata = {
  title: "Categories & Hero Spotlights",
};

export default function CategoriesPage() {
  return <CategoriesSpotlightsManager />;
}
