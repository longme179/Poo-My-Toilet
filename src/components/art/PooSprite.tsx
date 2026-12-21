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
  | "king";

const SWIRL_PALETTES: Record<
  SwirlPooType,
  { base: string; mid: string; top: string; highlight: string }
> = {
  classic: { base: "#7a4722", mid: "#92572b", top: "#a96838", highlight: "#c88652" },
  golden: { base: "#c88b12", mid: "#f0b429", top: "#ffd95e", highlight: "#fff5b8" },
  spicy: { base: "#a32219", mid: "#d63626", top: "#f25738", highlight: "#ff9a52" },
  unicorn: { base: "#7bdff2", mid: "#cdb4db", top: "#ffafcc", highlight: "#fff0f6" },
  ninja: { base: "#292a36", mid: "#3b3d4f", top: "#4c4f66", highlight: "#6f738f" },
  coffee: { base: "#3e2214", mid: "#59321e", top: "#73442a", highlight: "#9e6949" },
  matcha: { base: "#4d7c3f", mid: "#6ea352", top: "#8fc46e", highlight: "#c4e89c" },
  taco: { base: "#7c4c1e", mid: "#9e6224", top: "#b87a2e", highlight: "#e09f3e" },
  galaxy: { base: "#1d1447", mid: "#36227a", top: "#5c3cb8", highlight: "#a78bfa" },
  boba: { base: "#b5835a", mid: "#cf9e73", top: "#e6bc94", highlight: "#fae3c6" },
  king: { base: "#6b3e1f", mid: "#854d27", top: "#9e5e32", highlight: "#c48454" },
};

function renderGarnish(garnish: GarnishType) {
  switch (garnish) {
    case "corn":
      return (
        <g>
          <ellipse cx="23" cy="49" rx="3.4" ry="2.5" fill="#ffe14d" stroke="#000" strokeWidth="1.5" />
          <ellipse cx="44" cy="44" rx="3.2" ry="2.4" fill="#ffd426" stroke="#000" strokeWidth="1.5" />
          <ellipse cx="38" cy="54" rx="3" ry="2.2" fill="#ffe14d" stroke="#000" strokeWidth="1.5" />
        </g>
      );
    case "flag":
      return (
        <g>
          <line x1="42" y1="8" x2="42" y2="26" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M42 8 L58 13 L42 18 Z" fill="#ff4769" stroke="#000" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    case "crown":
      return (
        <path
          d="M23 19 L25 9 L31 14 L34 7 L37 14 L43 9 L45 19 Z"
          fill="#ffd43b"
          stroke="#000"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case "flies":
      return (
        <g>
          <g transform="translate(10 14)">
            <ellipse cx="-2.5" cy="-2" rx="3" ry="1.8" fill="#dff6ff" stroke="#000" strokeWidth="1" />
            <ellipse cx="2.5" cy="-2" rx="3" ry="1.8" fill="#dff6ff" stroke="#000" strokeWidth="1" />
            <circle cx="0" cy="0.5" r="2.2" fill="#000" />
          </g>
          <g transform="translate(55 18)">
            <ellipse cx="-2.2" cy="-2" rx="2.6" ry="1.6" fill="#dff6ff" stroke="#000" strokeWidth="1" />
            <ellipse cx="2.2" cy="-2" rx="2.6" ry="1.6" fill="#dff6ff" stroke="#000" strokeWidth="1" />
            <circle cx="0" cy="0.5" r="2" fill="#000" />
          </g>
        </g>
      );
    case "sparkles":
      return (
        <g fill="#fff07c" stroke="#000" strokeWidth="1.3">
          <path d="M12 16 L14 11 L16 16 L21 18 L16 20 L14 25 L12 20 L7 18 Z" />
          <path d="M52 13 L53.5 9 L55 13 L59 14.5 L55 16 L53.5 20 L52 16 L48 14.5 Z" />
        </g>
      );
    case "halo":
      return (
        <ellipse
          cx="34"
          cy="11"
          rx="14"
          ry="4.2"
          fill="none"
          stroke="#ffdc58"
          strokeWidth="4.2"
          style={{ filter: "drop-shadow(0 0 1px #000)" }}
        />
      );
    case "bow":
      return (
        <g transform="translate(45 19) rotate(14)">
          <path d="M0 0 L-9 -6 L-9 6 Z" fill="#ff5ca8" stroke="#000" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M0 0 L9 -6 L9 6 Z" fill="#ff5ca8" stroke="#000" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="3" fill="#ff9ecd" stroke="#000" strokeWidth="1.6" />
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
        <rect x="20" y="34" width="12" height="7" rx="2.5" fill="#1b1512" stroke="#000" strokeWidth="1.5" />
        <rect x="36" y="34" width="12" height="7" rx="2.5" fill="#1b1512" stroke="#000" strokeWidth="1.5" />
        <line x1="32" y1="36.5" x2="36" y2="36.5" stroke="#1b1512" strokeWidth="2.2" />
        <line x1="22" y1="36" x2="26" y2="36" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
        <line x1="38" y1="36" x2="42" y2="36" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
        <path d="M30 45 Q35 48 39 44" fill="none" stroke="#000" strokeWidth="2.3" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "king") {
    return (
      <g>
        {/* Monocle + Royal Mustache */}
        <circle cx="26" cy="38" r="3" fill="#000" />
        <circle cx="42" cy="38" r="5.2" fill="#e0f7ff" stroke="#ffd43b" strokeWidth="2.2" />
        <circle cx="42" cy="38" r="2.4" fill="#000" />
        <path d="M47 40 Q51 45 48 51" fill="none" stroke="#ffd43b" strokeWidth="1.6" />
        <path
          d="M23 46 Q29 41 34 45 Q39 41 45 46 Q41 49 34 47 Q27 49 23 46 Z"
          fill="#2b1e16"
          stroke="#000"
          strokeWidth="1.3"
        />
      </g>
    );
  }

  if (type === "galaxy") {
    return (
      <g>
        <path d="M26 35 L27.5 38.5 L31 40 L27.5 41.5 L26 45 L24.5 41.5 L21 40 L24.5 38.5 Z" fill="#ffdc58" />
        <path d="M42 35 L43.5 38.5 L47 40 L43.5 41.5 L42 45 L40.5 41.5 L37 40 L40.5 38.5 Z" fill="#ffdc58" />
        <path d="M31 47 Q34 50 37 47" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "spicy") {
    return (
      <g>
        <path d="M22 33 L29 36 L22 39" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M46 33 L39 36 L46 39" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="34" cy="45" rx="4.2" ry="5" fill="#000" />
        <ellipse cx="34" cy="46.5" rx="2.4" ry="2.2" fill="#ff7675" />
        <path d="M52 29 Q56 34 52 38 Q48 34 52 29 Z" fill="#74d8ff" stroke="#000" strokeWidth="1.4" />
      </g>
    );
  }

  if (type === "ninja") {
    return (
      <g>
        <rect x="17" y="32" width="34" height="7.5" rx="3" fill="#e63946" stroke="#000" strokeWidth="1.8" />
        <path d="M51 34 L59 31 L57 37 Z" fill="#e63946" stroke="#000" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="27" cy="41.5" r="2.7" fill="#fff" />
        <circle cx="41" cy="41.5" r="2.7" fill="#fff" />
        <circle cx="27.5" cy="41.5" r="1.4" fill="#000" />
        <circle cx="40.5" cy="41.5" r="1.4" fill="#000" />
        <line x1="23" y1="38.5" x2="31" y2="40" stroke="#000" strokeWidth="2" strokeLinecap="round" />
        <line x1="45" y1="38.5" x2="37" y2="40" stroke="#000" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "coffee") {
    return (
      <g>
        <circle cx="26.5" cy="38" r="4.6" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <circle cx="41.5" cy="38" r="4.6" fill="#fff" stroke="#000" strokeWidth="1.8" />
        <circle cx="26.5" cy="38" r="1.6" fill="#000" />
        <circle cx="41.5" cy="38" r="1.6" fill="#000" />
        <path d="M28 46.5 L31 44.5 L34 46.5 L37 44.5 L40 46.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }

  if (type === "matcha" || type === "boba") {
    return (
      <g>
        <path d="M23 38 Q26.5 34 30 38" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M38 38 Q41.5 34 45 38" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="21" cy="42" r="2.6" fill="#ff9eb5" opacity="0.8" />
        <circle cx="47" cy="42" r="2.6" fill="#ff9eb5" opacity="0.8" />
        <path d="M30 43.5 Q34 47 38 43.5" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "brick") {
    return (
      <g>
        <line x1="21" y1="30" x2="29" y2="33" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="47" y1="30" x2="39" y2="33" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="26" cy="37" r="2.6" fill="#000" />
        <circle cx="42" cy="37" r="2.6" fill="#000" />
        <line x1="28" y1="45" x2="40" y2="45" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "taco") {
    return (
      <g>
        <circle cx="26.5" cy="38" r="3" fill="#000" />
        <circle cx="25.6" cy="37" r="1" fill="#fff" />
        <path d="M38 38 Q41.5 34.5 45 38" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M29 44 Q34 48 39 44" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M33 46 Q35.5 52 38 46 Z" fill="#ff6b9d" stroke="#000" strokeWidth="1.4" />
      </g>
    );
  }

  // Classic, unicorn, ghost friendly kawaii face
  return (
    <g>
      <circle cx="26.5" cy="38.5" r="3.1" fill="#000" />
      <circle cx="41.5" cy="38.5" r="3.1" fill="#000" />
      <circle cx="25.5" cy="37.4" r="1.1" fill="#fff" />
      <circle cx="40.5" cy="37.4" r="1.1" fill="#fff" />
      <circle cx="21" cy="42" r="2.5" fill="#ff8ba7" opacity="0.75" />
      <circle cx="47" cy="42" r="2.5" fill="#ff8ba7" opacity="0.75" />
      <path d="M30 43.5 Q34 47.5 38 43.5" fill="none" stroke="#000" strokeWidth="2.3" strokeLinecap="round" />
    </g>
  );
}

function renderWholesomeOrSpecial(type: Exclude<PooType, SwirlPooType>) {
  switch (type) {
    case "brick":
      return (
        <g>
          <rect x="13" y="20" width="42" height="36" rx="8" fill="#a45c36" stroke="#000" strokeWidth="2.6" />
          <path d="M16 25 H52" stroke="#c77d54" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
          <line x1="14" y1="38" x2="54" y2="38" stroke="#000" strokeWidth="1.6" opacity="0.35" />
          <line x1="34" y1="20" x2="34" y2="38" stroke="#000" strokeWidth="1.6" opacity="0.35" />
          {renderFace("brick")}
        </g>
      );
    case "ghost":
      return (
        <g opacity="0.93">
          <path
            d="M16 54 C14 36, 20 20, 34 13 C48 20, 54 36, 52 54 L46 49 L40 55 L34 49 L28 55 L22 49 Z"
            fill="#d9f4ff"
            stroke="#000"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M23 26 Q28 20 34 19" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          {renderFace("ghost")}
        </g>
      );
    case "icecream":
      return (
        <g>
          {/* Waffle cone base */}
          <path d="M20 38 L48 38 L34 61 Z" fill="#e6a85c" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M25 44 L43 44 M28 50 L40 50 M31 38 L37 54 M37 38 L31 54" stroke="#9e6224" strokeWidth="1.5" />
          {/* Innocent soft-serve swirl */}
          <path d="M16 37 C16 30, 22 27, 34 27 C46 27, 52 30, 52 37 C52 41, 45 42, 34 42 C23 42, 16 41, 16 37 Z" fill="#fff3e0" stroke="#000" strokeWidth="2.5" />
          <path d="M21 29 C21 22, 27 19, 34 13 C41 19, 47 22, 47 29 C47 33, 41 34, 34 34 C27 34, 21 33, 21 29 Z" fill="#ffb3c6" stroke="#000" strokeWidth="2.5" />
          <circle cx="28" cy="34" r="2.4" fill="#000" />
          <circle cx="40" cy="34" r="2.4" fill="#000" />
          <path d="M32 37 Q34 39.5 36 37" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "rose":
      return (
        <g>
          <path d="M34 40 L34 60" stroke="#2d9348" strokeWidth="4" strokeLinecap="round" />
          <path d="M34 51 Q21 48 18 40 Q28 40 34 47 Z" fill="#4cc968" stroke="#000" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M34 54 Q47 50 50 43 Q40 43 34 50 Z" fill="#4cc968" stroke="#000" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="34" cy="27" r="15" fill="#e63946" stroke="#000" strokeWidth="2.6" />
          <path d="M24 27 C24 19, 44 19, 44 27 C44 35, 28 35, 28 28 C28 23, 39 23, 39 28 C39 31, 32 31, 33 27" fill="none" stroke="#000" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M24 20 Q29 15 35 16" fill="none" stroke="#ff8fa3" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case "sakura":
      return (
        <g transform="translate(34 36)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              transform={`rotate(${deg})`}
              d="M0 0 C-11 -6, -12 -22, -3 -24 L0 -19 L3 -24 C12 -22, 11 -6, 0 0 Z"
              fill="#ffb3d9"
              stroke="#000"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ))}
          <circle cx="0" cy="0" r="8.5" fill="#ffdc58" stroke="#000" strokeWidth="2.2" />
          <circle cx="-3" cy="-1" r="1.6" fill="#000" />
          <circle cx="3" cy="-1" r="1.6" fill="#000" />
          <path d="M-2.5 2.5 Q0 5 2.5 2.5" fill="none" stroke="#000" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case "sunflower":
      return (
        <g transform="translate(34 36)">
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
            <ellipse
              key={deg}
              transform={`rotate(${deg})`}
              cx="0"
              cy="-17"
              rx="5.5"
              ry="10"
              fill="#ffdc58"
              stroke="#000"
              strokeWidth="2.2"
            />
          ))}
          <circle cx="0" cy="0" r="12" fill="#7c4722" stroke="#000" strokeWidth="2.5" />
          <circle cx="-4" cy="-2" r="2" fill="#000" />
          <circle cx="4" cy="-2" r="2" fill="#000" />
          <circle cx="-4.6" cy="-2.7" r="0.8" fill="#fff" />
          <circle cx="3.4" cy="-2.7" r="0.8" fill="#fff" />
          <path d="M-4 3 Q0 7 4 3" fill="none" stroke="#ffdc58" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "soap":
      return (
        <g>
          <rect x="11" y="23" width="46" height="31" rx="11" fill="#ff9ecd" stroke="#000" strokeWidth="2.6" />
          <rect x="17" y="29" width="34" height="19" rx="7" fill="#ffc2e2" stroke="#000" strokeWidth="2" />
          <text x="34" y="42" textAnchor="middle" fontSize="10" fontWeight="900" fill="#000">
            SOAP
          </text>
          <circle cx="15" cy="18" r="5" fill="#e0f7ff" stroke="#000" strokeWidth="1.8" />
          <circle cx="53" cy="19" r="4" fill="#e0f7ff" stroke="#000" strokeWidth="1.8" />
          <circle cx="57" cy="27" r="2.8" fill="#fff" stroke="#000" strokeWidth="1.5" />
        </g>
      );
    case "ducky":
      return (
        <g>
          <ellipse cx="30" cy="45" rx="18" ry="12" fill="#ffdc58" stroke="#000" strokeWidth="2.6" />
          <circle cx="40" cy="29" r="12" fill="#ffdc58" stroke="#000" strokeWidth="2.6" />
          <path d="M51 28 L60 31 L51 35 Z" fill="#ff7a00" stroke="#000" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="44" cy="26" r="2.5" fill="#000" />
          <circle cx="43.3" cy="25.2" r="0.9" fill="#fff" />
          <path d="M21 44 Q29 40 36 46 Q29 51 21 48 Z" fill="#f5b800" stroke="#000" strokeWidth="2" />
        </g>
      );
    case "heart":
      return (
        <g>
          <path
            d="M34 57 C18 46, 11 36, 11 26 C11 18, 17 13, 24 13 C29 13, 32 16, 34 20 C36 16, 39 13, 44 13 C51 13, 57 18, 57 26 C57 36, 50 46, 34 57 Z"
            fill="#ff5c8a"
            stroke="#000"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M18 24 Q20 18 26 18" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
          <circle cx="27" cy="32" r="2.5" fill="#000" />
          <circle cx="41" cy="32" r="2.5" fill="#000" />
          <path d="M31 37 Q34 40 37 37" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
  }
}

export function PooSprite({ type, garnish = "none", size = 64, className }: PooSpriteProps) {
  const isSwirl = type in SWIRL_PALETTES;

  return (
    <svg width={size} height={size} viewBox="4 6 60 58" className={className} aria-hidden="true">
      {type === "spicy" && (
        <path
          d="M12 48 C6 36, 15 26, 18 18 C22 25, 27 12, 34 6 C41 14, 46 24, 50 18 C54 27, 62 37, 56 48 Z"
          fill="#ff9f1c"
          stroke="#000"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {type === "coffee" && (
        <g stroke="#d6c5b3" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.85">
          <path d="M24 14 Q21 10 24 6" />
          <path d="M34 11 Q31 7 34 3" />
          <path d="M44 14 Q41 10 44 6" />
        </g>
      )}

      {type === "boba" && (
        <g>
          <path d="M38 7 L46 9 L40 28 L33 26 Z" fill="#52e5a8" stroke="#000" strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      )}

      {type === "king" && (
        <path
          d="M10 55 L16 36 L52 36 L58 55 Z"
          fill="#d90429"
          stroke="#000"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}

      {isSwirl ? (
        <g>
          <path
            d="M12 49 C12 41, 19 37, 34 37 C49 37, 56 41, 56 49 C56 55, 48 59, 34 59 C20 59, 12 55, 12 49 Z"
            fill={SWIRL_PALETTES[type as SwirlPooType].base}
            stroke="#000"
            strokeWidth="2.6"
          />
          <path
            d="M17 38 C17 31, 23 27, 34 27 C45 27, 51 31, 51 38 C51 43, 44 46, 34 46 C24 46, 17 43, 17 38 Z"
            fill={SWIRL_PALETTES[type as SwirlPooType].mid}
            stroke="#000"
            strokeWidth="2.6"
          />
          <path
            d="M23 27 C23 21, 29 18, 33 11 C36 17, 45 19, 45 27 C45 31, 40 34, 34 34 C28 34, 23 31, 23 27 Z"
            fill={SWIRL_PALETTES[type as SwirlPooType].top}
            stroke="#000"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M23 35 Q26 32 30 32"
            fill="none"
            stroke={SWIRL_PALETTES[type as SwirlPooType].highlight}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M18 47 Q22 44 26 44"
            fill="none"
            stroke={SWIRL_PALETTES[type as SwirlPooType].highlight}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {type === "taco" && (
            <g>
              <circle cx="21" cy="51" r="2.2" fill="#4cc968" />
              <circle cx="47" cy="49" r="2.2" fill="#ff4d4d" />
              <circle cx="34" cy="54" r="2.1" fill="#ffd93d" />
            </g>
          )}
          {type === "boba" && (
            <g fill="#1c1917" stroke="#000" strokeWidth="1">
              <circle cx="20" cy="51" r="3" />
              <circle cx="29" cy="54" r="3" />
              <circle cx="39" cy="54" r="3" />
              <circle cx="48" cy="50" r="3" />
            </g>
          )}
          {type === "galaxy" && (
            <g>
              <ellipse
                cx="34"
                cy="34"
                rx="26"
                ry="7"
                transform="rotate(-14 34 34)"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="3"
              />
              <circle cx="19" cy="48" r="1.6" fill="#fff" />
              <circle cx="49" cy="50" r="1.8" fill="#ffdc58" />
              <circle cx="34" cy="20" r="1.5" fill="#fff" />
            </g>
          )}
          {renderFace(type)}
        </g>
      ) : (
        renderWholesomeOrSpecial(type as Exclude<PooType, SwirlPooType>)
      )}

      {renderGarnish(garnish)}
    </svg>
  );
}
