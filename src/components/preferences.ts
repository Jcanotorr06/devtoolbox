"use client";

import { useSyncExternalStore } from "react";
import { type ToolId, tools } from "@/tools/catalog";

const favoritesKey = "devtoolbox:favorites";
const themeKey = "devtoolbox:theme";
const preferenceEvent = "devtoolbox:preferences";
const temporaryValues = new Map<string, string>();
const noFavorites: ToolId[] = [];

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferenceEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferenceEvent, callback);
  };
}

function read(key: string, fallback: string) {
  if (temporaryValues.has(key)) return temporaryValues.get(key)!;
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    temporaryValues.delete(key);
  } catch {
    temporaryValues.set(key, value);
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

function readFavorites(): ToolId[] {
  try {
    const value: unknown = JSON.parse(read(favoritesKey, "[]"));
    if (Array.isArray(value))
      return value.filter((id) => tools.some((tool) => tool.id === id));
  } catch {
    return noFavorites;
  }
  return noFavorites;
}

export function useFavorites(): ToolId[] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(favoritesKey, "[]"),
    () => "[]",
  );
  return value === "[]" ? noFavorites : readFavorites();
}

export function toggleFavorite(id: ToolId) {
  const favorites = readFavorites();
  write(
    favoritesKey,
    JSON.stringify(
      favorites.includes(id)
        ? favorites.filter((item) => item !== id)
        : [...favorites, id],
    ),
  );
}

function getTheme() {
  return read(
    themeKey,
    read("theme", "") === "corporate" ? "light" : "dark",
  ) === "light"
    ? "light"
    : "dark";
}

export function useTheme() {
  return useSyncExternalStore(subscribe, getTheme, () => "dark");
}

export function toggleTheme() {
  const theme = getTheme() === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  write(themeKey, theme);
}
