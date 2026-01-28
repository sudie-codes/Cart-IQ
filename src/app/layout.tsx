import type { Metadata, Viewport } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Cart-IQ | Smart Grocery Tracking",
    template: "%s | Cart-IQ",
  },
  description:
    "Track receipts, manage grocery lists, and discover savings with AI-powered insights for your household.",
  keywords: [
    "grocery tracking",
    "receipt scanner",
    "budget management",
    "grocery list",
    "household expenses",
    "OCR",
    "AI",
  ],
  authors: [{ name: "Cart-IQ" }],
  creator: "Cart-IQ",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/apple-touch-icon.png",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
