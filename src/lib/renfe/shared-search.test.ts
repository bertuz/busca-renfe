import { describe, expect, it } from "vitest";

import { readSharedSearch, toShareParams } from "./shared-search";
import type { Station } from "./station";

function aStation(code: string): Station {
  return {
    key: `0071,${code},${code}`,
    code,
    officialName: code,
    displayName: code,
    searchText: code,
    priority: 1,
    isCityGroup: false,
    isFeatured: false,
  };
}

const stations = [aStation("60000"), aStation("71801")];
const TODAY = "2026-12-06";

describe("shared search links", () => {
  it("round-trips a search through the URL", () => {
    const search = {
      origin: stations[0],
      destination: stations[1],
      isRoundTrip: true,
      departureDate: "2026-12-20",
      returnDate: "2026-12-27",
      travelers: { adults: 2, children: 1, infants: 0 },
    };

    const params = toShareParams(search);
    expect(params.toString()).toBe("origen=60000&destino=71801&ida=2026-12-20&vuelta=2026-12-27&adultos=2&ninos=1");
    expect(readSharedSearch(params, stations, TODAY)).toEqual(search);
  });

  it("drops past dates, unknown stations and invalid counts", () => {
    const params = new URLSearchParams("origen=XXXXX&destino=71801&ida=2026-12-01&vuelta=2026-12-02&adultos=40");
    expect(readSharedSearch(params, stations, TODAY)).toEqual({
      origin: null,
      destination: stations[1],
      isRoundTrip: false,
      departureDate: null,
      returnDate: null,
      travelers: { adults: 1, children: 0, infants: 0 },
    });
  });
});
