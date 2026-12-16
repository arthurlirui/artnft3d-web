import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getCollections } from "@/lib/marketplace";

export async function GET() {
  await connection(); // chain reads must always happen at request time
  try {
    return NextResponse.json(await getCollections());
  } catch (err) {
    console.error("[api/collections]", err);
    return NextResponse.json({ error: "Failed to read the chain." }, { status: 502 });
  }
}
