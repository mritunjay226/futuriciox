import type { Metadata } from "next";
import { GuidesManager } from "@/components/GuidesManager";

export const metadata: Metadata = {
  title: "Guides & Posts",
};

export default function GuidesPage() {
  return <GuidesManager />;
}
