import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mushroom Bot — Brand-Automated Printify & Shopify POD SaaS",
  description:
    "Dual-track DTG ink calibration, realistic Multiply/Screen mockup compositing, and one-click Printify + Shopify bulk publishing.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
