import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "ArtNFT3D — Collect 3D Art on-chain",
    template: "%s · ArtNFT3D",
  },
  description:
    "A curated marketplace and immersive gallery for real-time 3D art. Connect your wallet, explore sculpted light in a walkable gallery, and mint 1/1 pieces on-chain.",
  keywords: [
    "3D NFT",
    "NFT marketplace",
    "generative art",
    "WebGL",
    "Three.js",
    "Polygon",
    "ERC-721",
    "digital sculpture",
    "on-chain art",
  ],
  authors: [{ name: "ArtNFT3D" }],
  creator: "ArtNFT3D",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "ArtNFT3D",
    title: "ArtNFT3D — Collect sculpted light. Own the third dimension.",
    description:
      "A curated marketplace for real-time 3D art. Walk the gallery, orbit every sculpture, and mint pieces that render live — forever.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ArtNFT3D — Collect sculpted light. Own the third dimension.",
    description:
      "A curated marketplace for real-time 3D art. Walk the gallery, orbit every sculpture, and mint pieces that render live — forever.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#07070e",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#main"
          className="skip-link sr-only"
        >
          Skip to content
        </a>
        <Providers>
          <Navbar />
          <main id="main" className="flex-1 pt-16">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
