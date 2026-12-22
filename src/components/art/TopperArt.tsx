import type { TopperType } from "@shared/catalog";

const INK = "#111111";

/** 14 Studio-Illustrated Cel-Shaded Tank Toppers perched flush on the left cistern lid (y = 94) */
export function TankTopperArt({ topper }: { topper: TopperType }) {
  switch (topper) {
    case "duck":
      return (
        <g transform="translate(52 38)">
          <ellipse cx="32" cy="56" rx="22" ry="4" fill="#000" opacity="0.18" />
          {/* Plump glossy rubber ducky body */}
          <path
            d="M8 44 C8 32, 18 28, 30 30 C44 30, 52 36, 52 46 C52 54, 42 57, 29 57 C14 57, 6 52, 8 44 Z"
            fill="#ffdc58"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Cel-shaded belly shadow */}
          <path d="M12 49 C20 55, 42 55, 49 48 C48 54, 38 56, 28 56 C16 56, 12 52, 12 49 Z" fill="#eab308" />
          {/* Tail tuft */}
          <path d="M10 42 L4 34 L16 36" fill="#ffdc58" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          {/* Sculpted wing + highlight */}
          <path d="M19 42 C25 36, 37 39, 39 46 C33 51, 22 50, 19 42 Z" fill="#f59e0b" stroke={INK} strokeWidth="2.3" />
          <path d="M23 41 Q29 38 34 42" fill="none" stroke="#fff7cc" strokeWidth="2.2" strokeLinecap="round" />
          {/* Round head + specular ceramic gleam */}
          <circle cx="40" cy="24" r="14.5" fill="#ffdc58" stroke={INK} strokeWidth="2.8" />
          <path d="M31 16 A9 9 0 0 1 42 12" fill="none" stroke="#fffbeb" strokeWidth="3" strokeLinecap="round" />
          {/* Sculpted orange bill */}
          <path d="M52 22 C58 22, 63 25, 62 28 C60 31, 55 31, 51 29 Z" fill="#ff7a00" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Sparkling eye + rosy cheek */}
          <circle cx="44" cy="21" r="3.2" fill={INK} />
          <circle cx="43" cy="19.8" r="1.2" fill="#fff" />
          <ellipse cx="41" cy="27.5" rx="3.4" ry="2" fill="#ff77a8" opacity="0.7" />
        </g>
      );

    case "plunger":
      return (
        <g transform="translate(56 24)">
          <ellipse cx="28" cy="70" rx="22" ry="4" fill="#000" opacity="0.18" />
          {/* Turned woodgrain handle */}
          <rect x="23" y="4" width="10" height="44" rx="4" fill="#d99a5b" stroke={INK} strokeWidth="2.8" />
          <rect x="28" y="6" width="3.5" height="40" fill="#a86832" opacity="0.65" />
          <line x1="25.5" y1="8" x2="25.5" y2="42" stroke="#f7d3a8" strokeWidth="2" strokeLinecap="round" />
          {/* Chrome threaded collar */}
          <rect x="20" y="42" width="16" height="7" rx="2" fill="#cbd5e1" stroke={INK} strokeWidth="2.4" />
          {/* Glossy red rubber dome cup */}
          <path d="M9 66 C9 48, 18 44, 28 44 C38 44, 47 48, 47 66 Z" fill="#ff4d4f" stroke={INK} strokeWidth="2.8" />
          <path d="M35 47 C42 50, 45 57, 45 65 L38 65 C38 56, 37 50, 35 47 Z" fill="#c9182b" opacity="0.55" />
          <path d="M16 58 C17 51, 21 48, 25 47" fill="none" stroke="#ffccd0" strokeWidth="3.2" strokeLinecap="round" />
          {/* Thick suction rim flange */}
          <rect x="5" y="63" width="46" height="8" rx="3" fill="#d90429" stroke={INK} strokeWidth="2.8" />
        </g>
      );

    case "cactus":
      return (
        <g transform="translate(54 28)">
          <ellipse cx="30" cy="66" rx="18" ry="4" fill="#000" opacity="0.18" />
          {/* Terracotta pot with rim highlight & shadow */}
          <path d="M14 46 L46 46 L41 66 L19 66 Z" fill="#e07a5f" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M35 46 L46 46 L41 66 L33 66 Z" fill="#b85239" opacity="0.45" />
          <rect x="10" y="40" width="40" height="8" rx="3" fill="#f2947c" stroke={INK} strokeWidth="2.8" />
          {/* Left cactus arm */}
          <path d="M22 30 L12 30 C9 30, 8 27, 8 23 L8 17 C8 13, 15 13, 15 17 L15 23 L22 23 Z" fill="#34d399" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          {/* Right tiny cactus bud */}
          <path d="M38 33 L45 33 C48 33, 49 30, 49 27 L49 23 C49 19, 42 19, 42 23 L42 27 L38 27 Z" fill="#34d399" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          {/* Main ribbed cactus body */}
          <rect x="21" y="12" width="18" height="29" rx="9" fill="#52e5a8" stroke={INK} strokeWidth="2.8" />
          <line x1="27" y1="15" x2="27" y2="39" stroke="#16a34a" strokeWidth="1.6" opacity="0.55" />
          <line x1="33" y1="15" x2="33" y2="39" stroke="#16a34a" strokeWidth="1.6" opacity="0.55" />
          {/* Cute kawaii cactus smile */}
          <circle cx="26.5" cy="25" r="1.8" fill={INK} />
          <circle cx="33.5" cy="25" r="1.8" fill={INK} />
          <path d="M28.5 28 Q30 30 31.5 28" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          {/* Blooming coral-pink flower crown */}
          <circle cx="26" cy="10" r="4.5" fill="#ff77a8" stroke={INK} strokeWidth="2" />
          <circle cx="34" cy="10" r="4.5" fill="#ff77a8" stroke={INK} strokeWidth="2" />
          <circle cx="30" cy="6.5" r="4.5" fill="#ff9cc2" stroke={INK} strokeWidth="2" />
          <circle cx="30" cy="10.5" r="3" fill="#ffdc58" stroke={INK} strokeWidth="1.6" />
        </g>
      );

    case "manga":
      return (
        <g transform="translate(42 38)">
          <ellipse cx="42" cy="56" rx="34" ry="4" fill="#000" opacity="0.18" />
          {/* Bottom cyan tankobon manga */}
          <rect x="4" y="40" width="76" height="16" rx="3" fill="#38bdf8" stroke={INK} strokeWidth="2.8" />
          <rect x="12" y="43" width="54" height="10" rx="1.5" fill="#fffef7" stroke={INK} strokeWidth="1.8" />
          <line x1="20" y1="48" x2="58" y2="48" stroke="#94a3b8" strokeWidth="1.5" />
          {/* Middle sunny yellow volume */}
          <rect x="10" y="25" width="64" height="15" rx="3" fill="#ffdc58" stroke={INK} strokeWidth="2.8" />
          <rect x="18" y="28" width="12" height="9" fill="#ff4d4f" stroke={INK} strokeWidth="1.6" />
          <line x1="35" y1="32.5" x2="64" y2="32.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Top coral-pink volume */}
          <rect x="17" y="12" width="50" height="13" rx="3" fill="#ff77a8" stroke={INK} strokeWidth="2.8" />
          <circle cx="26" cy="18.5" r="3" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <line x1="34" y1="18.5" x2="58" y2="18.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          {/* Retro mint translucent handheld console on top */}
          <rect x="28" y="1" width="28" height="12" rx="3" fill="#52e5a8" stroke={INK} strokeWidth="2.4" />
          <rect x="35" y="3.5" width="12" height="7" rx="1" fill="#1e293b" />
          <circle cx="51" cy="6" r="1.4" fill="#ff4d6d" />
          <circle cx="51" cy="9.5" r="1.4" fill="#ffdc58" />
          <line x1="31.5" y1="5" x2="31.5" y2="9.5" stroke={INK} strokeWidth="1.8" />
        </g>
      );

    case "candle":
      return (
        <g transform="translate(58 26)">
          <ellipse cx="26" cy="68" rx="18" ry="4" fill="#000" opacity="0.18" />
          {/* Soft warm flame aura */}
          <circle cx="26" cy="18" r="16" fill="#ffbe3b" opacity="0.24" />
          {/* Layered glowing candle flame */}
          <path d="M26 2 C34 11, 34 22, 26 25 C18 22, 18 11, 26 2 Z" fill="#ff7a00" stroke={INK} strokeWidth="2.4" />
          <path d="M26 10 C30 15, 30 22, 26 24 C22 22, 22 15, 26 10 Z" fill="#ffe066" />
          <line x1="26" y1="24" x2="26" y2="30" stroke={INK} strokeWidth="2.2" />
          {/* Frosted lavender apothecary jar */}
          <rect x="9" y="30" width="34" height="38" rx="6" fill="#c084fc" stroke={INK} strokeWidth="2.8" />
          <rect x="31" y="32" width="10" height="34" rx="3" fill="#9333ea" opacity="0.4" />
          {/* Dripping cream wax lip */}
          <path
            d="M9 34 C9 30, 12 29, 16 29 L36 29 C40 29, 43 30, 43 34 L43 37 C39 37, 38 43, 35 43 C32 43, 32 37, 27 37 C23 37, 22 41, 19 41 C16 41, 15 36, 9 36 Z"
            fill="#fff9db"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Cream apothecary SOS label */}
          <rect x="14" y="45" width="24" height="16" rx="2.5" fill="#fffdf6" stroke={INK} strokeWidth="2.2" />
          <text x="26" y="56.5" textAnchor="middle" fontSize="10" fontWeight="900" fontFamily="monospace" fill={INK}>
            SOS
          </text>
        </g>
      );

    case "crown":
      return (
        <g transform="translate(52 24)">
          <ellipse cx="32" cy="70" rx="22" ry="4" fill="#000" opacity="0.18" />
          {/* Deluxe plush toilet paper roll pillow */}
          <rect x="11" y="34" width="42" height="36" rx="5" fill="#fffef7" stroke={INK} strokeWidth="2.8" />
          <rect x="41" y="36" width="10" height="32" fill="#e7dfd0" opacity="0.7" />
          <ellipse cx="32" cy="34" rx="21" ry="6.5" fill="#f3ebdc" stroke={INK} strokeWidth="2.6" />
          <ellipse cx="32" cy="34" rx="7.5" ry="2.6" fill="#8b7760" stroke={INK} strokeWidth="1.6" />
          {/* Gleaming 24K royal jeweled crown */}
          <path
            d="M15 31 L18 12 L27 21 L32 7 L37 21 L46 12 L49 31 Z"
            fill="#ffd43b"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="15" y="26" width="34" height="6" rx="2" fill="#f59e0b" stroke={INK} strokeWidth="2.2" />
          {/* Ruby & emerald crown jewels */}
          <circle cx="32" cy="29" r="2.6" fill="#ff4d6d" stroke={INK} strokeWidth="1.3" />
          <circle cx="22" cy="29" r="2.1" fill="#38bdf8" stroke={INK} strokeWidth="1.2" />
          <circle cx="42" cy="29" r="2.1" fill="#52e5a8" stroke={INK} strokeWidth="1.2" />
          <circle cx="32" cy="6" r="3" fill="#fff3bf" stroke={INK} strokeWidth="1.8" />
        </g>
      );

    case "cat":
      return (
        <g transform="translate(40 34)">
          <ellipse cx="44" cy="60" rx="30" ry="4.5" fill="#000" opacity="0.18" />
          {/* Curled ginger tabby loaf body */}
          <path
            d="M14 58 C12 36, 25 26, 46 28 C64 30, 72 40, 70 58 Z"
            fill="#ff9f43"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Cream chest & belly patch */}
          <path d="M18 57 C18 46, 27 42, 39 43 C48 44, 51 50, 50 57 Z" fill="#fff4df" />
          {/* Tabby back stripes */}
          <path d="M44 29 L41 38 M52 31 L48 40 M60 35 L55 43" stroke="#c25916" strokeWidth="3" strokeLinecap="round" />
          {/* Perky ears with pink inner triangles */}
          <path d="M19 34 L15 18 L29 26 Z" fill="#ff9f43" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M20 30 L18 22 L25 26 Z" fill="#ffb3c6" />
          <path d="M37 29 L44 16 L49 28 Z" fill="#ff9f43" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M40 27 L44 20 L46 27 Z" fill="#ffb3c6" />
          {/* Cozy sleeping curved eyes + rosy cheeks + tiny pink nose */}
          <path d="M23 39 Q27 43 31 39" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M36 39 Q40 43 44 39" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="21" cy="43" r="2.6" fill="#ff77a8" opacity="0.65" />
          <circle cx="46" cy="43" r="2.6" fill="#ff77a8" opacity="0.65" />
          <polygon points="33.5,43 31.5,41 35.5,41" fill="#ff6b9d" />
          {/* Tucked tiny cream paws */}
          <ellipse cx="26" cy="57" rx="6" ry="3.5" fill="#fff4df" stroke={INK} strokeWidth="2.2" />
          <ellipse cx="40" cy="57" rx="6" ry="3.5" fill="#fff4df" stroke={INK} strokeWidth="2.2" />
          {/* Curled striped tail */}
          <path d="M68 53 C80 48, 80 35, 71 33" fill="none" stroke="#ff9f43" strokeWidth="7" strokeLinecap="round" />
          <path d="M68 53 C80 48, 80 35, 71 33" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <text x="64" y="20" fontSize="13" fontWeight="900" fontFamily="monospace" fill={INK}>
            zZ
          </text>
        </g>
      );

    case "bonsai":
      return (
        <g transform="translate(42 17)">
          <ellipse cx="42" cy="77" rx="26" ry="4" fill="#000" opacity="0.18" />
          {/* Glazed cobalt-blue rectangular bonsai ceramic pot + feet */}
          <rect x="22" y="70" width="8" height="5" rx="1" fill="#1d4ed8" stroke={INK} strokeWidth="2" />
          <rect x="54" y="70" width="8" height="5" rx="1" fill="#1d4ed8" stroke={INK} strokeWidth="2" />
          <path d="M16 58 L68 58 L64 71 L20 71 Z" fill="#2563eb" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="14" y="54" width="56" height="6" rx="2" fill="#60a5fa" stroke={INK} strokeWidth="2.6" />
          {/* Moss mound */}
          <ellipse cx="42" cy="54" rx="22" ry="4" fill="#65a30d" stroke={INK} strokeWidth="2" />
          {/* Ancient twisted sculpted pine trunk */}
          <path
            d="M42 54 C36 44, 52 38, 46 24 M42 42 C34 40, 28 38, 24 36"
            fill="none"
            stroke="#7c4722"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M42 54 C36 44, 52 38, 46 24 M42 42 C34 40, 28 38, 24 36"
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Layered cloud pine foliage pads with cel-shaded highlights */}
          <ellipse cx="22" cy="36" rx="17" ry="9.5" fill="#22c55e" stroke={INK} strokeWidth="2.6" />
          <path d="M11 33 Q21 28 31 32" fill="none" stroke="#86efac" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="58" cy="34" rx="14" ry="8" fill="#16a34a" stroke={INK} strokeWidth="2.6" />
          <ellipse cx="44" cy="18" rx="22" ry="11.5" fill="#22c55e" stroke={INK} strokeWidth="2.8" />
          <path d="M30 14 Q43 9 56 14" fill="none" stroke="#86efac" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case "trophy":
      return (
        <g transform="translate(50 20)">
          <ellipse cx="34" cy="74" rx="22" ry="4" fill="#000" opacity="0.18" />
          {/* Obsidian trophy pedestal with gold nameplate */}
          <path d="M16 62 L52 62 L56 74 L12 74 Z" fill="#18181b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="24" y="65" width="20" height="6" rx="1" fill="#ffdc58" stroke={INK} strokeWidth="1.5" />
          {/* Stem & collar */}
          <rect x="29" y="48" width="10" height="15" fill="#f59e0b" stroke={INK} strokeWidth="2.6" />
          <ellipse cx="34" cy="52" rx="9" ry="3.5" fill="#ffd43b" stroke={INK} strokeWidth="2.2" />
          {/* Curved trophy handles */}
          <path d="M15 20 C3 20, 3 39, 18 39" fill="none" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />
          <path d="M15 20 C3 20, 3 39, 18 39" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M53 20 C65 20, 65 39, 50 39" fill="none" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />
          <path d="M53 20 C65 20, 65 39, 50 39" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Gleaming gold cup body */}
          <path d="M14 13 H54 L47 45 C45 52, 23 52, 21 45 Z" fill="#ffdc58" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M42 15 L51 15 L45 44 C43 49, 37 50, 35 50 L40 44 Z" fill="#eab308" opacity="0.6" />
          <path d="M20 18 L24 41" stroke="#fffbeb" strokeWidth="3.5" strokeLinecap="round" />
          <text x="34" y="36" textAnchor="middle" fontSize="14" fontWeight="900" fontFamily="monospace" fill={INK}>
            #1
          </text>
        </g>
      );

    case "fishbowl":
      return (
        <g transform="translate(48 22)">
          <ellipse cx="36" cy="72" rx="22" ry="4" fill="#000" opacity="0.18" />
          {/* Sparkling glass bowl sphere */}
          <circle cx="36" cy="46" r="26" fill="#e6faff" stroke={INK} strokeWidth="2.8" />
          {/* Turquoise water fill */}
          <path d="M12 46 A24 24 0 0 0 60 46 Q48 42 36 46 Q24 50 12 46 Z" fill="#67e8f9" />
          {/* Smooth pebbles & waving green kelp */}
          <path d="M22 65 Q20 55 24 49" fill="none" stroke="#22c55e" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="32" cy="67" rx="5" ry="2.8" fill="#f59e0b" stroke={INK} strokeWidth="1.5" />
          <ellipse cx="42" cy="67" rx="5.5" ry="2.8" fill="#94a3b8" stroke={INK} strokeWidth="1.5" />
          {/* Plump glossy goldfish */}
          <path d="M29 52 L20 45 L20 59 Z" fill="#ff7a00" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="38" cy="52" rx="11" ry="6.8" fill="#ff8c1a" stroke={INK} strokeWidth="2.2" />
          <path d="M34 48 Q40 46 44 49" fill="none" stroke="#ffd8a8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="43" cy="50.5" r="2.2" fill={INK} />
          <circle cx="42.4" cy="49.8" r="0.8" fill="#fff" />
          {/* Rising mini bubbles + curved glass reflection */}
          <circle cx="49" cy="40" r="2.5" fill="#fff" stroke={INK} strokeWidth="1.2" />
          <circle cx="52" cy="33" r="1.8" fill="#fff" stroke={INK} strokeWidth="1.1" />
          <path d="M17 34 A20 20 0 0 1 28 24" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
          {/* Flared glass rim */}
          <rect x="19" y="18" width="34" height="7" rx="3.5" fill="#ffffff" stroke={INK} strokeWidth="2.6" />
        </g>
      );

    case "ramen":
      return (
        <g transform="translate(44 24)">
          <ellipse cx="40" cy="70" rx="24" ry="4" fill="#000" opacity="0.18" />
          {/* Rising steam curls */}
          <g stroke="#ffffff" strokeWidth="4.2" fill="none" strokeLinecap="round" opacity="0.85">
            <path d="M27 24 Q23 16 28 10" />
            <path d="M40 20 Q36 12 41 6" />
            <path d="M53 24 Q49 16 54 10" />
          </g>
          <g stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.55">
            <path d="M27 24 Q23 16 28 10" />
            <path d="M40 20 Q36 12 41 6" />
            <path d="M53 24 Q49 16 54 10" />
          </g>
          {/* Nori seaweed + soft-boiled ajitama egg + narutomaki peeking out */}
          <rect x="16" y="24" width="14" height="18" rx="1.5" transform="rotate(-12 22 33)" fill="#1e293b" stroke={INK} strokeWidth="2.2" />
          <ellipse cx="36" cy="36" rx="10" ry="7.5" fill="#fffef7" stroke={INK} strokeWidth="2.2" />
          <circle cx="36" cy="36" r="4.5" fill="#ff922b" stroke={INK} strokeWidth="1.6" />
          {/* Pink-swirl narutomaki */}
          <circle cx="53" cy="35" r="8.5" fill="#ffffff" stroke={INK} strokeWidth="2.2" />
          <path d="M53 35 m-4 0 a4 4 0 1 0 8 0 a3 3 0 1 0 -6 0" fill="none" stroke="#ff6ea9" strokeWidth="2.2" strokeLinecap="round" />
          {/* Bamboo chopsticks resting across rim */}
          <line x1="12" y1="30" x2="72" y2="23" stroke="#e0a96d" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="12" y1="30" x2="72" y2="23" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="14" y1="34" x2="73" y2="30" stroke="#e0a96d" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="14" y1="34" x2="73" y2="30" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          {/* Artisan red-and-black ceramic ramen bowl */}
          <rect x="26" y="64" width="28" height="6" rx="2" fill="#18181b" stroke={INK} strokeWidth="2.4" />
          <path d="M10 38 H70 C68 58, 56 66, 40 66 C24 66, 12 58, 10 38 Z" fill="#ef4444" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M12 43 H68" stroke="#ffdc58" strokeWidth="3.2" />
          <path d="M20 51 Q26 47 32 51 T44 51 T56 51" fill="none" stroke="#fffbeb" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case "turntable":
      return (
        <g transform="translate(42 30)">
          <ellipse cx="42" cy="64" rx="34" ry="4" fill="#000" opacity="0.18" />
          {/* Propped-open pastel mint suitcase lid */}
          <path d="M12 38 L18 10 L68 10 L72 38 Z" fill="#52e5a8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M21 15 L63 15 L66 34 L18 34 Z" fill="#fffdf6" stroke={INK} strokeWidth="2" />
          {/* Retro rainbow stripe inside lid */}
          <line x1="22" y1="21" x2="62" y2="21" stroke="#ff77a8" strokeWidth="3.5" />
          <line x1="21" y1="26" x2="63" y2="26" stroke="#ffdc58" strokeWidth="3.5" />
          {/* Spinning vinyl LP disc */}
          <ellipse cx="39" cy="40" rx="22" ry="7.5" fill="#18181b" stroke={INK} strokeWidth="2.4" />
          <ellipse cx="39" cy="40" rx="15" ry="4.5" fill="none" stroke="#52525b" strokeWidth="1.4" />
          <ellipse cx="39" cy="40" rx="7" ry="2.6" fill="#ff6b9d" stroke={INK} strokeWidth="1.4" />
          <circle cx="39" cy="40" r="1.4" fill="#fff" />
          {/* Brass tonearm */}
          <circle cx="64" cy="36" r="3.5" fill="#ffdc58" stroke={INK} strokeWidth="1.8" />
          <line x1="64" y1="36" x2="52" y2="41" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          {/* Honey-wood vintage suitcase base + brass latches */}
          <rect x="8" y="42" width="68" height="22" rx="4" fill="#d99a5b" stroke={INK} strokeWidth="2.8" />
          <rect x="8" y="56" width="68" height="8" rx="2" fill="#a86832" opacity="0.55" />
          <rect x="20" y="48" width="10" height="7" rx="1.5" fill="#ffdc58" stroke={INK} strokeWidth="1.8" />
          <rect x="54" y="48" width="10" height="7" rx="1.5" fill="#ffdc58" stroke={INK} strokeWidth="1.8" />
          <circle cx="42" cy="52" r="4.5" fill="#18181b" stroke={INK} strokeWidth="1.8" />
          <circle cx="42" cy="52" r="1.6" fill="#52e5a8" />
        </g>
      );

    case "maneki":
      return (
        <g transform="translate(50 22)">
          <ellipse cx="34" cy="72" rx="22" ry="4" fill="#000" opacity="0.18" />
          {/* Raised beckoning lucky paw */}
          <path d="M16 42 C10 34, 10 21, 17 20 C22 20, 24 27, 23 36 Z" fill="#ffffff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="17" cy="25" r="2.2" fill="#ff8fab" />
          {/* Glossy white ceramic Maneki-Neko body */}
          <path
            d="M17 42 C14 54, 15 68, 22 71 L48 71 C55 68, 56 54, 52 42 C54 32, 48 19, 35 19 C22 19, 15 30, 17 42 Z"
            fill="#ffffff"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Calico orange & charcoal patches */}
          <path d="M40 20 C48 22, 53 28, 52 35 C45 34, 41 28, 40 20 Z" fill="#ff922b" />
          <path d="M44 52 C52 52, 54 62, 49 69 C43 66, 42 58, 44 52 Z" fill="#27272a" />
          {/* Pointed ears */}
          <path d="M21 25 L19 11 L30 19 Z" fill="#ffffff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M22 22 L21 15 L27 19 Z" fill="#ff77a8" />
          <path d="M41 19 L51 11 L49 25 Z" fill="#ff922b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M43 20 L48 15 L47 22 Z" fill="#ff77a8" />
          {/* Happy curved fortune-cat eyes + whiskers */}
          <path d="M25 32 Q28.5 28 32 32" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M38 32 Q41.5 28 45 32" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="23" cy="36" r="2.5" fill="#ff77a8" opacity="0.7" />
          <circle cx="47" cy="36" r="2.5" fill="#ff77a8" opacity="0.7" />
          <path d="M32 36 Q35 39 38 36" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          {/* Red silk collar + gleaming golden bell */}
          <path d="M21 43 Q35 48 49 43" fill="none" stroke="#ef4444" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M21 43 Q35 48 49 43" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <circle cx="35" cy="48" r="4.5" fill="#ffd43b" stroke={INK} strokeWidth="2" />
          {/* Gleaming gold Koban coin held on belly */}
          <ellipse cx="35" cy="61" rx="8" ry="10.5" fill="#ffdc58" stroke={INK} strokeWidth="2.4" />
          <line x1="35" y1="55" x2="35" y2="67" stroke="#b45309" strokeWidth="2" />
          <line x1="31" y1="61" x2="39" y2="61" stroke="#b45309" strokeWidth="2" />
        </g>
      );

    case "terrarium":
      return (
        <g transform="translate(48 20)">
          <ellipse cx="36" cy="74" rx="25" ry="4" fill="#000" opacity="0.18" />
          {/* Geometric brass-framed pentagon glass dome */}
          <polygon
            points="36,8 64,30 56,72 16,72 8,30"
            fill="#e6fbff"
            stroke="#b45309"
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <polygon
            points="36,8 64,30 56,72 16,72 8,30"
            fill="none"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Rich soil & plush emerald moss bed */}
          <polygon points="16,71 56,71 58,58 14,58" fill="#6b4423" stroke={INK} strokeWidth="2" />
          <path d="M13 59 Q24 51 36 55 Q48 50 59 59 Z" fill="#22c55e" stroke={INK} strokeWidth="2.2" />
          {/* Cute spotted red toadstool mushrooms */}
          <rect x="24" y="45" width="6" height="12" rx="2" fill="#fffdf6" stroke={INK} strokeWidth="2" />
          <path d="M17 47 C17 37, 37 37, 37 47 Z" fill="#ef4444" stroke={INK} strokeWidth="2.2" />
          <circle cx="24" cy="42" r="2" fill="#fff" />
          <circle cx="31" cy="44" r="1.6" fill="#fff" />
          {/* Sparkling amethyst crystal + fern frond */}
          <polygon points="44,54 49,34 54,54" fill="#c084fc" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="39,55 43,43 47,55" fill="#e879f9" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 55 Q16 40 24 30" fill="none" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
          {/* Brass internal facet strut + glossy glass highlight */}
          <line x1="36" y1="8" x2="26" y2="71" stroke="#d97706" strokeWidth="1.8" opacity="0.65" />
          <line x1="36" y1="8" x2="48" y2="71" stroke="#d97706" strokeWidth="1.8" opacity="0.65" />
          <path d="M16 32 L32 16" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
        </g>
      );
  }
}
