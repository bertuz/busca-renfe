import { addMonths, isIsoDate, toSpanishSlashDate, type IsoDate } from "../dates";
import {
  MAX_BOOKING_MONTHS,
  MAX_TRAVELERS,
  NEW_SALES_SYSTEM_START_DATE,
  RENFE_HANDOFF_SEARCH_URL,
  RENFE_LEGACY_SEARCH_URL,
} from "./config";
import type { Station } from "./station";

export type Travelers = {
  adults: number;
  children: number;
  infants: number;
};

export type TravelPreferences = {
  directOnly: boolean;
  withDog: boolean;
  withBike: boolean;
  wheelchairSpace: boolean;
  assistance: boolean;
};

export type SearchRequest = {
  origin: Station | null;
  destination: Station | null;
  isRoundTrip: boolean;
  departureDate: IsoDate | null;
  returnDate: IsoDate | null;
  travelers: Travelers;
  preferences: TravelPreferences;
  /** Hour of day (0-23) from which trains are shown. */
  departureFromHour: number;
  returnFromHour: number;
  promoCode: string;
};

export type SearchField = "origin" | "destination" | "departureDate" | "returnDate" | "travelers";

export type SearchErrors = Partial<Record<SearchField, string>>;

export const DEFAULT_PREFERENCES: TravelPreferences = {
  directOnly: false,
  withDog: false,
  withBike: false,
  wheelchairSpace: false,
  assistance: false,
};

export function totalTravelers({ adults, children }: Travelers): number {
  return adults + children;
}

export function validateSearch(request: SearchRequest, today: IsoDate): SearchErrors {
  const errors: SearchErrors = {};
  const lastBookableDate = addMonths(today, MAX_BOOKING_MONTHS);

  if (!request.origin) errors.origin = "Elige la estación de origen";
  if (!request.destination) errors.destination = "Elige la estación de destino";
  if (request.origin && request.destination && request.origin.key === request.destination.key) {
    errors.destination = "El destino debe ser distinto del origen";
  }

  if (!request.departureDate || !isIsoDate(request.departureDate)) {
    errors.departureDate = "Elige la fecha de ida";
  } else if (request.departureDate < today) {
    errors.departureDate = "La fecha de ida ya ha pasado";
  } else if (request.departureDate > lastBookableDate) {
    errors.departureDate = "Solo se puede comprar con 12 meses de antelación como máximo";
  }

  if (request.isRoundTrip) {
    if (!request.returnDate || !isIsoDate(request.returnDate)) {
      errors.returnDate = "Elige la fecha de vuelta";
    } else if (request.departureDate && request.returnDate < request.departureDate) {
      errors.returnDate = "La vuelta no puede ser antes de la ida";
    }
  }

  const { adults, infants } = request.travelers;
  if (totalTravelers(request.travelers) < 1) {
    errors.travelers = "Añade al menos un viajero";
  } else if (totalTravelers(request.travelers) > MAX_TRAVELERS) {
    errors.travelers = `Máximo ${MAX_TRAVELERS} viajeros por compra`;
  } else if (infants > adults) {
    errors.travelers = "Cada bebé debe viajar con un adulto";
  }

  return errors;
}

export function usesNewSalesSystem(departureDate: IsoDate): boolean {
  return departureDate >= NEW_SALES_SYSTEM_START_DATE;
}

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export type LegacyForm = {
  action: string;
  fields: [name: string, value: string][];
};

/** Mirrors the POST that renfe.com sends to the legacy sales web (captured on 2026-12-06). */
export function buildLegacyForm(request: SearchRequest): LegacyForm {
  const { origin, destination, departureDate, travelers, preferences } = request;
  if (!origin || !destination || !departureDate) {
    throw new Error("Cannot build the Renfe form without origin, destination and departure date");
  }

  const departure = toSpanishSlashDate(departureDate);
  const returnDate =
    request.isRoundTrip && request.returnDate ? toSpanishSlashDate(request.returnDate) : "";

  return {
    action: RENFE_LEGACY_SEARCH_URL,
    fields: [
      ["tipoBusqueda", "autocomplete"],
      ["currenLocation", "menuBusqueda"],
      ["vengoderenfecom", "SI"],
      ["desOrigen", origin.officialName],
      ["desDestino", destination.officialName],
      ["cdgoOrigen", origin.key],
      ["cdgoDestino", destination.key],
      ["idiomaBusqueda", "ES"],
      ["FechaIdaSel", departure],
      ["FechaVueltaSel", returnDate],
      ["_fechaIdaVisual", departure],
      ["_fechaVueltaVisual", returnDate],
      ["minPriceDeparture", "false"],
      ["minPriceReturn", "false"],
      ["adultos_", String(travelers.adults)],
      ["ninos_", String(travelers.children)],
      ["ninosMenores", String(travelers.infants)],
      ["codPromocional", request.promoCode.trim()],
      ["plazaH", String(preferences.wheelchairSpace)],
      ["sinEnlace", String(preferences.directOnly)],
      ["conMascota", String(preferences.withDog)],
      ["conBicicleta", String(preferences.withBike)],
      ["asistencia", String(preferences.assistance)],
      ["Idioma", "es"],
      ["Pais", "ES"],
      ["franjaHoraI", formatHour(request.departureFromHour)],
      ["franjaHoraV", formatHour(request.returnFromHour)],
    ],
  };
}

/**
 * The new sales system reads the search from a cookie on .renfe.com that we cannot set,
 * so we open the renfe.com search page with the route and dates already filled.
 */
export function buildHandoffUrl(request: SearchRequest): string {
  const url = new URL(RENFE_HANDOFF_SEARCH_URL);
  if (request.origin) url.searchParams.set("origin", request.origin.code);
  if (request.destination) url.searchParams.set("destination", request.destination.code);
  if (request.departureDate) url.searchParams.set("departure-date", request.departureDate);
  if (request.isRoundTrip && request.returnDate) {
    url.searchParams.set("return-date", request.returnDate);
  }
  return url.href;
}
