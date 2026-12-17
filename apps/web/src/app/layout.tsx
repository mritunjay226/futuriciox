import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeContext";
import { CartProvider } from "@/components/CartContext";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { getCategories, getStoreSettings } from "@/lib/catalog";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "FuturisticIOx — FIOX Hardware Lab | Embedded, IoT & Robotics",
    template: "%s | FuturisticIOx (Fiox)",
  },
  description:
    "Shop 1,314+ ready-stock Arduino, Raspberry Pi, ESP32, STM32 boards, sensors, LoRa/RFID modules, motors, batteries & industrial PLC automation parts in Gurgaon-122001.",
  openGraph: {
    title: "FuturisticIOx — FIOX Hardware Lab | Embedded, IoT & Robotics",
    description:
      "1,314+ ready-stock microcontrollers, industrial sensors, PLC automation & DIY robotics hardware in Gurgaon-122001.",
    type: "website",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [categories, storeSettings] = await Promise.all([
    getCategories(),
    getStoreSettings(),
  ]);

  return (
    <html
      lang="en"
      data-theme="crimson"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ConvexClientProvider>
          <ThemeProvider>
            <CartProvider>
              <Navbar categories={categories} storeSettings={storeSettings} />
              <main className="flex-1">{children}</main>
              <Footer />
              <CartDrawer />
            </CartProvider>
          </ThemeProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
