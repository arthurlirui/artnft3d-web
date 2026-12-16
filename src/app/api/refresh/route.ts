import { NextResponse } from "next/server";
import { connection } from "next/server";
import { invalidateCaches } from "@/lib/marketplace";

/** POST /api/refresh — bust chain-read caches after a confirmed transaction. */
export async function POST() {
  await connection();
  invalidateCaches();
  return NextResponse.json({ ok: true });
}
