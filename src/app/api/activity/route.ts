import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getActivity, getNftsOwnedBy } from "@/lib/marketplace";

/**
 * GET /api/activity?address=0x… — recent activity, plus (optionally) the
 * NFTs owned by the given address.
 */
export async function GET(req: NextRequest) {
  await connection(); // chain reads must always happen at request time
  try {
    const address = req.nextUrl.searchParams.get("address");
    const [activity, owned] = await Promise.all([
      getActivity(12),
      address ? getNftsOwnedBy(address) : Promise.resolve([]),
    ]);
    return NextResponse.json({ activity, owned });
  } catch (err) {
    console.error("[api/activity]", err);
    return NextResponse.json({ error: "Failed to read the chain." }, { status: 502 });
  }
}
