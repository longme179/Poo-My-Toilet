import { describe, expect, it } from "vitest";
import { POO_TYPES } from "@shared/catalog";
import {
  BOWL_BOTTOM_Y,
  BOWL_LEFT_X,
  BOWL_RIGHT_X,
  BOWL_RIM_Y,
  FLOOR_Y,
  ToiletPhysicsEngine,
} from "../src/lib/toiletPhysics";

function seededRng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("ToiletPhysicsEngine (2D side-view cutaway + water ripples)", () => {
  it("starts empty, rains poos under gravity, and excites water ripples on splash", () => {
    let splashCalls = 0;
    const splashedTypes: Array<string | undefined> = [];
    const engine = new ToiletPhysicsEngine({
      rng: seededRng(1337),
      onSplash: (_strength, pooType) => {
        splashCalls++;
        splashedTypes.push(pooType);
      },
    });

    engine.queueFreshDrop(
      [
        { id: "p1", pooType: "classic" },
        { id: "p2", pooType: "brick" },
      ],
      100,
    );

    // Initially empty right after opening link
    expect(engine.getSnapshots().length).toBe(0);

    // Step 120 frames (~2 seconds)
    let maxWaveDelta = 0;
    for (let i = 0; i < 120; i++) {
      engine.step(16.67);
      for (const col of engine.waterCols) {
        maxWaveDelta = Math.max(maxWaveDelta, Math.abs(col.y - engine.waterTargetY));
      }
    }

    const snaps = engine.getSnapshots();
    expect(snaps.length).toBe(2);
    expect(splashCalls).toBeGreaterThanOrEqual(1);
    expect(splashedTypes.some((t) => t === "classic" || t === "brick")).toBe(true);
    expect(maxWaveDelta).toBeGreaterThan(2);

    // Both poos settled cleanly inside the bowl above floor with finite coords
    for (const s of snaps) {
      expect(Number.isFinite(s.x)).toBe(true);
      expect(Number.isFinite(s.y)).toBe(true);
      expect(s.y).toBeGreaterThan(220);
      expect(s.y).toBeLessThanOrEqual(FLOOR_Y);
    }

    engine.destroy();
  });

  it("produces different settled layouts across visits with distinct randomness", () => {
    const runWithSeed = (seed: number) => {
      const engine = new ToiletPhysicsEngine({ rng: seededRng(seed) });
      engine.queueFreshDrop(
        [
          { id: "a", pooType: "classic" },
          { id: "b", pooType: "spicy" },
          { id: "c", pooType: "unicorn" },
        ],
        50,
      );
      for (let i = 0; i < 140; i++) engine.step(16.67);
      const snaps = engine.getSnapshots();
      engine.destroy();
      return snaps;
    };

    const visit1 = runWithSeed(101);
    const visit2 = runWithSeed(909);
    const totalDiff = visit1.reduce(
      (acc, s, idx) => acc + Math.abs(s.x - visit2[idx].x) + Math.abs(s.angle - visit2[idx].angle),
      0,
    );
    expect(totalDiff).toBeGreaterThan(8);
  });

  it("allows heavy stacking to overflow over the rim onto the bathroom floor, then recalls & drains all poos on flush", () => {
    const engine = new ToiletPhysicsEngine({ rng: seededRng(2026) });
    const many = Array.from({ length: 28 }, (_, idx) => ({
      id: `poo-${idx}`,
      pooType: POO_TYPES[idx % POO_TYPES.length],
    }));

    engine.queueFreshDrop(many, 20);
    // Step ~7 seconds so all 28 poos fall, stack, and overflow onto the floor
    for (let i = 0; i < 420; i++) engine.step(16.67);

    const beforeFlush = engine.getSnapshots();
    expect(beforeFlush.length).toBe(28);
    const spilled = beforeFlush.filter((s) => s.x > BOWL_RIGHT_X - 4 || s.x < BOWL_LEFT_X + 4);
    expect(spilled.length).toBeGreaterThanOrEqual(1);
    // Spilled poos rest safely on or above the bathroom floor
    for (const s of beforeFlush) {
      expect(s.y).toBeLessThanOrEqual(FLOOR_Y + 6);
    }

    // Trigger Flush -> enters floor_recall -> drain_vortex -> refill -> callback
    let completed = false;
    const started = engine.triggerFlush(() => {
      completed = true;
    });
    expect(started).toBe(true);
    expect(engine.flushPhase).toBe("floor_recall");

    // Step through recall + drain + refill (~2.4 seconds)
    for (let i = 0; i < 150; i++) engine.step(16.67);

    expect(completed).toBe(true);
    expect(engine.flushPhase).toBe("idle");
    expect(engine.getSnapshots().length).toBe(0);

    engine.destroy();
  });

  it("keeps water simulation smooth and finite under extreme splashes, huge dt spikes, and wholesome drops", () => {
    const engine = new ToiletPhysicsEngine({ rng: seededRng(777) });
    engine.queueFreshDrop(
      [
        { id: "w-rose", pooType: "rose" },
        { id: "w-soap", pooType: "soap" },
        { id: "w-ducky", pooType: "ducky" },
        { id: "w-heart", pooType: "heart" },
        { id: "p-brick", pooType: "brick" },
        { id: "p-galaxy", pooType: "galaxy" },
        { id: "p-boba", pooType: "boba" },
      ],
      30,
    );

    let sawBubbles = false;
    let sawFxParticles = false;
    // Hammer with giant tab-resume dt spikes and extreme splashes
    for (let i = 0; i < 240; i++) {
      if (i % 6 === 0) {
        engine.splashAt(BOWL_LEFT_X + 20 + ((i * 19) % 150), i % 12 === 0 ? 35 : -35);
      }
      const dt = i === 40 ? 5000 : i === 120 ? 12000 : 16.67;
      engine.step(dt);
      if (engine.bubbles.length > 0) sawBubbles = true;
      if (engine.fxParticles.length > 0) sawFxParticles = true;
      expect(engine.fxParticles.length).toBeLessThanOrEqual(48);

      for (let c = 0; c < engine.waterCols.length; c++) {
        const col = engine.waterCols[c];
        expect(Number.isFinite(col.y)).toBe(true);
        expect(Number.isFinite(col.vy)).toBe(true);
        expect(col.y).toBeGreaterThanOrEqual(BOWL_RIM_Y + 4);
        expect(col.y).toBeLessThanOrEqual(BOWL_BOTTOM_Y + 2);
        if (c > 0) {
          // Never splits into a vertical water wall!
          expect(Math.abs(col.y - engine.waterCols[c - 1].y)).toBeLessThan(28);
        }
      }
    }

    expect(sawBubbles).toBe(true);
    expect(sawFxParticles).toBe(true);
    expect(engine.getSnapshots().length).toBe(7);

    // Let water settle and verify calm convergence near waterTargetY
    for (let i = 0; i < 180; i++) engine.step(16.67);
    for (const col of engine.waterCols) {
      expect(Math.abs(col.y - engine.waterTargetY)).toBeLessThan(3);
    }

    engine.destroy();
  });
});
