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
  kind: "bubbles" | "neon" | "onsen" | "spooky" | "vaporwave" | "checker";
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
        themeRef.current === "nightclub";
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
        } else if (style.kind === "neon") {
          if (p.variant % 2 === 0) {
            drawFourPointStar(ctx, p.size * 0.85);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillRect(-p.size * 0.45, -p.size * 0.45, p.size * 0.9, p.size * 0.9);
            ctx.strokeRect(-p.size * 0.45, -p.size * 0.45, p.size * 0.9, p.size * 0.9);
          }
        } else if (style.kind === "onsen") {
          if (p.variant % 2 === 0) {
            // Soft warm steam ring
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.65)";
            ctx.fill();
            ctx.stroke();
          } else {
            // Golden leaf
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.75, p.size * 0.36, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (style.kind === "spooky") {
          if (p.variant === 2) {
            // Cute tiny mini-ghost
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
            // Glowing ectoplasm firefly
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (style.kind === "vaporwave") {
          if (p.variant % 2 === 0) {
            // Tumbling sakura petal
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size * 0.76, p.size * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            // Retro hollow triangle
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
          // Retro checker comic stars & diamonds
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

      {/* Layer B: Desktop-only Neobrutalist comic sticker rails safely outside the 580px center column */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 bottom-0 left-0 z-0 hidden overflow-hidden lg:block"
        style={{ width: "calc((100vw - 600px) / 2)" }}
      >
        {/* Sticker L1: Happy Toilet Paper Roll */}
        <div
          className="anim-sticker-float absolute left-1/2 -translate-x-1/2"
          style={{ top: "13%", "--sticker-rot": "-8deg" } as CSSProperties}
        >
          <svg width="94" height="94" viewBox="0 0 96 96" className="drop-shadow-[4px_4px_0_#000]">
            <rect x="20" y="20" width="52" height="52" rx="6" fill="#fffdf6" stroke="#000" strokeWidth="3.5" />
            <ellipse cx="46" cy="20" rx="26" ry="8" fill="#f3ebdc" stroke="#000" strokeWidth="3.2" />
            <ellipse cx="46" cy="20" rx="9" ry="3" fill="#000" />
            <path d="M72 34 L86 38 L82 68 L72 64 Z" fill="#fffdf6" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
            <line x1="72" y1="49" x2="84" y2="52" stroke="#000" strokeWidth="2" strokeDasharray="3 3" />
            <circle cx="37" cy="45" r="3.4" fill="#000" />
            <circle cx="55" cy="45" r="3.4" fill="#000" />
            <circle cx="31" cy="50" r="3.2" fill="#ff8fab" opacity="0.7" />
            <circle cx="61" cy="50" r="3.2" fill="#ff8fab" opacity="0.7" />
            <path d="M41 53 Q46 58 51 53" fill="none" stroke="#000" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        </div>

        {/* Sticker L2: Retro WC // OPEN Placard */}
        <div
          className="anim-sticker-float-alt absolute left-1/2 -translate-x-1/2"
          style={{ top: "46%", animationDelay: "-2.1s", "--sticker-rot": "5deg" } as CSSProperties}
        >
          <div className="rounded-base border-[3px] border-black bg-accent-alt px-3.5 py-2 text-center text-black shadow-[4px_4px_0_0_#000]">
            <div className="font-mono text-[10px] font-black tracking-widest opacity-75">STALL #01</div>
            <div className="font-mono text-sm font-black tracking-tight whitespace-nowrap">WC ★ OPEN</div>
          </div>
        </div>

        {/* Sticker L3: Shiny Bubble & Sparkle Cluster */}
        <div
          className="anim-sticker-float absolute left-1/2 -translate-x-1/2"
          style={{ top: "75%", animationDelay: "-3.6s", "--sticker-rot": "-5deg" } as CSSProperties}
        >
          <svg width="88" height="82" viewBox="0 0 88 82" className="drop-shadow-[3px_3px_0_#000]">
            <circle cx="34" cy="46" r="22" fill="#7de2ff" stroke="#000" strokeWidth="3.2" />
            <path d="M23 36 A13 13 0 0 1 36 28" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="63" cy="28" r="14" fill="#ff85b3" stroke="#000" strokeWidth="3" />
            <circle cx="59" cy="23" r="3.5" fill="#fff" />
            <path d="M68 54 L71 45 L74 54 L83 57 L74 60 L71 69 L68 60 L59 57 Z" fill="#ffdc58" stroke="#000" strokeWidth="2.4" />
          </svg>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 bottom-0 right-0 z-0 hidden overflow-hidden lg:block"
        style={{ width: "calc((100vw - 600px) / 2)" }}
      >
        {/* Sticker R1: Hero Red Plunger Badge */}
        <div
          className="anim-sticker-float-alt absolute left-1/2 -translate-x-1/2"
          style={{ top: "15%", animationDelay: "-1.2s", "--sticker-rot": "9deg" } as CSSProperties}
        >
          <svg width="88" height="92" viewBox="0 0 88 92" className="drop-shadow-[4px_4px_0_#000]">
            <circle cx="44" cy="46" r="38" fill="#52e5a8" stroke="#000" strokeWidth="3.5" />
            <rect x="40" y="14" width="8" height="38" rx="2" fill="#d99a5b" stroke="#000" strokeWidth="3" />
            <path d="M24 68 C24 50, 33 46, 44 46 C55 46, 64 50, 64 68 Z" fill="#ff4d4f" stroke="#000" strokeWidth="3" />
            <rect x="20" y="64" width="48" height="8" rx="2" fill="#d90429" stroke="#000" strokeWidth="3" />
          </svg>
        </div>

        {/* Sticker R2: Floating Mini Rubber Ducky */}
        <div
          className="anim-sticker-float absolute left-1/2 -translate-x-1/2"
          style={{ top: "48%", animationDelay: "-2.8s", "--sticker-rot": "-7deg" } as CSSProperties}
        >
          <svg width="92" height="84" viewBox="0 0 92 84" className="drop-shadow-[4px_4px_0_#000]">
            <ellipse cx="44" cy="54" rx="28" ry="18" fill="#ffdc58" stroke="#000" strokeWidth="3.5" />
            <circle cx="56" cy="30" r="16" fill="#ffdc58" stroke="#000" strokeWidth="3.5" />
            <path d="M70 28 L83 32 L70 37 Z" fill="#ff7a00" stroke="#000" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="60" cy="26" r="3.2" fill="#000" />
            <path d="M30 52 Q40 47 50 54 Q40 61 30 56 Z" fill="#f5b800" stroke="#000" strokeWidth="2.6" />
          </svg>
        </div>

        {/* Sticker R3: Comic Soap Stamp */}
        <div
          className="anim-sticker-float-alt absolute left-1/2 -translate-x-1/2"
          style={{ top: "76%", animationDelay: "-4.4s", "--sticker-rot": "7deg" } as CSSProperties}
        >
          <div className="rounded-base border-[3px] border-black bg-accent-pink px-3 py-1.5 text-center text-black shadow-[4px_4px_0_0_#000]">
            <div className="font-mono text-xs font-black tracking-wide whitespace-nowrap">🫧 SPLASH ZONE</div>
          </div>
        </div>
      </div>
    </>
  );
}
