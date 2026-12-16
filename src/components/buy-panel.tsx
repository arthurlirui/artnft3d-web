"use client";

import { useState } from "react";
import { useAccount, useConnect, usePublicClient, useWriteContract } from "wagmi";
import { injected } from "wagmi/connectors";
import { parseEther } from "viem";
import { useQueryClient } from "@tanstack/react-query";
import { formatEth, truncateAddress } from "@/lib/format";
import {
  MARKETPLACE_CONTRACT_ADDRESS,
  isLiveMode,
} from "@/lib/config";
import { ART_NFT_3D_ABI } from "@/lib/abi";

type Status = "idle" | "pending" | "success" | "error";

function fakeTxHash() {
  const hex = "0123456789abcdef";
  let out = "0x";
  for (let i = 0; i < 64; i++) out += hex[Math.floor(Math.random() * 16)];
  return out;
}

export function BuyPanel({
  price,
  nftId,
  nftName,
}: {
  price: number;
  nftId: string;
  nftName: string;
}) {
  const { isConnected } = useAccount();
  const { connect } = useConnect();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<Status>("idle");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);

  async function buy() {
    if (!isConnected) {
      connect({ connector: injected() });
      return;
    }
    setStatus("pending");
    setError(null);

    if (!isLiveMode()) {
      // Demo mode: simulate the transaction.
      window.setTimeout(() => {
        setTxHash(fakeTxHash());
        setStatus("success");
      }, 1800);
      return;
    }

    try {
      const hash = await writeContractAsync({
        address: MARKETPLACE_CONTRACT_ADDRESS as `0x${string}`,
        abi: ART_NFT_3D_ABI,
        functionName: "buy",
        args: [BigInt(nftId)],
        value: parseEther(String(price)),
      });
      setTxHash(hash);
      if (publicClient) {
        await publicClient.waitForTransactionReceipt({ hash });
      }
      await fetch("/api/refresh", { method: "POST" });
      await queryClient.invalidateQueries();
      setStatus("success");
    } catch (e) {
      setError(e instanceof Error ? e.message.slice(0, 140) : "Transaction failed");
      setStatus("error");
    }
  }

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted">
            Current price
          </p>
          <p className="mt-1 font-mono text-3xl font-bold">{formatEth(price)}</p>
        </div>
        <button
          onClick={() => setLiked((v) => !v)}
          aria-label="Like"
          className={`glass grid h-11 w-11 place-items-center rounded-full transition ${
            liked ? "border-accent-2/60 text-accent-2" : "text-muted hover:text-foreground"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
            <path d="M12 21s-7.5-4.9-10-9.3C.3 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.6h4c.9-1.5 2.3-2.6 4.3-2.6 3.4 0 5.4 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" />
          </svg>
        </button>
      </div>

      {status === "idle" && (
        <>
          <button
            onClick={buy}
            className="mt-5 w-full rounded-xl bg-gradient-to-r from-accent to-accent-2 py-3.5 font-semibold text-white shadow-lg shadow-accent/25 transition hover:opacity-90"
          >
            {isConnected ? "Buy Now" : "Connect Wallet to Buy"}
          </button>
          <p className="mt-3 text-center text-xs text-muted">
            {isLiveMode()
              ? "Settles on-chain via the marketplace contract."
              : "Demo transaction — no funds will move."}
          </p>
        </>
      )}

      {status === "pending" && (
        <div className="mt-5 flex items-center justify-center gap-3 rounded-xl border border-border bg-surface-2 py-3.5">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <span className="text-sm font-medium">
            {isLiveMode()
              ? "Confirm in your wallet…"
              : `Confirming purchase of ${nftName}…`}
          </span>
        </div>
      )}

      {status === "success" && (
        <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="flex items-center gap-2 font-semibold text-emerald-400">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400 text-xs font-black text-black">
              ✓
            </span>
            Purchase complete
          </p>
          <p className="mt-1.5 break-all font-mono text-[11px] text-muted">
            tx: {txHash ? truncateAddress(txHash, 8) : "—"}
          </p>
          <p className="mt-2 text-xs text-muted">
            {isLiveMode()
              ? `${nftName} is now yours — the listing, ownership and royalty were settled by the contract.`
              : "Simulated in demo mode — with a deployed contract this is a real ERC-721 transfer to your wallet."}
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="font-semibold text-red-400">Transaction failed</p>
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
  );
}
