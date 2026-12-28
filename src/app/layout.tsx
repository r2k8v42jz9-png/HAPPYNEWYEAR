import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, La_Belle_Aurore, Marck_Script } from "next/font/google";
import { content } from "@/data/content";
import "@/styles/globals.css";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"], variable: "--f-serif", display: "swap" });
const sans = DM_Sans({ subsets: ["latin"], weight: ["400"], variable: "--f-sans", display: "swap" });
const hand = La_Belle_Aurore({ subsets: ["latin"], weight: "400", variable: "--f-hand", display: "swap" });
/** Only downloaded if the handwriting contains Cyrillic letters. */
const handCyrillic = Marck_Script({ subsets: ["cyrillic"], weight: "400", variable: "--f-hand-cyr", display: "swap", preload: false });

export const metadata: Metadata = {
  title: content.site.title,
  description: content.site.description,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } },
  referrer: "no-referrer",
  formatDetection: { telephone: false, date: false, address: false, email: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#090809", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${hand.variable} ${handCyrillic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
