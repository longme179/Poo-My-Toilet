import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  getClogTier,
  type BackdropType,
  type BowlStyle,
  type PooType,
  type TopperType,
} from "@shared/catalog";
import type { PooPublic } from "@shared/types";
import { useI18n } from "../../i18n/useI18n";
import {
  BOWL_BOTTOM_Y,
  BOWL_LEFT_X,
  BOWL_RIGHT_X,
  BOWL_RIM_Y,
  FLOOR_Y,
  STAGE_H,
  STAGE_W,
  ToiletPhysicsEngine,
  type FlushPhase,
} from "../../lib/toiletPhysics";
import { PooSprite } from "./PooSprite";

export interface ToiletPhysicsStageHandle {
  dropOneNow: (poo: PooPublic) => void;
  triggerFlush: () => void;
  flushSinglePoo: (id: string, onDone: () => void) => void;
}

interface ToiletPhysicsStageProps {
  bowlStyle: BowlStyle;
  topper: TopperType;
  backdrop?: BackdropType;
  pooCount: number;
  poos: PooPublic[];
  interactive?: boolean;
  onSelectPoo?: (poo: PooPublic) => void;
  onSplashSound?: (pooType?: PooType) => void;
  onFlushSound?: () => void;
  onFlushRefill?: () => void;
}

const BOWL_PALETTES: Record<
  BowlStyle,
  { tank: string; tankShade: string; shell: string; rim: string; cavity: string; accent: string; pipe: string }
> = {
  classic: {
    tank: "#ffffff",
    tankShade: "#e4edf5",
    shell: "#ffffff",
    rim: "#f3f7fb",
    cavity: "#e9f2f8",
    accent: "#ffdc58",
    pipe: "#d5e0ea",
  },
  gold: {
    tank: "#ffd43b",
    tankShade: "#e6a800",
    shell: "#ffe066",
    rim: "#fff3bf",
    cavity: "#fff9db",
    accent: "#ff6b9d",
    pipe: "#e6b422",
  },
  bidet: {
    tank: "#dbe4ff",
    tankShade: "#bac8ff",
    shell: "#edf2ff",
    rim: "#ffffff",
    cavity: "#e5dbff",
    accent: "#4cc9f0",
    pipe: "#91a7ff",
  },
  squat: {
    tank: "#e6f4ea",
    tankShade: "#c3e0cc",
    shell: "#f1f8f3",
    rim: "#ffffff",
    cavity: "#dceee2",
    accent: "#ff922b",
    pipe: "#b7d4c0",
  },
  outhouse: {
    tank: "#b97a45",
    tankShade: "#8c5628",
    shell: "#c88a55",
    rim: "#d89c66",
    cavity: "#e7c39c",
    accent: "#ffdc58",
    pipe: "#7f4f24",
  },
  crystal: {
    tank: "#a5f3fc",
    tankShade: "#67e8f9",
    shell: "#cffafe",
    rim: "#ecfeff",
    cavity: "#e0f2fe",
    accent: "#38bdf8",
    pipe: "#67e8f9",
  },
  gaming: {
    tank: "#27272a",
    tankShade: "#18181b",
    shell: "#1f1f23",
    rim: "#3f3f46",
    cavity: "#2e294e",
    accent: "#00f5d4",
    pipe: "#3f3f46",
  },
  sakura_bowl: {
    tank: "#ffd6e7",
    tankShade: "#f9a8d4",
    shell: "#ffe4f0",
    rim: "#fff5f9",
    cavity: "#fff0f6",
    accent: "#86efac",
    pipe: "#f472b6",
  },
  lava: {
    tank: "#3b3432",
    tankShade: "#262120",
    shell: "#443c39",
    rim: "#574e4a",
    cavity: "#4a251d",
    accent: "#ff5a1f",
    pipe: "#7c2d12",
  },
};

function clipInnerBowl(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(BOWL_LEFT_X - 1, BOWL_RIM_Y + 2);
  ctx.bezierCurveTo(166, 280, 198, 330, 236, BOWL_BOTTOM_Y);
  ctx.lineTo(282, BOWL_BOTTOM_Y);
  ctx.bezierCurveTo(320, 330, 350, 280, BOWL_RIGHT_X + 1, BOWL_RIM_Y + 2);
  ctx.closePath();
  ctx.clip();
}

function renderSideTopper(topper: TopperType) {
  switch (topper) {
    case "duck":
      return (
        <g transform="translate(56 44)">
          <ellipse cx="28" cy="40" rx="22" ry="14" fill="#ffdc58" stroke="#000" strokeWidth="3" />
          <circle cx="38" cy="24" r="13" fill="#ffdc58" stroke="#000" strokeWidth="3" />
          <path d="M49 23 L58 26 L49 30 Z" fill="#ff7a00" stroke="#000" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="42" cy="21" r="2.6" fill="#000" />
          <path d="M18 39 Q26 35 33 41 Q26 46 18 43 Z" fill="#f5b800" stroke="#000" strokeWidth="2.2" />
        </g>
      );
    case "plunger":
      return (
        <g transform="translate(58 32)">
          <rect x="23" y="2" width="8" height="44" rx="2" fill="#d99a5b" stroke="#000" strokeWidth="3" />
          <path d="M9 64 C9 46, 18 42, 27 42 C36 42, 45 46, 45 64 Z" fill="#ff4d4f" stroke="#000" strokeWidth="3" />
          <rect x="6" y="60" width="42" height="7" rx="2" fill="#d90429" stroke="#000" strokeWidth="3" />
        </g>
      );
    case "cactus":
      return (
        <g transform="translate(56 36)">
          <path d="M12 44 L42 44 L38 62 L16 62 Z" fill="#e07a5f" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
          <rect x="9" y="39" width="36" height="7" rx="2" fill="#f28482" stroke="#000" strokeWidth="2.6" />
          <rect x="21" y="13" width="12" height="27" rx="5" fill="#52e5a8" stroke="#000" strokeWidth="3" />
          <path d="M21 29 H13 V21" fill="none" stroke="#52e5a8" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 29 H13 V21" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="27" cy="10" r="5" fill="#ff77a8" stroke="#000" strokeWidth="2.4" />
        </g>
      );
    case "manga":
      return (
        <g transform="translate(46 48)">
          <rect x="4" y="34" width="66" height="16" rx="2" fill="#4cc9f0" stroke="#000" strokeWidth="3" />
          <rect x="10" y="20" width="56" height="15" rx="2" fill="#ffdc58" stroke="#000" strokeWidth="3" />
          <rect x="18" y="8" width="40" height="13" rx="2" fill="#ff77a8" stroke="#000" strokeWidth="3" />
          <rect x="30" y="0" width="18" height="9" rx="2" fill="#000" />
          <rect x="33" y="2.5" width="12" height="4" fill="#52e5a8" />
        </g>
      );
    case "candle":
      return (
        <g transform="translate(62 36)">
          <path d="M22 4 C28 11, 28 20, 22 22 C16 20, 16 11, 22 4 Z" fill="#ff9f1c" stroke="#000" strokeWidth="2.4" />
          <rect x="8" y="26" width="28" height="36" rx="3" fill="#c084fc" stroke="#000" strokeWidth="3" />
          <rect x="12" y="36" width="20" height="16" rx="2" fill="#fff" stroke="#000" strokeWidth="2.2" />
          <text x="22" y="48" textAnchor="middle" fontSize="10" fontWeight="900" fill="#000">
            SOS
          </text>
        </g>
      );
    case "crown":
      return (
        <g transform="translate(56 34)">
          <rect x="12" y="30" width="40" height="34" rx="3" fill="#fffdf6" stroke="#000" strokeWidth="3" />
          <ellipse cx="32" cy="30" rx="20" ry="6" fill="#f3ebdc" stroke="#000" strokeWidth="2.8" />
          <ellipse cx="32" cy="30" rx="7" ry="2.4" fill="#000" />
          <path
            d="M17 25 L20 11 L28 18 L32 8 L36 18 L44 11 L47 25 Z"
            fill="#ffdc58"
            stroke="#000"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </g>
      );
    case "cat":
      return (
        <g transform="translate(46 42)">
          {/* Sleeping chubby orange tabby loaf */}
          <path d="M12 56 C10 34, 24 24, 42 26 C58 28, 66 38, 64 56 Z" fill="#ff9f43" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
          <path d="M18 32 L14 18 L27 25 Z" fill="#ff9f43" stroke="#000" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M35 28 L42 16 L47 27 Z" fill="#ff9f43" stroke="#000" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M22 39 Q26 42 30 39" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M36 39 Q40 42 44 39" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M62 51 Q74 44 68 34" fill="none" stroke="#ff9f43" strokeWidth="6" strokeLinecap="round" />
          <path d="M62 51 Q74 44 68 34" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" />
          <text x="60" y="20" fontSize="13" fontWeight="900" fill="#000">
            zZ
          </text>
        </g>
      );
    case "bonsai":
      return (
        <g transform="translate(46 24)">
          <rect x="16" y="60" width="44" height="14" rx="3" fill="#3b82f6" stroke="#000" strokeWidth="3" />
          <path d="M38 60 C34 46, 48 42, 42 30" fill="none" stroke="#7c4722" strokeWidth="8" strokeLinecap="round" />
          <path d="M38 60 C34 46, 48 42, 42 30" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="26" cy="40" rx="16" ry="10" fill="#52e5a8" stroke="#000" strokeWidth="2.8" />
          <ellipse cx="46" cy="24" rx="19" ry="12" fill="#22c55e" stroke="#000" strokeWidth="2.8" />
        </g>
      );
    case "trophy":
      return (
        <g transform="translate(54 26)">
          <rect x="16" y="62" width="32" height="10" rx="2" fill="#000" />
          <rect x="27" y="48" width="10" height="15" fill="#f59e0b" stroke="#000" strokeWidth="2.6" />
          <path d="M14 14 H50 L44 46 C42 52, 22 52, 20 46 Z" fill="#ffdc58" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
          <path d="M14 20 C4 20, 4 36, 17 36" fill="none" stroke="#000" strokeWidth="3" />
          <path d="M50 20 C60 20, 60 36, 47 36" fill="none" stroke="#000" strokeWidth="3" />
          <text x="32" y="36" textAnchor="middle" fontSize="14" fontWeight="900" fill="#000">
            #1
          </text>
        </g>
      );
    case "fishbowl":
      return (
        <g transform="translate(50 28)">
          <circle cx="34" cy="42" r="24" fill="#e0f7ff" stroke="#000" strokeWidth="3" />
          <path d="M13 46 A22 22 0 0 0 55 46 Z" fill="#7dd3fc" />
          <ellipse cx="36" cy="46" rx="10" ry="6" fill="#ff7a00" stroke="#000" strokeWidth="2.2" />
          <path d="M26 46 L18 40 L18 52 Z" fill="#ff7a00" stroke="#000" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="40" cy="44.5" r="2" fill="#000" />
          <rect x="18" y="16" width="32" height="7" rx="3" fill="#fff" stroke="#000" strokeWidth="2.6" />
        </g>
      );
  }
}

function renderWallProp(backdrop: BackdropType) {
  switch (backdrop) {
    case "subway":
      return (
        <g transform="translate(388 30)" opacity="0.92">
          {/* Frosted bathroom tile window + tiny sill succulent */}
          <rect x="0" y="0" width="96" height="72" rx="4" fill="#ecfeff" stroke="#000" strokeWidth="3" />
          <line x1="48" y1="0" x2="48" y2="72" stroke="#000" strokeWidth="2.5" />
          <line x1="0" y1="36" x2="96" y2="36" stroke="#000" strokeWidth="2.5" />
          <path d="M12 24 L28 8 M58 26 L78 8 M16 62 L34 44" stroke="#7de2ff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <rect x="-6" y="70" width="108" height="9" rx="2" fill="#ffffff" stroke="#000" strokeWidth="2.8" />
          {/* Tiny sill succulent */}
          <path d="M68 70 L72 58 L86 58 L90 70 Z" fill="#e07a5f" stroke="#000" strokeWidth="2.2" />
          <circle cx="79" cy="54" r="6" fill="#52e5a8" stroke="#000" strokeWidth="2" />
          <circle cx="73" cy="56" r="4.5" fill="#22c55e" stroke="#000" strokeWidth="1.8" />
          <circle cx="85" cy="56" r="4.5" fill="#22c55e" stroke="#000" strokeWidth="1.8" />
        </g>
      );
    case "nightclub":
      return (
        <g transform="translate(388 34)" opacity="0.95">
          {/* Neon WC Stall Sign */}
          <rect x="0" y="0" width="94" height="58" rx="6" fill="#18181b" stroke="#000" strokeWidth="3" />
          <rect x="6" y="6" width="82" height="46" rx="4" fill="none" stroke="#ff6ea9" strokeWidth="2.6" />
          <text x="47" y="38" textAnchor="middle" fontSize="24" fontWeight="900" fontFamily="monospace" fill="#4cc9f0">
            WC
          </text>
          <circle cx="14" cy="14" r="3" fill="#ffdc58" />
          <circle cx="80" cy="14" r="3" fill="#ffdc58" />
        </g>
      );
    case "washlet":
      return (
        <g transform="translate(384 38)" opacity="0.92">
          {/* Cozy Hinoki Wood Shelf with rolled spa towel + diffuser */}
          <rect x="0" y="54" width="102" height="11" rx="3" fill="#c88a55" stroke="#000" strokeWidth="2.8" />
          {/* Rolled towels */}
          <rect x="10" y="34" width="44" height="20" rx="6" fill="#fffdf6" stroke="#000" strokeWidth="2.5" />
          <circle cx="18" cy="44" r="6" fill="#f3ebdc" stroke="#000" strokeWidth="2" />
          <rect x="14" y="18" width="36" height="16" rx="5" fill="#ffbe3b" stroke="#000" strokeWidth="2.5" />
          {/* Reed aroma diffuser */}
          <line x1="76" y1="30" x2="68" y2="8" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="80" y1="30" x2="82" y2="6" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="84" y1="30" x2="94" y2="10" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="68" y="28" width="24" height="26" rx="5" fill="#69db7c" stroke="#000" strokeWidth="2.6" />
        </g>
      );
    case "haunted":
      return (
        <g opacity="0.92">
          {/* Corner cobweb */}
          <path d="M446 0 Q474 26 520 34 M472 0 Q492 18 520 20 M520 0 L452 54 M520 0 L488 68" fill="none" stroke="#d9f99d" strokeWidth="1.8" opacity="0.55" />
          {/* Hanging dim cage bulb */}
          <line x1="428" y1="0" x2="428" y2="44" stroke="#000" strokeWidth="3" />
          <circle cx="428" cy="64" r="26" fill="#a3e635" opacity="0.18" />
          <path d="M416 44 H440 L435 54 H421 Z" fill="#3f3f46" stroke="#000" strokeWidth="2.4" />
          <circle cx="428" cy="64" r="11" fill="#facc15" stroke="#000" strokeWidth="2.6" />
          <path d="M424 62 Q428 69 432 62" fill="none" stroke="#000" strokeWidth="2" />
        </g>
      );
    case "vaporwave":
      return (
        <g transform="translate(388 26)" opacity="0.94">
          {/* Retro Striped Sunset Arch Window */}
          <path d="M8 78 V44 A40 40 0 0 1 88 44 V78 Z" fill="#ff85b3" stroke="#000" strokeWidth="3" />
          <clipPath id="vw-arch-clip">
            <path d="M10 76 V44 A38 38 0 0 1 86 44 V76 Z" />
          </clipPath>
          <g clipPath="url(#vw-arch-clip)">
            <rect x="8" y="4" width="80" height="24" fill="#ffdc58" />
            <rect x="8" y="28" width="80" height="18" fill="#ff85b3" />
            <rect x="8" y="46" width="80" height="16" fill="#c084fc" />
            <rect x="8" y="62" width="80" height="16" fill="#67e8f9" />
            {/* Mini sunset stripes */}
            <circle cx="48" cy="48" r="18" fill="#ffdc58" stroke="#000" strokeWidth="2" />
            <line x1="28" y1="54" x2="68" y2="54" stroke="#ff85b3" strokeWidth="3" />
            <line x1="30" y1="60" x2="66" y2="60" stroke="#c084fc" strokeWidth="3" />
          </g>
          <rect x="0" y="76" width="96" height="8" rx="2" fill="#ffffff" stroke="#000" strokeWidth="2.8" />
        </g>
      );
    case "checker":
      return (
        <g transform="translate(390 30)" opacity="0.94">
          {/* Pop-Art Framed Bathroom Mirror */}
          <rect x="4" y="4" width="88" height="72" rx="8" fill="#000" />
          <rect x="0" y="0" width="88" height="72" rx="8" fill="#facc15" stroke="#000" strokeWidth="3" />
          <rect x="8" y="8" width="72" height="56" rx="4" fill="#e0f7ff" stroke="#000" strokeWidth="2.5" />
          <path d="M18 46 L44 16 M34 54 L62 22" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
          <path d="M72 16 L75 9 L78 16 L85 19 L78 22 L75 29 L72 22 L65 19 Z" fill="#ff5c8a" stroke="#000" strokeWidth="1.8" />
        </g>
      );
  }
}

export const ToiletPhysicsStage = forwardRef<ToiletPhysicsStageHandle, ToiletPhysicsStageProps>(
  function ToiletPhysicsStage(
    {
      bowlStyle,
      topper,
      backdrop = "subway",
      pooCount,
      poos,
      interactive = true,
      onSelectPoo,
      onSplashSound,
      onFlushSound,
      onFlushRefill,
    },
    ref,
  ) {
    const { t } = useI18n();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const pooDomRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
    const engineRef = useRef<ToiletPhysicsEngine | null>(null);

    const [stageScale, setStageScale] = useState(1);
    const [spilledCount, setSpilledCount] = useState(0);
    const [flushPhase, setFlushPhase] = useState<FlushPhase>("idle");
    const [hoveredPooId, setHoveredPooId] = useState<string | null>(null);

    // Track pointer gesture for tap-vs-drag disambiguation on poo items
    const gestureRef = useRef<{
      pointerId: number;
      pooId: string | null;
      startX: number;
      startY: number;
      isDragging: boolean;
    } | null>(null);

    // Track non-capturing touch taps on water so vertical swipes scroll cleanly without splashing
    const waterTapRef = useRef<{
      pointerId: number;
      x: number;
      clientX: number;
      clientY: number;
    } | null>(null);

    const lastSplashSoundRef = useRef(0);
    const onSplashSoundRef = useRef(onSplashSound);
    onSplashSoundRef.current = onSplashSound;
    const onFlushRefillRef = useRef(onFlushRefill);
    onFlushRefillRef.current = onFlushRefill;
    const poosRef = useRef(poos);
    poosRef.current = poos;

    const palette = BOWL_PALETTES[bowlStyle];
    const clog = getClogTier(pooCount);
    const waterColorRef = useRef(clog.waterColor);
    waterColorRef.current = clog.waterColor;

    // Responsive 520x440 coordinate scaling
    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const updateScale = () => {
        const w = el.clientWidth;
        if (w > 0) setStageScale(w / STAGE_W);
      };
      updateScale();
      const ro = new ResizeObserver(updateScale);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    // Initialize Matter.js + 1D spring-wave engine & 60fps loop
    useEffect(() => {
      const engine = new ToiletPhysicsEngine({
        onSplash: (_strength, pooType) => {
          const now = performance.now();
          if (now - lastSplashSoundRef.current > 180) {
            lastSplashSoundRef.current = now;
            onSplashSoundRef.current?.(pooType);
          }
        },
      });
      engineRef.current = engine;

      let rafId = 0;
      let lastTime = performance.now();
      let spilledReportTick = 0;

      const drawWater = () => {
        const backCanvas = backCanvasRef.current;
        const frontCanvas = frontCanvasRef.current;
        if (!backCanvas || !frontCanvas) return;

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.round(STAGE_W * dpr);
        const targetH = Math.round(STAGE_H * dpr);
        if (backCanvas.width !== targetW || backCanvas.height !== targetH) {
          backCanvas.width = targetW;
          backCanvas.height = targetH;
          frontCanvas.width = targetW;
          frontCanvas.height = targetH;
        }

        const bctx = backCanvas.getContext("2d");
        const fctx = frontCanvas.getContext("2d");
        if (!bctx || !fctx) return;

        bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        bctx.clearRect(0, 0, STAGE_W, STAGE_H);
        fctx.clearRect(0, 0, STAGE_W, STAGE_H);

        const cols = engine.waterCols;
        if (cols.length < 2) return;

        const buildWavePath = (ctx: CanvasRenderingContext2D) => {
          ctx.beginPath();
          ctx.moveTo(cols[0].x - 6, cols[0].y);
          for (let i = 0; i < cols.length - 1; i++) {
            const xc = (cols[i].x + cols[i + 1].x) * 0.5;
            const yc = (cols[i].y + cols[i + 1].y) * 0.5;
            ctx.quadraticCurveTo(cols[i].x, cols[i].y, xc, yc);
          }
          const last = cols[cols.length - 1];
          ctx.lineTo(last.x + 6, last.y);
          ctx.lineTo(last.x + 6, BOWL_BOTTOM_Y + 12);
          ctx.lineTo(cols[0].x - 6, BOWL_BOTTOM_Y + 12);
          ctx.closePath();
        };

        // 1. Back Water Layer (solid vibrant water inside cutaway bowl)
        bctx.save();
        clipInnerBowl(bctx);
        buildWavePath(bctx);
        bctx.fillStyle = waterColorRef.current;
        bctx.fill();

        // Subtle deeper water horizontal band
        bctx.fillStyle = "rgba(0, 0, 0, 0.08)";
        bctx.fillRect(BOWL_LEFT_X, 294, BOWL_RIGHT_X - BOWL_LEFT_X, 60);
        bctx.restore();

        // 2. Front Water Layer (translucent overlay so submerged poos look genuinely underwater + thick #000 wave crest!)
        fctx.save();
        clipInnerBowl(fctx);
        buildWavePath(fctx);
        fctx.fillStyle = waterColorRef.current;
        fctx.globalAlpha = 0.34;
        fctx.fill();
        fctx.globalAlpha = 1;

        // Rising bubbles
        for (const b of engine.bubbles) {
          fctx.beginPath();
          fctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          fctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          fctx.fill();
          fctx.lineWidth = 1.6;
          fctx.strokeStyle = "#000";
          fctx.stroke();
        }

        // Bold glossy white foam ribbon + thick #000 Neobrutalist surface wave stroke
        fctx.beginPath();
        fctx.moveTo(cols[0].x - 4, cols[0].y + 4);
        for (let i = 0; i < cols.length - 1; i++) {
          const xc = (cols[i].x + cols[i + 1].x) * 0.5;
          const yc = (cols[i].y + cols[i + 1].y) * 0.5 + 4;
          fctx.quadraticCurveTo(cols[i].x, cols[i].y + 4, xc, yc);
        }
        fctx.strokeStyle = "rgba(255,255,255,0.72)";
        fctx.lineWidth = 5;
        fctx.stroke();

        fctx.beginPath();
        fctx.moveTo(cols[0].x - 4, cols[0].y);
        for (let i = 0; i < cols.length - 1; i++) {
          const xc = (cols[i].x + cols[i + 1].x) * 0.5;
          const yc = (cols[i].y + cols[i + 1].y) * 0.5;
          fctx.quadraticCurveTo(cols[i].x, cols[i].y, xc, yc);
        }
        fctx.lineTo(cols[cols.length - 1].x + 4, cols[cols.length - 1].y);
        fctx.strokeStyle = "#000000";
        fctx.lineWidth = 3;
        fctx.stroke();
        fctx.restore();

        // 3. Unclipped splash droplets flying out above the rim
        for (const s of engine.splashes) {
          fctx.save();
          fctx.globalAlpha = Math.max(0, s.life);
          fctx.beginPath();
          fctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          fctx.fillStyle = waterColorRef.current;
          fctx.fill();
          fctx.lineWidth = 2;
          fctx.strokeStyle = "#000000";
          fctx.stroke();
          fctx.restore();
        }

        // 4. Suction wind streaks when floor poos fly back into the bowl!
        for (const w of engine.windStreaks) {
          fctx.save();
          fctx.globalAlpha = Math.max(0, w.life * 0.85);
          fctx.beginPath();
          fctx.moveTo(w.x, w.y);
          fctx.quadraticCurveTo((w.x + w.tx) * 0.5, Math.min(w.y, w.ty) - 42, w.tx, w.ty);
          fctx.strokeStyle = "#000000";
          fctx.lineWidth = 3;
          fctx.setLineDash([8, 6]);
          fctx.stroke();
          fctx.restore();
        }

        // 5. Celebratory splash petals, hearts, bubbles & Neobrutalist comic stars!
        for (const f of engine.fxParticles) {
          fctx.save();
          fctx.translate(f.x, f.y);
          fctx.rotate(f.rot);
          fctx.globalAlpha = Math.max(0, Math.min(1, f.life));
          fctx.fillStyle = f.color;
          fctx.strokeStyle = "#000000";
          fctx.lineWidth = 1.8;

          if (f.kind === "bubble") {
            fctx.beginPath();
            fctx.arc(0, 0, f.size * 0.72, 0, Math.PI * 2);
            fctx.fill();
            fctx.stroke();
          } else if (f.kind === "petal") {
            fctx.beginPath();
            fctx.ellipse(0, 0, f.size, f.size * 0.52, 0, 0, Math.PI * 2);
            fctx.fill();
            fctx.stroke();
          } else if (f.kind === "heart") {
            const s = f.size * 0.65;
            fctx.beginPath();
            fctx.moveTo(0, s);
            fctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.9, -s * 1.2, 0, -s * 0.35);
            fctx.bezierCurveTo(s * 0.9, -s * 1.2, s * 1.4, -s * 0.2, 0, s);
            fctx.closePath();
            fctx.fill();
            fctx.stroke();
          } else {
            fctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const rad = k % 2 === 0 ? f.size : f.size * 0.38;
              const a = (k * Math.PI) / 4;
              const px = Math.cos(a) * rad;
              const py = Math.sin(a) * rad;
              if (k === 0) fctx.moveTo(px, py);
              else fctx.lineTo(px, py);
            }
            fctx.closePath();
            fctx.fill();
            fctx.stroke();
          }
          fctx.restore();
        }
      };

      const frame = (now: number) => {
        const dt = now - lastTime;
        lastTime = now;

        engine.step(dt);
        drawWater();

        // Sync rigid-body transforms directly onto DOM refs at 60fps (zero React re-renders!)
        const snaps = engine.getSnapshots();
        const activeIds = new Set<string>();
        for (const snap of snaps) {
          activeIds.add(snap.id);
          const el = pooDomRefs.current.get(snap.id);
          if (!el) continue;
          el.style.opacity = snap.scale > 0.06 ? "1" : "0";
          el.style.transform = `translate3d(${snap.x.toFixed(1)}px, ${snap.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${snap.angle.toFixed(3)}rad) scale(${snap.scale.toFixed(3)})`;
        }
        // Hide poos still waiting in the initial staggered rain queue
        for (const [id, el] of pooDomRefs.current.entries()) {
          if (!activeIds.has(id)) {
            el.style.opacity = "0";
            el.style.transform = "translate3d(275px, -60px, 0) translate(-50%, -50%)";
          }
        }

        spilledReportTick++;
        if (spilledReportTick % 12 === 0) {
          const nextSpilled = engine.getSpilledFloorCount();
          setSpilledCount((prev) => (prev === nextSpilled ? prev : nextSpilled));
          setFlushPhase((prev) => (prev === engine.flushPhase ? prev : engine.flushPhase));
        }

        rafId = requestAnimationFrame(frame);
      };

      rafId = requestAnimationFrame(frame);
      return () => {
        cancelAnimationFrame(rafId);
        engine.destroy();
        engineRef.current = null;
        prevIdsRef.current = new Set();
      };
    }, []);

    // Queue fresh empty-to-rain physics drop whenever the toilet's poo dataset resets (initial visit / page change)
    const datasetSignature = poos.map((p) => p.id).join(",");
    const prevIdsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
      const engine = engineRef.current;
      if (!engine) return;

      const nextIds = new Set(poos.map((p) => p.id));
      const prevIds = prevIdsRef.current;

      // Check if this update is purely a 1-poo addition (friend dropped a poo live!)
      const added = poos.filter((p) => !prevIds.has(p.id));
      const removed = Array.from(prevIds).filter((id) => !nextIds.has(id));

      if (prevIds.size > 0 && added.length === 0 && removed.length === 0) {
        // Same poo IDs (e.g. unlocked/owner re-fetch) — keep current physics pile intact
        engine.setClogLevel(poos.length);
      } else if (prevIds.size > 0 && added.length === 1 && removed.length === 0) {
        if (!engine.hasPoo(added[0].id)) {
          engine.dropOneNow({ id: added[0].id, pooType: added[0].pooType });
        }
        engine.setClogLevel(poos.length);
      } else if (prevIds.size > 0 && added.length === 0 && removed.length === 1 && !engine.hasPoo(removed[0])) {
        // Single poo already flushed smoothly via flushSinglePoo
        engine.setClogLevel(poos.length);
      } else {
        // Fresh visit or full reload: start EMPTY -> rain all poos down from above!
        const specs = poos.map((p) => ({ id: p.id, pooType: p.pooType as PooType }));
        engine.queueFreshDrop(specs, 220);
      }

      prevIdsRef.current = nextIds;
    }, [datasetSignature, poos]);

    useEffect(() => {
      engineRef.current?.setClogLevel(pooCount);
    }, [pooCount]);

    const runFlush = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (engine.flushPhase !== "idle") return;
      onFlushSound?.();
      setFlushPhase("floor_recall");
      engine.triggerFlush(() => {
        setFlushPhase("idle");
        if (onFlushRefillRef.current) {
          onFlushRefillRef.current();
        } else {
          const specs = poosRef.current.map((p) => ({ id: p.id, pooType: p.pooType }));
          engine.queueFreshDrop(specs, 120);
        }
      });
    };

    useImperativeHandle(ref, () => ({
      dropOneNow: (poo) => {
        engineRef.current?.dropOneNow({ id: poo.id, pooType: poo.pooType });
      },
      triggerFlush: runFlush,
      flushSinglePoo: (id, onDone) => {
        onFlushSound?.();
        const started = engineRef.current?.flushSinglePoo(id, onDone);
        if (!started) onDone();
      },
    }));

    const toWorldCoords = (e: ReactPointerEvent<HTMLDivElement>) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const scale = rect.width / STAGE_W;
      return {
        x: (e.clientX - rect.left) / scale,
        y: (e.clientY - rect.top) / scale,
      };
    };

    const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!interactive || !engineRef.current) return;
      const targetEl = e.target as HTMLElement;
      // Ignore clicks on the Flush Handle button itself
      if (targetEl.closest("[data-flush-handle='true']")) return;

      const { x, y } = toWorldCoords(e);
      const pooEl = targetEl.closest<HTMLElement>("[data-poo-id]");
      const directPooId = pooEl?.dataset.pooId ?? null;
      // On touch screens, ONLY hijack pointer when touching an actual poo button (touch-action: none);
      // touching air / wall / water lets the mobile browser natively pan-y scroll at 60fps!
      const hitId = directPooId ?? (e.pointerType === "touch" ? null : engineRef.current.hitTestPoo(x, y));

      if (hitId) {
        waterTapRef.current = null;
        gestureRef.current = {
          pointerId: e.pointerId,
          pooId: hitId,
          startX: x,
          startY: y,
          isDragging: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      } else if (x >= BOWL_LEFT_X && x <= BOWL_RIGHT_X && y >= BOWL_RIM_Y - 10 && y <= BOWL_BOTTOM_Y) {
        if (e.pointerType === "touch") {
          // Wait for short tap on pointerup so scrolling through water never fires accidental splashes
          waterTapRef.current = {
            pointerId: e.pointerId,
            x,
            clientX: e.clientX,
            clientY: e.clientY,
          };
        } else {
          engineRef.current.splashAt(x, 12);
        }
      }
    };

    const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
      const g = gestureRef.current;
      if (!g || g.pointerId !== e.pointerId || !engineRef.current) return;
      const { x, y } = toWorldCoords(e);
      const dist = Math.hypot(x - g.startX, y - g.startY);
      if (!g.isDragging && dist >= 7 && g.pooId) {
        g.isDragging = true;
        engineRef.current.startDrag(g.pooId, x, y);
      }
      if (g.isDragging) {
        engineRef.current.moveDrag(x, y);
      }
    };

    const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
      const tap = waterTapRef.current;
      if (tap && tap.pointerId === e.pointerId) {
        waterTapRef.current = null;
        if (Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) < 8) {
          engineRef.current?.splashAt(tap.x, 10);
        }
      }

      const g = gestureRef.current;
      if (!g || g.pointerId !== e.pointerId) return;
      gestureRef.current = null;
      if (g.isDragging) {
        engineRef.current?.endDrag();
      } else if (g.pooId && onSelectPoo) {
        const found = poosRef.current.find((p) => p.id === g.pooId);
        if (found) onSelectPoo(found);
      }
    };

    const handlePointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
      if (waterTapRef.current?.pointerId === e.pointerId) {
        waterTapRef.current = null;
      }
      const g = gestureRef.current;
      if (!g || g.pointerId !== e.pointerId) return;
      gestureRef.current = null;
      if (g.isDragging) {
        engineRef.current?.endDrag();
      }
    };

    const isLeverDown = flushPhase === "floor_recall" || flushPhase === "drain_vortex";
    const hoveredPoo = hoveredPooId ? poos.find((p) => p.id === hoveredPooId) : null;

    return (
      <div className="rounded-base border-2 border-border bg-secondary-background shadow-shadow overflow-hidden">
        {/* Clean Stage Status Bar (removed dev jargon) */}
        <div className="flex items-center justify-center gap-2 border-b-2 border-border bg-background px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-center">
          {spilledCount > 0 ? (
            <span className="rounded-base border-2 border-border bg-danger px-2.5 py-0.5 text-white">
              🌊 {t.overflowBadge(spilledCount)}
            </span>
          ) : (
            <span className="text-muted-foreground">{t.dragHint}</span>
          )}
        </div>

        {/* 5-Layer 2D Cutaway Physics Canvas */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: `${STAGE_W} / ${STAGE_H}`,
            touchAction: "pan-y",
            overflow: "hidden",
            userSelect: "none",
          }}
          className="neo-grid-bg"
        >
          {/* LAYER 1: Back Cutaway Toilet SVG */}
          <svg
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            width="100%"
            height="100%"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
            role="img"
            aria-label={t.bowls[bowlStyle]}
          >
            {/* Subtle Bathroom Wall Wainscoting Dado Strip & Baseboard */}
            <line x1="0" y1="202" x2={STAGE_W} y2="202" stroke="#000" strokeWidth="2" opacity="0.2" />
            <rect x="0" y={FLOOR_Y - 12} width={STAGE_W} height="12" fill={palette.rim} opacity="0.45" />
            <line x1="0" y1={FLOOR_Y - 12} x2={STAGE_W} y2={FLOOR_Y - 12} stroke="#000" strokeWidth="1.6" opacity="0.25" />

            {/* Theme-Matched Bathroom Wall Prop (Window / Neon Sign / Shelf / Mirror) */}
            {renderWallProp(backdrop)}

            {/* Wall-Mounted Swaying Toilet Paper Holder */}
            <g opacity="0.94">
              <rect x="424" y="138" width="12" height="22" rx="3" fill="#d5e0ea" stroke="#000" strokeWidth="2.6" />
              <line x1="436" y1="149" x2="478" y2="149" stroke="#000" strokeWidth="3.2" strokeLinecap="round" />
              {/* Dangling TP tail that gently sways */}
              <g className="anim-tp-sway">
                <path
                  d="M442 158 L466 158 L468 192 L440 192 Z"
                  fill="#fffdf6"
                  stroke="#000"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <line x1="442" y1="175" x2="466" y2="175" stroke="#000" strokeWidth="1.8" strokeDasharray="3 3" />
              </g>
              {/* Main TP cylinder */}
              <rect x="438" y="136" width="34" height="26" rx="6" fill="#fffdf6" stroke="#000" strokeWidth="2.8" />
              <ellipse cx="472" cy="149" rx="5" ry="13" fill="#f3ebdc" stroke="#000" strokeWidth="2.6" />
              <ellipse cx="472" cy="149" rx="2" ry="4.5" fill="#000" />
            </g>

            {/* Bathroom Floor Tile Strip */}
            <rect x="0" y={FLOOR_Y} width={STAGE_W} height={STAGE_H - FLOOR_Y} fill="#ffffff" />
            <g stroke="#000" strokeWidth="1.5" opacity="0.22">
              {[52, 104, 156, 208, 260, 312, 364, 416, 468].map((tx) => (
                <line key={tx} x1={tx} y1={FLOOR_Y} x2={tx - 16} y2={STAGE_H} />
              ))}
            </g>
            <line x1="0" y1={FLOOR_Y} x2={STAGE_W} y2={FLOOR_Y} stroke="#000" strokeWidth="3.5" />

            {/* Tank Topper on Left Lid */}
            {renderSideTopper(topper)}

            {/* Left Tank (Distinct Side-View Squat Cistern vs Seated Tank) */}
            {bowlStyle === "squat" ? (
              <g>
                {/* High wall-mounted slim cistern + vertical chrome pipe + pull chain */}
                <rect
                  x="28"
                  y="98"
                  width="116"
                  height="64"
                  rx="4"
                  fill={palette.tank}
                  stroke="#000"
                  strokeWidth="3.5"
                />
                <rect x="22" y="92" width="128" height="12" rx="3" fill={palette.rim} stroke="#000" strokeWidth="3.2" />
                <rect x="76" y="162" width="18" height="86" fill={palette.pipe} stroke="#000" strokeWidth="3.2" />
                <rect x="76" y="232" width="84" height="18" fill={palette.pipe} stroke="#000" strokeWidth="3.2" />
                {/* Decorative wall pull-chain */}
                <line x1="138" y1="162" x2="138" y2="202" stroke="#000" strokeWidth="2.4" strokeDasharray="4 3" />
                <circle cx="138" cy="206" r="6" fill={palette.accent} stroke="#000" strokeWidth="2.4" />
              </g>
            ) : (
              <g>
                <rect
                  x="24"
                  y="112"
                  width="124"
                  height="112"
                  rx="4"
                  fill={palette.tank}
                  stroke="#000"
                  strokeWidth="3.5"
                />
                {/* Tank inner shadow stripe */}
                <rect x="26" y="114" width="16" height="108" fill={palette.tankShade} opacity="0.8" />
                {/* Rustic Outhouse wood plank grooves */}
                {bowlStyle === "outhouse" && (
                  <g stroke="#000" strokeWidth="1.8" opacity="0.35">
                    <line x1="56" y1="114" x2="56" y2="222" />
                    <line x1="88" y1="114" x2="88" y2="222" />
                    <line x1="120" y1="114" x2="120" y2="222" />
                  </g>
                )}
                {/* Tank Lid */}
                <rect
                  x="18"
                  y="98"
                  width="136"
                  height="16"
                  rx="3"
                  fill={palette.rim}
                  stroke="#000"
                  strokeWidth="3.5"
                />
                {/* Style details placed cleanly BELOW the flush button area */}
                {bowlStyle === "outhouse" && (
                  <path
                    d="M90 166 A15 15 0 1 0 90 196 A10 10 0 1 1 90 166 Z"
                    fill={palette.accent}
                    stroke="#000"
                    strokeWidth="2.5"
                  />
                )}
                {bowlStyle === "gold" && (
                  <g fill="#fffdf0" stroke="#000" strokeWidth="1.8">
                    <path d="M84 172 L88 162 L92 172 L102 176 L92 180 L88 190 L84 180 L74 176 Z" />
                  </g>
                )}
                {bowlStyle === "crystal" && (
                  <g stroke="#000" strokeWidth="2" opacity="0.55" fill="none">
                    <path d="M40 162 L76 196 L124 168" />
                    <path d="M68 158 L92 216" />
                  </g>
                )}
                {bowlStyle === "gaming" && (
                  <g>
                    {/* Racing spoiler wing on tank left edge + RGB strip */}
                    <path d="M18 104 L4 86 L16 86 L28 98 Z" fill="#ff007a" stroke="#000" strokeWidth="2.6" strokeLinejoin="round" />
                    <rect x="34" y="168" width="98" height="10" rx="2" fill="#00f5d4" stroke="#000" strokeWidth="2" />
                    <rect x="66" y="168" width="34" height="10" fill="#ff007a" />
                    <rect x="100" y="168" width="32" height="10" fill="#fee440" />
                  </g>
                )}
                {bowlStyle === "sakura_bowl" && (
                  <g transform="translate(86 180)">
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <circle
                        key={deg}
                        cx={Math.cos((deg * Math.PI) / 180) * 9}
                        cy={Math.sin((deg * Math.PI) / 180) * 9}
                        r="6.5"
                        fill="#ff85b3"
                        stroke="#000"
                        strokeWidth="1.8"
                      />
                    ))}
                    <circle cx="0" cy="0" r="4.5" fill="#ffdc58" stroke="#000" strokeWidth="1.6" />
                  </g>
                )}
                {bowlStyle === "lava" && (
                  <g stroke="#ff5a1f" strokeWidth="3.5" fill="none" strokeLinecap="round">
                    <path d="M40 166 L64 182 L56 206" />
                    <path d="M92 162 L114 180 L132 172" />
                    <path d="M76 194 L106 212" />
                  </g>
                )}
                {/* Pipe connecting tank to pedestal */}
                <rect x="116" y="224" width="38" height="30" fill={palette.pipe} stroke="#000" strokeWidth="3.5" />
              </g>
            )}

            {/* Toilet Pedestal Base (or low tiled ceramic surround for Street Squat) */}
            {bowlStyle === "squat" ? (
              <rect
                x="146"
                y="204"
                width="226"
                height="210"
                rx="8"
                fill={palette.shell}
                stroke="#000"
                strokeWidth="3.5"
              />
            ) : (
              <path
                d="M178 308 L166 414 L340 414 L326 308 Z"
                fill={palette.shell}
                stroke="#000"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            )}

            {/* Outer Porcelain Bowl Shell */}
            <path
              d="M148 204 L370 204 C368 286, 330 344, 259 344 C188 344, 150 286, 148 204 Z"
              fill={palette.shell}
              stroke="#000"
              strokeWidth="4"
              strokeLinejoin="round"
            />

            {/* Cutaway S-Trap Drain Pipe painted ABOVE pedestal/bowl seam so it connects cleanly! */}
            <path
              d="M236 326 L236 368 C236 396, 206 402, 196 376 C190 364, 174 366, 168 382 L168 414 L204 414 L204 398 C220 412, 280 410, 282 368 L282 326 Z"
              fill={palette.pipe}
              stroke="#000"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            {/* Inner Cutaway Bowl Cavity (connects smoothly into S-trap throat) */}
            <path
              d="M162 206 C166 280, 198 330, 236 330 L282 330 C320 330, 350 280, 354 206 Z"
              fill={palette.cavity}
            />
            {/* Dark drain throat cleanly visible at the bottom opening */}
            <ellipse cx="259" cy="331" rx="23" ry="6" fill="#18181b" />

            {/* Tokyo Cyber Bidet smart control keypad mounted on the side of the seat */}
            {bowlStyle === "bidet" && (
              <g transform="translate(342 214)">
                <rect x="0" y="0" width="44" height="24" rx="4" fill="#000" stroke="#000" strokeWidth="2" />
                <circle cx="11" cy="12" r="4.5" fill="#4cc9f0" />
                <circle cx="23" cy="12" r="4.5" fill="#ff77a8" />
                <circle cx="34" cy="12" r="3.5" fill="#52e5a8" />
              </g>
            )}
          </svg>

          {/* LAYER 2: Back Water Body Canvas */}
          <canvas
            ref={backCanvasRef}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          />

          {/* LAYER 3: Physics-Synced SVG Poos (60fps ref transform, zero React re-renders!) */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: STAGE_W,
              height: STAGE_H,
              transform: `scale(${stageScale})`,
              transformOrigin: "top left",
              pointerEvents: "none",
            }}
          >
            {poos.map((poo) => {
              const label = poo.isAnonymous ? t.anonymousName : poo.senderName;
              return (
                <button
                  key={poo.id}
                  data-poo-id={poo.id}
                  ref={(node) => {
                    if (node) pooDomRefs.current.set(poo.id, node);
                    else pooDomRefs.current.delete(poo.id);
                  }}
                  type="button"
                  aria-label={`${label} - ${t.poos[poo.pooType]}`}
                  onMouseEnter={() => setHoveredPooId(poo.id)}
                  onMouseLeave={() => setHoveredPooId((prev) => (prev === poo.id ? null : prev))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectPoo?.(poo);
                    }
                  }}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: 52,
                    height: 52,
                    padding: 0,
                    border: "none",
                    background: "transparent",
                    pointerEvents: interactive ? "auto" : "none",
                    touchAction: interactive ? "none" : "auto",
                    cursor: interactive ? "grab" : "default",
                    opacity: 0,
                    willChange: "transform",
                  }}
                >
                  <PooSprite type={poo.pooType} garnish={poo.garnish} size={50} />
                </button>
              );
            })}

            {/* Scaled Flush Button inside 520x440 layer so it NEVER overflows the tank border on 375px mobile */}
            {interactive && (
              <button
                type="button"
                data-flush-handle="true"
                onClick={runFlush}
                title={t.flushHandleCta}
                aria-label={t.flushHandleCta}
                className="neo-snap-sm"
                style={{
                  position: "absolute",
                  left: 36,
                  top: bowlStyle === "squat" ? 116 : 122,
                  width: 98,
                  height: 28,
                  borderRadius: 5,
                  border: "2.5px solid #000",
                  background: isLeverDown ? "#52e5a8" : "#ffdc58",
                  color: "#000",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  fontWeight: 900,
                  cursor: "pointer",
                  pointerEvents: "auto",
                  touchAction: "manipulation",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  zIndex: 20,
                }}
              >
                <span>{isLeverDown ? "⏳" : "🌀"}</span>
                <span>{t.flushShort}</span>
              </button>
            )}
          </div>

          {/* LAYER 4: Front Translucent Water + Thick Wave Crest + Splashes + Vortex Wind */}
          <canvas
            ref={frontCanvasRef}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          />

          {/* LAYER 5: Front Cutaway Rim Outline + Stink/Flies FX + Interactive Flush Handle */}
          <svg
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            width="100%"
            height="100%"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            {/* Thick Neobrutalist Cutaway Rim Wall Outline (front glass frame) */}
            <path
              d="M162 206 C166 280, 198 330, 236 330 M282 330 C320 330, 350 280, 354 206"
              fill="none"
              stroke="#000"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Porcelain Seat Lip Caps (left + rounded right overflow lip) */}
            <rect x="146" y="198" width="22" height="12" rx="4" fill={palette.rim} stroke="#000" strokeWidth="3.2" />
            <rect x="348" y="198" width="22" height="12" rx="6" fill={palette.rim} stroke="#000" strokeWidth="3.2" />

            {/* Cutaway glass specular highlight */}
            <path
              d="M338 224 C332 262, 314 298, 288 316"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.5"
            />

            {/* Clog-tier stink wisps */}
            {clog.hasStink && (
              <g className="anim-stink" stroke="#74c627" strokeWidth="3.5" fill="none" strokeLinecap="round">
                <path d="M214 190 Q204 166 218 148" />
                <path d="M276 184 Q288 158 274 138" />
                <path d="M336 190 Q346 166 332 148" />
              </g>
            )}

            {/* Clog-tier orbiting flies */}
            {clog.hasFlies && (
              <g>
                <g className="anim-fly" transform="translate(202 150)">
                  <ellipse cx="-4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <ellipse cx="4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <circle cx="0" cy="1" r="3.4" fill="#000" />
                </g>
                <g className="anim-fly" style={{ animationDelay: "-1.4s" }} transform="translate(352 148)">
                  <ellipse cx="-4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <ellipse cx="4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <circle cx="0" cy="1" r="3.4" fill="#000" />
                </g>
              </g>
            )}

            {/* Subtle animated flush pivot pin on tank side */}
            {bowlStyle !== "squat" && (
              <g
                style={{
                  transformOrigin: "148px 136px",
                  transform: isLeverDown ? "rotate(35deg)" : "rotate(0deg)",
                  transition: "transform 180ms cubic-bezier(0.2, 1.3, 0.3, 1)",
                }}
              >
                <rect x="144" y="131" width="16" height="9" rx="2" fill={palette.accent} stroke="#000" strokeWidth="2.8" />
                <circle cx="148" cy="135.5" r="5" fill="#fff" stroke="#000" strokeWidth="2.5" />
              </g>
            )}
          </svg>

          {/* Floating Hover Label Bar (no lock clutter on bowl; handles 100-char names cleanly) */}
          {hoveredPoo && (
            <div
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                pointerEvents: "none",
                zIndex: 25,
              }}
              className="max-w-[calc(100%-16px)] truncate rounded-base border-2 border-border bg-accent-alt px-2.5 py-1 font-mono text-xs font-bold text-black shadow-[2px_2px_0_0_#000]"
            >
              {hoveredPoo.isAnonymous ? t.anonymousName : hoveredPoo.senderName} · {t.poos[hoveredPoo.pooType]}
            </div>
          )}
        </div>
      </div>
    );
  },
);
