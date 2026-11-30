import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const description = "A leaderboard of merged GitHub pull requests. Connect GitHub and see where you rank this year.";

// Absolute URLs for link previews. og.png and logo.png are rendered from brand/ (bun run brand).
export const metadata: Metadata = {
  metadataBase: new URL("https://prboard.saura3h.xyz"),
  title: "prboard",
  description,
  // .ico for Safari, bots and the default /favicon.ico request; SVG stays sharp where supported.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: "/logo.png",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "prboard",
    title: "prboard: who shipped the most PRs this year?",
    description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "prboard leaderboard of merged GitHub PRs" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "prboard: who shipped the most PRs this year?",
    description,
    creator: "@saurra3h",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // next-themes adds the theme class before paint, so the server markup differs on purpose.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
