import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Telugu } from "next/font/google";
import { BottomNav, Footer, Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import "./globals.css";

const noto = Noto_Sans({ variable: "--font-noto", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const notoTe = Noto_Sans_Telugu({ variable: "--font-noto-te", subsets: ["telugu"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "FAMILY MART – Every Family. Every Village. One Market.", template: "%s | FAMILY MART" },
  description: "Groceries for every family and every village – home delivery, group buying, mobile van and rewards.",
};

export const viewport: Viewport = { themeColor: "#16803c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${noto.variable} ${notoTe.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col" style={{ fontFamily: "var(--font-noto), var(--font-noto-te), system-ui, sans-serif" }}>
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
