import {
  forwardRef,
  useEffect,
  useId,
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
import {
  ToiletCutawayBack,
  ToiletCutawayFront,
  ToiletSvgDefs,
  WallTpHolder,
} from "./ToiletCutawayArt";
import { TankTopperArt } from "./TopperArt";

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

function clipInnerBowl(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(BOWL_LEFT_X - 1, BOWL_RIM_Y + 2);
  ctx.bezierCurveTo(166, 280, 198, 330, 236, BOWL_BOTTOM_Y);
  ctx.lineTo(282, BOWL_BOTTOM_Y);
  ctx.bezierCurveTo(320, 330, 350, 280, BOWL_RIGHT_X + 1, BOWL_RIM_Y + 2);
  ctx.closePath();
  ctx.clip();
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
    const uid = useId().replace(/:/g, "");
    const containerRef = useRef<HTMLDivElement | null>(null);
    const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const pooDomRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
    const engineRef = useRef<ToiletPhysicsEngine | null>(null);

    const [stageScale, setStageScale] = useState(1);
    const [spilledCount, setSpilledCount] = useState(0);
    const [flushPhase, setFlushPhase] = useState<FlushPhase>("idle");
    const [hoveredPooId, setHoveredPooId] = useState<string | null>(null);

    const gestureRef = useRef<{
      pointerId: number;
      pooId: string | null;
      startX: number;
      startY: number;
      isDragging: boolean;
    } | null>(null);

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
      let causticTime = 0;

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

        // 1. Back Water Layer: luminous depth gradient + animated underwater caustic shimmer ribbons
        bctx.save();
        clipInnerBowl(bctx);
        buildWavePath(bctx);
        bctx.fillStyle = waterColorRef.current;
        bctx.fill();

        // Smooth depth gradient darkening cleanly toward the drain basin
        const depthGrad = bctx.createLinearGradient(0, 232, 0, BOWL_BOTTOM_Y + 4);
        depthGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
        depthGrad.addColorStop(0.45, "rgba(0, 0, 0, 0)");
        depthGrad.addColorStop(1, "rgba(0, 35, 65, 0.22)");
        bctx.fillStyle = depthGrad;
        bctx.fill();

        // Soft drifting underwater caustic light ribbons
        bctx.save();
        bctx.clip();
        bctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
        bctx.lineWidth = 3.5;
        bctx.lineCap = "round";
        for (let r = 0; r < 2; r++) {
          const baseY = 276 + r * 26;
          const phase = causticTime * (1.4 + r * 0.4) + r * 2.1;
          bctx.beginPath();
          for (let x = BOWL_LEFT_X + 16; x <= BOWL_RIGHT_X - 16; x += 14) {
            const yOff = Math.sin(x * 0.055 + phase) * 4.2;
            if (x === BOWL_LEFT_X + 16) bctx.moveTo(x, baseY + yOff);
            else bctx.lineTo(x, baseY + yOff);
          }
          bctx.stroke();
        }
        bctx.restore();
        bctx.restore();

        // 2. Front Water Layer: translucent overlay + glossy meniscus highlight + thick #000 wave crest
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
          fctx.fillStyle = "rgba(255, 255, 255, 0.88)";
          fctx.fill();
          fctx.lineWidth = 1.5;
          fctx.strokeStyle = "#111111";
          fctx.stroke();
        }

        // Bold glossy white meniscus foam ribbon beneath the wave crest
        fctx.beginPath();
        fctx.moveTo(cols[0].x - 4, cols[0].y + 4.5);
        for (let i = 0; i < cols.length - 1; i++) {
          const xc = (cols[i].x + cols[i + 1].x) * 0.5;
          const yc = (cols[i].y + cols[i + 1].y) * 0.5 + 4.5;
          fctx.quadraticCurveTo(cols[i].x, cols[i].y + 4.5, xc, yc);
        }
        fctx.strokeStyle = "rgba(255,255,255,0.78)";
        fctx.lineWidth = 5;
        fctx.stroke();

        // Crisp ink surface crest
        fctx.beginPath();
        fctx.moveTo(cols[0].x - 4, cols[0].y);
        for (let i = 0; i < cols.length - 1; i++) {
          const xc = (cols[i].x + cols[i + 1].x) * 0.5;
          const yc = (cols[i].y + cols[i + 1].y) * 0.5;
          fctx.quadraticCurveTo(cols[i].x, cols[i].y, xc, yc);
        }
        fctx.lineTo(cols[cols.length - 1].x + 4, cols[cols.length - 1].y);
        fctx.strokeStyle = "#111111";
        fctx.lineWidth = 2.8;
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
          fctx.strokeStyle = "#111111";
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
          fctx.strokeStyle = "#111111";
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
          fctx.strokeStyle = "#111111";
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
        causticTime += Math.min(24, Math.max(4, dt)) / 1000;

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

    const datasetSignature = poos.map((p) => p.id).join(",");
    const prevIdsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
      const engine = engineRef.current;
      if (!engine) return;

      const nextIds = new Set(poos.map((p) => p.id));
      const prevIds = prevIdsRef.current;

      const added = poos.filter((p) => !prevIds.has(p.id));
      const removed = Array.from(prevIds).filter((id) => !nextIds.has(id));

      if (prevIds.size > 0 && added.length === 0 && removed.length === 0) {
        engine.setClogLevel(poos.length);
      } else if (prevIds.size > 0 && added.length === 1 && removed.length === 0) {
        if (!engine.hasPoo(added[0].id)) {
          engine.dropOneNow({ id: added[0].id, pooType: added[0].pooType });
        }
        engine.setClogLevel(poos.length);
      } else if (prevIds.size > 0 && added.length === 0 && removed.length === 1 && !engine.hasPoo(removed[0])) {
        engine.setClogLevel(poos.length);
      } else {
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
      if (targetEl.closest("[data-flush-handle='true']")) return;

      const { x, y } = toWorldCoords(e);
      const pooEl = targetEl.closest<HTMLElement>("[data-poo-id]");
      const directPooId = pooEl?.dataset.pooId ?? null;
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
        {/* Clean Stage Status Bar */}
        <div className="flex items-center justify-center gap-2 border-b-2 border-border bg-background px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wide text-center">
          {spilledCount > 0 ? (
            <span className="rounded-base border-2 border-border bg-danger px-2.5 py-0.5 text-white">
              🌊 {t.overflowBadge(spilledCount)}
            </span>
          ) : (
            <span className="text-muted-foreground">{t.dragHint}</span>
          )}
        </div>

        {/* 6-Layer Studio Cutaway Physics Stage */}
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
          {/* LAYER 0: Studio-Illustrated Bathroom Interior Backdrop (1040x880 WebP, floor seam aligned to y=414) */}
          <img
            src={`/assets/backdrops/${backdrop}.webp`}
            alt=""
            aria-hidden="true"
            draggable={false}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              pointerEvents: "none",
            }}
          />

          {/* LAYER 1: Sculpted Architectural Back Cutaway Toilet + Topper + Swaying Wall TP Holder */}
          <svg
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            width="100%"
            height="100%"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
            role="img"
            aria-label={t.bowls[bowlStyle]}
          >
            <ToiletSvgDefs bowlStyle={bowlStyle} uid={uid} />
            <WallTpHolder uid={uid} />
            {/* Crisp ink horizon floor line aligning physics FLOOR_Y with backdrop tiles */}
            <line x1="0" y1={FLOOR_Y} x2={STAGE_W} y2={FLOOR_Y} stroke="#111111" strokeWidth="3.2" />
            <TankTopperArt topper={topper} />
            <ToiletCutawayBack bowlStyle={bowlStyle} uid={uid} waterColor={clog.waterColor} />
          </svg>

          {/* LAYER 2: Back Water Body Canvas (depth gradient + animated caustics) */}
          <canvas
            ref={backCanvasRef}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          />

          {/* LAYER 3: Physics-Synced Studio Poos (60fps ref transform, zero React re-renders!) */}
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

            {/* Scaled Flush Button inside 520x440 layer */}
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
                  top: bowlStyle === "squat" ? 114 : 122,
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

          {/* LAYER 4: Front Translucent Water + Meniscus + Thick Wave Crest + Splashes + Vortex Wind */}
          <canvas
            ref={frontCanvasRef}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
          />

          {/* LAYER 5: Front Bisected Porcelain Cross-Section, Seat Profile, Glass Glare & Stink/Flies FX */}
          <svg
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            width="100%"
            height="100%"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            <ToiletSvgDefs bowlStyle={bowlStyle} uid={`${uid}f`} />
            <ToiletCutawayFront bowlStyle={bowlStyle} isLeverDown={isLeverDown} uid={`${uid}f`} />

            {/* Clog-tier stink wisps */}
            {clog.hasStink && (
              <g className="anim-stink" stroke="#74c627" strokeWidth="3.5" fill="none" strokeLinecap="round">
                <path d="M214 186 Q204 162 218 144" />
                <path d="M276 180 Q288 154 274 134" />
                <path d="M336 186 Q346 162 332 144" />
              </g>
            )}

            {/* Clog-tier orbiting flies */}
            {clog.hasFlies && (
              <g>
                <g className="anim-fly" transform="translate(202 146)">
                  <ellipse cx="-4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <ellipse cx="4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <circle cx="0" cy="1" r="3.4" fill="#000" />
                </g>
                <g className="anim-fly" style={{ animationDelay: "-1.4s" }} transform="translate(352 144)">
                  <ellipse cx="-4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <ellipse cx="4" cy="-3" rx="5" ry="2.8" fill="#fff" stroke="#000" strokeWidth="1.6" />
                  <circle cx="0" cy="1" r="3.4" fill="#000" />
                </g>
              </g>
            )}
          </svg>

          {/* Floating Hover Label Bar */}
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
