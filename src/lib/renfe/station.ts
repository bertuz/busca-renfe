export type Station = {
  /** Value that the legacy web expects in cdgoOrigen / cdgoDestino, e.g. "0071,60000,00600". */
  key: string;
  /** Station code that renfe.com accepts in its URL parameters, e.g. "60000". */
  code: string;
  /** Name that the legacy web expects in desOrigen / desDestino. */
  officialName: string;
  displayName: string;
  searchText: string;
  priority: number;
  isCityGroup: boolean;
  isFeatured: boolean;
};

type RawStation = {
  cdgoEstacion: string;
  cdgoAdmon: string;
  nmroPrioridad: number;
  desgEstacion: string;
  desgEstacionPlano: string | null;
  clave: string;
};

const CITY_GROUP_SUFFIX = /\s*\(TODAS\)\s*$/i;

const LOWERCASE_WORDS = new Set(["de", "del", "la", "las", "el", "los", "y", "i", "d", "l", "a"]);

export function normalizeForSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function toDisplayName(officialName: string): string {
  const withoutGroupSuffix = officialName.replace(CITY_GROUP_SUFFIX, "");
  return withoutGroupSuffix
    .toLowerCase()
    .replace(/[\p{L}\p{N}]+/gu, (word, offset: number) => {
      if (offset > 0 && LOWERCASE_WORDS.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    });
}

function toStation(raw: RawStation, featuredKeys: Set<string>): Station {
  const isCityGroup = CITY_GROUP_SUFFIX.test(raw.desgEstacion);
  const displayName = toDisplayName(raw.desgEstacion);

  return {
    key: raw.clave,
    code: raw.cdgoEstacion,
    officialName: raw.desgEstacion,
    displayName,
    searchText: normalizeForSearch(`${displayName} ${raw.desgEstacionPlano ?? ""}`),
    priority: raw.nmroPrioridad,
    isCityGroup,
    isFeatured: featuredKeys.has(raw.clave),
  };
}

function readArrayVariable(source: string, variableName: string): RawStation[] {
  const match = source.match(new RegExp(`var\\s+${variableName}\\s*=\\s*(\\[[\\s\\S]*?\\]);`));
  if (!match) return [];
  return JSON.parse(match[1]) as RawStation[];
}

/** Parses the estacionesEstaticas.js script that renfe.com publishes. */
export function parseStationsScript(source: string): Station[] {
  const allStations = readArrayVariable(source, "estacionesEstatico");
  const featuredStations = readArrayVariable(source, "estacionesDestacada");
  const featuredKeys = new Set(featuredStations.map((station) => station.clave));

  const uniqueByKey = new Map<string, Station>();
  for (const raw of allStations) {
    if (uniqueByKey.has(raw.clave)) continue;
    uniqueByKey.set(raw.clave, toStation(raw, featuredKeys));
  }

  return [...uniqueByKey.values()].sort((a, b) => a.priority - b.priority);
}

function matchScore(station: Station, queryWords: string[]): number {
  const stationWords = station.searchText.split(" ");
  let score = 0;

  for (const queryWord of queryWords) {
    if (station.searchText.startsWith(queryWord)) {
      score += 3;
      continue;
    }
    if (stationWords.some((word) => word.startsWith(queryWord))) {
      score += 2;
      continue;
    }
    if (station.searchText.includes(queryWord)) {
      score += 1;
      continue;
    }
    return 0;
  }

  return score;
}

export function searchStations(stations: Station[], query: string, limit = 8): Station[] {
  const queryWords = normalizeForSearch(query).split(" ").filter(Boolean);
  if (queryWords.length === 0) return [];

  return stations
    .map((station) => ({ station, score: matchScore(station, queryWords) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.station.priority - b.station.priority)
    .slice(0, limit)
    .map(({ station }) => station);
}

export function findStationByCode(stations: Station[], code: string | null): Station | undefined {
  if (!code) return undefined;
  return stations.find((station) => station.code === code || station.key === code);
}
