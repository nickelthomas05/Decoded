import { NextResponse, type NextRequest } from "next/server";
import { searchStocks } from "@/lib/stocks";

// Used by the search box in the market strip. Finnhub results are cached for an hour server-side.
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 40);
  if (!q) return NextResponse.json({ results: [] });
  const results = await searchStocks(q);
  return NextResponse.json({ results }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
