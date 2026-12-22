import { useId } from "react";
import type { GarnishType, PooType } from "@shared/catalog";

interface PooSpriteProps {
  type: PooType;
  garnish?: GarnishType;
  size?: number;
  className?: string;
}

type SwirlPooType =
  | "classic"
  | "golden"
  | "spicy"
  | "unicorn"
  | "ninja"
  | "coffee"
  | "matcha"
  | "taco"
  | "galaxy"
  | "boba"
  | "king"
  | "ramen_poo"
  | "cyber_poo";

const INK = "#111111";

const SWIRL_PALETTES: Record<
  SwirlPooType,
  { deep: string; base: string; mid: string; top: string; highlight: string }
> = {
  classic: { deep: "#582f12", base: "#7e4820", mid: "#9c5c2d", top: "#b8713c", highlight: "#f0b984" },
  golden: { deep: "#9a6204", base: "#cf8b0c", mid: "#f2b824", top: "#ffe066", highlight: "#fff9db" },
  spicy: { deep: "#7a1410", base: "#b42318", mid: "#e03824", top: "#ff5c38", highlight: "#ffbd80" },
  unicorn: { deep: "#43a4d1", base: "#7bdff2", mid: "#c8a2e8", top: "#ff9ec4", highlight: "#fff5fa" },
  ninja: { deep: "#181924", base: "#292b3b", mid: "#3e4157", top: "#565a78", highlight: "#9da2c4" },
  coffee: { deep: "#27140b", base: "#422415", mid: "#633620", top: "#854c2e", highlight: "#d49b72" },
  matcha: { deep: "#2e5424", base: "#4a7d39", mid: "#6ea852", top: "#92cf6e", highlight: "#dff7be" },
  taco: { deep: "#5c3410", base: "#854f1a", mid: "#ab6924", top: "#cf8832", highlight: "#f5c876" },
  galaxy: { deep: "#120c33", base: "#241763", mid: "#432896", top: "#6d42d9", highlight: "#c4b5fd" },
  boba: { deep: "#8a5c38", base: "#b88256", mid: "#d4a072", top: "#ecc196", highlight: "#fff0db" },
  king: { deep: "#4d2911", base: "#73401e", mid: "#94562a", top: "#b36b38", highlight: "#e8b07e" },
  ramen_poo: { deep: "#99280e", base: "#d6451e", mid: "#f26b2e", top: "#ff9c42", highlight: "#ffe29e" },
  cyber_poo: { deep: "#1a1040", base: "#2d1d6e", mid: "#0ea5e9", top: "#38f5d4", highlight: "#fff0f8" },
};

function renderGarnish(garnish: GarnishType) {
  switch (garnish) {
    case "corn":
      return (
        <g>
          <ellipse cx="21.5" cy="50" rx="3.8" ry="2.6" fill="#ffe14d" stroke={INK} strokeWidth="1.5" />
          <ellipse cx="20.5" cy="49.2" rx="1.4" ry="0.9" fill="#fffbeb" />
          <ellipse cx="46.5" cy="50.5" rx="3.5" ry="2.5" fill="#ffd426" stroke={INK} strokeWidth="1.5" />
          <ellipse cx="35.5" cy="54.8" rx="3.2" ry="2.3" fill="#ffe14d" stroke={INK} strokeWidth="1.5" />
        </g>
      );
    case "flag":
      return (
        <g>
          <line x1="43" y1="6" x2="43" y2="27" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M43 7 L60 12.5 L43 18.5 Z" fill="#ff4769" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M46 10.5 L53 12.5 L46 14.5 Z" fill="#fff07c" />
        </g>
      );
    case "crown":
      return (
        <g>
          <path
            d="M22 19 L24.5 8.5 L30.5 14 L34 6.5 L37.5 14 L43.5 8.5 L46 19 Z"
            fill="#ffd43b"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <rect x="22" y="16" width="24" height="3.8" rx="1.2" fill="#f59e0b" stroke={INK} strokeWidth="1.5" />
          <circle cx="34" cy="17.8" r="1.5" fill="#ff4d6d" />
        </g>
      );
    case "flies":
      return (
        <g>
          <g transform="translate(10 14)">
            <ellipse cx="-2.8" cy="-2.2" rx="3.3" ry="1.9" fill="#e0f7ff" stroke={INK} strokeWidth="1.1" />
            <ellipse cx="2.8" cy="-2.2" rx="3.3" ry="1.9" fill="#e0f7ff" stroke={INK} strokeWidth="1.1" />
            <circle cx="0" cy="0.6" r="2.3" fill={INK} />
          </g>
          <g transform="translate(56 18)">
            <ellipse cx="-2.5" cy="-2" rx="2.9" ry="1.7" fill="#e0f7ff" stroke={INK} strokeWidth="1.1" />
            <ellipse cx="2.5" cy="-2" rx="2.9" ry="1.7" fill="#e0f7ff" stroke={INK} strokeWidth="1.1" />
            <circle cx="0" cy="0.6" r="2.1" fill={INK} />
          </g>
        </g>
      );
    case "sparkles":
      return (
        <g fill="#fff07c" stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M12 16 L14.2 10.5 L16.4 16 L22 18.2 L16.4 20.4 L14.2 26 L12 20.4 L6.5 18.2 Z" />
          <path d="M52 13 L53.8 8.5 L55.6 13 L60 14.8 L55.6 16.6 L53.8 21 L52 16.6 L47.5 14.8 Z" />
        </g>
      );
    case "halo":
      return (
        <g>
          <ellipse cx="34" cy="7.5" rx="13.5" ry="3.7" fill="none" stroke={INK} strokeWidth="6" />
          <ellipse cx="34" cy="7.5" rx="13.5" ry="3.7" fill="none" stroke="#ffdc58" strokeWidth="3.5" />
          <path d="M25 6.5 Q34 4.4 43 6.5" fill="none" stroke="#fffbeb" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    case "bow":
      return (
        <g transform="translate(46 19) rotate(14)">
          <path d="M0 0 L-9.5 -6.5 C-11 -2, -11 2, -9.5 6.5 Z" fill="#ff5ca8" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M0 0 L9.5 -6.5 C11 -2, 11 2, 9.5 6.5 Z" fill="#ff5ca8" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="3.2" fill="#ffb3d9" stroke={INK} strokeWidth="1.7" />
        </g>
      );
    case "sunglasses":
      return (
        <g>
          <path d="M16 33 H32 L31 41 C28 43, 21 43, 18 40 Z" fill="#18181b" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M36 33 H52 L50 40 C47 43, 40 43, 37 41 Z" fill="#18181b" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="32" y1="35" x2="36" y2="35" stroke={INK} strokeWidth="2.4" />
          <path d="M19 36 L24 34.5 M39 36 L44 34.5" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "cherry":
      return (
        <g>
          <path d="M37 16 Q42 7 49 8" fill="none" stroke="#15803d" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="47" cy="9.5" rx="4.5" ry="2.2" transform="rotate(-18 47 9.5)" fill="#52e5a8" stroke={INK} strokeWidth="1.4" />
          <circle cx="35.5" cy="17.5" r="6.2" fill="#e63946" stroke={INK} strokeWidth="2" />
          <circle cx="33.5" cy="15.5" r="2" fill="#ffccd5" />
        </g>
      );
    case "sprout":
      return (
        <g>
          <path d="M34 18 Q34 11 34 9.5" stroke="#15803d" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M34 12.5 C26 11.5, 22 6.5, 25 4.2 C30 3.2, 33 7.5, 34 12.5 Z" fill="#52e5a8" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M34 12.5 C42 11.5, 46 6.5, 43 4.2 C38 3.2, 35 7.5, 34 12.5 Z" fill="#22c55e" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    case "ribbon":
      return (
        <g>
          <path d="M14 48 Q34 52 54 48" fill="none" stroke="#ef4444" strokeWidth="5.2" strokeLinecap="round" />
          <path d="M14 48 Q34 52 54 48" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <g transform="translate(34 50)">
            <path d="M0 0 L-8 -5 L-7 5 Z" fill="#ff4d6d" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M0 0 L8 -5 L7 5 Z" fill="#ff4d6d" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="0" cy="0" r="2.8" fill="#ffdc58" stroke={INK} strokeWidth="1.5" />
          </g>
        </g>
      );
    default:
      return null;
  }
}

function renderFace(type: PooType) {
  if (type === "golden") {
    return (
      <g>
        <rect x="19" y="34" width="13" height="7.5" rx="2.8" fill="#18181b" stroke={INK} strokeWidth="1.6" />
        <rect x="36" y="34" width="13" height="7.5" rx="2.8" fill="#18181b" stroke={INK} strokeWidth="1.6" />
        <line x1="32" y1="36.8" x2="36" y2="36.8" stroke="#18181b" strokeWidth="2.4" />
        <path d="M21 36.2 L26.5 36.2 M38 36.2 L43.5 36.2" stroke="#fff7cc" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        <path d="M29.5 45.5 Q35 48.8 39.5 44.5" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "king") {
    return (
      <g>
        <circle cx="25.5" cy="37.5" r="3.2" fill={INK} />
        <circle cx="24.5" cy="36.4" r="1.1" fill="#fff" />
        <circle cx="42.5" cy="37.5" r="5.3" fill="#e0f7ff" stroke="#ffd43b" strokeWidth="2.4" />
        <circle cx="42.5" cy="37.5" r="2.4" fill={INK} />
        <path d="M47.5 39.5 Q51.5 44.5 48 51" fill="none" stroke="#ffd43b" strokeWidth="1.8" strokeLinecap="round" />
        {/* Aristocratic high-contrast silver-ivory waxed mustache */}
        <path
          d="M21 47.2 C24 43.2, 30 43.2, 34 46.2 C38 43.2, 44 43.2, 47 47.2 C43 50.8, 37.5 49.8, 34 47.8 C30.5 49.8, 25 50.8, 21 47.2 Z"
          fill="#f8f4e8"
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  if (type === "galaxy") {
    return (
      <g>
        <path d="M25.5 34.5 L27.3 38.4 L31.2 40 L27.3 41.6 L25.5 45.5 L23.7 41.6 L19.8 40 L23.7 38.4 Z" fill="#ffdc58" stroke={INK} strokeWidth="1" />
        <path d="M42.5 34.5 L44.3 38.4 L48.2 40 L44.3 41.6 L42.5 45.5 L40.7 41.6 L36.8 40 L40.7 38.4 Z" fill="#ffdc58" stroke={INK} strokeWidth="1" />
        <path d="M30.5 47.2 Q34 50.8 37.5 47.2" fill="none" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "spicy") {
    return (
      <g>
        <path d="M21.5 33.5 L29.5 36.5 L21.5 39.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M46.5 33.5 L38.5 36.5 L46.5 39.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="34" cy="45.5" rx="4.5" ry="5.2" fill={INK} />
        <ellipse cx="34" cy="47.2" rx="2.7" ry="2.3" fill="#ff7675" />
        <path d="M52.5 29 Q56.5 34.5 52.5 38.5 Q48.5 34.5 52.5 29 Z" fill="#74d8ff" stroke={INK} strokeWidth="1.5" />
      </g>
    );
  }

  if (type === "ninja") {
    return (
      <g>
        <rect x="16.5" y="32" width="35" height="7.8" rx="3" fill="#e63946" stroke={INK} strokeWidth="1.9" />
        <path d="M51 34 L60 30.5 L57.5 37.5 Z" fill="#e63946" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="30" y="33.5" width="8" height="4.8" rx="1.2" fill="#cbd5e1" stroke={INK} strokeWidth="1.3" />
        <circle cx="27" cy="42.2" r="2.9" fill="#fff" stroke={INK} strokeWidth="1.2" />
        <circle cx="41" cy="42.2" r="2.9" fill="#fff" stroke={INK} strokeWidth="1.2" />
        <circle cx="27.5" cy="42.2" r="1.5" fill={INK} />
        <circle cx="40.5" cy="42.2" r="1.5" fill={INK} />
        <line x1="22.5" y1="39" x2="31" y2="40.5" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
        <line x1="45.5" y1="39" x2="37" y2="40.5" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "coffee") {
    return (
      <g>
        <circle cx="26" cy="38.5" r="4.9" fill="#fff" stroke={INK} strokeWidth="1.9" />
        <circle cx="42" cy="38.5" r="4.9" fill="#fff" stroke={INK} strokeWidth="1.9" />
        <circle cx="26" cy="38.5" r="1.7" fill={INK} />
        <circle cx="42" cy="38.5" r="1.7" fill={INK} />
        <path d="M27.5 47.2 L30.8 45 L34 47.2 L37.2 45 L40.5 47.2" fill="none" stroke="#fff8e7" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }

  if (type === "cyber_poo") {
    return (
      <g>
        {/* Glowing neon cyber visor */}
        <path d="M18 35 H50 L47 42.5 H21 Z" fill="#18181b" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <rect x="22" y="37.2" width="10" height="3.2" fill="#00f5d4" />
        <rect x="36" y="37.2" width="10" height="3.2" fill="#ff007a" />
        <path d="M29 47.5 L32 46 L36 47.5 L39 46" fill="none" stroke="#ffdc58" strokeWidth="2.1" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "ramen_poo") {
    return (
      <g>
        {/* Ramen chef white hachimaki headband raised cleanly above eyes */}
        <rect x="17.5" y="29.2" width="33" height="6" rx="2.5" fill="#fffef7" stroke={INK} strokeWidth="1.8" />
        <circle cx="34" cy="32.2" r="3" fill="#ff6ea9" stroke={INK} strokeWidth="1.3" />
        <circle cx="26" cy="41.2" r="2.9" fill={INK} />
        <circle cx="42" cy="41.2" r="2.9" fill={INK} />
        <circle cx="25.2" cy="40.2" r="1.05" fill="#fff" />
        <circle cx="41.2" cy="40.2" r="1.05" fill="#fff" />
        <path d="M30 46.5 Q34 50.2 38 46.5" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "matcha" || type === "boba") {
    return (
      <g>
        <path d="M22.5 38.5 Q26.5 34 30.5 38.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M37.5 38.5 Q41.5 34 45.5 38.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="20.5" cy="42.5" rx="3" ry="2" fill="#ff8fab" opacity="0.8" />
        <ellipse cx="47.5" cy="42.5" rx="3" ry="2" fill="#ff8fab" opacity="0.8" />
        <path d="M30 44 Q34 47.8 38 44" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "brick") {
    return (
      <g>
        <line x1="20.5" y1="30" x2="29" y2="33.5" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <line x1="47.5" y1="30" x2="39" y2="33.5" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="26" cy="37.5" r="2.8" fill={INK} />
        <circle cx="42" cy="37.5" r="2.8" fill={INK} />
        <circle cx="25.2" cy="36.6" r="0.9" fill="#fff" />
        <circle cx="41.2" cy="36.6" r="0.9" fill="#fff" />
        <line x1="28" y1="45.8" x2="40" y2="45.8" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "taco") {
    return (
      <g>
        <circle cx="26.5" cy="38.5" r="3.2" fill={INK} />
        <circle cx="25.5" cy="37.4" r="1.1" fill="#fff" />
        <path d="M37.5 38.5 Q41.5 34.5 45.5 38.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M29 44.5 Q34 48.5 39 44.5" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M33 46.5 Q35.5 52.8 38.5 46.5 Z" fill="#ff6b9d" stroke={INK} strokeWidth="1.5" />
      </g>
    );
  }

  // Friendly kawaii studio face (classic, unicorn, ghost)
  return (
    <g>
      <circle cx="26" cy="38.8" r="3.4" fill={INK} />
      <circle cx="42" cy="38.8" r="3.4" fill={INK} />
      <circle cx="24.9" cy="37.5" r="1.25" fill="#fff" />
      <circle cx="40.9" cy="37.5" r="1.25" fill="#fff" />
      <circle cx="27.2" cy="39.8" r="0.65" fill="#fff" />
      <circle cx="43.2" cy="39.8" r="0.65" fill="#fff" />
      <ellipse cx="20.5" cy="42.8" rx="3" ry="1.9" fill="#ff8ba7" opacity="0.8" />
      <ellipse cx="47.5" cy="42.8" rx="3" ry="1.9" fill="#ff8ba7" opacity="0.8" />
      <path d="M29.8 44 Q34 48.2 38.2 44" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function renderSpecialOrWholesome(type: Exclude<PooType, SwirlPooType>, uid: string) {
  switch (type) {
    case "brick":
      return (
        <g>
          <rect x="12" y="19" width="44" height="38" rx="8" fill="#a85c34" stroke={INK} strokeWidth="2.7" />
          <path d="M14 48 H54 V51 C54 55, 51 56, 48 56 H20 C16 56, 14 54, 14 51 Z" fill="#7c3e1d" opacity="0.65" />
          <path d="M16 24 H52" stroke="#e29a6d" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
          <line x1="13" y1="38" x2="55" y2="38" stroke={INK} strokeWidth="1.6" opacity="0.3" />
          <line x1="34" y1="19" x2="34" y2="38" stroke={INK} strokeWidth="1.6" opacity="0.3" />
          {renderFace("brick")}
        </g>
      );

    case "ghost":
      return (
        <g opacity="0.95">
          <defs>
            <linearGradient id={`gh-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#d2f3ff" />
              <stop offset="100%" stopColor="#9ce0ff" />
            </linearGradient>
          </defs>
          <path
            d="M15 54 C13 35, 19 19, 34 12 C49 19, 55 35, 53 54 L46.5 49 L40 55.5 L34 49 L28 55.5 L21.5 49 Z"
            fill={`url(#gh-${uid})`}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M22 26 Q27 19 34 17.5" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
          {renderFace("ghost")}
        </g>
      );

    case "icecream":
      return (
        <g>
          {/* Golden waffle cone with cel shading */}
          <path d="M19 38 L49 38 L34 62 Z" fill="#e6a656" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M35 38 L49 38 L34 62 Z" fill="#c78232" opacity="0.45" />
          <path d="M24 44 L44 44 M27 50 L41 50 M31 38 L37 55 M37 38 L31 55" stroke="#8c4f18" strokeWidth="1.5" />
          {/* Glossy dual-flavor soft serve */}
          <path d="M15 37 C15 29, 22 26, 34 26 C46 26, 53 29, 53 37 C53 41.5, 45 43, 34 43 C23 43, 15 41.5, 15 37 Z" fill="#fff5e4" stroke={INK} strokeWidth="2.6" />
          <path d="M20 29 C20 21.5, 27 18.5, 34 11.5 C41 18.5, 48 21.5, 48 29 C48 33.5, 41.5 34.5, 34 34.5 C26.5 34.5, 20 33.5, 20 29 Z" fill="#ff9ebb" stroke={INK} strokeWidth="2.6" />
          <path d="M24 25 Q28 21 33 20" fill="none" stroke="#fff0f6" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="28" cy="34.5" r="2.5" fill={INK} />
          <circle cx="40" cy="34.5" r="2.5" fill={INK} />
          <circle cx="27.2" cy="33.6" r="0.9" fill="#fff" />
          <circle cx="39.2" cy="33.6" r="0.9" fill="#fff" />
          <path d="M31.5 38 Q34 40.5 36.5 38" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case "croissant":
      return (
        <g>
          {/* Flaky golden French butter croissant impostor */}
          <path
            d="M11 45 C10 31, 20 21, 34 21 C48 21, 58 31, 57 45 C56 51, 50 53, 46 49 C42 46, 39 48, 34 48 C29 48, 26 46, 22 49 C18 53, 12 51, 11 45 Z"
            fill="#e59a3c"
            stroke={INK}
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          <path d="M18 27 C23 33, 24 41, 21 48 M50 27 C45 33, 44 41, 47 48" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25 23 C28 31, 28 40, 26 47 M43 23 C40 31, 40 40, 42 47" fill="none" stroke="#9e5a14" strokeWidth="2" strokeLinecap="round" />
          {/* Butter pastry gloss */}
          <path d="M27 26 Q34 23 41 26" fill="none" stroke="#ffe5a3" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="29" cy="36" r="2.6" fill={INK} />
          <circle cx="39" cy="36" r="2.6" fill={INK} />
          <circle cx="28.2" cy="35" r="0.9" fill="#fff" />
          <circle cx="38.2" cy="35" r="0.9" fill="#fff" />
          <path d="M31.5 40.5 Q34 43 36.5 40.5" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
        </g>
      );

    case "sushi":
      return (
        <g>
          {/* Plump cel-shaded sushi rice pillow */}
          <rect x="13" y="34" width="42" height="22" rx="10" fill="#fffef7" stroke={INK} strokeWidth="2.6" />
          <path d="M15 48 H53 C53 53, 49 55, 44 55 H24 C19 55, 15 53, 15 48 Z" fill="#e7dfd0" />
          {/* Glossy marbled salmon fillet draped neatly on top */}
          <path
            d="M10 38 C10 24, 21 19, 34 19 C47 19, 58 24, 58 38 C58 43, 52 44, 46 42 C39 40, 29 40, 22 42 C16 44, 10 43, 10 38 Z"
            fill="#ff7b54"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Authentic salmon fat marbling stripes */}
          <path d="M18 25 L26 39 M28 21 L36 38 M40 21 L48 39" stroke="#ffd8be" strokeWidth="2.8" strokeLinecap="round" opacity="0.88" />
          {/* Crisp dark nori belt sash */}
          <rect x="28" y="19" width="12" height="37" rx="1.5" fill="#1e293b" stroke={INK} strokeWidth="2.3" />
          {/* Kawaii face on rice */}
          <circle cx="22" cy="46" r="2.2" fill={INK} />
          <circle cx="46" cy="46" r="2.2" fill={INK} />
          <circle cx="19" cy="48.5" r="2" fill="#ff8fab" opacity="0.7" />
          <circle cx="49" cy="48.5" r="2" fill="#ff8fab" opacity="0.7" />
        </g>
      );

    case "rose":
      return (
        <g>
          <path d="M34 40 L34 60" stroke="#1e7a34" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M34 51 Q20 48 16 39 Q28 39 34 47 Z" fill="#38c172" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M34 54 Q48 50 52 42 Q40 42 34 50 Z" fill="#22c55e" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          {/* Lush multi-layered crimson velvet rose petals */}
          <circle cx="34" cy="27" r="16.5" fill="#c9182b" stroke={INK} strokeWidth="2.6" />
          <circle cx="33" cy="26" r="13.5" fill="#e63946" stroke={INK} strokeWidth="2" />
          <path
            d="M23 27 C23 18, 45 18, 45 27 C45 36, 27 36, 27 28 C27 22, 40 22, 40 28 C40 31.5, 31.5 31.5, 33 27"
            fill="none"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M23 19 Q29 14 37 15" fill="none" stroke="#ff9eb5" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="43" cy="21" r="2.2" fill="#e0f7ff" stroke={INK} strokeWidth="1.2" />
        </g>
      );

    case "sakura":
      return (
        <g transform="translate(34 36)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M0 0 C-12 -6, -13 -22, -3.5 -25 L0 -20 L3.5 -25 C13 -22, 12 -6, 0 0 Z"
                fill="#ffaad2"
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M0 -4 C-5 -8, -5 -16, 0 -17 C5 -16, 5 -8, 0 -4 Z" fill="#ffe0ef" />
            </g>
          ))}
          <circle cx="0" cy="0" r="8.8" fill="#ffdc58" stroke={INK} strokeWidth="2.3" />
          <circle cx="-3" cy="-1" r="1.7" fill={INK} />
          <circle cx="3" cy="-1" r="1.7" fill={INK} />
          <path d="M-2.6 2.6 Q0 5.4 2.6 2.6" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
        </g>
      );

    case "sunflower":
      return (
        <g transform="translate(34 36)">
          {[18, 54, 90, 126, 162, 198, 234, 270, 306, 342].map((deg) => (
            <ellipse
              key={deg}
              transform={`rotate(${deg})`}
              cx="0"
              cy="-17"
              rx="4.8"
              ry="9.5"
              fill="#f59e0b"
              stroke={INK}
              strokeWidth="2"
            />
          ))}
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
            <ellipse
              key={deg}
              transform={`rotate(${deg})`}
              cx="0"
              cy="-17.5"
              rx="5.2"
              ry="10.2"
              fill="#ffdc58"
              stroke={INK}
              strokeWidth="2.2"
            />
          ))}
          <circle cx="0" cy="0" r="12.5" fill="#78421b" stroke={INK} strokeWidth="2.6" />
          <circle cx="-4" cy="-2" r="2.2" fill={INK} />
          <circle cx="4" cy="-2" r="2.2" fill={INK} />
          <circle cx="-4.7" cy="-2.8" r="0.9" fill="#fff" />
          <circle cx="3.3" cy="-2.8" r="0.9" fill="#fff" />
          <path d="M-4.2 3.2 Q0 7.4 4.2 3.2" fill="none" stroke="#ffdc58" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case "soap":
      return (
        <g>
          {/* Sculpted beveled pastel artisan glycerin soap bar */}
          <rect x="10" y="24" width="48" height="32" rx="12" fill="#f472b6" stroke={INK} strokeWidth="2.6" />
          <rect x="10" y="21" width="48" height="30" rx="12" fill="#ff9ecd" stroke={INK} strokeWidth="2.6" />
          <rect x="17" y="27" width="34" height="18" rx="7" fill="#ffd1e8" stroke={INK} strokeWidth="2" />
          <text x="34" y="39.5" textAnchor="middle" fontSize="10" fontWeight="900" fontFamily="monospace" fill={INK}>
            SOAP
          </text>
          {/* Iridescent glossy soap bubbles */}
          <circle cx="15" cy="17" r="5.5" fill="#b8f4ff" stroke={INK} strokeWidth="1.9" />
          <circle cx="13.2" cy="15.2" r="1.8" fill="#ffffff" />
          <circle cx="53" cy="18" r="4.5" fill="#e0f7ff" stroke={INK} strokeWidth="1.8" />
          <circle cx="51.6" cy="16.6" r="1.4" fill="#ffffff" />
          <circle cx="58" cy="27" r="3" fill="#fff0f6" stroke={INK} strokeWidth="1.5" />
        </g>
      );

    case "ducky":
      return (
        <g>
          <path d="M12 46 C12 37, 20 33, 31 35 C42 35, 49 40, 49 47 C49 54, 41 57, 30 57 C18 57, 11 53, 12 46 Z" fill="#ffdc58" stroke={INK} strokeWidth="2.6" />
          <path d="M21 44 Q29 40 37 46 Q29 52 21 48 Z" fill="#f59e0b" stroke={INK} strokeWidth="2.1" />
          <circle cx="40" cy="29" r="12.5" fill="#ffdc58" stroke={INK} strokeWidth="2.6" />
          <path d="M33 22 A8 8 0 0 1 42 19" fill="none" stroke="#fffbeb" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M51 28 L60 31 L51 35 Z" fill="#ff7a00" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="44" cy="26" r="2.7" fill={INK} />
          <circle cx="43.2" cy="25.1" r="1" fill="#fff" />
          <ellipse cx="41" cy="31" rx="2.8" ry="1.6" fill="#ff77a8" opacity="0.7" />
        </g>
      );

    case "heart":
      return (
        <g>
          <path
            d="M34 58 C17 46, 10 36, 10 25.5 C10 17.5, 16.5 12, 24 12 C29 12, 32 15.5, 34 19.5 C36 15.5, 39 12, 44 12 C51.5 12, 58 17.5, 58 25.5 C58 36, 51 46, 34 58 Z"
            fill="#ff5c8a"
            stroke={INK}
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          <path d="M46 15 C53 16, 56 22, 55 29 C53 38, 44 47, 34 55 C44 46, 50 36, 50 26 C50 20, 48 17, 46 15 Z" fill="#d92b62" opacity="0.5" />
          <path d="M17 24 Q19.5 17 26.5 17" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
          <circle cx="27" cy="32.5" r="2.7" fill={INK} />
          <circle cx="41" cy="32.5" r="2.7" fill={INK} />
          <circle cx="26.2" cy="31.5" r="0.9" fill="#fff" />
          <circle cx="40.2" cy="31.5" r="0.9" fill="#fff" />
          <path d="M30.8 37.5 Q34 41 37.2 37.5" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
        </g>
      );

    case "origami":
      return (
        <g>
          {/* Iconic unmistakable side-profile Japanese Origami Paper Crane */}
          {/* Far back wing */}
          <polygon points="34,36 47,12 29,30" fill="#ff85b3" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Long pointed crane tail extending boldly right */}
          <polygon points="41,42 60,21 48,47" fill="#ff9eb5" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Graceful angled neck + pointed beak extending boldly left clear of wings */}
          <polygon points="24,42 15,20 22,22 29,39" fill="#ff77a8" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="15,20 7,25 18,25" fill="#ffdc58" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          {/* Folded triangular crane body */}
          <polygon points="21,42 35,34 49,42 35,54" fill="#fff5f8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="35" y1="34" x2="35" y2="54" stroke="#f472b6" strokeWidth="1.5" opacity="0.65" />
          {/* Hero front raised origami wing */}
          <polygon points="25,40 34,11 45,39" fill="#ffc4d6" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="34" y1="13" x2="34" y2="39" stroke="#ff77a8" strokeWidth="1.4" opacity="0.7" />
        </g>
      );

    case "bathbomb":
      return (
        <g>
          <defs>
            <linearGradient id={`bb-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ff85b3" />
              <stop offset="50%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <circle cx="34" cy="37" r="21" fill={`url(#bb-${uid})`} stroke={INK} strokeWidth="2.7" />
          {/* Pastel fizz band shifted higher so face pops cleanly below */}
          <path d="M14.5 30.5 Q24 25.5 34 30.5 T53.5 30.5" fill="none" stroke="#ffdc58" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M14.5 30.5 Q24 25.5 34 30.5 T53.5 30.5" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
          {/* Fizzy specular sparkle & orbiting mini fizz bubbles */}
          <path d="M21 23 A15 15 0 0 1 32 18.5" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.82" />
          <circle cx="13" cy="17" r="4.2" fill="#7de2ff" stroke={INK} strokeWidth="1.7" />
          <circle cx="55" cy="19" r="3.4" fill="#ffdc58" stroke={INK} strokeWidth="1.6" />
          {/* Crisp high-readability kawaii face */}
          <circle cx="26.5" cy="41.5" r="3" fill={INK} />
          <circle cx="41.5" cy="41.5" r="3" fill={INK} />
          <circle cx="25.6" cy="40.4" r="1.1" fill="#fff" />
          <circle cx="40.6" cy="40.4" r="1.1" fill="#fff" />
          <ellipse cx="21" cy="45" rx="2.8" ry="1.8" fill="#ff8fab" opacity="0.85" />
          <ellipse cx="47" cy="45" rx="2.8" ry="1.8" fill="#ff8fab" opacity="0.85" />
          <path d="M30.5 46.5 Q34 50 37.5 46.5" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case "matcha_latte":
      return (
        <g>
          {/* Green boba/latte straw */}
          <path d="M37 8 L43 9 L38 28 L33 27 Z" fill="#16a34a" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          {/* Clear domed café lid */}
          <path d="M16 27 A18 14 0 0 1 52 27 Z" fill="#e6faff" stroke={INK} strokeWidth="2.4" />
          {/* Cup body: layered oat milk + emerald ceremonial matcha */}
          <path d="M17 27 H51 L46 58 H22 Z" fill="#fff8eb" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M18.2 35 Q26 39 34 35 T49.8 35 L46 58 H22 Z" fill="#65b864" />
          <path d="M17 27 H51 L46 58 H22 Z" fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          {/* Floating translucent ice cubes */}
          <rect x="23" y="30" width="7" height="6" rx="1.5" transform="rotate(-10 26 33)" fill="#ffffff" stroke={INK} strokeWidth="1.4" opacity="0.88" />
          <rect x="37" y="31" width="7" height="6" rx="1.5" transform="rotate(12 40 34)" fill="#ffffff" stroke={INK} strokeWidth="1.4" opacity="0.88" />
          {/* Rim band + kawaii smile */}
          <rect x="14" y="24.5" width="40" height="4.5" rx="2" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
          <circle cx="28" cy="45" r="2.3" fill={INK} />
          <circle cx="40" cy="45" r="2.3" fill={INK} />
          <path d="M31.5 48.5 Q34 51.2 36.5 48.5" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case "clover":
      return (
        <g>
          {/* Curved lucky stem */}
          <path d="M34 36 Q35 50 42 59" fill="none" stroke="#15803d" strokeWidth="4.2" strokeLinecap="round" />
          <g transform="translate(34 34)">
            {[45, 135, 225, 315].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <path
                  d="M0 0 C-12 -5, -15 -18, -5 -22 C-1 -23, 0 -19, 0 -17 C0 -19, 1 -23, 5 -22 C15 -18, 12 -5, 0 0 Z"
                  fill="#34d399"
                  stroke={INK}
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path d="M0 -6 L0 -14" stroke="#15803d" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
              </g>
            ))}
            {/* Expressive readable kawaii face medallion matching Sakura scale */}
            <circle cx="0" cy="0" r="9.5" fill="#bbf7d0" stroke={INK} strokeWidth="2.2" />
            <circle cx="-3.4" cy="-1.2" r="2.1" fill={INK} />
            <circle cx="3.4" cy="-1.2" r="2.1" fill={INK} />
            <circle cx="-4" cy="-1.9" r="0.8" fill="#fff" />
            <circle cx="2.8" cy="-1.9" r="0.8" fill="#fff" />
            <ellipse cx="-6" cy="2" rx="1.8" ry="1.1" fill="#ff8fab" opacity="0.8" />
            <ellipse cx="6" cy="2" rx="1.8" ry="1.1" fill="#ff8fab" opacity="0.8" />
            <path d="M-3 2.8 Q0 6 3 2.8" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      );
  }
}

export function PooSprite({ type, garnish = "none", size = 64, className }: PooSpriteProps) {
  const uid = useId().replace(/:/g, "");
  const isSwirl = type in SWIRL_PALETTES;
  const pal = isSwirl ? SWIRL_PALETTES[type as SwirlPooType] : null;

  return (
    <svg width={size} height={size} viewBox="3 0 62 64" className={className} aria-hidden="true">
      {/* Subtle bottom grounding shadow so characters pop cleanly inside piles */}
      <ellipse cx="34" cy="59.5" rx="18" ry="3.2" fill="#000000" opacity="0.16" />

      {type === "spicy" && (
        <g>
          <path
            d="M11 49 C5 36, 14 25, 18 16 C22 24, 27 11, 34 6 C41 14, 46 24, 50 17 C55 26, 63 36, 57 49 Z"
            fill="#ff922b"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M16 48 C13 38, 20 29, 24 23 C27 28, 30 19, 34 14 C38 20, 42 28, 45 23 C49 29, 55 38, 52 48 Z"
            fill="#ffe066"
          />
        </g>
      )}

      {(type === "coffee" || type === "ramen_poo") && (
        <g stroke={type === "ramen_poo" ? "#f97316" : "#b08968"} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.92">
          <path d="M23 17 Q20 12 23 8" />
          <path d="M34 14 Q31 9 34 5" />
          <path d="M45 17 Q42 12 45 8" />
        </g>
      )}

      {type === "boba" && (
        <g>
          <path d="M39 8 L46.5 10.5 L40.5 28 L33 25.5 Z" fill="#52e5a8" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
          <line x1="37" y1="15" x2="43.5" y2="17" stroke="#ffffff" strokeWidth="2" />
          <line x1="35.5" y1="21" x2="42" y2="23" stroke="#ffffff" strokeWidth="2" />
        </g>
      )}

      {type === "king" && (
        <g>
          <path d="M6 57 L14 33 L54 33 L62 57 Z" fill="#d90429" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M7.5 53.5 H60.5" stroke="#fffef7" strokeWidth="4.2" strokeDasharray="5 4" />
        </g>
      )}

      {type === "ramen_poo" && (
        <g>
          <line x1="42" y1="25" x2="61" y2="11" stroke="#e0a96d" strokeWidth="3.8" strokeLinecap="round" />
          <line x1="42" y1="25" x2="61" y2="11" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="45" y1="29" x2="62" y2="18" stroke="#e0a96d" strokeWidth="3.8" strokeLinecap="round" />
          <line x1="45" y1="29" x2="62" y2="18" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {isSwirl && pal ? (
        <g>
          <defs>
            <linearGradient id={`sw-${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stopColor={pal.top} />
              <stop offset="52%" stopColor={pal.mid} />
              <stop offset="100%" stopColor={pal.deep} />
            </linearGradient>
          </defs>

          {/* Bottom Swirl Tier with cel-shaded belly */}
          <path
            d="M11 49 C11 40.5, 19 36.5, 34 36.5 C49 36.5, 57 40.5, 57 49 C57 55.5, 48.5 59.5, 34 59.5 C19.5 59.5, 11 55.5, 11 49 Z"
            fill={`url(#sw-${uid})`}
            stroke={INK}
            strokeWidth="2.7"
          />
          <path d="M16 54 C24 58.2, 44 58.2, 52 54 C48 58, 41 59, 34 59 C27 59, 20 58, 16 54 Z" fill={pal.deep} opacity="0.65" />

          {/* Middle Swirl Tier */}
          <path
            d="M16.5 38 C16.5 30.5, 23 26.5, 34 26.5 C45 26.5, 51.5 30.5, 51.5 38 C51.5 43.2, 44.5 46.5, 34 46.5 C23.5 46.5, 16.5 43.2, 16.5 38 Z"
            fill={`url(#sw-${uid})`}
            stroke={INK}
            strokeWidth="2.7"
          />

          {/* Sculpted Top Swirl Peak */}
          <path
            d="M22.5 27 C22.5 20.5, 29 17.5, 33.2 10.5 C36.5 16.8, 45.5 18.8, 45.5 27 C45.5 31.2, 40.5 34.2, 34 34.2 C27.5 34.2, 22.5 31.2, 22.5 27 Z"
            fill={pal.top}
            stroke={INK}
            strokeWidth="2.7"
            strokeLinejoin="round"
          />

          {/* Glossy Vinyl Specular Rim Highlights (cleanly clear of face/cheeks) */}
          <path d="M27.5 23.5 Q30 19.5 33 17" fill="none" stroke={pal.highlight} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M20.5 32.5 Q24 29.8 28.5 29.8" fill="none" stroke={pal.highlight} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M15.5 47.8 Q19 45.2 23.5 45.2" fill="none" stroke={pal.highlight} strokeWidth="2.8" strokeLinecap="round" />

          {/* Unique Material Accents per Swirl Poo */}
          {type === "taco" && (
            <g>
              <circle cx="20.5" cy="51" r="2.5" fill="#4cc968" stroke={INK} strokeWidth="1" />
              <circle cx="47.5" cy="49" r="2.5" fill="#ff4d4d" stroke={INK} strokeWidth="1" />
              <circle cx="34" cy="54.5" r="2.4" fill="#ffd93d" stroke={INK} strokeWidth="1" />
            </g>
          )}
          {type === "boba" && (
            <g fill="#1c1917" stroke={INK} strokeWidth="1">
              <circle cx="19.5" cy="51.5" r="3.3" />
              <circle cx="28.5" cy="54.5" r="3.3" />
              <circle cx="39.5" cy="54.5" r="3.3" />
              <circle cx="48.5" cy="50.5" r="3.3" />
              <circle cx="18.6" cy="50.5" r="1" fill="#fff" stroke="none" />
              <circle cx="27.6" cy="53.5" r="1" fill="#fff" stroke="none" />
              <circle cx="38.6" cy="53.5" r="1" fill="#fff" stroke="none" />
              <circle cx="47.6" cy="49.5" r="1" fill="#fff" stroke="none" />
            </g>
          )}
          {type === "cyber_poo" && (
            <g>
              <rect x="14" y="50.5" width="8" height="2.8" fill="#00f5d4" stroke={INK} strokeWidth="1" />
              <rect x="46" y="50.5" width="8" height="2.8" fill="#ff007a" stroke={INK} strokeWidth="1" />
            </g>
          )}
          {type === "galaxy" && (
            <g>
              <ellipse
                cx="34"
                cy="34"
                rx="26.5"
                ry="7"
                transform="rotate(-14 34 34)"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="3.2"
              />
              <circle cx="18.5" cy="48.5" r="1.8" fill="#ffffff" />
              <circle cx="49.5" cy="50" r="2.1" fill="#ffdc58" />
              <circle cx="34" cy="19.5" r="1.7" fill="#ffffff" />
            </g>
          )}
          {renderFace(type)}
        </g>
      ) : (
        renderSpecialOrWholesome(type as Exclude<PooType, SwirlPooType>, uid)
      )}

      {renderGarnish(garnish)}
    </svg>
  );
}
