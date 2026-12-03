import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VideoHub — Watch. Share. Discover.",
  description: "Discover and share useful, lawful videos on VideoHub.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="bn"><body>{children}</body></html>;
}