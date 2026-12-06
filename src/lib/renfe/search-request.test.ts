import { describe, expect, it } from "vitest";

import {
  buildHandoffUrl,
  buildLegacyForm,
  DEFAULT_PREFERENCES,
  usesNewSalesSystem,
  validateSearch,
  type SearchRequest,
} from "./search-request";
import type { Station } from "./station";

const atocha: Station = {
  key: "0071,60000,00600",
  code: "60000",
  officialName: "MADRID-PUERTA DE ATOCHA-ALMUDENA GRANDES",
  displayName: "Madrid-Puerta de Atocha-Almudena Grandes",
  searchText: "madrid puerta de atocha almudena grandes",
  priority: 2,
  isCityGroup: false,
  isFeatured: false,
};

const sants: Station = {
  key: "0071,71801,71801",
  code: "71801",
  officialName: "BARCELONA-SANTS",
  displayName: "Barcelona-Sants",
  searchText: "barcelona sants",
  priority: 4,
  isCityGroup: false,
  isFeatured: false,
};

const TODAY = "2026-12-06";

function aRequest(overrides: Partial<SearchRequest> = {}): SearchRequest {
  return {
    origin: atocha,
    destination: sants,
    isRoundTrip: false,
    departureDate: "2026-12-20",
    returnDate: null,
    travelers: { adults: 1, children: 0, infants: 0 },
    preferences: DEFAULT_PREFERENCES,
    departureFromHour: 0,
    returnFromHour: 0,
    promoCode: "",
    ...overrides,
  };
}

describe("validateSearch", () => {
  it("accepts a complete one-way search", () => {
    expect(validateSearch(aRequest(), TODAY)).toEqual({});
  });

  it("requires different origin and destination", () => {
    expect(validateSearch(aRequest({ destination: atocha }), TODAY).destination).toBeDefined();
  });

  it("rejects past dates and dates beyond the booking horizon", () => {
    expect(validateSearch(aRequest({ departureDate: "2026-12-05" }), TODAY).departureDate).toBeDefined();
    expect(validateSearch(aRequest({ departureDate: "2027-12-07" }), TODAY).departureDate).toBeDefined();
  });

  it("requires a return date after the departure on round trips", () => {
    expect(validateSearch(aRequest({ isRoundTrip: true }), TODAY).returnDate).toBeDefined();
    expect(
      validateSearch(aRequest({ isRoundTrip: true, returnDate: "2026-12-19" }), TODAY).returnDate,
    ).toBeDefined();
  });

  it("does not allow more infants than adults", () => {
    const errors = validateSearch(aRequest({ travelers: { adults: 1, children: 0, infants: 2 } }), TODAY);
    expect(errors.travelers).toBeDefined();
  });
});

describe("buildLegacyForm", () => {
  it("reproduces the POST that renfe.com sends to the legacy sales web", () => {
    const form = buildLegacyForm(
      aRequest({
        travelers: { adults: 2, children: 1, infants: 1 },
        preferences: { directOnly: true, withDog: true, withBike: true, wheelchairSpace: true, assistance: true },
        departureFromHour: 4,
      }),
    );

    expect(form.action).toBe("https://venta.renfe.com/vol/buscarTren.do?Idioma=es&Pais=ES");
    expect(Object.fromEntries(form.fields)).toEqual({
      tipoBusqueda: "autocomplete",
      currenLocation: "menuBusqueda",
      vengoderenfecom: "SI",
      desOrigen: "MADRID-PUERTA DE ATOCHA-ALMUDENA GRANDES",
      desDestino: "BARCELONA-SANTS",
      cdgoOrigen: "0071,60000,00600",
      cdgoDestino: "0071,71801,71801",
      idiomaBusqueda: "ES",
      FechaIdaSel: "20/12/2026",
      FechaVueltaSel: "",
      _fechaIdaVisual: "20/12/2026",
      _fechaVueltaVisual: "",
      minPriceDeparture: "false",
      minPriceReturn: "false",
      adultos_: "2",
      ninos_: "1",
      ninosMenores: "1",
      codPromocional: "",
      plazaH: "true",
      sinEnlace: "true",
      conMascota: "true",
      conBicicleta: "true",
      asistencia: "true",
      Idioma: "es",
      Pais: "ES",
      franjaHoraI: "04:00",
      franjaHoraV: "00:00",
    });
  });

  it("sends the return date only on round trips", () => {
    const fields = Object.fromEntries(
      buildLegacyForm(aRequest({ isRoundTrip: true, returnDate: "2026-12-27" })).fields,
    );
    expect(fields.FechaVueltaSel).toBe("27/12/2026");
  });
});

describe("new sales system hand-off", () => {
  it("uses the new system from the threshold date", () => {
    expect(usesNewSalesSystem("2027-01-24")).toBe(false);
    expect(usesNewSalesSystem("2027-01-25")).toBe(true);
  });

  it("opens the renfe.com search page with the route and dates", () => {
    const url = new URL(
      buildHandoffUrl(aRequest({ departureDate: "2027-02-10", isRoundTrip: true, returnDate: "2027-02-12" })),
    );
    expect(url.origin + url.pathname).toBe("https://www.renfe.com/es/es/buscador-billetes");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      origin: "60000",
      destination: "71801",
      "departure-date": "2027-02-10",
      "return-date": "2027-02-12",
    });
  });
});
