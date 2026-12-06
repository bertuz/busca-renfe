import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { findStationByCode, normalizeForSearch, parseStationsScript, searchStations, toDisplayName } from "./station";

const fixture = readFileSync(join(__dirname, "__fixtures__", "estaciones-estaticas.txt"), "utf-8");
const stations = parseStationsScript(fixture);

describe("parseStationsScript", () => {
  it("reads every station of the main list and sorts it by priority", () => {
    expect(stations).toHaveLength(8);
    expect(stations[0].officialName).toBe("MADRID (TODAS)");
  });

  it("keeps the legacy values that the Renfe POST needs", () => {
    const atocha = findStationByCode(stations, "60000");
    expect(atocha?.key).toBe("0071,60000,00600");
    expect(atocha?.officialName).toBe("MADRID-PUERTA DE ATOCHA-ALMUDENA GRANDES");
  });

  it("marks city groups and featured stations", () => {
    expect(findStationByCode(stations, "MADRI")?.isCityGroup).toBe(true);
    expect(findStationByCode(stations, "31412")?.isFeatured).toBe(true);
  });
});

describe("toDisplayName", () => {
  it("converts upper case names to readable names", () => {
    expect(toDisplayName("MADRID-PUERTA DE ATOCHA-ALMUDENA GRANDES")).toBe("Madrid-Puerta de Atocha-Almudena Grandes");
    expect(toDisplayName("MADRID (TODAS)")).toBe("Madrid");
    expect(toDisplayName("A CORUÑA")).toBe("A Coruña");
  });
});

describe("searchStations", () => {
  it("ignores accents and case", () => {
    expect(normalizeForSearch("Chamartín")).toBe("chamartin");
    expect(searchStations(stations, "chamartin")[0].code).toBe("17000");
  });

  it("matches any word prefix and ranks the city group first", () => {
    const results = searchStations(stations, "madr");
    expect(results[0].code).toBe("MADRI");
    expect(results.map((station) => station.code)).toContain("60000");
  });

  it("requires every query word to match", () => {
    expect(searchStations(stations, "madrid sants")).toEqual([]);
  });
});
