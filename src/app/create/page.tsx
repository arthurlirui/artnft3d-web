"use client";

import { useMemo, useState } from "react";
import { useAccount, useConnect, usePublicClient, useWriteContract } from "wagmi";
import { injected } from "wagmi/connectors";
import { parseEther } from "viem";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArtworkViewer } from "@/components/artwork-viewer";
import { fetchJson } from "@/lib/fetchers";
import { CONTRACT_MINT_PRICE_ETH, isLiveMode, MARKETPLACE_CONTRACT_ADDRESS } from "@/lib/config";
import { ART_NFT_3D_ABI } from "@/lib/abi";
import { truncateAddress } from "@/lib/format";
import type {
  ArtworkMaterial,
  ArtworkShape,
  ArtworkStyle,
  Collection,
} from "@/lib/types";

const SHAPES: { value: ArtworkShape; label: string }[] = [
  { value: "torusKnot", label: "Torus Knot" },
  { value: "crystal", label: "Crystal" },
  { value: "monolith", label: "Monolith" },
  { value: "helix", label: "Helix" },
  { value: "orb", label: "Orb" },
  { value: "shard", label: "Shard" },
];

const MATERIALS: { value: ArtworkMaterial; label: string }[] = [
  { value: "metal", label: "Chrome" },
  { value: "glass", label: "Glass" },
  { value: "holographic", label: "Holographic" },
  { value: "matte", label: "Matte" },
];

const PRESET_PALETTES: [string, string, string][] = [
  ["#ff3d81", "#7b2ff7", "#00e5ff"],
  ["#4361ee", "#3a0ca3", "#4cc9f0"],
  ["#1a1a1a", "#d4af37", "#f5f5f0"],
  ["#06d6a0", "#118ab2", "#ef476f"],
  ["#f72585", "#7209b7", "#3a0ca3"],
  ["#ffba08", "#faa307", "#f48c06"],
];

type Status = "idle" | "pending" | "success" | "error";

/** UTF-8 safe base64 for building on-chain data: URIs in the browser. */
function toDataUri(json: object): string {
  const bytes = new TextEncoder().encode(JSON.stringify(json));
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return `data:application/json;base64,${window.btoa(binary)}`;
}

export default function CreatePage() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  const collectionsQuery = useQuery({
    queryKey: ["collections"],
    queryFn: () => fetchJson<Collection[]>("/api/collections"),
    staleTime: 60_000,
  });
  const collections = collectionsQuery.data ?? [];

  const [name, setName] = useState("Untitled Sculpture");
  const [description, setDescription] = useState("");
  const [collectionId, setCollectionId] = useState<string>("");
  const [shape, setShape] = useState<ArtworkShape>("torusKnot");
  const [material, setMaterial] = useState<ArtworkMaterial>("holographic");
  const [palette, setPalette] = useState(0);
  const [price, setPrice] = useState("1.0");

  const [status, setStatus] = useState<Status>("idle");
  const [pendingLabel, setPendingLabel] = useState("");
  const [result, setResult] = useState<{
    tokenId: string;
    txHash: string;
    listed: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const effectiveCollectionId =
    collectionId || collections[0]?.id || "onchain";

  const style: ArtworkStyle = useMemo(
    () => ({
      shape,
      material,
      palette: PRESET_PALETTES[palette],
      speed: 0.55,
      seed: 900 + palette * 10 + shape.length,
    }),
    [shape, material, palette]
  );

  async function mint() {
    if (!isConnected) {
      connect({ connector: injected() });
      return;
    }
    setStatus("pending");
    setError(null);

    if (!isLiveMode()) {
      // Demo mode: simulate the mint round-trip.
      setPendingLabel("Signing & confirming your mint…");
      window.setTimeout(() => {
        setResult({ tokenId: "13", txHash: "", listed: Number(price) > 0 });
        setStatus("success");
      }, 2200);
      return;
    }

    try {
      if (!publicClient) throw new Error("No public client available");
      const contract = MARKETPLACE_CONTRACT_ADDRESS as `0x${string}`;

      // the next token id — our contract mints sequentially
      const nextId = await publicClient.readContract({
        address: contract,
        abi: ART_NFT_3D_ABI,
        functionName: "nextTokenId",
      });

      const metadata = {
        name: name || "Untitled Sculpture",
        description,
        style,
        attributes: [
          { trait: "Form", value: shape },
          { trait: "Material", value: material },
          { trait: "Edition", value: "1/1" },
        ],
        creator: { name: truncateAddress(address), address },
      };

      // fully on-chain metadata — the style recipe travels with the token
      setPendingLabel("Confirm mint in your wallet…");
      const hash = await writeContractAsync({
        address: contract,
        abi: ART_NFT_3D_ABI,
        functionName: "mint",
        args: [toDataUri(metadata)],
        value: parseEther(String(CONTRACT_MINT_PRICE_ETH)),
      });
      await publicClient.waitForTransactionReceipt({ hash });

      // optionally list it at the entered price
      let listed = false;
      const priceNum = Number(price);
      if (priceNum > 0) {
        setPendingLabel("Listing your piece…");
        const listHash = await writeContractAsync({
          address: contract,
          abi: ART_NFT_3D_ABI,
          functionName: "list",
          args: [nextId, parseEther(String(priceNum))],
        });
        await publicClient.waitForTransactionReceipt({ hash: listHash });
        listed = true;
      }

      await fetch("/api/refresh", { method: "POST" });
      await queryClient.invalidateQueries();

      setResult({ tokenId: String(nextId), txHash: hash, listed });
      setStatus("success");
    } catch (e) {
      setError(e instanceof Error ? e.message.slice(0, 160) : "Mint failed");
      setStatus("error");
    }
  }

  const inputCls =
    "w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none transition focus:border-accent/60";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header>
        <h1 className="text-4xl font-black tracking-tight">Create</h1>
        <p className="mt-2 max-w-xl text-muted">
          Sculpt a procedural piece, price it, and mint it as a 1/1. The style
          recipe is written into the token metadata, so the piece renders
          forever — even a century from now.
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        {/* -------- live preview -------- */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ArtworkViewer
            style={style}
            interactive
            autoRotate
            className="aspect-square overflow-hidden rounded-3xl border border-border"
          />
          <p className="mt-3 text-center text-xs text-muted">
            Live preview — updates as you edit the form
          </p>
        </div>

        {/* -------- form -------- */}
        <div className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-semibold">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
              placeholder="Untitled Sculpture"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={`${inputCls} resize-none`}
              placeholder="What is this piece about? What should a collector feel when they orbit it?"
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">Form</label>
              <select
                value={shape}
                onChange={(e) => setShape(e.target.value as ArtworkShape)}
                className={`${inputCls} [&>option]:bg-surface`}
              >
                {SHAPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Material
              </label>
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value as ArtworkMaterial)}
                className={`${inputCls} [&>option]:bg-surface`}
              >
                {MATERIALS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Palette</label>
            <div className="flex flex-wrap gap-3">
              {PRESET_PALETTES.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setPalette(i)}
                  aria-label={`Palette ${i + 1}`}
                  className={`h-10 w-16 rounded-xl border-2 transition ${
                    palette === i ? "border-foreground" : "border-transparent"
                  }`}
                  style={{
                    background: `linear-gradient(120deg, ${p[0]}, ${p[1]} 55%, ${p[2]})`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Collection
              </label>
              <select
                value={effectiveCollectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                className={`${inputCls} [&>option]:bg-surface`}
              >
                {collections.length > 0 ? (
                  collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                ) : (
                  <option value="onchain">On-chain collection</option>
                )}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold">
                List price (ETH)
              </label>
              <input
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          {/* mint box */}
          <div className="glass rounded-2xl p-5">
            {status === "idle" && (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">Mint fee</span>
                  <span className="font-mono">{CONTRACT_MINT_PRICE_ETH} POL</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-sm">
                  <span className="text-muted">Creator royalty</span>
                  <span>5% on every resale</span>
                </div>
                <button
                  onClick={mint}
                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-accent to-accent-2 py-3.5 font-semibold text-white shadow-lg shadow-accent/25 transition hover:opacity-90"
                >
                  {isConnected
                    ? `Mint "${name || "Untitled Sculpture"}"`
                    : "Connect Wallet to Mint"}
                </button>
                {isConnected && (
                  <p className="mt-3 text-center text-xs text-muted">
                    Minting as {truncateAddress(address)}
                    {!isLiveMode() && " · demo mode, no gas will be charged"}
                    {isLiveMode() &&
                      Number(price) > 0 &&
                      " · will also list at your price"}
                  </p>
                )}
              </>
            )}

            {(status === "pending" || status === "error") && (
              <div className="space-y-3">
                {status === "pending" && (
                  <div className="flex items-center justify-center gap-3 py-3">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
                    <span className="text-sm font-medium">{pendingLabel}</span>
                  </div>
                )}
                {status === "error" && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                    <p className="font-semibold text-red-400">Mint failed</p>
                    <p className="mt-1 text-xs text-muted">{error}</p>
                    <button
                      onClick={() => setStatus("idle")}
                      className="mt-3 rounded-full bg-surface-2 px-4 py-2 text-xs font-semibold transition hover:border-accent/50"
                    >
                      Try again
                    </button>
                  </div>
                )}
              </div>
            )}

            {status === "success" && result && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <p className="flex items-center gap-2 font-semibold text-emerald-400">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400 text-xs font-black text-black">
                    ✓
                  </span>
                  Minted successfully
                </p>
                <p className="mt-2 text-sm text-muted">
                  &quot;{name}&quot; is token #{result.tokenId}
                  {result.listed && `, listed at ${price || "—"} ETH`}.
                </p>
                {result.txHash && (
                  <p className="mt-1 break-all font-mono text-[11px] text-muted">
                    tx: {truncateAddress(result.txHash, 8)}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted">
                  {isLiveMode()
                    ? "The metadata (including the style recipe) lives on-chain — anyone can render this piece forever."
                    : "Simulated in demo mode — deploy the contract in contracts/ to mint for real."}
                </p>
                <a
                  href={`/asset/${result.tokenId}`}
                  className="mt-3 inline-block rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                >
                  View your piece →
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
