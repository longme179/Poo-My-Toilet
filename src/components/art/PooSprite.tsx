import type { GarnishType, PooType } from "@shared/catalog";

interface PooSpriteProps {
  type: PooType;
  garnish?: GarnishType;
  size?: number;
  locked?: boolean;
  className?: string;
}

const SWIRL_PALETTES: Record<
  Exclude<PooType, "brick" | "ghost">,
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
};

function renderGarnish(garnish: GarnishType) {
  switch (garnish) {
    case "corn":
      return (
        <g>
          <ellipse cx="23" cy="49" rx="3.4" ry="2.5" fill="#ffe14d" stroke="#2b1e16" strokeWidth="1.5" />
          <ellipse cx="44" cy="44" rx="3.2" ry="2.4" fill="#ffd426" stroke="#2b1e16" strokeWidth="1.5" />
          <ellipse cx="38" cy="54" rx="3" ry="2.2" fill="#ffe14d" stroke="#2b1e16" strokeWidth="1.5" />
        </g>
      );
    case "flag":
      return (
        <g>
          <line x1="42" y1="8" x2="42" y2="26" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M42 8 L58 13 L42 18 Z" fill="#ff4769" stroke="#2b1e16" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    case "crown":
      return (
        <path
          d="M23 19 L25 9 L31 14 L34 7 L37 14 L43 9 L45 19 Z"
          fill="#ffd43b"
          stroke="#2b1e16"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case "flies":
      return (
        <g>
          <g transform="translate(10 14)">
            <ellipse cx="-2.5" cy="-2" rx="3" ry="1.8" fill="#dff6ff" stroke="#2b1e16" strokeWidth="1" />
            <ellipse cx="2.5" cy="-2" rx="3" ry="1.8" fill="#dff6ff" stroke="#2b1e16" strokeWidth="1" />
            <circle cx="0" cy="0.5" r="2.2" fill="#2b1e16" />
          </g>
          <g transform="translate(55 18)">
            <ellipse cx="-2.2" cy="-2" rx="2.6" ry="1.6" fill="#dff6ff" stroke="#2b1e16" strokeWidth="1" />
            <ellipse cx="2.2" cy="-2" rx="2.6" ry="1.6" fill="#dff6ff" stroke="#2b1e16" strokeWidth="1" />
            <circle cx="0" cy="0.5" r="2" fill="#2b1e16" />
          </g>
        </g>
      );
    case "sparkles":
      return (
        <g fill="#fff07c" stroke="#2b1e16" strokeWidth="1.3">
          <path d="M12 16 L14 11 L16 16 L21 18 L16 20 L14 25 L12 20 L7 18 Z" />
          <path d="M52 13 L53.5 9 L55 13 L59 14.5 L55 16 L53.5 20 L52 16 L48 14.5 Z" />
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
        {/* Cool sunglasses */}
        <rect x="20" y="34" width="12" height="7" rx="2.5" fill="#1b1512" stroke="#2b1e16" strokeWidth="1.5" />
        <rect x="36" y="34" width="12" height="7" rx="2.5" fill="#1b1512" stroke="#2b1e16" strokeWidth="1.5" />
        <line x1="32" y1="36.5" x2="36" y2="36.5" stroke="#1b1512" strokeWidth="2.2" />
        <line x1="22" y1="36" x2="26" y2="36" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
        <line x1="38" y1="36" x2="42" y2="36" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
        <path d="M30 45 Q35 48 39 44" fill="none" stroke="#2b1e16" strokeWidth="2.3" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "spicy") {
    return (
      <g>
        <path d="M22 33 L29 36 L22 39" fill="none" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M46 33 L39 36 L46 39" fill="none" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="34" cy="45" rx="4.2" ry="5" fill="#2b1e16" />
        <ellipse cx="34" cy="46.5" rx="2.4" ry="2.2" fill="#ff7675" />
        <path d="M52 29 Q56 34 52 38 Q48 34 52 29 Z" fill="#74d8ff" stroke="#2b1e16" strokeWidth="1.4" />
      </g>
    );
  }

  if (type === "ninja") {
    return (
      <g>
        <rect x="17" y="32" width="34" height="7.5" rx="3" fill="#e63946" stroke="#2b1e16" strokeWidth="1.8" />
        <path d="M51 34 L59 31 L57 37 Z" fill="#e63946" stroke="#2b1e16" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="27" cy="41.5" r="2.7" fill="#fff" />
        <circle cx="41" cy="41.5" r="2.7" fill="#fff" />
        <circle cx="27.5" cy="41.5" r="1.4" fill="#18120e" />
        <circle cx="40.5" cy="41.5" r="1.4" fill="#18120e" />
        <line x1="23" y1="38.5" x2="31" y2="40" stroke="#18120e" strokeWidth="2" strokeLinecap="round" />
        <line x1="45" y1="38.5" x2="37" y2="40" stroke="#18120e" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "coffee") {
    return (
      <g>
        <circle cx="26.5" cy="38" r="4.6" fill="#fff" stroke="#2b1e16" strokeWidth="1.8" />
        <circle cx="41.5" cy="38" r="4.6" fill="#fff" stroke="#2b1e16" strokeWidth="1.8" />
        <circle cx="26.5" cy="38" r="1.6" fill="#2b1e16" />
        <circle cx="41.5" cy="38" r="1.6" fill="#2b1e16" />
        <path d="M28 46.5 L31 44.5 L34 46.5 L37 44.5 L40 46.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }

  if (type === "matcha") {
    return (
      <g>
        <path d="M23 38 Q26.5 34 30 38" fill="none" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M38 38 Q41.5 34 45 38" fill="none" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="21" cy="42" r="2.6" fill="#ff9eb5" opacity="0.8" />
        <circle cx="47" cy="42" r="2.6" fill="#ff9eb5" opacity="0.8" />
        <path d="M30 43.5 Q34 47 38 43.5" fill="none" stroke="#2b1e16" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "brick") {
    return (
      <g>
        <line x1="21" y1="30" x2="29" y2="33" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="47" y1="30" x2="39" y2="33" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="26" cy="37" r="2.6" fill="#2b1e16" />
        <circle cx="42" cy="37" r="2.6" fill="#2b1e16" />
        <line x1="28" y1="45" x2="40" y2="45" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "taco") {
    return (
      <g>
        <circle cx="26.5" cy="38" r="3" fill="#2b1e16" />
        <circle cx="25.6" cy="37" r="1" fill="#fff" />
        <path d="M38 38 Q41.5 34.5 45 38" fill="none" stroke="#2b1e16" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M29 44 Q34 48 39 44" fill="none" stroke="#2b1e16" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M33 46 Q35.5 52 38 46 Z" fill="#ff6b9d" stroke="#2b1e16" strokeWidth="1.4" />
      </g>
    );
  }

  // Classic, unicorn, ghost friendly kawaii face
  return (
    <g>
      <circle cx="26.5" cy="38.5" r="3.1" fill="#2b1e16" />
      <circle cx="41.5" cy="38.5" r="3.1" fill="#2b1e16" />
      <circle cx="25.5" cy="37.4" r="1.1" fill="#fff" />
      <circle cx="40.5" cy="37.4" r="1.1" fill="#fff" />
      <circle cx="21" cy="42" r="2.5" fill="#ff8ba7" opacity="0.75" />
      <circle cx="47" cy="42" r="2.5" fill="#ff8ba7" opacity="0.75" />
      <path d="M30 43.5 Q34 47.5 38 43.5" fill="none" stroke="#2b1e16" strokeWidth="2.3" strokeLinecap="round" />
    </g>
  );
}

export function PooSprite({
  type,
  garnish = "none",
  size = 64,
  locked = false,
  className,
}: PooSpriteProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="4 6 60 58"
      className={className}
      aria-hidden="true"
    >
      {type === "spicy" && (
        <path
          d="M12 48 C6 36, 15 26, 18 18 C22 25, 27 12, 34 6 C41 14, 46 24, 50 18 C54 27, 62 37, 56 48 Z"
          fill="#ff9f1c"
          stroke="#2b1e16"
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

      {type === "brick" ? (
        <g>
          <rect
            x="13"
            y="20"
            width="42"
            height="36"
            rx="8"
            fill="#a45c36"
            stroke="#2b1e16"
            strokeWidth="2.6"
          />
          <path d="M16 25 H52" stroke="#c77d54" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
          <line x1="14" y1="38" x2="54" y2="38" stroke="#2b1e16" strokeWidth="1.6" opacity="0.35" />
          <line x1="34" y1="20" x2="34" y2="38" stroke="#2b1e16" strokeWidth="1.6" opacity="0.35" />
        </g>
      ) : type === "ghost" ? (
        <g opacity="0.92">
          <path
            d="M16 54 C14 36, 20 20, 34 13 C48 20, 54 36, 52 54 L46 49 L40 55 L34 49 L28 55 L22 49 Z"
            fill="#d9f4ff"
            stroke="#2b1e16"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M23 26 Q28 20 34 19" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* Classic 3-tier glossy cartoon swirl */}
          <path
            d="M12 49 C12 41, 19 37, 34 37 C49 37, 56 41, 56 49 C56 55, 48 59, 34 59 C20 59, 12 55, 12 49 Z"
            fill={SWIRL_PALETTES[type].base}
            stroke="#2b1e16"
            strokeWidth="2.6"
          />
          <path
            d="M17 38 C17 31, 23 27, 34 27 C45 27, 51 31, 51 38 C51 43, 44 46, 34 46 C24 46, 17 43, 17 38 Z"
            fill={SWIRL_PALETTES[type].mid}
            stroke="#2b1e16"
            strokeWidth="2.6"
          />
          <path
            d="M23 27 C23 21, 29 18, 33 11 C36 17, 45 19, 45 27 C45 31, 40 34, 34 34 C28 34, 23 31, 23 27 Z"
            fill={SWIRL_PALETTES[type].top}
            stroke="#2b1e16"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Glossy highlights */}
          <path
            d="M23 35 Q26 32 30 32"
            fill="none"
            stroke={SWIRL_PALETTES[type].highlight}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M18 47 Q22 44 26 44"
            fill="none"
            stroke={SWIRL_PALETTES[type].highlight}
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
        </g>
      )}

      {renderFace(type)}
      {renderGarnish(garnish)}

      {/* Vector padlock anchored tightly onto the poo silhouette so it NEVER detaches during rotation */}
      {locked && (
        <g transform="translate(41 40)">
          <path
            d="M5 9 V5.5 A4.5 4.5 0 0 1 14 5.5 V9"
            fill="none"
            stroke="#000000"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <rect
            x="2"
            y="8.5"
            width="15"
            height="12.5"
            rx="2.5"
            fill="#ffdc58"
            stroke="#000000"
            strokeWidth="2.5"
          />
          <circle cx="9.5" cy="14.5" r="2" fill="#000000" />
        </g>
      )}
    </svg>
  );
}
