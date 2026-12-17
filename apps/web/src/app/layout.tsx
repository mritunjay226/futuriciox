import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  IBM_Plex_Mono,
  Instrument_Serif,
  Unbounded,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeContext";
import { CartProvider } from "@/components/CartContext";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { getCategories, getStoreSettings } from "@/lib/catalog";

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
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
      className={`${unbounded.variable} ${instrumentSerif.variable} ${bricolageGrotesque.variable} ${ibmPlexMono.variable} h-full antialiased`}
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
