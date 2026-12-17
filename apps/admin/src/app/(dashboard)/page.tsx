import type { Metadata } from "next";
import { OverviewClient } from "@/components/OverviewClient";

export const metadata: Metadata = {
  title: "Overview",
};

export default function DashboardOverviewPage() {
  return <OverviewClient />;
}
