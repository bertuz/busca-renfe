"use client";

import { useSearchParams } from "next/navigation";

import { todayInSpain } from "@/lib/dates";
import { readSharedSearch } from "@/lib/renfe/shared-search";
import type { Station } from "@/lib/renfe/station";

import { SearchForm } from "./search-form";

/** Renders in the browser only, so a share link fills the form without a server round trip. */
export function SearchFormFromUrl({ stations }: { stations: Station[] }) {
  const params = useSearchParams();
  const initialSearch = params.size > 0 ? readSharedSearch(params, stations, todayInSpain()) : undefined;
  return <SearchForm stations={stations} initialSearch={initialSearch} />;
}
