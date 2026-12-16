import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Account",
  description:
    "Your wallet is your gallery. View your on-chain holdings, estimated value, and recent activity.",
};

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
