# busca-renfe

Unofficial, single-step search page for Renfe train tickets. The user picks the route, dates, travelers and
options on one screen, sees the cheapest price per day in the calendar, and lands directly on the Renfe train list.
Ticket selection and payment stay on renfe.com.

## Why

The renfe.com search needs two screens (home → `/es/es/buscador-billetes`) before it reaches the sales web.
Step 2 hides travelers, options and the promo code behind modals, and the search button is disabled until every
field is valid, without saying why.

## How renfe.com works (analysed on 2026-12-06)

```mermaid
sequenceDiagram
    participant U as User
    participant H as renfe.com home (step 1)
    participant S as renfe.com/buscador-billetes (step 2)
    participant O as venta.renfe.com (legacy sales web)
    participant N as venta.rsv.renfe.com (new sales system)
    U->>H: origin + destination
    H->>S: GET ?origin&destination&departure-date
    U->>S: trip type, dates, travelers, options, promo code
    alt departure < threshold (2027-01-25)
        S->>O: POST /vol/buscarTren.do (form fields)
    else departure >= threshold
        S->>N: sets userSearchContext cookie on .renfe.com, then redirects
    end
```

- **Stations**: `estacionesEstaticas.js` (ISO-8859-1) defines `estacionesEstatico` (about 1,360 stations) and
  `estacionesDestacada` (featured). The `clave` field (`0071,60000,00600`) is the value the legacy web expects.
- **Legacy POST**: `buscarTren.do` accepts a cross-origin form POST without any token. The exact field list is
  in `src/lib/renfe/search-request.ts` and covered by tests.
- **Price calendar**: `wsrestcorp.renfe.es/api/wsrviajeros/vhi_priceCalendar` rejects browser requests from
  other origins, so `/api/prices` calls it from the server. It has no data for some routes and stops at the
  threshold date.
- **New sales system**: it reads the search from a `.renfe.com` cookie that another domain cannot set. For
  departures on or after the threshold, the legacy web answers "not available". So we open
  `renfe.com/es/es/buscador-billetes` with `origin`, `destination`, `departure-date` and `return-date`
  filled in. The user only presses «Buscar billetes» there. Travelers and options are not transferred.

## Architecture

```mermaid
flowchart TD
    Page["app/page.tsx — static, revalidated daily"] -->|"getStations() 'use cache'"| Stations["renfe.com estacionesEstaticas.js"]
    Page -->|"stations as props"| Form["SearchForm (client)"]
    Form -->|"GET /api/prices?origin&destination&month"| Prices["app/api/prices/route.ts"]
    Prices -->|"POST, cached 1 hour"| PriceApi["wsrestcorp vhi_priceCalendar"]
    Form -->|"departure < threshold: hidden form POST"| Legacy["venta.renfe.com/vol/buscarTren.do"]
    Form -->|"departure >= threshold: redirect"| Step2["renfe.com/es/es/buscador-billetes"]
```

| Path | Purpose |
| --- | --- |
| `src/lib/renfe/` | Renfe contract: stations parsing and search, request validation, legacy POST and hand-off URL |
| `src/lib/dates.ts` | `YYYY-MM-DD` date helpers in the Europe/Madrid calendar |
| `src/components/search/` | Form UI: station combobox, price calendar, travelers, options, recent searches |
| `docs/analysis/` | Screenshots of the original flow and of this app |

## Features

- One screen, mobile first (pickers open as bottom sheets on small screens).
- Accent-insensitive station search with keyboard support (WAI-ARIA combobox), city groups and popular stations.
- Swap origin and destination.
- Calendar with the cheapest price per day and quick picks (today, tomorrow, Friday, Sunday).
- Travelers, preferences (direct only, dog, bike, wheelchair space, assistance), departure hour and promo code.
- Recent routes (stored in `localStorage`) and shareable links: `/?origen=60000&destino=71801&ida=2026-12-20`.

## Development

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # unit tests (Vitest)
pnpm lint
pnpm typecheck
pnpm build
```

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `NEXT_PUBLIC_RENFE_THRESHOLD_DATE` | `2027-01-25` | First departure date sold only by the new sales system. Renfe publishes it as `data-threshold-date` on the search form of renfe.com. |

## Deploy

Import the repository in Vercel. No environment variables are required.

Usage and performance are measured with [Vercel Web Analytics](https://vercel.com/docs/analytics) and
[Speed Insights](https://vercel.com/docs/speed-insights) (cookieless, so no consent banner is needed).
Enable both in the project dashboard (**Analytics** and **Speed Insights** tabs); the scripts only send data
from deployments on Vercel, not from `pnpm dev`.

## Known limits

- Renfe can change any of these private endpoints without notice. The unit tests pin the contract that was
  captured; a manual end-to-end search is the only real check.
- For departures served by the new sales system, travelers and options must be entered again on renfe.com.
- Prices for those dates need the new calendar API (`api.rsv.renfe.com/.../journey-search/calendar`, bearer
  token plus API key); it is not integrated yet.
