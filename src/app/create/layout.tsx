import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create",
  description:
    "Sculpt a procedural 3D piece, set your price, and mint it as a 1/1 ERC-721. The style recipe is encoded on-chain — your art renders forever.",
};

export default function CreateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
