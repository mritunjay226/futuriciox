import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7f9] px-4 py-12">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-2xl border border-zinc-200 bg-white" />
        }
      >
        <LoginForm />
      </Suspense>
      <p className="mt-6 text-xs text-zinc-500">
        FuturisticIOx Hardware Lab · Gurgaon-122001
      </p>
    </main>
  );
}
