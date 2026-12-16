import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "3D Gallery",
  description:
    "Step into The Vault Room — a walkable 3D gallery where every frame is a live render of a real on-chain token.",
};

export default function GalleryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
