export const BOWL_STYLES = [
  "classic",
  "gold",
  "bidet",
  "squat",
  "outhouse",
  "crystal",
  "gaming",
  "sakura_bowl",
  "lava",
  "delft",
  "marble",
  "steampunk",
  "terrazzo",
] as const;
export type BowlStyle = (typeof BOWL_STYLES)[number];

export const TOPPERS = [
  "duck",
  "plunger",
  "cactus",
  "manga",
  "candle",
  "crown",
  "cat",
  "bonsai",
  "trophy",
  "fishbowl",
  "ramen",
  "turntable",
  "maneki",
  "terrarium",
] as const;
export type TopperType = (typeof TOPPERS)[number];

export const BACKDROPS = [
  "subway",
  "nightclub",
  "washlet",
  "haunted",
  "vaporwave",
  "checker",
  "palace",
  "greenhouse",
  "arcade",
] as const;
export type BackdropType = (typeof BACKDROPS)[number];

export const CHAOTIC_POO_TYPES = [
  "classic",
  "golden",
  "spicy",
  "unicorn",
  "ninja",
  "coffee",
  "matcha",
  "ghost",
  "brick",
  "taco",
  "galaxy",
  "boba",
  "icecream",
  "king",
  "ramen_poo",
  "cyber_poo",
  "croissant",
  "sushi",
] as const;

export const WHOLESOME_DROP_TYPES = [
  "rose",
  "sakura",
  "sunflower",
  "soap",
  "ducky",
  "heart",
  "origami",
  "bathbomb",
  "matcha_latte",
  "clover",
] as const;

export const POO_TYPES = [...CHAOTIC_POO_TYPES, ...WHOLESOME_DROP_TYPES] as const;
export type PooType = (typeof POO_TYPES)[number];

export function isWholesomeDrop(type: PooType): boolean {
  return (WHOLESOME_DROP_TYPES as readonly string[]).includes(type);
}

export const GARNISHES = [
  "none",
  "corn",
  "flag",
  "crown",
  "flies",
  "sparkles",
  "halo",
  "bow",
  "sunglasses",
  "cherry",
  "sprout",
  "ribbon",
] as const;
export type GarnishType = (typeof GARNISHES)[number];

export const UNLOCK_MODES = ["instant", "date", "clog"] as const;
export type UnlockMode = (typeof UNLOCK_MODES)[number];

// shortcut: caps simultaneous physics rigid bodies to 100 per batch for mobile 60fps; upgrade to instanced canvas if >100 needed at once
export const POOS_PER_PAGE = 100;
export const MAX_POOS_PER_TOILET = 500;
export const MAX_NAME_LEN = 24;
export const MAX_SENDER_NAME_LEN = 100;
export const MAX_MESSAGE_LEN = 500;
export const MIN_CLOG_GOAL = 3;
export const MAX_CLOG_GOAL = 100;
export const MIN_PIN_LEN = 6;
export const LEGACY_MIN_PIN_LEN = 4; // Backward-compat floor for login on existing 4-char PINs
export const MAX_PIN_LEN = 16;
export const OWNER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_UNLOCK_FUTURE_MS = 366 * 24 * 60 * 60 * 1000;
export const MAX_BODY_BYTES = 8 * 1024;
export const INACTIVE_TTL_DAYS = 30;
export const INACTIVE_TTL_MS = INACTIVE_TTL_DAYS * 24 * 60 * 60 * 1000;
export const POST_UNLOCK_GRACE_MS = 14 * 24 * 60 * 60 * 1000;
export const MIN_VALID_EPOCH_MS = 1_700_000_000_000; // Nov 2023 clock sanity floor

export type ClogTierKey = "clean" | "fresh" | "funky" | "biohazard" | "clogged";

export interface ClogTierInfo {
  level: 0 | 1 | 2 | 3 | 4;
  key: ClogTierKey;
  progress: number;
  waterColor: string;
  hasFlies: boolean;
  hasStink: boolean;
  isOverflowing: boolean;
}

export function getClogTier(pooCount: number): ClogTierInfo {
  const count = Math.max(0, Math.floor(pooCount));
  const progress = Math.min(100, Math.round((count / 20) * 100));

  if (count === 0) {
    return {
      level: 0,
      key: "clean",
      progress: 0,
      waterColor: "#7de2ff",
      hasFlies: false,
      hasStink: false,
      isOverflowing: false,
    };
  }
  if (count <= 4) {
    return {
      level: 1,
      key: "fresh",
      progress,
      waterColor: "#8ed8d2",
      hasFlies: false,
      hasStink: false,
      isOverflowing: false,
    };
  }
  if (count <= 11) {
    return {
      level: 2,
      key: "funky",
      progress,
      waterColor: "#a8c77f",
      hasFlies: true,
      hasStink: false,
      isOverflowing: false,
    };
  }
  if (count <= 19) {
    return {
      level: 3,
      key: "biohazard",
      progress,
      waterColor: "#9eb35b",
      hasFlies: true,
      hasStink: true,
      isOverflowing: false,
    };
  }
  return {
    level: 4,
    key: "clogged",
    progress: 100,
    waterColor: "#8f8d42",
    hasFlies: true,
    hasStink: true,
    isOverflowing: true,
  };
}
