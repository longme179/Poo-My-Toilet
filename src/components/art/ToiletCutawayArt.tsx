import type { BowlStyle } from "@shared/catalog";
import { FLOOR_Y } from "../../lib/toiletPhysics";

export interface BowlVisualTheme {
  tankBase: string;
  tankShade: string;
  shellBase: string;
  shellShade: string;
  rimBase: string;
  cavityTop: string;
  cavityDeep: string;
  cutEdge: string;
  pipeLight: string;
  pipeDark: string;
  accent: string;
  metalLight: string;
  metalMid: string;
  metalDark: string;
  textureOpacity: number;
  isDarkShell?: boolean;
}

export const BOWL_THEMES: Record<BowlStyle, BowlVisualTheme> = {
  classic: {
    tankBase: "#ffffff",
    tankShade: "#d9e6f2",
    shellBase: "#ffffff",
    shellShade: "#dce7f2",
    rimBase: "#f8fbfe",
    cavityTop: "#eef5fb",
    cavityDeep: "#c8dce9",
    cutEdge: "#e4eef6",
    pipeLight: "#e3ecf4",
    pipeDark: "#b9cade",
    accent: "#ffdc58",
    metalLight: "#f8fafc",
    metalMid: "#cbd5e1",
    metalDark: "#64748b",
    textureOpacity: 0.45,
  },
  gold: {
    tankBase: "#ffd94a",
    tankShade: "#cc8b08",
    shellBase: "#ffe066",
    shellShade: "#d4940e",
    rimBase: "#fff3bf",
    cavityTop: "#fff8db",
    cavityDeep: "#ecd07b",
    cutEdge: "#f5c438",
    pipeLight: "#f4c430",
    pipeDark: "#b87b08",
    accent: "#ff6b9d",
    metalLight: "#fff4b8",
    metalMid: "#f5b800",
    metalDark: "#9a6300",
    textureOpacity: 0.88,
  },
  bidet: {
    tankBase: "#edf2ff",
    tankShade: "#bac8ff",
    shellBase: "#f3f6ff",
    shellShade: "#c6d3ff",
    rimBase: "#ffffff",
    cavityTop: "#f0ebff",
    cavityDeep: "#d0c2f7",
    cutEdge: "#dce6ff",
    pipeLight: "#c8d6ff",
    pipeDark: "#8da2f2",
    accent: "#4cc9f0",
    metalLight: "#e0f7ff",
    metalMid: "#94a3b8",
    metalDark: "#475569",
    textureOpacity: 0.78,
  },
  squat: {
    tankBase: "#dff3e7",
    tankShade: "#9dcbb2",
    shellBase: "#e8f6ee",
    shellShade: "#b3d9c3",
    rimBase: "#f5fcf8",
    cavityTop: "#e2f2e8",
    cavityDeep: "#add0bc",
    cutEdge: "#cde6d7",
    pipeLight: "#c4decb",
    pipeDark: "#8ab39a",
    accent: "#ff922b",
    metalLight: "#fef3c7",
    metalMid: "#d9a036",
    metalDark: "#8c5b10",
    textureOpacity: 0.86,
  },
  outhouse: {
    tankBase: "#c7864d",
    tankShade: "#80491e",
    shellBase: "#ce9058",
    shellShade: "#8c5326",
    rimBase: "#dfa56e",
    cavityTop: "#edd0ae",
    cavityDeep: "#c69c6d",
    cutEdge: "#b3733c",
    pipeLight: "#9e6231",
    pipeDark: "#633814",
    accent: "#ffdc58",
    metalLight: "#9ca3af",
    metalMid: "#52525b",
    metalDark: "#27272a",
    textureOpacity: 0.92,
  },
  crystal: {
    tankBase: "#b8f6fe",
    tankShade: "#38bdf8",
    shellBase: "#cffafe",
    shellShade: "#67e8f9",
    rimBase: "#ecfeff",
    cavityTop: "#e6f9ff",
    cavityDeep: "#93e5fb",
    cutEdge: "#a5f3fc",
    pipeLight: "#8ce9fb",
    pipeDark: "#38bdf8",
    accent: "#38bdf8",
    metalLight: "#ffffff",
    metalMid: "#bae6fd",
    metalDark: "#0284c7",
    textureOpacity: 0.9,
  },
  gaming: {
    tankBase: "#27272e",
    tankShade: "#141418",
    shellBase: "#26262f",
    shellShade: "#14141a",
    rimBase: "#4c4c5c",
    cavityTop: "#423a70",
    cavityDeep: "#252046",
    cutEdge: "#56566a",
    pipeLight: "#5a5a70",
    pipeDark: "#2c2c38",
    accent: "#00f5d4",
    metalLight: "#a5f3fc",
    metalMid: "#64748b",
    metalDark: "#1e293b",
    textureOpacity: 0.94,
    isDarkShell: true,
  },
  sakura_bowl: {
    tankBase: "#ffdbe9",
    tankShade: "#f48fb8",
    shellBase: "#ffe5f0",
    shellShade: "#f7a8c8",
    rimBase: "#fff5f9",
    cavityTop: "#fff2f7",
    cavityDeep: "#f9cce0",
    cutEdge: "#ffd4e5",
    pipeLight: "#f9b5d1",
    pipeDark: "#e574a4",
    accent: "#86efac",
    metalLight: "#fff6cc",
    metalMid: "#eab308",
    metalDark: "#92600a",
    textureOpacity: 0.9,
  },
  lava: {
    tankBase: "#3b3432",
    tankShade: "#1d1817",
    shellBase: "#463d39",
    shellShade: "#241e1c",
    rimBase: "#6e5c55",
    cavityTop: "#6d3423",
    cavityDeep: "#3d180d",
    cutEdge: "#7c4a35",
    pipeLight: "#a8441e",
    pipeDark: "#541d0a",
    accent: "#ff5a1f",
    metalLight: "#fdba74",
    metalMid: "#b45309",
    metalDark: "#451a03",
    textureOpacity: 0.95,
    isDarkShell: true,
  },
  delft: {
    tankBase: "#f4f7fc",
    tankShade: "#bfdbfe",
    shellBase: "#f8fafd",
    shellShade: "#c7dcf8",
    rimBase: "#ffffff",
    cavityTop: "#f1f6fd",
    cavityDeep: "#c9dcf4",
    cutEdge: "#dbeafe",
    pipeLight: "#dbeafe",
    pipeDark: "#60a5fa",
    accent: "#2563eb",
    metalLight: "#fff6cc",
    metalMid: "#eab308",
    metalDark: "#8a5a08",
    textureOpacity: 0.92,
  },
  marble: {
    tankBase: "#fafafa",
    tankShade: "#cbd5e1",
    shellBase: "#ffffff",
    shellShade: "#d4dce6",
    rimBase: "#ffffff",
    cavityTop: "#f5f7fa",
    cavityDeep: "#d4dde8",
    cutEdge: "#e5e9f0",
    pipeLight: "#e2e8f0",
    pipeDark: "#b0bccb",
    accent: "#eab308",
    metalLight: "#fff4b8",
    metalMid: "#eab308",
    metalDark: "#854d0e",
    textureOpacity: 0.94,
  },
  steampunk: {
    tankBase: "#c97b42",
    tankShade: "#7c3f16",
    shellBase: "#d48a4e",
    shellShade: "#8a481a",
    rimBase: "#e5a365",
    cavityTop: "#e8c8a2",
    cavityDeep: "#b58554",
    cutEdge: "#c47c3e",
    pipeLight: "#d9924c",
    pipeDark: "#7a3d14",
    accent: "#2dd4bf",
    metalLight: "#fde68a",
    metalMid: "#d97706",
    metalDark: "#78350f",
    textureOpacity: 0.94,
  },
  terrazzo: {
    tankBase: "#f7f1e6",
    tankShade: "#dfd3c0",
    shellBase: "#faf5ec",
    shellShade: "#e4d8c6",
    rimBase: "#fffdf8",
    cavityTop: "#f7f2e8",
    cavityDeep: "#dcd0bc",
    cutEdge: "#efe6d8",
    pipeLight: "#e6dccb",
    pipeDark: "#bfb19a",
    accent: "#ff77a8",
    metalLight: "#fef3c7",
    metalMid: "#d9a036",
    metalDark: "#8c5b10",
    textureOpacity: 0.92,
  },
};

const INK = "#111111";

const STRAP_PATH =
  "M236 326 L236 364 C236 383, 224 388, 215 373 C206 356, 198 344, 186 346 C174 348, 172 364, 176 384 L179 414 L208 414 L205 382 C204 373, 210 373, 215 383 C226 406, 282 408, 282 366 L282 326 Z";

/** Reusable SVG defs for textured material fill, cel-shading gradients & metallic hardware */
export function ToiletSvgDefs({ bowlStyle, uid }: { bowlStyle: BowlStyle; uid: string }) {
  const th = BOWL_THEMES[bowlStyle];
  return (
    <defs>
      <pattern
        id={`tex-${uid}`}
        width="128"
        height="128"
        patternUnits="userSpaceOnUse"
      >
        <rect width="128" height="128" fill={th.tankBase} />
        <image
          href={`/assets/textures/${bowlStyle}.webp`}
          x="0"
          y="0"
          width="128"
          height="128"
          preserveAspectRatio="xMidYMid slice"
          opacity={th.textureOpacity}
        />
      </pattern>

      <linearGradient id={`tank-shade-${uid}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#000000" stopOpacity={th.isDarkShell ? "0.34" : "0.18"} />
        <stop offset="16%" stopColor="#ffffff" stopOpacity={th.isDarkShell ? "0.14" : "0.38"} />
        <stop offset="32%" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="82%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
      </linearGradient>

      <linearGradient id={`bowl-cavity-${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stopColor={th.cavityDeep} />
        <stop offset="45%" stopColor={th.cavityTop} />
        <stop offset="100%" stopColor={th.cavityDeep} />
      </linearGradient>

      <linearGradient id={`shell-shade-${uid}`} x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={th.isDarkShell ? "0.08" : "0.24"} />
        <stop offset="45%" stopColor="#000000" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity={th.isDarkShell ? "0.42" : "0.22"} />
      </linearGradient>

      <linearGradient id={`pipe-grad-${uid}`} x1="0" y1="0" x2="1" y2="0.6">
        <stop offset="0%" stopColor={th.pipeDark} />
        <stop offset="42%" stopColor={th.pipeLight} />
        <stop offset="78%" stopColor={th.pipeLight} />
        <stop offset="100%" stopColor={th.pipeDark} />
      </linearGradient>

      <linearGradient id={`metal-${uid}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={th.metalDark} />
        <stop offset="35%" stopColor={th.metalLight} />
        <stop offset="70%" stopColor={th.metalMid} />
        <stop offset="100%" stopColor={th.metalDark} />
      </linearGradient>

      <linearGradient id={`bolt-brass-${uid}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fff3b0" />
        <stop offset="50%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#854d0e" />
      </linearGradient>

      <clipPath id={`strap-clip-${uid}`}>
        <path d={STRAP_PATH} />
      </clipPath>
    </defs>
  );
}

/** Layer 1: Sculpted Architectural Back Cutaway Toilet (supply valve, tapered tank, flared pedestal, S-trap & inner glazed cavity) */
export function ToiletCutawayBack({
  bowlStyle,
  uid,
  waterColor = "#7de2ff",
}: {
  bowlStyle: BowlStyle;
  uid: string;
  waterColor?: string;
}) {
  const th = BOWL_THEMES[bowlStyle];
  const texFill = `url(#tex-${uid})`;
  const metalFill = `url(#metal-${uid})`;

  return (
    <g>
      {/* Soft Floor Contact Grounding Shadow */}
      <ellipse cx="246" cy={FLOOR_Y + 3} rx="124" ry="8" fill="#000000" opacity="0.22" />
      {bowlStyle === "gaming" && (
        <ellipse cx="250" cy={FLOOR_Y + 2} rx="108" ry="6" fill="#00f5d4" opacity="0.34" />
      )}

      {/* Chrome / Brass Wall Water Supply Pipe & Shutoff Angle Valve anchored flush to left wall x=0 */}
      {bowlStyle !== "squat" && (
        <g>
          {/* Vertical supply riser descending from tank underside to shutoff valve */}
          <rect x="46" y="220" width="9" height="126" fill={metalFill} stroke={INK} strokeWidth="2.4" />
          {/* Upper tank compression hex nut */}
          <rect x="42" y="225" width="17" height="9" rx="2" fill={metalFill} stroke={INK} strokeWidth="2.2" />
          {/* Lower valve compression hex nut */}
          <rect x="42" y="335" width="17" height="9" rx="2" fill={metalFill} stroke={INK} strokeWidth="2.2" />
          {/* Horizontal supply pipe anchored solidly into left bathroom wall (x=0) */}
          <rect x="0" y="347" width="53" height="10" fill={metalFill} stroke={INK} strokeWidth="2.4" />
          {/* Wall escutcheon collar flush against left wall */}
          <path d="M0 338 L7 338 C10 338, 11 344, 11 352 C11 360, 10 366, 7 366 L0 366 Z" fill={metalFill} stroke={INK} strokeWidth="2.4" />
          {/* Shutoff valve tee body & ribbed wheel handle */}
          <circle cx="51" cy="352" r="8.5" fill={metalFill} stroke={INK} strokeWidth="2.4" />
          <ellipse cx="66" cy="352" rx="5.5" ry="12" fill={th.metalLight} stroke={INK} strokeWidth="2.4" />
          <line x1="66" y1="344" x2="66" y2="360" stroke={INK} strokeWidth="1.8" />
        </g>
      )}

      {/* LEFT TANK — High-mounted Squat Cistern vs Sculpted Tapered Seated Tank */}
      {bowlStyle === "squat" ? (
        <g>
          {/* Sculpted high wall-mounted celadon cistern */}
          <path
            d="M27 104 L145 104 L141 160 C140 166, 134 170, 128 170 L44 170 C38 170, 32 166, 31 160 Z"
            fill={texFill}
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M27 104 L145 104 L141 160 C140 166, 134 170, 128 170 L44 170 C38 170, 32 166, 31 160 Z"
            fill={`url(#tank-shade-${uid})`}
          />
          {/* Sculpted cistern lid */}
          <path
            d="M22 98 C22 93, 27 91, 34 91 L138 91 C145 91, 150 94, 150 99 L150 106 L22 106 Z"
            fill={th.rimBase}
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          {/* Gleaming brass down-pipe with elbow connecting directly into upper squat rim flush inlet */}
          <path
            d="M78 170 L78 214 C78 224, 86 229, 98 229 L158 229 L158 213 L98 213 C95 213, 94 211, 94 208 L94 170 Z"
            fill={metalFill}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="74" y="170" width="24" height="9" rx="2" fill={metalFill} stroke={INK} strokeWidth="2.4" />
          <rect x="131" y="209" width="9" height="24" rx="2" fill={metalFill} stroke={INK} strokeWidth="2.2" />
          {/* Brass pull-chain & glazed ceramic teardrop pull handle */}
          <line x1="136" y1="170" x2="136" y2="210" stroke={INK} strokeWidth="2.4" strokeDasharray="3.5 3" />
          <path
            d="M136 208 C142 214, 143 224, 136 227 C129 224, 130 214, 136 208 Z"
            fill={th.accent}
            stroke={INK}
            strokeWidth="2.4"
          />
        </g>
      ) : (
        <g>
          {/* Gaming carbon-fiber aero spoiler wing behind left tank */}
          {bowlStyle === "gaming" && (
            <g>
              <path
                d="M20 112 L4 88 L19 88 L30 104 Z"
                fill="#ff007a"
                stroke={INK}
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path
                d="M14 96 L24 96 L27 102 L17 102 Z"
                fill="#00f5d4"
                stroke={INK}
                strokeWidth="1.6"
              />
            </g>
          )}

          {/* Sculpted slightly tapered ceramic tank body */}
          <path
            d="M24 111 L148 111 L143 213 C142 221, 136 225, 128 225 L40 225 C32 225, 27 220, 26 212 Z"
            fill={texFill}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          {/* Cel-shading depth + ceramic glaze specular highlight */}
          <path
            d="M24 111 L148 111 L143 213 C142 221, 136 225, 128 225 L40 225 C32 225, 27 220, 26 212 Z"
            fill={`url(#tank-shade-${uid})`}
          />
          <path
            d="M36 122 L37 210"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity={th.isDarkShell ? "0.18" : "0.68"}
          />

          {/* Overhanging contoured porcelain tank lid with front nose bevel */}
          <path
            d="M18 103 C18 96, 24 94, 34 94 L138 94 C148 94, 154 98, 154 105 C154 110, 151 113, 146 113 L23 113 C20 113, 18 110, 18 103 Z"
            fill={texFill}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path
            d="M26 99 L136 99"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
            opacity={th.isDarkShell ? "0.22" : "0.75"}
          />

          {/* Signature Tank Hardware & Ornamental Details (below flush button area y=156..216) */}
          {bowlStyle === "outhouse" && (
            <g>
              {/* Forged iron strap hinges + warm amber crescent moon emblem */}
              <rect x="24" y="160" width="24" height="8" rx="1.5" fill="#27272a" stroke={INK} strokeWidth="2" />
              <rect x="26" y="200" width="22" height="8" rx="1.5" fill="#27272a" stroke={INK} strokeWidth="2" />
              <path
                d="M94 166 A16 16 0 1 0 94 198 A11 11 0 1 1 94 166 Z"
                fill="#ffdc58"
                stroke={INK}
                strokeWidth="2.5"
              />
            </g>
          )}
          {bowlStyle === "gold" && (
            <g>
              <circle cx="86" cy="182" r="17" fill="#fff3bf" stroke={INK} strokeWidth="2.4" opacity="0.92" />
              <path
                d="M86 168 L89.5 178 L100 182 L89.5 186 L86 196 L82.5 186 L72 182 L82.5 178 Z"
                fill="#ff6b9d"
                stroke={INK}
                strokeWidth="2"
              />
            </g>
          )}
          {bowlStyle === "gaming" && (
            <g>
              {/* Multi-segment glowing RGB LED lightbar */}
              <rect x="36" y="174" width="96" height="12" rx="3" fill="#09090b" stroke={INK} strokeWidth="2.2" />
              <rect x="39" y="177" width="30" height="6" rx="1.5" fill="#00f5d4" />
              <rect x="70" y="177" width="30" height="6" rx="1.5" fill="#ff007a" />
              <rect x="101" y="177" width="28" height="6" rx="1.5" fill="#fee440" />
            </g>
          )}
          {bowlStyle === "delft" && (
            <g>
              {/* Classic Ming cobalt border bands along lid & lower tank */}
              <line x1="25" y1="115" x2="147" y2="115" stroke="#1d4ed8" strokeWidth="3.5" opacity="0.85" />
              <line x1="30" y1="216" x2="140" y2="216" stroke="#1d4ed8" strokeWidth="3.5" opacity="0.85" />
            </g>
          )}
          {bowlStyle === "marble" && (
            <g>
              {/* Luminous Kintsugi gold highlight hairline */}
              <path
                d="M44 164 L76 184 L106 174 L132 204"
                fill="none"
                stroke="#f5c430"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M44 164 L76 184 L106 174 L132 204"
                fill="none"
                stroke="#fff7cc"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </g>
          )}
          {bowlStyle === "steampunk" && (
            <g transform="translate(86 184)">
              {/* Working Victorian brass analog pressure gauge! */}
              <circle cx="0" cy="0" r="19" fill={`url(#bolt-brass-${uid})`} stroke={INK} strokeWidth="2.6" />
              <circle cx="0" cy="0" r="13.5" fill="#fff8e7" stroke={INK} strokeWidth="2" />
              {/* Red pressure danger zone arc */}
              <path d="M5 -10 A11 11 0 0 1 11 0" fill="none" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" />
              {/* Dial ticks + needle */}
              <line x1="-9" y1="0" x2="-6" y2="0" stroke={INK} strokeWidth="1.6" />
              <line x1="0" y1="-9" x2="0" y2="-6" stroke={INK} strokeWidth="1.6" />
              <line x1="9" y1="0" x2="6" y2="0" stroke={INK} strokeWidth="1.6" />
              <line x1="0" y1="0" x2="7.5" y2="-6.5" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="0" cy="0" r="2.8" fill={INK} />
            </g>
          )}
          {bowlStyle === "lava" && (
            <g>
              <path
                d="M40 164 L66 184 L58 212 M92 162 L114 182 L134 174"
                fill="none"
                stroke="#ff5a1f"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M40 164 L66 184 L58 212 M92 162 L114 182 L134 174"
                fill="none"
                stroke="#fde047"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Sculpted Ceramic Tank-to-Bowl Deck Coupling (smooth transition instead of blocky square!) */}
          <path
            d="M96 225 L154 225 L154 204 L166 204 L166 260 L122 256 C106 254, 98 242, 96 225 Z"
            fill={texFill}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path
            d="M96 225 L154 225 L154 204 L166 204 L166 260 L122 256 C106 254, 98 242, 96 225 Z"
            fill={`url(#shell-shade-${uid})`}
          />
        </g>
      )}

      {/* SCULPTED PEDESTAL & OUTER PORCELAIN BOWL SHELL (Organic S-curved waist + flared ceramic foot!) */}
      {bowlStyle === "squat" ? (
        <g>
          {/* Heritage tiled ceramic raised squat plinth */}
          <path
            d="M142 204 L374 204 C377 204, 380 207, 380 212 L380 414 L136 414 L136 212 C136 207, 139 204, 142 204 Z"
            fill={texFill}
            stroke={INK}
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path
            d="M142 204 L374 204 C377 204, 380 207, 380 212 L380 414 L136 414 L136 212 C136 207, 139 204, 142 204 Z"
            fill={`url(#shell-shade-${uid})`}
          />
          {/* Subtle tile grout bands on squat surround */}
          <line x1="138" y1="274" x2="378" y2="274" stroke={INK} strokeWidth="1.5" opacity="0.2" />
          <line x1="138" y1="344" x2="378" y2="344" stroke={INK} strokeWidth="1.5" opacity="0.2" />
        </g>
      ) : (
        <g>
          {/* Sculpted unified porcelain bowl exterior + curved pedestal waist + flared base molding */}
          <path
            d="M146 204
               L372 204
               C372 258, 354 306, 326 330
               C316 346, 320 382, 336 402
               C342 407, 344 410, 344 414
               L162 414
               C162 409, 165 405, 171 401
               C184 384, 182 354, 168 332
               C152 304, 146 254, 146 204 Z"
            fill={texFill}
            stroke={INK}
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path
            d="M146 204
               L372 204
               C372 258, 354 306, 326 330
               C316 346, 320 382, 336 402
               C342 407, 344 410, 344 414
               L162 414
               C162 409, 165 405, 171 401
               C184 384, 182 354, 168 332
               C152 304, 146 254, 146 204 Z"
            fill={`url(#shell-shade-${uid})`}
          />
          {/* Subtle architectural pedestal contour lines & base molding lip */}
          <path
            d="M166 404 L340 404"
            stroke={INK}
            strokeWidth="1.8"
            opacity="0.3"
          />
          <path
            d="M316 342 C308 358, 310 380, 322 396"
            fill="none"
            stroke={INK}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.28"
          />
        </g>
      )}

      {/* SCULPTED 3D-SHADED GOOSENECK S-TRAP DRAIN PIPE (water pocket mathematically clipped to pipe interior!) */}
      <g>
        <path d={STRAP_PATH} fill={`url(#pipe-grad-${uid})`} />
        <g clipPath={`url(#strap-clip-${uid})`}>
          {/* Continuous hydrostatic water-seal column stopping cleanly right at the weir peak (205, 375) */}
          <path
            d="M204 374 L236 374 L236 326 L284 326 L284 414 L212 414 L204 374 Z"
            fill={waterColor}
            opacity="0.76"
          />
          {/* Subtle deeper water shadow along bottom of U-bend */}
          <path
            d="M208 386 C226 406, 276 404, 282 370 L284 414 L212 414 Z"
            fill="#002341"
            opacity="0.16"
          />
          {/* Crisp horizontal meniscus right at the weir water level */}
          <line x1="204" y1="375.5" x2="218" y2="375.5" stroke="#ffffff" strokeWidth="2.2" opacity="0.85" />
          <line x1="204" y1="374" x2="218" y2="374" stroke={INK} strokeWidth="1.4" opacity="0.5" />
          {/* Inner S-trap specular glazed belly curve */}
          <path
            d="M271 334 L271 364 C271 388, 248 398, 228 393"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity={th.isDarkShell ? "0.42" : "0.6"}
          />
        </g>
        {/* Crisp bold ink pipe outline painted ON TOP of clipped water so zero overhang is possible */}
        <path
          d={STRAP_PATH}
          fill="none"
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      </g>

      {/* Brass Floor Anchor Bolts & Hex Nuts (classic plumbing detail from concept!) */}
      {bowlStyle !== "squat" && (
        <g>
          {[192, 322].map((bx) => (
            <g key={bx}>
              <rect x={bx - 3} y={FLOOR_Y - 14} width="6" height="10" rx="1" fill={`url(#bolt-brass-${uid})`} stroke={INK} strokeWidth="1.8" />
              <rect x={bx - 7} y={FLOOR_Y - 7} width="14" height="5" rx="1.5" fill={`url(#bolt-brass-${uid})`} stroke={INK} strokeWidth="1.8" />
            </g>
          ))}
        </g>
      )}

      {/* INNER CUTAWAY BOWL CAVITY (Exact match to Matter.js inner U-curve!) */}
      <path
        d="M162 206 C166 280, 198 330, 236 330 L282 330 C320 330, 350 280, 354 206 Z"
        fill={`url(#bowl-cavity-${uid})`}
      />
      {/* Subtle inner porcelain concave glaze shading */}
      <path
        d="M166 210 C172 276, 202 324, 238 328"
        fill="none"
        stroke="#000000"
        strokeWidth="6"
        opacity="0.08"
      />
      {/* Recessed dark drain throat opening */}
      <ellipse cx="259" cy="331" rx="23.5" ry="6.5" fill="#18181b" stroke={INK} strokeWidth="1.8" />
      <ellipse cx="259" cy="330" rx="16" ry="3.2" fill="#09090b" />

      {/* Tokyo Cyber Bidet: retractable chrome washlet spray nozzle tucked under rear rim + glowing control panel */}
      {bowlStyle === "bidet" && (
        <g>
          <path
            d="M164 218 L184 226 L181 232 L162 225 Z"
            fill={metalFill}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="183" cy="229" r="2.2" fill="#38bdf8" />
          <g transform="translate(344 214)">
            <rect x="0" y="0" width="48" height="26" rx="5" fill="#18181b" stroke={INK} strokeWidth="2.4" />
            <rect x="3" y="3" width="42" height="20" rx="3" fill="#27272a" />
            <circle cx="12" cy="13" r="4.5" fill="#38bdf8" stroke="#000" strokeWidth="1.2" />
            <circle cx="24" cy="13" r="4.5" fill="#ff77a8" stroke="#000" strokeWidth="1.2" />
            <circle cx="36" cy="13" r="4" fill="#52e5a8" stroke="#000" strokeWidth="1.2" />
          </g>
        </g>
      )}
    </g>
  );
}

/** Layer 5: Front Cutaway Porcelain Cross-Section Wall, Ergonomic Seat Lip, Specular Glass & Animated Flush Lever */
export function ToiletCutawayFront({
  bowlStyle,
  isLeverDown,
  uid,
}: {
  bowlStyle: BowlStyle;
  isLeverDown: boolean;
  uid: string;
}) {
  const th = BOWL_THEMES[bowlStyle];
  const metalFill = `url(#metal-${uid})`;

  return (
    <g>
      {/* True Bisected Porcelain Cross-Section Rim Channel (squat has flush flat foot-rest deck; seated has hollow rim-jet bevel) */}
      {bowlStyle === "squat" ? (
        <g>
          <rect x="137" y="200" width="31" height="10" rx="3" fill={th.rimBase} stroke={INK} strokeWidth="2.8" />
          <rect x="348" y="200" width="31" height="10" rx="3" fill={th.rimBase} stroke={INK} strokeWidth="2.8" />
          {/* Grooved anti-slip squat footrest ridges */}
          <line x1="143" y1="205" x2="162" y2="205" stroke={INK} strokeWidth="1.8" opacity="0.5" />
          <line x1="354" y1="205" x2="373" y2="205" stroke={INK} strokeWidth="1.8" opacity="0.5" />
        </g>
      ) : (
        <g>
          {/* Left cutaway cross-section lip & hollow rim-jet channel */}
          <path
            d="M146 202 L167 202 C169 208, 168 214, 162 216 L154 214 C148 212, 146 208, 146 202 Z"
            fill={th.cutEdge}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <ellipse cx="158" cy="209" rx="4.2" ry="2.6" fill="#27272a" />

          {/* Right cutaway cross-section lip & hollow rim-jet channel */}
          <path
            d="M349 202 L372 202 C372 208, 368 214, 362 216 L354 216 C348 214, 348 208, 349 202 Z"
            fill={th.cutEdge}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <ellipse cx="360" cy="209" rx="4.2" ry="2.6" fill="#27272a" />
        </g>
      )}

      {/* Subtle luminous inner rim edge highlight for dark shells (RGB Gaming / Volcanic Lava) */}
      {th.isDarkShell && (
        <path
          d="M164 212 C168 278, 198 326, 234 328 M284 328 C320 326, 348 278, 352 212"
          fill="none"
          stroke={bowlStyle === "gaming" ? "#00f5d4" : "#fb923c"}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.55"
        />
      )}

      {/* Crisp Bold Inner Cutaway Bowl Glass Outline */}
      <path
        d="M162 206 C166 280, 198 330, 236 330 M282 330 C320 330, 350 280, 354 206"
        fill="none"
        stroke={INK}
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      {/* Ergonomic Contoured Floating Toilet Seat Profile + Chrome Rear Hinge + Rubber Bumpers */}
      {bowlStyle !== "squat" && (
        <g>
          {/* Rear chrome seat hinge knuckle */}
          <rect x="148" y="191" width="12" height="10" rx="2.5" fill={metalFill} stroke={INK} strokeWidth="2.2" />
          {/* Left rear contoured seat section */}
          <path
            d="M143 196 C143 191, 149 189, 158 189 L170 190 C174 191, 174 198, 169 200 L147 200 C144 200, 143 198, 143 196 Z"
            fill={th.rimBase}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Right contoured front ergonomic seat nose resting on tiny rubber bumper */}
          <rect x="355" y="198" width="9" height="4" rx="1.5" fill="#52525b" stroke={INK} strokeWidth="1.5" />
          <path
            d="M346 190 L366 190 C373 190, 377 194, 375 198 C373 200, 368 200, 362 200 L347 200 C343 199, 343 191, 346 190 Z"
            fill={th.rimBase}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <line x1="350" y1="193.5" x2="368" y2="193.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </g>
      )}

      {/* Dual Curved Studio Glass / Porcelain Glaze Specular Highlights */}
      <path
        d="M340 222 C334 260, 316 296, 290 315"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.58"
      />
      <path
        d="M326 238 C322 260, 312 282, 298 296"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.45"
      />

      {/* Sculpted Chrome / Brass Animated Flush Lever & Escutcheon Rosette on Tank Side */}
      {bowlStyle !== "squat" && (
        <g
          style={{
            transformOrigin: "145px 136px",
            transform: isLeverDown ? "rotate(36deg)" : "rotate(0deg)",
            transition: "transform 180ms cubic-bezier(0.2, 1.35, 0.3, 1)",
          }}
        >
          {/* Decorative lever arm */}
          <path
            d="M144 132 L162 130 C166 130, 168 133, 168 136 C168 139, 166 142, 162 141 L144 139 Z"
            fill={bowlStyle === "steampunk" ? "#eab308" : th.accent}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Escutcheon collar plate */}
          <circle cx="145" cy="135.5" r="6.5" fill={metalFill} stroke={INK} strokeWidth="2.4" />
          <circle cx="145" cy="135.5" r="2.2" fill={INK} />
        </g>
      )}
    </g>
  );
}

/** Upgraded cel-shaded wall-mounted swaying Toilet Paper Holder at ergonomic seated-reach height (clear of upper wall props!) */
export function WallTpHolder({ uid }: { uid: string }) {
  return (
    <g transform="translate(0 96)" opacity="0.96">
      {/* Soft wall cast shadow behind TP roll */}
      <ellipse cx="458" cy="176" rx="22" ry="18" fill="#000000" opacity="0.14" />
      {/* Polished chrome wall mount bracket + screw */}
      <rect x="422" y="136" width="13" height="26" rx="4" fill={`url(#metal-${uid})`} stroke={INK} strokeWidth="2.6" />
      <circle cx="428.5" cy="143" r="1.8" fill={INK} />
      <circle cx="428.5" cy="155" r="1.8" fill={INK} />
      <line x1="435" y1="149" x2="480" y2="149" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />

      {/* Gently swaying perforated dangling toilet-paper tail */}
      <g className="anim-tp-sway">
        <path
          d="M442 158 L467 158 L470 194 L439 194 Z"
          fill="#fffef7"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M441 158 L466 158 L467 166 L440 166 Z" fill="#e7dfd0" opacity="0.55" />
        <line x1="441" y1="176" x2="468" y2="176" stroke={INK} strokeWidth="1.8" strokeDasharray="3.5 3" />
      </g>

      {/* Sculpted plump toilet paper cylinder with cel-shaded belly */}
      <rect x="437" y="135" width="36" height="28" rx="7" fill="#fffef7" stroke={INK} strokeWidth="2.8" />
      <path d="M439 154 L471 154 C471 160, 467 162, 463 162 L444 162 C440 162, 439 158, 439 154 Z" fill="#ece4d3" />
      <line x1="443" y1="141" x2="464" y2="141" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      {/* Cardboard core endcap */}
      <ellipse cx="473" cy="149" rx="5.5" ry="13.5" fill="#f3ebdc" stroke={INK} strokeWidth="2.6" />
      <ellipse cx="473" cy="149" rx="2.4" ry="5.5" fill="#9c8a72" stroke={INK} strokeWidth="1.6" />
      <ellipse cx="473" cy="149" rx="1.2" ry="3.2" fill={INK} />
    </g>
  );
}
