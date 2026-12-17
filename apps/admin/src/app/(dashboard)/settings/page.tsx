import type { Metadata } from "next";
import { SettingsManager } from "@/components/SettingsManager";

export const metadata: Metadata = {
  title: "Team & Security",
};

export default function SettingsPage() {
  const storefrontUrl =
    process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000";

  return <SettingsManager storefrontUrl={storefrontUrl} />;
}
