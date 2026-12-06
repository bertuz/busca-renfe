import { Suspense } from "react";

import { SearchForm } from "@/components/search/search-form";
import { SearchFormFromUrl } from "@/components/search/search-form-from-url";
import { getStations } from "@/lib/renfe/stations-source";

const STEPS = [
  {
    title: "Todo en una pantalla",
    text: "Origen, destino, fechas, viajeros y opciones sin pasos intermedios.",
  },
  {
    title: "Precios en el calendario",
    text: "Ves el precio más bajo de cada día antes de elegir la fecha.",
  },
  {
    title: "Compra segura en Renfe",
    text: "Al pulsar «Buscar» vas directamente a la lista de trenes de renfe.com.",
  },
];

export default async function Home() {
  const stations = await getStations();

  return (
    <>
      <header className="bg-brand-gradient text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <p className="text-xl font-bold tracking-tight">
            busca<span className="text-white/60">·</span>renfe
          </p>
          <span className="rounded-full border border-white/40 px-3 py-1 text-xs font-medium">Proyecto no oficial</span>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-brand-gradient pb-28">
          <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-12">
            <h1 className="text-3xl font-bold text-white sm:text-5xl">¿A dónde viajas?</h1>
            <p className="mt-2 max-w-xl text-white/85 sm:text-lg">Busca billetes de tren de Renfe en un solo paso.</p>
          </div>
        </section>

        <div className="mx-auto -mt-24 max-w-6xl px-4 sm:px-6">
          <Suspense fallback={<SearchForm stations={stations} />}>
            <SearchFormFromUrl stations={stations} />
          </Suspense>
        </div>

        <section aria-labelledby="how-it-works" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 id="how-it-works" className="sr-only">
            Cómo funciona
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-2xl bg-white p-5">
                <span className="grid size-8 place-items-center rounded-full bg-brand-100 font-bold text-brand-800">
                  {index + 1}
                </span>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="bg-brand-800 text-sm text-white/80">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          Este buscador no está afiliado a Renfe. Los billetes, precios y condiciones son los de{" "}
          <a href="https://www.renfe.com" className="font-semibold text-white underline">
            renfe.com
          </a>
          .
        </div>
      </footer>
    </>
  );
}
