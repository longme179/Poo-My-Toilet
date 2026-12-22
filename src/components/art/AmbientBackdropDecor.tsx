import { useEffect, useRef, type CSSProperties } from "react";
import type { BackdropType } from "@shared/catalog";

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  variant: number;
  phase: number;
}

interface ThemeParticleStyle {
  colors: string[];
  kind:
    | "bubbles"
    | "neon"
    | "onsen"
    | "spooky"
    | "vaporwave"
    | "checker"
    | "palace"
    | "greenhouse"
    | "arcade";
  stroke: string;
}

const THEME_PARTICLES: Record<BackdropType, ThemeParticleStyle> = {
  subway: {
    colors: ["#ffffff", "#7de2ff", "#52e5a8", "#ffdc58"],
    kind: "bubbles",
    stroke: "#000000",
  },
  nightclub: {
    colors: ["#c084fc", "#4cc9f0", "#ffdc58", "#ff6ea9"],
    kind: "neon",
    stroke: "#000000",
  },
  washlet: {
    colors: ["#fff8e7", "#ffbe3b", "#f97316", "#69db7c"],
    kind: "onsen",
    stroke: "#000000",
  },
  haunted: {
    colors: ["#a3e635", "#facc15", "#e2e8f0", "#86efac"],
    kind: "spooky",
    stroke: "#000000",
  },
  vaporwave: {
    colors: ["#ff85b3", "#67e8f9", "#ffdc58", "#c084fc"],
    kind: "vaporwave",
    stroke: "#000000",
  },
  checker: {
    colors: ["#facc15", "#ff8a5b", "#ff5c8a", "#ffffff"],
    kind: "checker",
    stroke: "#000000",
  },
  palace: {
    colors: ["#ffd43b", "#fffbeb", "#f59e0b", "#fda4af"],
    kind: "palace",
    stroke: "#000000",
  },
  greenhouse: {
    colors: ["#52e5a8", "#86efac", "#f4a261", "#fff8eb"],
    kind: "greenhouse",
    stroke: "#000000",
  },
  arcade: {
    colors: ["#38bdf8", "#ff5c9e", "#ffdc58", "#52e5a8"],
    kind: "arcade",
    stroke: "#000000",
  },
};

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.38;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function AmbientBackdropDecor({ backdrop }: { backdrop: BackdropType }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<BackdropType>(backdrop);
  themeRef.current = backdrop;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    const particles: AmbientParticle[] = [];

    const makeParticle = (randomY: boolean): AmbientParticle => {
      const mobile = width < 640;
      const isFalling =
        themeRef.current === "vaporwave" ||
        themeRef.current === "checker" ||
        themeRef.current === "nightclub" ||
        themeRef.current === "arcade" ||
        themeRef.current === "palace";
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : isFalling ? -24 : height + 24,
        vx: (Math.random() - 0.5) * 0.35,
        vy: isFalling ? 0.28 + Math.random() * 0.42 : -(0.24 + Math.random() * 0.38),
        size: (mobile ? 6 : 7.5) + Math.random() * (mobile ? 6 : 8.5),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.018,
        alpha: 0.45 + Math.random() * 0.34,
        variant: Math.floor(Math.random() * 4),
        phase: Math.random() * Math.PI * 2,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const targetCount = width < 640 ? 11 : 22;
      while (particles.length < targetCount) particles.push(makeParticle(true));
      if (particles.length > targetCount) particles.length = targetCount;
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let t = 0;

    const render = () => {
      const style = THEME_PARTICLES[themeRef.current];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!document.hidden && !reducedMotion) {
        t += 0.016;
      }

      for (const p of particles) {
        if (!document.hidden && !reducedMotion) {
          p.x += p.vx + Math.sin(t * 1.1 + p.phase) * 0.25;
          p.y += p.vy;
          p.rot += p.vrot;

          if (p.y < -32) {
            p.y = height + 24;
            p.x = Math.random() * width;
          } else if (p.y > height + 32) {
            p.y = -24;
            p.x = Math.random() * width;
          }
          if (p.x < -30) p.x = width + 24;
          else if (p.x > width + 30) p.x = -24;
        }

        const fill = style.colors[p.variant % style.colors.length];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = style.stroke;
        ctx.fillStyle = fill;

        if (style.kind === "bubbles") {
          if (p.variant % 3 === 0) {
            drawFourPointStar(ctx, p.size * 0.85);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(-p.size * 0.22, -p.size * 0.22, p.size * 0.18, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (style.kind === "neon" || style.kind === "arcade") {
          if (p.variant % 2 === 0) {
            drawFourPointStar(ctx, p.size * 0.85);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillRect(-p.size * 0.45, -p.size * 0.45, p.size * 0.9, p.size * 0.9);
            ctx.strokeRect(-p.size * 0.45, -p.size * 0.45, p.size * 0.9, p.size * 0.9);
          }
        } else if (style.kind === "onsen" || style.kind === "greenhouse") {
          if (p.variant % 2 === 0) {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.66, 0, Math.PI * 2);
            ctx.fillStyle = style.kind === "greenhouse" ? "rgba(255,248,235,0.75)" : "rgba(255,255,255,0.65)";
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.82, p.size * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (style.kind === "spooky") {
          if (p.variant === 2) {
            const r = p.size * 0.68;
            ctx.beginPath();
            ctx.arc(0, -r * 0.2, r * 0.72, Math.PI, 0);
            ctx.lineTo(r * 0.72, r * 0.75);
            ctx.lineTo(0, r * 0.45);
            ctx.lineTo(-r * 0.72, r * 0.75);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (style.kind === "vaporwave") {
          if (p.variant % 2 === 0) {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.76, p.size * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            const r = p.size * 0.78;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.9, r * 0.75);
            ctx.lineTo(-r * 0.9, r * 0.75);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else {
          // Checker & Palace luxury gold stars & diamonds
          if (p.variant % 2 === 0) {
            drawFourPointStar(ctx, p.size * 0.9);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 0.65);
            ctx.lineTo(p.size * 0.65, 0);
            ctx.lineTo(0, p.size * 0.65);
            ctx.lineTo(-p.size * 0.65, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        ctx.restore();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      {/* Layer A: Full-viewport theme-aware ambient particles */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      {/* Layer B: Desktop-only Studio Die-Cut Vinyl Sticker Rails safely outside the 600px center column */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 bottom-0 left-0 z-0 hidden overflow-hidden lg:block"
        style={{ width: "calc((100vw - 600px) / 2)" }}
      >
        {/* Sticker L1: Die-Cut Vinyl Kawaii Toilet Paper Roll Mascot */}
        <div
          className="anim-sticker-float absolute left-1/2 -translate-x-1/2"
          style={{ top: "13%", "--sticker-rot": "-8deg" } as CSSProperties}
        >
          <svg width="104" height="104" viewBox="0 0 108 108" className="drop-shadow-[5px_5px_0_#000]">
            {/* Crisp white vinyl die-cut backing rim */}
            <path
              d="M17 20 C17 10, 82 10, 82 24 L98 34 L91 79 L76 74 L76 80 C76 86, 17 86, 17 78 Z"
              fill="#ffffff"
              stroke="#000000"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <rect x="24" y="24" width="52" height="52" rx="7" fill="#fffdf6" stroke="#000" strokeWidth="3.2" />
            <rect x="64" y="26" width="10" height="48" rx="3" fill="#ebe2d0" />
            <ellipse cx="50" cy="24" rx="26" ry="8" fill="#f3ebdc" stroke="#000" strokeWidth="3" />
            <ellipse cx="50" cy="24" rx="9" ry="3.2" fill="#9c8a72" stroke="#000" strokeWidth="1.8" />
            <path d="M76 37 L91 41 L87 71 L76 67 Z" fill="#fffdf6" stroke="#000" strokeWidth="2.8" strokeLinejoin="round" />
            <line x1="76" y1="52" x2="89" y2="55" stroke="#000" strokeWidth="2" strokeDasharray="3 3" />
            <circle cx="40" cy="49" r="3.6" fill="#000" />
            <circle cx="59" cy="49" r="3.6" fill="#000" />
            <circle cx="38.8" cy="47.8" r="1.2" fill="#fff" />
            <circle cx="57.8" cy="47.8" r="1.2" fill="#fff" />
            <ellipse cx="34" cy="54" rx="3.8" ry="2.2" fill="#ff8fab" opacity="0.8" />
            <ellipse cx="65" cy="54" rx="3.8" ry="2.2" fill="#ff8fab" opacity="0.8" />
            <path d="M44 56.5 Q49.5 62 55 56.5" fill="none" stroke="#000" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        </div>

        {/* Sticker L2: Enamel Die-Cut Retro WC // OPEN Placard */}
        <div
          className="anim-sticker-float-alt absolute left-1/2 -translate-x-1/2"
          style={{ top: "46%", animationDelay: "-2.1s", "--sticker-rot": "5deg" } as CSSProperties}
        >
          <div className="rounded-[9px] border-[3px] border-black bg-white p-1 shadow-[5px_5px_0_0_#000]">
            <div className="relative rounded-base border-[2.5px] border-black bg-accent-alt px-3.5 py-2 text-center text-black">
              <span className="absolute top-1 left-1.5 h-1.5 w-1.5 rounded-full bg-black" />
              <span className="absolute top-1 right-1.5 h-1.5 w-1.5 rounded-full bg-black" />
              <div className="font-mono text-[10px] font-black tracking-widest opacity-80">STALL #01</div>
              <div className="font-mono text-sm font-black tracking-tight whitespace-nowrap">WC ★ OPEN</div>
            </div>
          </div>
        </div>

        {/* Sticker L3: Die-Cut Iridescent Soap Bubbles & Sparkle */}
        <div
          className="anim-sticker-float absolute left-1/2 -translate-x-1/2"
          style={{ top: "75%", animationDelay: "-3.6s", "--sticker-rot": "-5deg" } as CSSProperties}
        >
          <svg width="98" height="92" viewBox="0 0 98 92" className="drop-shadow-[4px_4px_0_#000]">
            {/* White vinyl die-cut contour */}
            <circle cx="38" cy="51" r="28" fill="#ffffff" stroke="#000" strokeWidth="3.8" />
            <circle cx="67" cy="31" r="20" fill="#ffffff" stroke="#000" strokeWidth="3.8" />
            <circle cx="72" cy="61" r="16" fill="#ffffff" stroke="#000" strokeWidth="3.6" />
            {/* Inner glossy bubbles */}
            <circle cx="38" cy="51" r="22" fill="#7de2ff" stroke="#000" strokeWidth="3" />
            <path d="M26 40 A14 14 0 0 1 40 31" fill="none" stroke="#fff" strokeWidth="3.8" strokeLinecap="round" />
            <circle cx="48" cy="60" r="3" fill="#fff" opacity="0.7" />
            <circle cx="67" cy="31" r="14" fill="#ff85b3" stroke="#000" strokeWidth="2.8" />
            <path d="M60 25 A8 8 0 0 1 68 21" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
            <path
              d="M72 49 L75 58 L84 61 L75 64 L72 73 L69 64 L60 61 L69 58 Z"
              fill="#ffdc58"
              stroke="#000"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 bottom-0 right-0 z-0 hidden overflow-hidden lg:block"
        style={{ width: "calc((100vw - 600px) / 2)" }}
      >
        {/* Sticker R1: Die-Cut Pop-Art Enamel Hero Plunger Emblem */}
        <div
          className="anim-sticker-float-alt absolute left-1/2 -translate-x-1/2"
          style={{ top: "15%", animationDelay: "-1.2s", "--sticker-rot": "9deg" } as CSSProperties}
        >
          <svg width="98" height="100" viewBox="0 0 98 100" className="drop-shadow-[5px_5px_0_#000]">
            <circle cx="49" cy="50" r="44" fill="#ffffff" stroke="#000" strokeWidth="3.8" />
            <circle cx="49" cy="50" r="37" fill="#52e5a8" stroke="#000" strokeWidth="3" />
            <circle cx="49" cy="50" r="31" fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="4 4" opacity="0.7" />
            <rect x="44.5" y="16" width="9" height="40" rx="3" fill="#d99a5b" stroke="#000" strokeWidth="2.8" />
            <line x1="47.5" y1="20" x2="47.5" y2="50" stroke="#f7d3a8" strokeWidth="2" strokeLinecap="round" />
            <path d="M28 71 C28 53, 37 49, 49 49 C61 49, 70 53, 70 71 Z" fill="#ff4d4f" stroke="#000" strokeWidth="2.8" />
            <path d="M35 62 C36 56, 40 53, 45 52" fill="none" stroke="#ffccd0" strokeWidth="3" strokeLinecap="round" />
            <rect x="24" y="67" width="50" height="8.5" rx="3" fill="#d90429" stroke="#000" strokeWidth="2.8" />
          </svg>
        </div>

        {/* Sticker R2: Die-Cut Cool Sunglasses Rubber Ducky Vinyl Sticker */}
        <div
          className="anim-sticker-float absolute left-1/2 -translate-x-1/2"
          style={{ top: "48%", animationDelay: "-2.8s", "--sticker-rot": "-7deg" } as CSSProperties}
        >
          <svg width="104" height="94" viewBox="0 0 104 94" className="drop-shadow-[5px_5px_0_#000]">
            {/* White vinyl die-cut backing */}
            <path
              d="M12 58 C12 40, 26 36, 36 36 C36 16, 48 10, 62 10 C77 10, 84 22, 95 28 C96 37, 88 43, 81 44 C86 58, 76 80, 48 80 C24 80, 12 72, 12 58 Z"
              fill="#ffffff"
              stroke="#000"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <ellipse cx="47" cy="58" rx="28" ry="17" fill="#ffdc58" stroke="#000" strokeWidth="3" />
            <circle cx="60" cy="34" r="16" fill="#ffdc58" stroke="#000" strokeWidth="3" />
            <path d="M74 32 L87 36 L74 41 Z" fill="#ff7a00" stroke="#000" strokeWidth="2.8" strokeLinejoin="round" />
            {/* Cool retro shades on ducky! */}
            <rect x="52" y="27" width="12" height="7" rx="2" fill="#18181b" stroke="#000" strokeWidth="2" />
            <rect x="66" y="27" width="10" height="7" rx="2" fill="#18181b" stroke="#000" strokeWidth="2" />
            <line x1="64" y1="30" x2="66" y2="30" stroke="#000" strokeWidth="2.2" />
            <line x1="54.5" y1="29.5" x2="59" y2="29.5" stroke="#67e8f9" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M33 56 Q43 51 54 58 Q43 65 33 60 Z" fill="#f59e0b" stroke="#000" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Sticker R3: Die-Cut Pop-Art SPLASH ZONE Stamp */}
        <div
          className="anim-sticker-float-alt absolute left-1/2 -translate-x-1/2"
          style={{ top: "76%", animationDelay: "-4.4s", "--sticker-rot": "7deg" } as CSSProperties}
        >
          <div className="rounded-[9px] border-[3px] border-black bg-white p-1 shadow-[5px_5px_0_0_#000]">
            <div className="rounded-base border-[2.5px] border-black bg-accent-pink px-3 py-1.5 text-center text-black">
              <div className="font-mono text-xs font-black tracking-wide whitespace-nowrap">🫧 SPLASH ZONE</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
