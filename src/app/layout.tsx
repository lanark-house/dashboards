import type { Metadata } from "next";
import localFont from "next/font/local";
import { BuildRefresher } from "@/components/atoms/BuildRefresher";
import { getBuildId } from "@/lib/build-info";
import "./globals.css";

const cormorant = localFont({
  src: "../fonts/cormorant-garamond.woff2",
  weight: "300 700",
  variable: "--font-serif",
});

const playfair = localFont({
  src: "../fonts/playfair-display.woff2",
  weight: "400 900",
  variable: "--font-display",
});

const jakarta = localFont({
  src: "../fonts/plus-jakarta-sans.woff2",
  weight: "200 800",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Frame Art Dashboard",
  description: "Artistic portrait smart home & personal dashboard for Samsung The Frame",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const buildId = getBuildId();
  return (
    <html lang="en" className={`${cormorant.variable} ${playfair.variable} ${jakarta.variable}`}>
      <body className="antialiased bg-surface-canvas text-ink-primary font-sans select-none overflow-hidden min-h-screen">
        {buildId !== null && <BuildRefresher buildId={buildId} />}
        {children}
      </body>
    </html>
  );
}
