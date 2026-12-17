import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductsManager } from "@/components/ProductsManager";

export const metadata: Metadata = {
  title: "Products & Stock",
};

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-zinc-200" />
          <div className="h-64 animate-pulse rounded-xl border border-zinc-200 bg-white" />
        </div>
      }
    >
      <ProductsManager />
    </Suspense>
  );
}
