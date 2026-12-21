import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BGM_EIGHTH_SEC,
  LOUNGE_PROGRESSION,
  duckBgm,
  isBgmPlaying,
  scheduleBgmRange,
  syncBgmState,
} from "../src/lib/bgm";
import {
  createAudioGraph,
  loadSfxEnabled,
  playFlush,
  playPaperUnroll,
  playPlop,
  playWaterTap,
  saveSfxEnabled,
  scheduleFlush,
  schedulePaperUnroll,
  schedulePlop,
  scheduleWaterTap,
} from "../src/lib/sound";

function makeMockAudioContext() {
  const createdOscTypes: string[] = [];
  const makeParam = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  });
  const makeNode = () => ({
    connect: vi.fn(function (this: unknown, target: unknown) {
      return target;
    }),
    disconnect: vi.fn(),
  });

  const ctx = {
    sampleRate: 44100,
    currentTime: 0,
    destination: makeNode(),
    createDynamicsCompressor: () => ({
      ...makeNode(),
      threshold: makeParam(),
      knee: makeParam(),
      ratio: makeParam(),
      attack: makeParam(),
      release: makeParam(),
    }),
    createGain: () => ({ ...makeNode(), gain: makeParam() }),
    createBiquadFilter: () => ({
      ...makeNode(),
      type: "lowpass",
      frequency: makeParam(),
      Q: makeParam(),
    }),
    createConvolver: () => ({ ...makeNode(), buffer: null as unknown }),
    createBuffer: (channels: number, length: number) => {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        getChannelData: (c: number) => data[c],
      };
    },
    createBufferSource: () => ({
      ...makeNode(),
      buffer: null as unknown,
      loop: false,
      start: vi.fn(),
      stop: vi.fn(),
    }),
    createOscillator: () => {
      const osc = {
        ...makeNode(),
        _type: "sine",
        get type() {
          return this._type;
        },
        set type(v: string) {
          this._type = v;
          createdOscTypes.push(v);
        },
        frequency: makeParam(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      return osc;
    },
  };

  return { ctx: ctx as unknown as BaseAudioContext, createdOscTypes };
}

describe("Organic bathroom-lounge audio & Foley engine", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    syncBgmState(false);
  });

  it("defaults audio to ON when storage is empty and persists explicit mute", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });

    expect(loadSfxEnabled()).toBe(true);
    saveSfxEnabled(false);
    expect(loadSfxEnabled()).toBe(false);
    saveSfxEnabled(true);
    expect(loadSfxEnabled()).toBe(true);
  });

  it("safely no-ops in headless/SSR environments without AudioContext", () => {
    expect(() => {
      playPlop(true, "soap");
      playWaterTap(true);
      playFlush(true);
      playPaperUnroll(true);
      syncBgmState(true);
      duckBgm(1.0);
      syncBgmState(false);
    }).not.toThrow();
    expect(isBgmPlaying()).toBe(false);
  });

  it("synthesizes Foley SFX and Elevator Bossa-Nova BGM without harsh square/sawtooth chiptune waves", () => {
    const { ctx, createdOscTypes } = makeMockAudioContext();
    const graph = createAudioGraph(ctx, 0.14);

    // Pink & brown noise buffers should be non-silent finite samples
    const pinkData = graph.pinkBuffer.getChannelData(0);
    const brownData = graph.brownBuffer.getChannelData(0);
    expect(pinkData.some((v) => Math.abs(v) > 0.05)).toBe(true);
    expect(brownData.some((v) => Math.abs(v) > 0.05)).toBe(true);

    // Run full 8-bar lounge progression + all organic Foley types
    expect(LOUNGE_PROGRESSION.length).toBe(8);
    scheduleBgmRange(graph, 0, BGM_EIGHTH_SEC * 64);
    schedulePlop(graph, 1.0, "classic", 0.5);
    schedulePlop(graph, 2.0, "brick", 0.5);
    schedulePlop(graph, 3.0, "ducky", 0.5);
    schedulePlop(graph, 4.0, "soap", 0.5);
    scheduleWaterTap(graph, 5.0, 0.5);
    schedulePaperUnroll(graph, 6.0);
    scheduleFlush(graph, 7.0);

    // Strictly zero square or sawtooth 8-bit oscillators!
    expect(createdOscTypes.length).toBeGreaterThan(20);
    expect(createdOscTypes.every((t) => t === "sine" || t === "triangle")).toBe(true);
  });
});
