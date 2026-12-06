import "server-only";

import { cacheLife } from "next/cache";

import { RENFE_STATIONS_URL } from "./config";
import { parseStationsScript, type Station } from "./station";

export async function getStations(): Promise<Station[]> {
  "use cache";
  cacheLife("days");

  const response = await fetch(RENFE_STATIONS_URL);
  if (!response.ok) {
    throw new Error(`Renfe stations request failed with HTTP ${response.status}`);
  }

  // The file is served as ISO-8859-1 without a charset header.
  const source = new TextDecoder("latin1").decode(await response.arrayBuffer());
  return parseStationsScript(source);
}
