import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Othmar - The Unremembered Kingdom",
  description: "A local dark fantasy RPG set in a kingdom that remembers only the last hundred years.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
