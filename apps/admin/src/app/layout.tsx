import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ConvexAuthNextjsServerProvider } from "@/lib/convexAuth";
import { RevalidationProvider } from "@/components/RevalidationContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "FuturisticIOx Admin",
    template: "%s | FuturisticIOx Admin",
  },
  description:
    "Operations console for FuturisticIOx catalog, inventory, spotlights, and technical guides.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f6f7f9] text-zinc-950">
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center text-sm text-zinc-500">
              Loading admin workspace...
            </div>
          }
        >
          <ConvexAuthNextjsServerProvider>
            <RevalidationProvider>{children}</RevalidationProvider>
          </ConvexAuthNextjsServerProvider>
        </Suspense>
      </body>
    </html>
  );
}
