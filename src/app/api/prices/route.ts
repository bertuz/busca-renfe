import type { NextRequest } from "next/server";

import { endOfMonth, isIsoDate, todayInSpain } from "@/lib/dates";
import { NEW_SALES_SYSTEM_START_DATE } from "@/lib/renfe/config";
import { getPriceCalendar } from "@/lib/renfe/prices";

const STATION_CODE_PATTERN = /^[A-Z0-9 -]{1,10}$/;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = params.get("origin") ?? "";
  const destination = params.get("destination") ?? "";
  const monthStart = `${params.get("month") ?? ""}-01`;

  if (!STATION_CODE_PATTERN.test(origin) || !STATION_CODE_PATTERN.test(destination)) {
    return Response.json({ error: "Invalid station code" }, { status: 400 });
  }
  if (!isIsoDate(monthStart)) {
    return Response.json({ error: "Invalid month, expected YYYY-MM" }, { status: 400 });
  }

  const today = todayInSpain();
  const fromDate = monthStart < today ? today : monthStart;
  const toDate = endOfMonth(monthStart);
  if (fromDate > toDate || fromDate >= NEW_SALES_SYSTEM_START_DATE) {
    return Response.json({ prices: [] });
  }

  try {
    const prices = await getPriceCalendar(origin, destination, fromDate, toDate);
    return Response.json(
      { prices },
      { headers: { "cache-control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch (error) {
    console.error("Price calendar request failed", error);
    return Response.json({ prices: [] }, { status: 502 });
  }
}
