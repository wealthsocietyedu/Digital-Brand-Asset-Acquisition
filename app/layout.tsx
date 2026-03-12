import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/shared/theme-provider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: {
    default: "BrandBridge — Buy & Sell Creator Brands",
    template: "%s | BrandBridge",
  },
  description:
    "The premium marketplace for creator brands, digital audience assets, Instagram theme pages, newsletters, YouTube channels, and media businesses.",
  keywords: [
    "creator brand marketplace",
    "buy instagram page",
    "sell tiktok account",
    "newsletter acquisition",
    "digital media business",
    "audience assets",
  ],
  openGraph: {
    title: "BrandBridge — Buy & Sell Creator Brands",
    description:
      "The premium marketplace for creator brands, digital audience assets, and media businesses.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
