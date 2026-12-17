import type { CSSProperties } from "react";
import type { Metadata, Viewport } from "next";
import { Padauk } from "next/font/google";
import "./globals.css";
import { brandConfig } from "@/lib/brand.config";

const padaukMyanmar = Padauk({
  subsets: ["myanmar"],
  weight: ["400", "700"],
  variable: "--font-myanmar-hero",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: `${brandConfig.storeName} — ${brandConfig.taglineEN}`,
  description: brandConfig.descriptionEN,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const themeVars = {
    "--color-brand": brandConfig.theme.brand,
    "--color-brand-hover": brandConfig.theme.brandHover,
    "--color-brand-soft": brandConfig.theme.brandSoft,
    "--color-surface": brandConfig.theme.surface,
  } as CSSProperties;

  return (
    <html lang="en" style={themeVars}>
      <body className={`${padaukMyanmar.variable} bg-white text-[#0A0A0A]`}>
        {children}
      </body>
    </html>
  );
}
