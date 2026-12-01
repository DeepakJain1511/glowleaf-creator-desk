import type { Metadata } from "next";
import { Albert_Sans, Fraunces } from "next/font/google";
import "./globals.css";

// The same two typefaces glowleafcosmetic.com uses.
const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", style: ["normal", "italic"], display: "swap" });

export const metadata: Metadata = {
  title: "Glowleaf Creator Desk",
  description: "Lock creator collaborations in a day: automated outreach, negotiation within approved fees, and one clear summary.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${albert.variable} ${fraunces.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
