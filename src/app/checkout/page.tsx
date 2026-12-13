import type { Metadata } from "next";
import { CheckoutClient } from "@/components/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout & Official BOM Quotation",
  description:
    "Generate an official printable PDF/Excel BOM quotation or dispatch your hardware order directly to FuturisticIOx Gurgaon.",
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
