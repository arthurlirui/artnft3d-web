import type { Activity, Collection, Nft } from "./types";

/* ------------------------------------------------------------------ */
/* Creators                                                            */
/* ------------------------------------------------------------------ */

const NOVA = { name: "Nova_Rift", address: "0x7a2F9d4C11bE8A6300fF21CcE9aB5501D83bA61c", avatarHue: 268, verified: true };
const KAEL = { name: "Kael.Vox", address: "0x33Cd91A4f0bB7e28aD5E19c04Aa71f86B930Dd47", avatarHue: 210, verified: true };
const MERIDIAN = { name: "Studio Meridian", address: "0x91fE04Bc57Aa29fD6b3Ce10A2d84f711C93aBe58", avatarHue: 42, verified: true };
const AIKO = { name: "Aiko Fluid", address: "0x58Bd2f7A910cC34eD0aF11bB795c2A61fF04Ee23", avatarHue: 165, verified: false };
const COLLECTORS = [
  { name: "0xGalley", address: "0xA1c94dF72e5B0a1D4f009Bb77C5d5132E6e01a4A", avatarHue: 320, verified: false },
  { name: "mesh_head", address: "0xD40a7cB90f12E7aB69421cC50dF2e579D4e6b291", avatarHue: 15, verified: false },
  { name: "aurora.eth", address: "0x1F2e6bA009CcD513f7e1aD0bE944e77C553aF1e8", avatarHue: 190, verified: true },
];

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

export const collections: Collection[] = [
  {
    id: "chromatic-beings",
    name: "Chromatic Beings",
    description:
      "Living knots of light — each piece is a self-entangled form that never repeats its rotation. Sculpted in signed 3D and minted 1/1.",
    palette: ["#ff3d81", "#7b2ff7", "#00e5ff"],
    creator: NOVA,
    floorPrice: 1.8,
    volumeTraded: 184.2,
    itemCount: 3,
  },
  {
    id: "void-crystals",
    name: "Void Crystals",
    description:
      "Crystalline geometry harvested from the silence between stars. High-transmission glass renders, refracting whatever dares to look.",
    palette: ["#4361ee", "#3a0ca3", "#4cc9f0"],
    creator: KAEL,
    floorPrice: 3.2,
    volumeTraded: 421.7,
    itemCount: 3,
  },
  {
    id: "neo-monoliths",
    name: "Neo Monoliths",
    description:
      "Brutalist volumes with gilded fractures. A study in how little geometry a monument needs before it starts watching you back.",
    palette: ["#1a1a1a", "#d4af37", "#f5f5f0"],
    creator: MERIDIAN,
    floorPrice: 1.2,
    volumeTraded: 96.4,
    itemCount: 3,
  },
  {
    id: "liquid-helix",
    name: "Liquid Helix",
    description:
      "Fluid strands frozen mid-spiral. Iridescent chromatophores shift hue as the camera orbits — no two viewports agree on the color.",
    palette: ["#06d6a0", "#118ab2", "#ef476f"],
    creator: AIKO,
    floorPrice: 2.0,
    volumeTraded: 158.9,
    itemCount: 3,
  },
];

/* ------------------------------------------------------------------ */
/* NFTs                                                                */
/* ------------------------------------------------------------------ */

/**
 * Mock NFTs omit `collectionName` — the marketplace layer injects it from
 * the collections array (mirroring how the on-chain layer denormalizes it).
 */
export const nfts: Omit<Nft, "collectionName">[] = [
  {
    id: "chromatic-being-001",
    tokenId: 1,
    name: "Chromatic Being #001",
    description:
      "The original being. A trefoil soul tied in magenta light, it drifts through its own loops forever. Minted as the genesis piece of the collection and never relisted below its first sale price.",
    collectionId: "chromatic-beings",
    style: { shape: "torusKnot", material: "metal", palette: ["#ff3d81", "#7b2ff7", "#00e5ff"], speed: 0.55, seed: 101 },
    creator: NOVA,
    owner: COLLECTORS[0],
    price: 2.45,
    likes: 1284,
    views: 24100,
    createdAt: "2026-09-02T14:00:00Z",
    attributes: [
      { trait: "Form", value: "Trefoil Soul" },
      { trait: "Material", value: "Polished Chromemetal" },
      { trait: "Palette", value: "Rift Neon" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "chromatic-being-002",
    tokenId: 2,
    name: "Chromatic Being #002",
    description:
      "A softer sibling — glass instead of chrome, dawn instead of dusk. Its surface bends the void behind it into warm ribbons.",
    collectionId: "chromatic-beings",
    style: { shape: "orb", material: "glass", palette: ["#ff9a3d", "#ff3d81", "#ffd166"], speed: 0.4, seed: 102 },
    creator: NOVA,
    owner: COLLECTORS[2],
    price: 1.8,
    likes: 842,
    views: 15300,
    createdAt: "2026-09-10T10:30:00Z",
    attributes: [
      { trait: "Form", value: "Distorted Sphere" },
      { trait: "Material", value: "Molten Glass" },
      { trait: "Palette", value: "Sunset Ember" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "chromatic-being-003",
    tokenId: 3,
    name: "Chromatic Being #003",
    description:
      "Iridescent and unphotographable. Sold in a private sale within 11 minutes of minting; the new owner refuses every offer above 9 ETH.",
    collectionId: "chromatic-beings",
    style: { shape: "torusKnot", material: "holographic", palette: ["#7b2ff7", "#00e5ff", "#ff3d81"], speed: 0.75, seed: 103 },
    creator: NOVA,
    owner: COLLECTORS[1],
    price: null,
    likes: 2310,
    views: 51200,
    createdAt: "2026-09-18T18:45:00Z",
    attributes: [
      { trait: "Form", value: "Trefoil Soul" },
      { trait: "Material", value: "Iridescent Foil" },
      { trait: "Palette", value: "Spectrum Drift" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "void-crystal-i",
    tokenId: 4,
    name: "Void Crystal I",
    description:
      "The first crystal pulled from the void. Eight faces, each one a window into a different depth of nothing. Hold the cursor still and watch the light pool inside it.",
    collectionId: "void-crystals",
    style: { shape: "crystal", material: "glass", palette: ["#4361ee", "#3a0ca3", "#4cc9f0"], speed: 0.35, seed: 204 },
    creator: KAEL,
    owner: KAEL,
    price: 3.2,
    likes: 967,
    views: 19800,
    createdAt: "2026-10-01T09:15:00Z",
    attributes: [
      { trait: "Form", value: "Octahedron Spire" },
      { trait: "Material", value: "Deep Void Glass" },
      { trait: "Palette", value: "Abyss Blue" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "void-crystal-ii",
    tokenId: 5,
    name: "Void Crystal II",
    description:
      "A shard that split from Crystal I during rendering — Kael kept both. This one is chrome where its twin is glass.",
    collectionId: "void-crystals",
    style: { shape: "shard", material: "metal", palette: ["#3a0ca3", "#7209b7", "#4cc9f0"], speed: 0.5, seed: 205 },
    creator: KAEL,
    owner: COLLECTORS[0],
    price: 5.0,
    likes: 731,
    views: 12400,
    createdAt: "2026-10-05T16:20:00Z",
    attributes: [
      { trait: "Form", value: "Fission Shard" },
      { trait: "Material", value: "Violet Chrome" },
      { trait: "Palette", value: "Ultraviolet" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "deep-cathedral",
    tokenId: 6,
    name: "Deep Cathedral",
    description:
      "The collection's crown piece — a holographic spire whose interior geometry echoes like architecture. Current top sale of Void Crystals.",
    collectionId: "void-crystals",
    style: { shape: "crystal", material: "holographic", palette: ["#0b132b", "#5e60ce", "#00f5d4"], speed: 0.6, seed: 206 },
    creator: KAEL,
    owner: COLLECTORS[2],
    price: 8.75,
    likes: 3105,
    views: 67400,
    createdAt: "2026-10-12T12:00:00Z",
    attributes: [
      { trait: "Form", value: "Octahedron Spire" },
      { trait: "Material", value: "Iridescent Foil" },
      { trait: "Palette", value: "Cathedral Deep" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "monolith-alpha",
    tokenId: 7,
    name: "Monolith Alpha",
    description:
      "First of the Neo Monoliths. A matte black volume with a single gilded seam. It does not rotate for you — you orbit it.",
    collectionId: "neo-monoliths",
    style: { shape: "monolith", material: "matte", palette: ["#1a1a1a", "#d4af37", "#f5f5f0"], speed: 0.25, seed: 301 },
    creator: MERIDIAN,
    owner: MERIDIAN,
    price: 1.2,
    likes: 512,
    views: 9600,
    createdAt: "2026-11-01T08:00:00Z",
    attributes: [
      { trait: "Form", value: "Rifted Slab" },
      { trait: "Material", value: "Basalt Matte" },
      { trait: "Palette", value: "Gold Seam" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "monolith-beta",
    tokenId: 8,
    name: "Monolith Beta",
    description:
      "Alpha's mirror, cast in liquid gold over obsidian. Studio Meridian's vault piece — not currently for sale.",
    collectionId: "neo-monoliths",
    style: { shape: "monolith", material: "metal", palette: ["#0d0d0d", "#d4af37", "#8a7a2e"], speed: 0.3, seed: 302 },
    creator: MERIDIAN,
    owner: MERIDIAN,
    price: null,
    likes: 690,
    views: 11200,
    createdAt: "2026-11-08T11:30:00Z",
    attributes: [
      { trait: "Form", value: "Rifted Slab" },
      { trait: "Material", value: "Gilded Obsidian" },
      { trait: "Palette", value: "Vault Gold" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "gilded-rift",
    tokenId: 9,
    name: "Gilded Rift",
    description:
      "The moment a monolith splits and the gold inside is exposed. Rendered in a single frame that took 400 GPU-hours to sign.",
    collectionId: "neo-monoliths",
    style: { shape: "shard", material: "metal", palette: ["#111111", "#d4af37", "#fff3b0"], speed: 0.45, seed: 303 },
    creator: MERIDIAN,
    owner: COLLECTORS[1],
    price: 4.6,
    likes: 1140,
    views: 22700,
    createdAt: "2026-11-15T15:10:00Z",
    attributes: [
      { trait: "Form", value: "Fission Shard" },
      { trait: "Material", value: "Polished Gold" },
      { trait: "Palette", value: "Rift Light" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "liquid-helix-01",
    tokenId: 10,
    name: "Liquid Helix #01",
    description:
      "A strand of teal glass spiraling around an invisible axis. Drag to orbit — the iridescence follows the viewport like oil on water.",
    collectionId: "liquid-helix",
    style: { shape: "helix", material: "glass", palette: ["#06d6a0", "#118ab2", "#ef476f"], speed: 0.5, seed: 401 },
    creator: AIKO,
    owner: AIKO,
    price: 2.0,
    likes: 803,
    views: 14100,
    createdAt: "2026-11-22T09:45:00Z",
    attributes: [
      { trait: "Form", value: "Double Helix" },
      { trait: "Material", value: "Tidal Glass" },
      { trait: "Palette", value: "Reef Current" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "liquid-helix-02",
    tokenId: 11,
    name: "Liquid Helix #02",
    description:
      "The holographic twin. Where #01 is translucent, #02 is a mirror — the spiral shows you the room you're standing in.",
    collectionId: "liquid-helix",
    style: { shape: "helix", material: "holographic", palette: ["#00f5d4", "#06d6a0", "#ef476f"], speed: 0.65, seed: 402 },
    creator: AIKO,
    owner: COLLECTORS[0],
    price: 3.5,
    likes: 1019,
    views: 18600,
    createdAt: "2026-11-28T13:25:00Z",
    attributes: [
      { trait: "Form", value: "Double Helix" },
      { trait: "Material", value: "Iridescent Foil" },
      { trait: "Palette", value: "Magenta Tide" },
      { trait: "Edition", value: "1/1" },
    ],
  },
  {
    id: "tidal-memory",
    tokenId: 12,
    name: "Tidal Memory",
    description:
      "A calm, matte sphere that remembers a shoreline. Aiko's most personal piece — locked in the vault, shown only in the gallery.",
    collectionId: "liquid-helix",
    style: { shape: "orb", material: "matte", palette: ["#118ab2", "#06d6a0", "#ffd166"], speed: 0.3, seed: 403 },
    creator: AIKO,
    owner: COLLECTORS[2],
    price: null,
    likes: 1376,
    views: 26900,
    createdAt: "2026-12-04T17:40:00Z",
    attributes: [
      { trait: "Form", value: "Distorted Sphere" },
      { trait: "Material", value: "Sand Matte" },
      { trait: "Palette", value: "Low Tide" },
      { trait: "Edition", value: "1/1" },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Activity feed                                                       */
/* ------------------------------------------------------------------ */

export const activities: Activity[] = [
  { id: "a1", type: "sale", nftId: "deep-cathedral", nftName: "Deep Cathedral", actor: "aurora.eth", amount: 8.75, at: "2026-12-14T21:12:00Z" },
  { id: "a2", type: "minted", nftId: "tidal-memory", nftName: "Tidal Memory", actor: "Aiko Fluid", at: "2026-12-04T17:40:00Z" },
  { id: "a3", type: "sale", nftId: "gilded-rift", nftName: "Gilded Rift", actor: "mesh_head", amount: 4.6, at: "2026-12-03T10:02:00Z" },
  { id: "a4", type: "offer", nftId: "chromatic-being-003", nftName: "Chromatic Being #003", actor: "0xGalley", amount: 9.0, at: "2026-12-02T19:55:00Z" },
  { id: "a5", type: "sale", nftId: "liquid-helix-02", nftName: "Liquid Helix #02", actor: "0xGalley", amount: 3.5, at: "2026-12-01T08:31:00Z" },
  { id: "a6", type: "transfer", nftId: "void-crystal-ii", nftName: "Void Crystal II", actor: "Kael.Vox", at: "2026-11-26T14:47:00Z" },
  { id: "a7", type: "minted", nftId: "gilded-rift", nftName: "Gilded Rift", actor: "Studio Meridian", at: "2026-11-15T15:10:00Z" },
  { id: "a8", type: "sale", nftId: "chromatic-being-001", nftName: "Chromatic Being #001", actor: "0xGalley", amount: 2.45, at: "2026-11-10T22:18:00Z" },
];
