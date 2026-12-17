import type { Metadata } from "next";
import { OrdersInquiriesManager } from "@/components/OrdersInquiriesManager";

export const metadata: Metadata = {
  title: "Orders & Quotes",
};

export default function OrdersPage() {
  return <OrdersInquiriesManager />;
}
