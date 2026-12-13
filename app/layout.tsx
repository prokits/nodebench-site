import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CSPostHogProvider } from "./providers";
import { themeInitScript } from "@/lib/theme";

const sans = Geist({ subsets: ["latin"], variable: "--font-sans" });
// Figures and technical labels only.
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "nodebench",
  description: "Independent hardware reviews, articles and 3D printing tools for makers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The theme script adds the `dark` class before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* Without scripts nothing would ever reveal the sections that fade in. */}
        <noscript><style>{".reveal{opacity:1!important;transform:none!important}"}</style></noscript>
      </head>
      <CSPostHogProvider>
        <body className={`${sans.variable} ${mono.variable} antialiased`}>{children}</body>
      </CSPostHogProvider>
    </html>
  );
}
