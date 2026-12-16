import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Explore",
  description:
    "Browse every 3D sculpture on ArtNFT3D. Search by artist, filter by collection, and orbit each piece before you collect.",
};

export default function ExploreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
