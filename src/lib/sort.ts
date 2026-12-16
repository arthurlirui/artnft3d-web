import type { Nft } from "./types";

export type SortKey = "newest" | "price-asc" | "price-desc" | "popular";

/** Pure sorting — shared by the explore page (client) and API layer. */
export function sortNfts(list: Nft[], key: SortKey): Nft[] {
  const copy = [...list];
  switch (key) {
    case "price-asc":
      return copy.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    case "price-desc":
      return copy.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    case "popular":
      return copy.sort((a, b) => b.likes - a.likes);
    case "newest":
    default:
      return copy.sort(
        (a, b) =>
          b.tokenId - a.tokenId ||
          +new Date(b.createdAt) - +new Date(a.createdAt)
      );
  }
}
