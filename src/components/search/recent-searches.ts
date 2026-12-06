"use client";

import { useSyncExternalStore } from "react";

export type RecentRoute = { originKey: string; destinationKey: string };

const STORAGE_KEY = "busca-renfe:recent-routes";
const MAX_RECENT_ROUTES = 4;
const EMPTY: RecentRoute[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedRoutes: RecentRoute[] = EMPTY;

function readRoutes(): RecentRoute[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === cachedRaw) return cachedRoutes;

  cachedRaw = raw;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    cachedRoutes = Array.isArray(parsed) ? (parsed as RecentRoute[]) : EMPTY;
  } catch {
    cachedRoutes = EMPTY;
  }
  return cachedRoutes;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useRecentRoutes(): RecentRoute[] {
  return useSyncExternalStore(subscribe, readRoutes, () => EMPTY);
}

export function rememberRoute(route: RecentRoute) {
  const withoutDuplicate = readRoutes().filter(
    (saved) => saved.originKey !== route.originKey || saved.destinationKey !== route.destinationKey,
  );
  const next = [route, ...withoutDuplicate].slice(0, MAX_RECENT_ROUTES);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

export function forgetRoutes() {
  localStorage.removeItem(STORAGE_KEY);
  listeners.forEach((listener) => listener());
}
