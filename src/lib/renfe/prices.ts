import "server-only";

import { cacheLife } from "next/cache";

import type { IsoDate } from "../dates";
import { RENFE_PRICE_CALENDAR_URL } from "./config";

export type DailyPrice = {
  date: IsoDate;
  minPrice: number | null;
};

type PriceCalendarResponse = {
  journeysPriceCalendar?: { date: string; minPriceAvailable: boolean; minPrice?: number }[];
};

export async function getPriceCalendar(
  originCode: string,
  destinationCode: string,
  fromDate: IsoDate,
  toDate: IsoDate,
): Promise<DailyPrice[]> {
  "use cache";
  cacheLife("hours");

  // The endpoint rejects browser requests from other origins, so we call it from the server.
  const response = await fetch(RENFE_PRICE_CALENDAR_URL, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      originId: originCode,
      destinyId: destinationCode,
      initDate: fromDate,
      endDate: toDate,
      salesChannel: { codApp: "VLP" },
    }),
  });

  if (!response.ok) {
    throw new Error(`Renfe price calendar request failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as PriceCalendarResponse | unknown[];
  if (Array.isArray(data)) return [];

  return (data.journeysPriceCalendar ?? []).map((day) => ({
    date: day.date,
    minPrice: day.minPriceAvailable && typeof day.minPrice === "number" ? day.minPrice : null,
  }));
}
