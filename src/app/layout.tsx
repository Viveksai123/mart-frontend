import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Telugu } from "next/font/google";
import { BottomNav, Footer, Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const notoTe = Noto_Sans_Telugu({ variable: "--font-noto-te", subsets: ["telugu"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Mana Family Mart – Together we buy. Together we save.", template: "%s | Mana Family Mart" },
  description: "A community-led grocery platform for villages and towns. Families order together, we buy in bulk and deliver locally. Telugu & English.",
};

export const viewport: Viewport = { themeColor: "#124d3a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${notoTe.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
