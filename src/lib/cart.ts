"use client";

import { useSyncExternalStore } from "react";

/**
 * What the browser still keeps for the cart now that the cart itself lives on the
 * server (lib/serverCart.ts):
 * - artwork notes per cart line (files aren't uploaded until artwork storage, D-05);
 * - items from the old browser-only cart, shown once so the visitor can add them again.
 */

export type ArtworkNote = { mode: "now" | "later"; files: string[] };

/** An item from the old browser-only cart (before 2026-12-05). */
export type LegacyCartItem = { id: string; slug: string; name: string };

const ARTWORK_KEY = "omp-cart-artwork-v1";
const LEGACY_KEY = "omp-cart-v1";
const EVENT = "omp-cart-local-change";

type Snapshot = { raw: string | null; value: unknown };
const cache = new Map<string, Snapshot>();

function readJson<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: unknown = fallback;
  try {
    value = raw ? JSON.parse(raw) : fallback;
  } catch {
    value = fallback;
  }
  cache.set(key, { raw, value });
  return value as T;
}

function writeJson(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked (private mode): notes last for this page view only.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

const NO_NOTES: Record<string, ArtworkNote> = {};
const NO_ITEMS: LegacyCartItem[] = [];

export function useArtworkNotes(): Record<string, ArtworkNote> {
  return useSyncExternalStore(
    subscribe,
    () => readJson(ARTWORK_KEY, NO_NOTES),
    () => NO_NOTES,
  );
}

export function saveArtworkNote(lineId: string, note: ArtworkNote) {
  writeJson(ARTWORK_KEY, { ...readJson(ARTWORK_KEY, NO_NOTES), [lineId]: note });
}

/** Drops notes for lines no longer in the cart. */
export function pruneArtworkNotes(lineIds: string[]) {
  const notes = readJson(ARTWORK_KEY, NO_NOTES);
  const kept = Object.fromEntries(Object.entries(notes).filter(([id]) => lineIds.includes(id)));
  if (Object.keys(kept).length !== Object.keys(notes).length) writeJson(ARTWORK_KEY, kept);
}

export function useLegacyCart(): LegacyCartItem[] {
  const items = useSyncExternalStore(
    subscribe,
    () => readJson<unknown>(LEGACY_KEY, NO_ITEMS),
    () => NO_ITEMS,
  );
  return Array.isArray(items) ? (items as LegacyCartItem[]) : NO_ITEMS;
}

export function clearLegacyCart() {
  writeJson(LEGACY_KEY, null);
}
