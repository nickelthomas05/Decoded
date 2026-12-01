import { NextResponse } from "next/server";
import { getGauges } from "@/lib/market";

// Polled by the market strip; Finnhub responses are cached for 60s server-side.
export async function GET() {
  const gauges = await getGauges();
  return NextResponse.json({ gauges, at: new Date().toISOString() }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
}
