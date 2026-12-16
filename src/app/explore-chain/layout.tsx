import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Explore Chain",
  description:
    "Search real NFTs on Ethereum and Polygon by wallet or contract address. Powered by Alchemy.",
};

export default function ExploreChainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
