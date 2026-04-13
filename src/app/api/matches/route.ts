import { NextResponse } from "next/server";
import { getAllCachedMatches, getLastRefreshTime } from "@/lib/cricket-api";

export async function GET() {
  try {
    const matches = await getAllCachedMatches();
    const lastRefresh = await getLastRefreshTime();
    return NextResponse.json({ matches, lastRefresh });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ matches: [], lastRefresh: null, error: message });
  }
}
