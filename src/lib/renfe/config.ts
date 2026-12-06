export const RENFE_STATIONS_URL =
  "https://www.renfe.com/content/dam/renfe/es/General/buscadores/javascript/estacionesEstaticas.js";

export const RENFE_PRICE_CALENDAR_URL =
  "https://wsrestcorp.renfe.es/api/wsrviajeros/vhi_priceCalendar";

export const RENFE_LEGACY_SEARCH_URL =
  "https://venta.renfe.com/vol/buscarTren.do?Idioma=es&Pais=ES";

export const RENFE_HANDOFF_SEARCH_URL = "https://www.renfe.com/es/es/buscador-billetes";

// Renfe moves sales to a new system from this date. The legacy sales web answers
// HTTP 500 for later departures, so those searches are handed off to renfe.com.
export const NEW_SALES_SYSTEM_START_DATE =
  process.env.NEXT_PUBLIC_RENFE_THRESHOLD_DATE ?? "2027-01-25";

export const MAX_BOOKING_MONTHS = 12;

export const MAX_TRAVELERS = 9;

export const RENFE_TIME_ZONE = "Europe/Madrid";
