"use client";

import { useEffect, useState } from "react";

import type { DailyPrice } from "@/lib/renfe/prices";

export type PricesByDate = Record<string, number | null>;

const requestsByKey = new Map<string, Promise<DailyPrice[]>>();

function fetchMonth(origin: string, destination: string, month: string): Promise<DailyPrice[]> {
  const key = `${origin}|${destination}|${month}`;
  const cached = requestsByKey.get(key);
  if (cached) return cached;

  const params = new URLSearchParams({ origin, destination, month });
  const request = fetch(`/api/prices?${params}`)
    .then((response) => (response.ok ? response.json() : { prices: [] }))
    .then((body: { prices: DailyPrice[] }) => body.prices)
    .catch(() => {
      requestsByKey.delete(key);
      return [];
    });

  requestsByKey.set(key, request);
  return request;
}

type LoadedPrices = { routeKey: string; requestKey: string; prices: PricesByDate };

/** Loads the cheapest price per day for the visible months. Prices are a hint, never a blocker. */
export function usePriceCalendar(
  originCode: string | undefined,
  destinationCode: string | undefined,
  months: string[],
): { prices: PricesByDate; isLoading: boolean } {
  const [loaded, setLoaded] = useState<LoadedPrices | null>(null);
  const hasRoute = Boolean(originCode && destinationCode && originCode !== destinationCode);
  const routeKey = `${originCode}|${destinationCode}`;
  const requestKey = `${routeKey}|${months.join(",")}`;

  useEffect(() => {
    if (!hasRoute) return;

    let isCurrent = true;
    const [origin, destination, monthList] = requestKey.split("|");
    Promise.all(monthList.split(",").map((month) => fetchMonth(origin, destination, month))).then(
      (results) => {
        if (!isCurrent) return;
        const fresh = Object.fromEntries(results.flat().map((day) => [day.date, day.minPrice]));
        setLoaded((previous) => ({
          routeKey: `${origin}|${destination}`,
          requestKey,
          prices: previous?.routeKey === `${origin}|${destination}` ? { ...previous.prices, ...fresh } : fresh,
        }));
      },
    );

    return () => {
      isCurrent = false;
    };
  }, [hasRoute, requestKey]);

  if (!hasRoute) return { prices: {}, isLoading: false };

  const prices = loaded?.routeKey === routeKey ? loaded.prices : {};
  return { prices, isLoading: loaded?.requestKey !== requestKey };
}
