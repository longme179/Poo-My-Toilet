import type { BowlStyle } from "@shared/catalog";

export interface SavedToiletRef {
  slug: string;
  ownerName: string;
  bowlStyle: BowlStyle;
  ownerToken?: string;
}

const LIST_KEY = "pmt_my_toilets";

export function loadSavedToilets(): SavedToiletRef[] {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedToiletRef =>
        Boolean(item && typeof item.slug === "string" && typeof item.ownerName === "string"),
    );
  } catch {
    return [];
  }
}

export function rememberToilet(ref: SavedToiletRef): void {
  try {
    const existing = loadSavedToilets().filter((t) => t.slug !== ref.slug);
    const next = [ref, ...existing].slice(0, 8);
    localStorage.setItem(LIST_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
}

export function forgetToilet(slug: string): void {
  try {
    const next = loadSavedToilets().filter((t) => t.slug !== slug);
    localStorage.setItem(LIST_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
}

export function getSavedOwnerToken(slug: string): string | null {
  const match = loadSavedToilets().find((t) => t.slug === slug);
  return match?.ownerToken ?? null;
}
