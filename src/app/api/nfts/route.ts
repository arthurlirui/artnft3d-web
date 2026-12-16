import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getNfts } from "@/lib/marketplace";

export async function GET() {
  await connection(); // chain reads must always happen at request time
  try {
    return NextResponse.json(await getNfts());
  } catch (err) {
    console.error("[api/nfts]", err);
    return NextResponse.json(
      { error: "Failed to read the chain. Is the RPC endpoint reachable?" },
      { status: 502 }
    );
  }
}
