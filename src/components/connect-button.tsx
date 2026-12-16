"use client";

import { useAccount, useBalance, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";
import { formatUnits } from "viem";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatEth, truncateAddress } from "@/lib/format";

export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { connect, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  if (!isConnected) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          onClick={() => connect({ connector: injected() })}
          disabled={isPending}
          className="rounded-full bg-gradient-to-r from-accent to-accent-2 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Connecting…" : "Connect Wallet"}
        </button>
        {error && (
          <span className="text-xs text-red-400">
            {/connector|not found/i.test(error.message)
              ? "No wallet found — install MetaMask"
              : `Failed to connect — ${error.message.slice(0, 48)}`}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition hover:border-accent/50"
      >
        <span
          className="h-2.5 w-2.5 rounded-full bg-emerald-400"
          aria-hidden
        />
        <span className="font-mono">{truncateAddress(address)}</span>
      </button>

      {open && (
        <div className="glass absolute right-0 z-50 mt-2 w-56 rounded-2xl p-3 text-sm shadow-2xl">
          <div className="mb-2 border-b border-border pb-2">
            <p className="text-xs text-muted">Balance (Amoy)</p>
            <p className="font-mono font-semibold">
              {balance
                ? `${Number(formatUnits(balance.value, balance.decimals)).toFixed(4)} ${balance.symbol}`
                : "…"}
            </p>
          </div>
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 transition hover:bg-white/5"
          >
            My Account
          </Link>
          <button
            onClick={() => {
              disconnect();
              setOpen(false);
            }}
            className="block w-full rounded-lg px-3 py-2 text-left text-red-400 transition hover:bg-red-500/10"
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
