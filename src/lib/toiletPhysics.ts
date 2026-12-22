import Matter from "matter-js";
import { isWholesomeDrop, type PooType } from "@shared/catalog";

export const STAGE_W = 520;
export const STAGE_H = 440;
export const FLOOR_Y = 414;
export const BOWL_LEFT_X = 164;
export const BOWL_RIGHT_X = 354;
export const BOWL_RIM_Y = 206;
export const BOWL_BOTTOM_Y = 330;
export const DRAIN_X = 259;
export const DRAIN_Y = 374;
export const POO_RADIUS = 23;

const CAT_WALL = 0x0001;
const CAT_DRAIN_GATE = 0x0002;
const CAT_POO = 0x0004;

export interface WaterColumn {
  x: number;
  y: number;
  vy: number;
}

export interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

export interface Bubble {
  x: number;
  y: number;
  vy: number;
  r: number;
  life: number;
}

export interface WindStreak {
  x: number;
  y: number;
  tx: number;
  ty: number;
  life: number;
}

export interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  kind: "star" | "petal" | "heart" | "bubble";
  life: number;
}

export interface PhysicsPooSnapshot {
  id: string;
  x: number;
  y: number;
  angle: number;
  scale: number;
  isOnFloor: boolean;
  isRecalling: boolean;
  isDraining: boolean;
}

export type FlushPhase = "idle" | "floor_recall" | "drain_vortex" | "refill";

interface ManagedPoo {
  id: string;
  pooType: PooType;
  body: Matter.Body;
  wasInWater: boolean;
  scale: number;
  buoyancyRatio: number; // fraction of gravity offset in water (<1 sinks & stacks)
  state: "active" | "recalling" | "draining" | "drained";
  recallStart: { x: number; y: number } | null;
  recallT: number;
  singleFlushCallback?: () => void;
}

export interface SpawnSpec {
  id: string;
  pooType: PooType;
}

function buoyancyForPoo(pooType: PooType): number {
  switch (pooType) {
    case "brick":
    case "golden":
    case "king":
      return 0.28; // Heavy anchor
    case "ducky":
    case "origami":
      return 0.92; // Buoyant rubber bath ducky & paper crane float high!
    case "soap":
    case "bathbomb":
    case "rose":
    case "sakura":
    case "sunflower":
    case "heart":
    case "clover":
      return 0.85; // Wholesome flowers, clover & fizzy bath items bob gently near surface
    case "ghost":
    case "croissant":
    case "matcha_latte":
      return 0.72; // Light floaters
    case "unicorn":
    case "matcha":
    case "icecream":
    case "sushi":
    case "cyber_poo":
      return 0.58;
    default:
      return 0.48; // Heavy-stacking Plinko/Tetris feel
  }
}

function createSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  category = CAT_WALL,
): Matter.Body {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  return Matter.Bodies.rectangle(cx, cy, len + 2, thickness, {
    isStatic: true,
    angle,
    friction: 0.42,
    restitution: 0.14,
    collisionFilter: { category },
  });
}

function isInsideBowlBounds(x: number, y: number): boolean {
  return x >= BOWL_LEFT_X - 4 && x <= BOWL_RIGHT_X + 4 && y >= BOWL_RIM_Y - 14 && y <= BOWL_BOTTOM_Y + 6;
}

export class ToiletPhysicsEngine {
  readonly engine: Matter.Engine;
  readonly waterCols: WaterColumn[] = [];
  readonly splashes: SplashDrop[] = [];
  readonly bubbles: Bubble[] = [];
  readonly windStreaks: WindStreak[] = [];
  readonly fxParticles: FxParticle[] = [];

  waterTargetY = 248;
  flushPhase: FlushPhase = "idle";
  private flushTimerMs = 0;
  private idleBubbleTimerMs = 0;
  private onFlushComplete: (() => void) | null = null;
  private drainGate: Matter.Body;
  private drainGateInWorld = true;
  private poos = new Map<string, ManagedPoo>();
  private spawnQueue: SpawnSpec[] = [];
  private spawnCooldownMs = 0;
  private spawnIntervalMs = 150;
  private timeSec = 0;
  private waterAccumMs = 0;
  private rng: () => number;
  private onSplashEvent?: (strength: number, pooType?: PooType) => void;

  // Pointer drag state
  private draggedId: string | null = null;
  private dragTarget: { x: number; y: number } | null = null;

  constructor(options?: { rng?: () => number; onSplash?: (strength: number, pooType?: PooType) => void }) {
    this.rng = options?.rng ?? Math.random;
    this.onSplashEvent = options?.onSplash;
    this.engine = Matter.Engine.create({
      gravity: { x: 0, y: 1.15, scale: 0.001 },
      positionIterations: 8,
      velocityIterations: 6,
    });

    // Build side-view cutaway toilet bowl U-curve + tank + pedestal + bathroom floor
    const staticBodies: Matter.Body[] = [];

    // Left inner bowl curve (rim down to left side of drain)
    const leftCurve: Array<[number, number]> = [
      [162, 206],
      [168, 244],
      [182, 282],
      [206, 314],
      [236, 330],
    ];
    for (let i = 0; i < leftCurve.length - 1; i++) {
      staticBodies.push(
        createSegment(leftCurve[i][0], leftCurve[i][1], leftCurve[i + 1][0], leftCurve[i + 1][1], 10),
      );
    }

    // Right inner bowl curve (right side of drain up to right rim lip)
    const rightCurve: Array<[number, number]> = [
      [282, 330],
      [312, 314],
      [336, 282],
      [350, 244],
      [354, 206],
    ];
    for (let i = 0; i < rightCurve.length - 1; i++) {
      staticBodies.push(
        createSegment(rightCurve[i][0], rightCurve[i][1], rightCurve[i + 1][0], rightCurve[i + 1][1], 10),
      );
    }

    // Smooth rounded right rim bevel so stacked poos roll over cleanly onto the bathroom floor!
    staticBodies.push(
      Matter.Bodies.circle(359, 209, 7, {
        isStatic: true,
        friction: 0.18,
        restitution: 0.24,
        collisionFilter: { category: CAT_WALL },
      }),
    );

    // Tank body on the left (roof + front face) so overflowing poos can bounce off tank too
    staticBodies.push(createSegment(22, 112, 148, 112, 12));
    staticBodies.push(createSegment(150, 112, 156, 208, 10));

    // Pedestal outer walls under the bowl so floor poos pile cleanly beside the pedestal
    staticBodies.push(createSegment(318, 326, 330, FLOOR_Y, 12));
    staticBodies.push(createSegment(196, 326, 184, FLOOR_Y, 12));

    // Solid tiled bathroom floor + viewport left/right boundaries
    staticBodies.push(
      Matter.Bodies.rectangle(STAGE_W / 2, FLOOR_Y + 20, STAGE_W + 80, 40, {
        isStatic: true,
        friction: 0.65,
        restitution: 0.16,
        collisionFilter: { category: CAT_WALL },
      }),
    );
    staticBodies.push(
      Matter.Bodies.rectangle(-10, STAGE_H / 2, 24, STAGE_H * 2, {
        isStatic: true,
        collisionFilter: { category: CAT_WALL },
      }),
    );
    staticBodies.push(
      Matter.Bodies.rectangle(STAGE_W + 10, STAGE_H / 2, 24, STAGE_H * 2, {
        isStatic: true,
        collisionFilter: { category: CAT_WALL },
      }),
    );

    // Toggleable drain stopper at bottom of U-bowl
    this.drainGate = Matter.Bodies.rectangle(DRAIN_X, BOWL_BOTTOM_Y + 4, 58, 12, {
      isStatic: true,
      friction: 0.5,
      restitution: 0.1,
      collisionFilter: { category: CAT_DRAIN_GATE },
    });

    Matter.Composite.add(this.engine.world, [...staticBodies, this.drainGate]);

    // 44-column 1D spring-wave water spanning inside the cutaway bowl
    const cols = 44;
    for (let i = 0; i < cols; i++) {
      const t = i / (cols - 1);
      const x = BOWL_LEFT_X + 2 + t * (BOWL_RIGHT_X - BOWL_LEFT_X - 4);
      this.waterCols.push({ x, y: this.waterTargetY, vy: 0 });
    }
  }

  /** Set target calm water height based on total poo count */
  setClogLevel(pooCount: number): void {
    if (this.flushPhase === "drain_vortex") return;
    const rise = Math.min(26, pooCount * 1.4);
    this.waterTargetY = 248 - rise;
  }

  /** Clear all bodies and queue a fresh staggered rain drop (starts empty -> drops in!) */
  queueFreshDrop(specs: SpawnSpec[], initialDelayMs = 200): void {
    this.clearPoos();
    this.setDrainGateOpen(false);
    this.flushPhase = "idle";
    this.spawnQueue = [...specs];
    this.spawnCooldownMs = initialDelayMs;
    this.spawnIntervalMs = specs.length > 16 ? 78 : specs.length > 8 ? 115 : 155;
    this.setClogLevel(specs.length);
  }

  /** Drop one new poo immediately from above onto the existing pile */
  dropOneNow(spec: SpawnSpec): void {
    if (this.poos.has(spec.id)) return;
    this.spawnBody(spec, true);
  }

  hasPoo(id: string): boolean {
    return this.poos.has(id);
  }

  getPooIds(): string[] {
    return Array.from(this.poos.keys());
  }

  clearPoos(): void {
    for (const managed of this.poos.values()) {
      Matter.Composite.remove(this.engine.world, managed.body);
    }
    this.poos.clear();
    this.spawnQueue = [];
    this.draggedId = null;
    this.dragTarget = null;
  }

  /** Trigger full Flush Vortex: floor poos fly back in -> all drain down S-trap -> refill -> callback */
  triggerFlush(onComplete?: () => void): boolean {
    if (this.flushPhase !== "idle") return false;
    this.draggedId = null;
    this.dragTarget = null;
    this.spawnQueue = [];
    this.onFlushComplete = onComplete ?? null;
    this.flushTimerMs = 0;

    // Identify any poos outside the inner bowl (spilled onto floor or tank!)
    let hasOutside = false;
    for (const m of this.poos.values()) {
      if (!isInsideBowlBounds(m.body.position.x, m.body.position.y)) {
        hasOutside = true;
        m.state = "recalling";
        m.recallStart = { x: m.body.position.x, y: m.body.position.y };
        m.recallT = 0;
        m.body.collisionFilter.mask = 0; // Fly cleanly over rim without snagging
        Matter.Body.setAngularVelocity(m.body, (this.rng() - 0.5) * 0.45);
      }
    }

    // Churn water aggressively!
    this.splashAt(DRAIN_X - 45, 18);
    this.splashAt(DRAIN_X + 45, -16);
    this.emitSplashFx(DRAIN_X, this.waterTargetY - 8, "soap");

    this.flushPhase = hasOutside ? "floor_recall" : "drain_vortex";
    if (this.flushPhase === "drain_vortex") {
      this.beginDrainVortex();
    }
    return true;
  }

  /** Flush just ONE specific poo (owner delete) — even if it was spilled on the floor! */
  flushSinglePoo(id: string, onDone: () => void): boolean {
    const m = this.poos.get(id);
    if (!m) {
      onDone();
      return false;
    }
    m.singleFlushCallback = onDone;
    m.body.collisionFilter.mask = 0;
    if (!isInsideBowlBounds(m.body.position.x, m.body.position.y)) {
      m.state = "recalling";
      m.recallStart = { x: m.body.position.x, y: m.body.position.y };
      m.recallT = 0;
    } else {
      m.state = "draining";
    }
    this.splashAt(DRAIN_X, 14);
    return true;
  }

  splashAt(worldX: number, strength: number, pooType?: PooType): void {
    const safeStrength = Number.isFinite(strength) ? Math.max(-12, Math.min(12, strength)) : 0;
    if (Math.abs(safeStrength) < 0.2) return;
    const clampedX = Math.max(BOWL_LEFT_X, Math.min(BOWL_RIGHT_X, worldX));
    let closest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < this.waterCols.length; i++) {
      const d = Math.abs(this.waterCols[i].x - clampedX);
      if (d < bestDist) {
        bestDist = d;
        closest = i;
      }
    }

    const radius = 3;
    for (let offset = -radius; offset <= radius; offset++) {
      const idx = closest + offset;
      if (idx < 0 || idx >= this.waterCols.length) continue;
      const weight = 1 - Math.abs(offset) / (radius + 1);
      const nextVy = this.waterCols[idx].vy + safeStrength * weight;
      this.waterCols[idx].vy = Math.max(-12, Math.min(12, nextVy));
    }

    // Spawn cartoon splash droplets above water
    const dropCount = Math.min(10, Math.max(3, Math.round(Math.abs(safeStrength) * 0.55)));
    const surfaceY = this.waterCols[closest].y;
    for (let i = 0; i < dropCount; i++) {
      if (this.splashes.length > 64) this.splashes.shift();
      this.splashes.push({
        x: clampedX + (this.rng() - 0.5) * 26,
        y: surfaceY - 2,
        vx: (this.rng() - 0.5) * Math.max(3.2, Math.abs(safeStrength) * 0.42),
        vy: -(2.6 + this.rng() * Math.min(6.2, Math.abs(safeStrength) * 0.48)),
        r: 2.5 + this.rng() * 3.2,
        life: 1,
      });
    }

    if (Math.abs(safeStrength) >= 5) {
      this.onSplashEvent?.(Math.abs(safeStrength), pooType);
    }
  }

  emitSplashFx(x: number, y: number, pooType?: PooType): void {
    const wholesome = pooType ? isWholesomeDrop(pooType) : false;
    const count = wholesome ? 7 : 5;
    const palette =
      pooType === "soap" || pooType === "bathbomb"
        ? ["#7de2ff", "#ffffff", "#ff85b3", "#c4b5fd"]
        : pooType === "sunflower" || pooType === "croissant"
          ? ["#ffdc58", "#fb923c", "#fde047"]
          : pooType === "clover" || pooType === "matcha_latte"
            ? ["#52e5a8", "#86efac", "#bef264", "#ffffff"]
            : pooType === "heart" || pooType === "rose" || pooType === "sakura" || pooType === "origami"
              ? ["#ff6ea9", "#ff85b3", "#ffd6e7", "#ff4d6d"]
              : pooType === "galaxy" || pooType === "unicorn" || pooType === "cyber_poo"
                ? ["#c084fc", "#67e8f9", "#ff85b3", "#ffdc58"]
                : ["#ffdc58", "#52e5a8", "#ff77a8", "#7de2ff"];

    for (let i = 0; i < count; i++) {
      if (this.fxParticles.length >= 48) this.fxParticles.shift();
      const kind: FxParticle["kind"] =
        pooType === "soap" || pooType === "bathbomb"
          ? "bubble"
          : pooType === "heart"
            ? "heart"
            : wholesome && pooType !== "ducky" && pooType !== "matcha_latte"
              ? "petal"
              : "star";
      this.fxParticles.push({
        x: x + (this.rng() - 0.5) * 34,
        y: y + (this.rng() - 0.5) * 10,
        vx: (this.rng() - 0.5) * (wholesome ? 2.4 : 3.2),
        vy: -(1.6 + this.rng() * (wholesome ? 2.2 : 2.8)),
        size: 4.5 + this.rng() * 3.8,
        rot: this.rng() * Math.PI * 2,
        vrot: (this.rng() - 0.5) * 0.16,
        color: palette[Math.floor(this.rng() * palette.length)],
        kind,
        life: 1,
      });
    }
  }

  getWaterSurfaceY(worldX: number): number {
    if (this.waterCols.length === 0) return this.waterTargetY;
    const norm = (worldX - BOWL_LEFT_X) / (BOWL_RIGHT_X - BOWL_LEFT_X);
    const idx = Math.max(0, Math.min(this.waterCols.length - 1, Math.round(norm * (this.waterCols.length - 1))));
    return this.waterCols[idx].y;
  }

  hitTestPoo(x: number, y: number): string | null {
    // Check topmost/newest first with generous touch hit padding
    const list = Array.from(this.poos.values()).reverse();
    for (const m of list) {
      if (m.state === "draining" || m.state === "drained") continue;
      const dx = m.body.position.x - x;
      const dy = m.body.position.y - y;
      if (dx * dx + dy * dy <= (POO_RADIUS + 8) * (POO_RADIUS + 8)) {
        return m.id;
      }
    }
    return null;
  }

  startDrag(id: string, x: number, y: number): void {
    const m = this.poos.get(id);
    if (!m || m.state !== "active") return;
    this.draggedId = id;
    this.dragTarget = { x, y };
  }

  moveDrag(x: number, y: number): void {
    if (!this.draggedId) return;
    this.dragTarget = {
      x: Math.max(24, Math.min(STAGE_W - 24, x)),
      y: Math.max(24, Math.min(FLOOR_Y - 18, y)),
    };
  }

  endDrag(): void {
    this.draggedId = null;
    this.dragTarget = null;
  }

  step(dtMs: number): void {
    const clampedDt = Math.min(24, Math.max(4, dtMs));
    this.timeSec += clampedDt / 1000;

    // 1. Staggered spawn queue
    if (this.spawnQueue.length > 0 && this.flushPhase === "idle") {
      this.spawnCooldownMs -= clampedDt;
      if (this.spawnCooldownMs <= 0) {
        const next = this.spawnQueue.shift();
        if (next) this.spawnBody(next, false);
        this.spawnCooldownMs = this.spawnIntervalMs * (0.75 + this.rng() * 0.5);
      }
    }

    // 2. Flush state machine
    if (this.flushPhase === "floor_recall") {
      this.flushTimerMs += clampedDt;
      let anyRecalling = false;
      for (const m of this.poos.values()) {
        if (m.state === "recalling") {
          anyRecalling = true;
          this.stepRecallingPoo(m, clampedDt, false);
        }
      }
      if (!anyRecalling || this.flushTimerMs >= 680) {
        this.flushPhase = "drain_vortex";
        this.flushTimerMs = 0;
        this.beginDrainVortex();
      }
    } else if (this.flushPhase === "drain_vortex") {
      this.flushTimerMs += clampedDt;
      this.waterTargetY = Math.min(BOWL_BOTTOM_Y + 4, this.waterTargetY + clampedDt * 0.16);
      // Swirling turbulence in water while draining
      if (Math.floor(this.flushTimerMs / 90) !== Math.floor((this.flushTimerMs - clampedDt) / 90)) {
        this.splashAt(DRAIN_X + (this.rng() - 0.5) * 90, 9);
      }
      let remaining = 0;
      for (const m of this.poos.values()) {
        if (m.state === "drained") continue;
        remaining++;
        this.stepDrainingPoo(m, clampedDt);
      }
      if (remaining === 0 || this.flushTimerMs >= 850) {
        this.clearPoos();
        this.setDrainGateOpen(false);
        this.flushPhase = "refill";
        this.flushTimerMs = 0;
        this.waterTargetY = 248;
        this.splashAt(DRAIN_X, -14);
      }
    } else if (this.flushPhase === "refill") {
      this.flushTimerMs += clampedDt;
      if (this.flushTimerMs >= 360) {
        this.flushPhase = "idle";
        const cb = this.onFlushComplete;
        this.onFlushComplete = null;
        cb?.();
      }
    }

    // 3. Single-poo flush animations (owner deleting 1 poo)
    const toRemove: ManagedPoo[] = [];
    for (const m of this.poos.values()) {
      if (!m.singleFlushCallback) continue;
      if (m.state === "recalling") {
        this.stepRecallingPoo(m, clampedDt, true);
      } else if (m.state === "draining") {
        this.stepDrainingPoo(m, clampedDt);
      }
      if (m.state === "drained") {
        toRemove.push(m);
      }
    }
    for (const m of toRemove) {
      Matter.Composite.remove(this.engine.world, m.body);
      this.poos.delete(m.id);
      m.singleFlushCallback?.();
    }

    // 4. Drag spring force
    if (this.draggedId && this.dragTarget) {
      const m = this.poos.get(this.draggedId);
      if (m && m.state === "active") {
        const dx = this.dragTarget.x - m.body.position.x;
        const dy = this.dragTarget.y - m.body.position.y;
        Matter.Body.setVelocity(m.body, {
          x: dx * 0.28,
          y: dy * 0.28,
        });
      }
    }

    // 5. Water buoyancy, drag, and splash detection for active poos
    for (const m of this.poos.values()) {
      if (m.state !== "active") continue;
      const { x, y } = m.body.position;
      const inBowlX = x > BOWL_LEFT_X + 2 && x < BOWL_RIGHT_X - 2;
      const surfaceY = this.getWaterSurfaceY(x);
      const inWater = inBowlX && y + 10 > surfaceY && y < BOWL_BOTTOM_Y + 6;

      if (inWater && !m.wasInWater) {
        const impact = Math.max(3.5, Math.min(11, m.body.velocity.y * 1.45 + Math.abs(m.body.velocity.x) * 0.4));
        this.splashAt(x, impact, m.pooType);
        this.emitSplashFx(x, surfaceY - 8, m.pooType);
        // Wholesome soap, bath bomb & love drops emit extra shiny bubbles on splash!
        const bubbleCount =
          m.pooType === "soap" || m.pooType === "bathbomb" || m.pooType === "heart" ? 6 : 2;
        for (let b = 0; b < bubbleCount; b++) {
          if (this.bubbles.length < 44) {
            this.bubbles.push({
              x: x + (this.rng() - 0.5) * 24,
              y: y + 6,
              vy: -(0.7 + this.rng() * 1.2),
              r: m.pooType === "soap" ? 3 + this.rng() * 3.6 : 2 + this.rng() * 2.8,
              life: 1,
            });
          }
        }
      }
      m.wasInWater = inWater;

      if (inWater) {
        // Counteract partial gravity so poos sink slowly & pack tightly
        const upForce = -m.body.mass * this.engine.gravity.y * 0.001 * m.buoyancyRatio;
        Matter.Body.applyForce(m.body, m.body.position, { x: 0, y: upForce });

        // Fluid drag + angular damping
        Matter.Body.setVelocity(m.body, {
          x: m.body.velocity.x * 0.945,
          y: m.body.velocity.y * 0.925,
        });
        Matter.Body.setAngularVelocity(m.body, m.body.angularVelocity * 0.92);

        // Moving quickly through water stirs ripples
        const speed = Math.hypot(m.body.velocity.x, m.body.velocity.y);
        if (speed > 2.6 && Math.abs(y - surfaceY) < 28) {
          this.splashAt(x, m.body.velocity.y * 0.45);
        }
      }
    }

    // 6. Step Matter.js physics (clamped <= 16.66ms to avoid matter-js delta warning)
    Matter.Engine.update(this.engine, Math.min(16.66, clampedDt));

    // Gentle idle micro-bubble inside bowl water so the tank always feels calmly alive
    if (this.flushPhase === "idle") {
      this.idleBubbleTimerMs += clampedDt;
      if (this.idleBubbleTimerMs >= 950) {
        this.idleBubbleTimerMs = 0;
        if (this.bubbles.length < 24) {
          this.bubbles.push({
            x: BOWL_LEFT_X + 34 + this.rng() * (BOWL_RIGHT_X - BOWL_LEFT_X - 68),
            y: BOWL_BOTTOM_Y - 12 - this.rng() * 18,
            vy: -(0.45 + this.rng() * 0.55),
            r: 1.8 + this.rng() * 2.2,
            life: 1,
          });
        }
      }
    }

    // 7. Step 1D spring-wave water + droplets + bubbles + vortex wind streaks + celebration FX
    this.stepWater(clampedDt);
  }

  getSnapshots(): PhysicsPooSnapshot[] {
    const out: PhysicsPooSnapshot[] = [];
    for (const m of this.poos.values()) {
      if (m.state === "drained") continue;
      const { x, y } = m.body.position;
      out.push({
        id: m.id,
        x,
        y,
        angle: m.body.angle,
        scale: m.scale,
        isOnFloor: !isInsideBowlBounds(x, y) && y > BOWL_RIM_Y + 20,
        isRecalling: m.state === "recalling",
        isDraining: m.state === "draining",
      });
    }
    return out;
  }

  getSpilledFloorCount(): number {
    let count = 0;
    for (const m of this.poos.values()) {
      if (m.state === "active" && !isInsideBowlBounds(m.body.position.x, m.body.position.y) && m.body.position.y > BOWL_RIM_Y + 30) {
        count++;
      }
    }
    return count;
  }

  destroy(): void {
    this.clearPoos();
    Matter.World.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
  }

  private spawnBody(spec: SpawnSpec, centerDrop: boolean): void {
    // Randomize drop X, Y, angle & spin on every visit so no two visits ever settle the same!
    const spreadX = centerDrop ? 58 : 138;
    const x = DRAIN_X + (this.rng() - 0.5) * spreadX;
    const y = 26 + this.rng() * 34;

    const commonOpts: Matter.IBodyDefinition = {
      friction: 0.24,
      frictionAir: 0.011,
      restitution: 0.22,
      density: spec.pooType === "brick" || spec.pooType === "golden" ? 0.0036 : 0.0022,
      angle: (this.rng() - 0.5) * 0.9,
      collisionFilter: {
        category: CAT_POO,
        mask: CAT_WALL | CAT_DRAIN_GATE | CAT_POO,
      },
    };

    let body: Matter.Body;
    if (spec.pooType === "brick") {
      body = Matter.Bodies.rectangle(x, y, 44, 36, {
        ...commonOpts,
        chamfer: { radius: 6 },
      });
    } else {
      // 5-vertex convex swirl polygon matching the 50px sprite so poos tumble, wedge, and spill over the rim!
      const verts: Matter.Vector[] = [
        { x: -22, y: 16 },
        { x: 22, y: 16 },
        { x: 18, y: -4 },
        { x: 0, y: -21 },
        { x: -18, y: -4 },
      ];
      body = Matter.Bodies.fromVertices(x, y, [verts], commonOpts);
    }

    Matter.Body.setVelocity(body, {
      x: (this.rng() - 0.5) * 1.6,
      y: 1.5 + this.rng() * 1.4,
    });
    Matter.Body.setAngularVelocity(body, (this.rng() - 0.5) * 0.14);

    Matter.Composite.add(this.engine.world, body);
    this.poos.set(spec.id, {
      id: spec.id,
      pooType: spec.pooType,
      body,
      wasInWater: false,
      scale: 1,
      buoyancyRatio: buoyancyForPoo(spec.pooType),
      state: "active",
      recallStart: null,
      recallT: 0,
    });
  }

  private setDrainGateOpen(open: boolean): void {
    if (open && this.drainGateInWorld) {
      Matter.Composite.remove(this.engine.world, this.drainGate);
      this.drainGateInWorld = false;
    } else if (!open && !this.drainGateInWorld) {
      Matter.Composite.add(this.engine.world, this.drainGate);
      this.drainGateInWorld = true;
    }
  }

  private beginDrainVortex(): void {
    this.setDrainGateOpen(true);
    for (const m of this.poos.values()) {
      if (m.state === "drained") continue;
      m.state = "draining";
      m.body.collisionFilter.mask = CAT_POO; // Funnel cleanly down S-trap
    }
  }

  private stepRecallingPoo(m: ManagedPoo, dtMs: number, intoSingleDrain: boolean): void {
    if (!m.recallStart) return;
    m.recallT = Math.min(1, m.recallT + dtMs / 540);
    const t = m.recallT;
    // Smooth quadratic Bezier arc soaring UP over the right rim and splashing into the bowl!
    const p0 = m.recallStart;
    const p2 = { x: DRAIN_X + (this.rng() - 0.5) * 28, y: 235 };
    const ctrl = { x: (p0.x + p2.x) * 0.5 + 18, y: Math.min(p0.y, 128) - 55 };

    const inv = 1 - t;
    const nx = inv * inv * p0.x + 2 * inv * t * ctrl.x + t * t * p2.x;
    const ny = inv * inv * p0.y + 2 * inv * t * ctrl.y + t * t * p2.y;

    Matter.Body.setPosition(m.body, { x: nx, y: ny });
    Matter.Body.setVelocity(m.body, { x: 0, y: 0 });
    Matter.Body.setAngle(m.body, m.body.angle + dtMs * 0.018);

    if (this.windStreaks.length < 28 && this.rng() < 0.35) {
      this.windStreaks.push({ x: nx, y: ny, tx: DRAIN_X, ty: 240, life: 1 });
    }

    if (t >= 1) {
      this.splashAt(nx, 14);
      m.state = intoSingleDrain ? "draining" : "active";
      if (!intoSingleDrain) {
        m.body.collisionFilter.mask = CAT_WALL | CAT_DRAIN_GATE | CAT_POO;
      }
    }
  }

  private stepDrainingPoo(m: ManagedPoo, dtMs: number): void {
    const dx = DRAIN_X - m.body.position.x;
    const dy = DRAIN_Y - m.body.position.y;
    const dist = Math.max(4, Math.hypot(dx, dy));

    // Strong spiral funnel suction into S-trap drain
    const pull = 0.24 * (dtMs / 16.6);
    const swirlX = (-dy / dist) * 2.4;
    Matter.Body.setVelocity(m.body, {
      x: m.body.velocity.x * 0.8 + dx * pull + swirlX,
      y: m.body.velocity.y * 0.8 + dy * pull + 2.8,
    });
    Matter.Body.setAngle(m.body, m.body.angle + dtMs * 0.024);

    if (m.body.position.y > BOWL_BOTTOM_Y - 12) {
      m.scale = Math.max(0, m.scale - dtMs * 0.0042);
    }

    if (m.scale <= 0.06 || m.body.position.y > DRAIN_Y + 14) {
      m.state = "drained";
    }
  }

  private stepWater(dtMs: number): void {
    // Fixed-timestep sub-stepping prevents numerical blow-up on slow frames / tab resume
    const safeDt = Number.isFinite(dtMs) ? Math.max(0, Math.min(50, dtMs)) : 16.667;
    this.waterAccumMs = Math.min(50, this.waterAccumMs + safeDt);
    const FIXED_STEP = 16.6667;
    let substeps = 0;
    while (this.waterAccumMs >= FIXED_STEP && substeps < 3) {
      this.stepWaterFixed();
      this.waterAccumMs -= FIXED_STEP;
      substeps++;
    }
    if (substeps === 0) {
      // High-refresh displays (>60Hz): still keep particle life smooth at scaled dt
      this.stepParticles(safeDt / FIXED_STEP);
    }
  }

  private stepWaterFixed(): void {
    const n = this.waterCols.length;
    const tension = 0.024;
    const damping = 0.072;
    const spread = 0.07;
    const maxVy = 12;
    const minY = BOWL_RIM_Y + 6;
    const maxY = BOWL_BOTTOM_Y + 2;

    for (let i = 0; i < n; i++) {
      const c = this.waterCols[i];
      if (!Number.isFinite(c.y) || !Number.isFinite(c.vy)) {
        c.y = this.waterTargetY;
        c.vy = 0;
      }
      const ambient = Math.sin(this.timeSec * 2.1 + i * 0.34) * 0.026;
      const disp = this.waterTargetY - c.y;
      c.vy += tension * disp - damping * c.vy + ambient;
      c.vy = Math.max(-maxVy, Math.min(maxVy, c.vy));
      c.y += c.vy;
    }

    // Symmetric 2-pass neighbor coupling into scratch buffers (provably CFL-stable)
    const deltaVy = new Float32Array(n);
    const deltaY = new Float32Array(n);
    for (let pass = 0; pass < 2; pass++) {
      deltaVy.fill(0);
      deltaY.fill(0);
      for (let i = 0; i < n; i++) {
        if (i > 0) {
          const d = spread * (this.waterCols[i].y - this.waterCols[i - 1].y);
          deltaVy[i - 1] += d;
          deltaY[i - 1] += d * 0.25;
        }
        if (i < n - 1) {
          const d = spread * (this.waterCols[i].y - this.waterCols[i + 1].y);
          deltaVy[i + 1] += d;
          deltaY[i + 1] += d * 0.25;
        }
      }
      for (let i = 0; i < n; i++) {
        const c = this.waterCols[i];
        c.vy = Math.max(-maxVy, Math.min(maxVy, c.vy + deltaVy[i]));
        c.y += deltaY[i];
      }
    }

    // Hard boundary clamp + velocity damping on rim/floor contact
    for (let i = 0; i < n; i++) {
      const c = this.waterCols[i];
      if (!Number.isFinite(c.y) || !Number.isFinite(c.vy)) {
        c.y = this.waterTargetY;
        c.vy = 0;
      } else if (c.y < minY) {
        c.y = minY;
        if (c.vy < 0) c.vy *= -0.2;
      } else if (c.y > maxY) {
        c.y = maxY;
        if (c.vy > 0) c.vy *= -0.2;
      }
    }

    this.stepParticles(1);
  }

  private stepParticles(dtScale: number): void {
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.x += s.vx * dtScale;
      s.y += s.vy * dtScale;
      s.vy += 0.32 * dtScale;
      s.life -= 0.026 * dtScale;
      if (s.life <= 0 || s.y > FLOOR_Y) this.splashes.splice(i, 1);
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y += b.vy * dtScale;
      b.x += Math.sin(this.timeSec * 6 + i) * 0.35 * dtScale;
      b.life -= 0.018 * dtScale;
      if (b.life <= 0 || b.y < this.getWaterSurfaceY(b.x)) this.bubbles.splice(i, 1);
    }

    for (let i = this.windStreaks.length - 1; i >= 0; i--) {
      this.windStreaks[i].life -= 0.055 * dtScale;
      if (this.windStreaks[i].life <= 0) this.windStreaks.splice(i, 1);
    }

    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const f = this.fxParticles[i];
      const sway = f.kind === "petal" || f.kind === "bubble" ? Math.sin(this.timeSec * 5 + i) * 0.35 : 0;
      f.x += (f.vx + sway) * dtScale;
      f.y += f.vy * dtScale;
      f.vy += (f.kind === "bubble" ? -0.02 : f.kind === "petal" ? 0.035 : 0.09) * dtScale;
      f.rot += f.vrot * dtScale;
      f.life -= (f.kind === "petal" || f.kind === "bubble" ? 0.014 : 0.022) * dtScale;
      if (f.life <= 0 || f.y > FLOOR_Y) this.fxParticles.splice(i, 1);
    }
  }
}
