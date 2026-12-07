import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "RetailDemand AI — Forecasting Engine",
  description:
    "Promotion-aware product sales forecasting: upload, explore, engineer features, model, and report.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={jakarta.className}>
      <body className="text-slate-900">
        <div className="flex min-h-screen">
          <Nav />
          <main className="h-screen flex-1 overflow-y-auto scroll-thin">
            <div className="mx-auto max-w-6xl px-6 py-8 sm:px-8">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}
