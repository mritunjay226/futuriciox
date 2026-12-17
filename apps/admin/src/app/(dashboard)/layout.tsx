import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { api } from "@convex/_generated/api";
import { convexAuthNextjsAccessToken } from "@/lib/convexAuth";
import { AdminShell } from "@/components/AdminShell";
import { ForbiddenNotice } from "@/components/ForbiddenNotice";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const token = await convexAuthNextjsAccessToken();
  if (!token) {
    redirect("/login");
  }

  let me = null;
  try {
    me = await fetchQuery(api.admin.me, {}, { token });
  } catch {
    redirect("/login");
  }

  if (!me) {
    return <ForbiddenNotice />;
  }

  const storefrontUrl =
    process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000";

  return (
    <AdminShell me={me} storefrontUrl={storefrontUrl}>
      {children}
    </AdminShell>
  );
}
