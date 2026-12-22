import type { BowlStyle } from "@shared/catalog";

/** Public metadata only — NEVER persist ownerToken or secrets in localStorage */
export interface SavedToiletRef {
  slug: string;
  ownerName: string;
  bowlStyle: BowlStyle;
}

const LIST_KEY = "pmt_my_toilets";

export function loadSavedToilets(): SavedToiletRef[] {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    let scrubbedLegacyToken = false;
    const clean: SavedToiletRef[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.slug !== "string" || typeof rec.ownerName !== "string") continue;
      if ("ownerToken" in rec) scrubbedLegacyToken = true;
      clean.push({
        slug: rec.slug,
        ownerName: rec.ownerName,
        bowlStyle: rec.bowlStyle as BowlStyle,
      });
    }
    if (scrubbedLegacyToken) {
      localStorage.setItem(LIST_KEY, JSON.stringify(clean));
    }
    return clean;
  } catch {
    return [];
  }
}

export function rememberToilet(ref: SavedToiletRef): void {
  try {
    const safe: SavedToiletRef = {
      slug: ref.slug,
      ownerName: ref.ownerName,
      bowlStyle: ref.bowlStyle,
    };
    const existing = loadSavedToilets().filter((t) => t.slug !== safe.slug);
    const next = [safe, ...existing].slice(0, 8);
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
