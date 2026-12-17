import type { Metadata } from "next";
import { Cinzel, Crimson_Pro } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "600", "700"],
});

const crimson = Crimson_Pro({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Othmar - The Unremembered Kingdom",
  description:
    "A local dark fantasy RPG set in a kingdom that remembers only the last hundred years.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cinzel.variable} ${crimson.variable}`}>
      <body className="min-h-screen bg-ink font-[family-name:var(--font-body)] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
