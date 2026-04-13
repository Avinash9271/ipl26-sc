import { NextResponse } from "next/server";
import { refreshMatchData } from "@/lib/cricket-api";

export async function POST() {
  try {
    const result = await refreshMatchData();
    return NextResponse.json({
      success: true,
      totalMatches: result.matches.length,
      newMatchesFetched: result.newMatchesFetched,
      matches: result.matches,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
