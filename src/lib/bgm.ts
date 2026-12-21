import { getLiveAudioGraph, registerFlushDuckHandler, type AudioGraph } from "./sound";

/**
 * Faint, deadpan-funny "Luxury Japanese Washlet Elevator Bossa-Nova" procedural BGM.
 * Uses warm acoustic/FM synthesis (muted nylon pizzicato bass, soft Rhodes electric piano,
 * brushed pink-noise shaker, woody rim-clave, sparse wooden marimba & breathy lounge whistle)
 * — ZERO square waves, ZERO generic 8-bit chiptunes.
 */

export const BGM_BPM = 104;
export const BGM_EIGHTH_SEC = 60 / BGM_BPM / 2; // ~0.2885s
export const BGM_TARGET_GAIN = 0.145;

export interface JazzBar {
  name: string;
  bassRoot: number;
  bassFifth: number;
  bassLead: number;
  chords: number[];
}

// 8-bar lounge jazz turnaround: Cmaj9 -> A7(b13) -> Dm9 -> G13 -> Em7 -> A9 -> Dm9 -> G9sus4
export const LOUNGE_PROGRESSION: readonly JazzBar[] = [
  { name: "Cmaj9", bassRoot: 65.41, bassFifth: 98.0, bassLead: 61.74, chords: [164.81, 196.0, 246.94, 293.66] },
  { name: "A7b13", bassRoot: 55.0, bassFifth: 82.41, bassLead: 69.3, chords: [196.0, 277.18, 311.13, 349.23] },
  { name: "Dm9", bassRoot: 73.42, bassFifth: 110.0, bassLead: 69.3, chords: [174.61, 220.0, 261.63, 329.63] },
  { name: "G13", bassRoot: 49.0, bassFifth: 73.42, bassLead: 73.42, chords: [174.61, 246.94, 293.66, 329.63] },
  { name: "Em7", bassRoot: 82.41, bassFifth: 123.47, bassLead: 77.78, chords: [196.0, 246.94, 293.66, 392.0] },
  { name: "A9", bassRoot: 55.0, bassFifth: 82.41, bassLead: 69.3, chords: [196.0, 246.94, 277.18, 329.63] },
  { name: "Dm9", bassRoot: 73.42, bassFifth: 110.0, bassLead: 65.41, chords: [174.61, 220.0, 261.63, 329.63] },
  { name: "G9sus4", bassRoot: 49.0, bassFifth: 73.42, bassLead: 61.74, chords: [174.61, 220.0, 261.63, 293.66] },
];

// Sparse cheeky melodies across 64 eighth-note steps (8 bars): null = rest, number = Hz
// Variation 0: Playful wooden marimba motif (witty elevator charm)
const MARIMBA_LEAD: ReadonlyArray<number | null> = [
  // Bar 0 (Cmaj9)
  null, 523.25, null, 659.25, null, 587.33, 493.88, null,
  // Bar 1 (A7b13)
  null, null, 554.37, null, 440.0, null, null, null,
  // Bar 2 (Dm9)
  null, 523.25, null, 659.25, 587.33, null, 523.25, null,
  // Bar 3 (G13)
  493.88, null, null, 440.0, 392.0, null, null, null,
  // Bar 4 (Em7)
  null, 587.33, null, 783.99, null, 659.25, 587.33, null,
  // Bar 5 (A9)
  554.37, null, 493.88, null, 440.0, null, null, null,
  // Bar 6 (Dm9)
  null, 440.0, 523.25, null, 659.25, null, 587.33, null,
  // Bar 7 (G9sus4)
  523.25, null, 493.88, null, null, null, 440.0, null,
];

// Variation 1: Breathy cheeky lounge whistle phrase (plenty of breathing room)
const WHISTLE_LEAD: ReadonlyArray<number | null> = [
  // Bar 0-1
  null, null, 659.25, null, 783.99, null, null, null,
  null, 659.25, 554.37, null, null, null, null, null,
  // Bar 2-3
  null, null, 587.33, null, 659.25, null, 523.25, null,
  null, 493.88, null, null, null, null, null, null,
  // Bar 4-5
  null, null, 783.99, null, 880.0, null, 783.99, null,
  null, 659.25, null, 554.37, null, null, null, null,
  // Bar 6-7
  null, 587.33, null, 659.25, null, 523.25, null, null,
  null, null, 587.33, null, null, null, null, null,
];

// Variation 2: Cozy chill instrumental break with just 3 tiny marimba winks
const CHILL_FILLS: ReadonlyArray<number | null> = Array.from({ length: 64 }, (_, i) => {
  if (i === 28) return 587.33;
  if (i === 30) return 659.25;
  if (i === 58) return 523.25;
  if (i === 60) return 587.33;
  if (i === 62) return 493.88;
  return null;
});

function playPizzicatoBass(graph: AudioGraph, freq: number, time: number, dur: number, vel: number): void {
  const { ctx, bgmBus } = graph;
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq * 1.015, time);
  osc.frequency.exponentialRampToValueAtTime(freq, time + 0.025);

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(freq, time);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(980, time);
  lp.frequency.exponentialRampToValueAtTime(195, time + 0.11);
  lp.Q.value = 1.1;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0005, time);
  gain.gain.linearRampToValueAtTime(0.36 * vel, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

  osc.connect(lp);
  sub.connect(lp);
  lp.connect(gain).connect(bgmBus);
  osc.start(time);
  sub.start(time);
  osc.stop(time + dur + 0.02);
  sub.stop(time + dur + 0.02);
}

/** Soft 2-op FM Rhodes electric piano chord voicing — warm bell attack melting into velvet sine */
function playRhodesChord(graph: AudioGraph, freqs: number[], time: number, dur: number, vel: number): void {
  const { ctx, bgmBus, reverbSend } = graph;
  const chordGain = ctx.createGain();
  chordGain.gain.setValueAtTime(0.0005, time);
  chordGain.gain.linearRampToValueAtTime((0.15 / Math.sqrt(freqs.length)) * vel, time + 0.018);
  chordGain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
  chordGain.connect(bgmBus);
  chordGain.connect(reverbSend);

  freqs.forEach((f, idx) => {
    const t = time + idx * 0.011; // Gentle pianistic strum roll!
    const carrier = ctx.createOscillator();
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(f, t);

    const mod = ctx.createOscillator();
    mod.type = "sine";
    mod.frequency.setValueAtTime(f * 2, t);
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(f * 0.55, t);
    modGain.gain.exponentialRampToValueAtTime(0.5, t + 0.13);

    mod.connect(modGain).connect(carrier.frequency);
    carrier.connect(chordGain);
    carrier.start(t);
    mod.start(t);
    carrier.stop(time + dur + 0.04);
    mod.stop(time + dur + 0.04);
  });
}

/** Warm wooden marimba hit (pure fundamental + quick 4th-harmonic rosewood bar transient) */
function playMarimbaNote(graph: AudioGraph, freq: number, time: number, vel: number): void {
  const { ctx, bgmBus, reverbSend } = graph;
  const fund = ctx.createOscillator();
  fund.type = "sine";
  fund.frequency.setValueAtTime(freq, time);
  const fg = ctx.createGain();
  fg.gain.setValueAtTime(0.0005, time);
  fg.gain.linearRampToValueAtTime(0.16 * vel, time + 0.005);
  fg.gain.exponentialRampToValueAtTime(0.0006, time + 0.34);

  const bar = ctx.createOscillator();
  bar.type = "sine";
  bar.frequency.setValueAtTime(freq * 4, time);
  const bg = ctx.createGain();
  bg.gain.setValueAtTime(0.0005, time);
  bg.gain.linearRampToValueAtTime(0.045 * vel, time + 0.002);
  bg.gain.exponentialRampToValueAtTime(0.0005, time + 0.042);

  fund.connect(fg);
  bar.connect(bg);
  fg.connect(bgmBus);
  fg.connect(reverbSend);
  bg.connect(bgmBus);
  fund.start(time);
  bar.start(time);
  fund.stop(time + 0.36);
  bar.stop(time + 0.05);
}

/** Cheeky breathy jazz lounge whistle with soft vibrato & subtle air breath */
function playWhistleNote(graph: AudioGraph, freq: number, time: number, dur: number, vel: number): void {
  const { ctx, bgmBus, reverbSend, pinkBuffer } = graph;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq * 0.96, time);
  osc.frequency.exponentialRampToValueAtTime(freq, time + 0.042);

  const vib = ctx.createOscillator();
  vib.type = "sine";
  vib.frequency.value = 5.3;
  const vibDepth = ctx.createGain();
  vibDepth.gain.setValueAtTime(0, time);
  vibDepth.gain.linearRampToValueAtTime(freq * 0.011, time + 0.14);
  vib.connect(vibDepth).connect(osc.frequency);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0005, time);
  gain.gain.linearRampToValueAtTime(0.085 * vel, time + 0.045);
  gain.gain.setValueAtTime(0.075 * vel, time + Math.max(0.06, dur - 0.08));
  gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);

  // Tiny whisper of airy breath noise around whistle frequency
  const breath = ctx.createBufferSource();
  breath.buffer = pinkBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq * 2.1;
  bp.Q.value = 5.5;
  const bg = ctx.createGain();
  bg.gain.setValueAtTime(0.0005, time);
  bg.gain.linearRampToValueAtTime(0.02 * vel, time + 0.03);
  bg.gain.exponentialRampToValueAtTime(0.0005, time + dur * 0.85);

  osc.connect(gain);
  gain.connect(bgmBus);
  gain.connect(reverbSend);
  breath.connect(bp).connect(bg).connect(bgmBus);

  osc.start(time);
  vib.start(time);
  breath.start(time, (freq % 10) * 0.1, dur);
  osc.stop(time + dur + 0.02);
  vib.stop(time + dur + 0.02);
}

/** Soft jazz brush shaker & muted wooden rim-clave */
function playBrushShaker(graph: AudioGraph, time: number, accent: number): void {
  const { ctx, bgmBus, pinkBuffer } = graph;
  const src = ctx.createBufferSource();
  src.buffer = pinkBuffer;
  const hp = ctx.createBiquadFilter();
  hp.type = "bandpass";
  hp.frequency.value = 5200;
  hp.Q.value = 1.4;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0004, time);
  g.gain.linearRampToValueAtTime(0.042 * accent, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0004, time + 0.052);
  src.connect(hp).connect(g).connect(bgmBus);
  src.start(time, (time * 1.7) % 1.2, 0.06);
}

function playWoodClave(graph: AudioGraph, time: number, accent: number): void {
  const { ctx, bgmBus, reverbSend } = graph;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1320, time);
  osc.frequency.exponentialRampToValueAtTime(1180, time + 0.018);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0004, time);
  g.gain.linearRampToValueAtTime(0.045 * accent, time + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0004, time + 0.022);
  osc.connect(g);
  g.connect(bgmBus);
  g.connect(reverbSend);
  osc.start(time);
  osc.stop(time + 0.026);
}

const SHAKER_ACCENTS = [0.95, 0.42, 0.72, 0.38, 0.88, 0.46, 0.76, 0.36];

/** Schedules one 8th-note step of the bossa-nova groove at exact sample time */
export function scheduleBgmStep(graph: AudioGraph, globalStep: number, rawTime: number): void {
  const stepInPhrase = globalStep % 64;
  const barIdx = Math.floor(stepInPhrase / 8);
  const stepInBar = stepInPhrase % 8;
  const variation = Math.floor(globalStep / 64) % 3;
  const bar = LOUNGE_PROGRESSION[barIdx];
  const isEvenBar = barIdx % 2 === 0;

  // Subtle pocket micro-timing (+6ms on offbeats for human bossa feel, never stiff quantization)
  const humanOffset = stepInBar % 2 === 1 ? 0.006 : 0;
  const time = rawTime + humanOffset;

  // 1. Brushed shaker on every eighth
  playBrushShaker(graph, time, SHAKER_ACCENTS[stepInBar]);

  // 2. Classic 3-2 bossa clave woodblock tap
  const isClaveHit = isEvenBar
    ? stepInBar === 0 || stepInBar === 3 || stepInBar === 6
    : stepInBar === 2 || stepInBar === 4;
  if (isClaveHit) {
    playWoodClave(graph, time, stepInBar === 0 ? 1.0 : 0.78);
  }

  // 3. Bossa tumbao pizzicato bassline
  if (stepInBar === 0) {
    playPizzicatoBass(graph, bar.bassRoot, time, BGM_EIGHTH_SEC * 2.5, 1.0);
  } else if (stepInBar === 3) {
    playPizzicatoBass(graph, bar.bassFifth, time, BGM_EIGHTH_SEC * 0.8, 0.58);
  } else if (stepInBar === 4) {
    playPizzicatoBass(graph, bar.bassFifth, time, BGM_EIGHTH_SEC * 2.1, 0.85);
  } else if (stepInBar === 7) {
    playPizzicatoBass(graph, bar.bassLead, time, BGM_EIGHTH_SEC * 0.75, 0.62);
  }

  // 4. Warm Rhodes FM jazz chords synced to bossa clave
  const isChordHit = isEvenBar
    ? stepInBar === 0 || stepInBar === 3 || stepInBar === 6
    : stepInBar === 2 || stepInBar === 5;
  if (isChordHit) {
    const chordDur = stepInBar === 0 || stepInBar === 2 ? BGM_EIGHTH_SEC * 2.3 : BGM_EIGHTH_SEC * 1.5;
    playRhodesChord(graph, bar.chords, time, chordDur, stepInBar === 0 ? 1.0 : 0.8);
  }

  // 5. Sparse playful melody cycling across 3 variations
  if (variation === 0) {
    const note = MARIMBA_LEAD[stepInPhrase];
    if (note) playMarimbaNote(graph, note, time, 0.92);
  } else if (variation === 1) {
    const note = WHISTLE_LEAD[stepInPhrase];
    if (note) playWhistleNote(graph, note, time, BGM_EIGHTH_SEC * 1.75, 0.95);
  } else {
    const note = CHILL_FILLS[stepInPhrase];
    if (note) playMarimbaNote(graph, note, time, 0.78);
  }
}

/** Schedules continuous BGM onto any AudioGraph (e.g. OfflineAudioContext for demo video soundtrack) */
export function scheduleBgmRange(graph: AudioGraph, startSec: number, durationSec: number): void {
  const totalSteps = Math.ceil(durationSec / BGM_EIGHTH_SEC);
  for (let s = 0; s < totalSteps; s++) {
    const t = startSec + s * BGM_EIGHTH_SEC;
    if (t >= startSec + durationSec - 0.15) break;
    scheduleBgmStep(graph, s, t);
  }
}

// --- Live BGM Controller State ---
let schedulerTimer: ReturnType<typeof setInterval> | null = null;
let nextNoteTime = 0;
let currentStep = 0;
let isPlaying = false;
let desiredEnabled = true;

function startScheduler(graph: AudioGraph, fadeSec = 1.1): void {
  if (isPlaying) return;
  const ctx = graph.ctx;
  isPlaying = true;
  nextNoteTime = ctx.currentTime + 0.08;

  const gain = graph.bgmBus.gain;
  gain.cancelScheduledValues(ctx.currentTime);
  gain.setValueAtTime(Math.max(0.0001, gain.value), ctx.currentTime);
  gain.linearRampToValueAtTime(BGM_TARGET_GAIN, ctx.currentTime + fadeSec);

  const tick = () => {
    if (!isPlaying) return;
    const lookaheadUntil = ctx.currentTime + 0.22;
    while (nextNoteTime < lookaheadUntil) {
      scheduleBgmStep(graph, currentStep, nextNoteTime);
      nextNoteTime += BGM_EIGHTH_SEC;
      currentStep++;
    }
  };
  tick();
  schedulerTimer = setInterval(tick, 80);
}

function stopScheduler(graph: AudioGraph | null, fadeSec = 0.24): void {
  isPlaying = false;
  if (schedulerTimer !== null) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
  if (graph) {
    const now = graph.ctx.currentTime;
    graph.bgmBus.gain.cancelScheduledValues(now);
    graph.bgmBus.gain.setValueAtTime(Math.max(0.0001, graph.bgmBus.gain.value), now);
    graph.bgmBus.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
  }
}

export function duckBgm(durationSec = 1.6): void {
  if (!isPlaying) return;
  const graph = getLiveAudioGraph(false);
  if (!graph) return;
  const now = graph.ctx.currentTime;
  const g = graph.bgmBus.gain;
  g.cancelScheduledValues(now);
  g.setValueAtTime(Math.max(0.0001, g.value), now);
  g.linearRampToValueAtTime(BGM_TARGET_GAIN * 0.42, now + 0.12);
  g.linearRampToValueAtTime(BGM_TARGET_GAIN, now + durationSec);
}

registerFlushDuckHandler(duckBgm);

/** Syncs live BGM state with the user's audio toggle */
export function syncBgmState(enabled: boolean): void {
  desiredEnabled = enabled;
  if (typeof window === "undefined") return;
  if (!enabled) {
    stopScheduler(getLiveAudioGraph(false), 0.22);
    return;
  }
  const graph = getLiveAudioGraph(true);
  if (!graph) return;
  const liveCtx = graph.ctx as AudioContext;
  if (liveCtx.state === "running") {
    startScheduler(graph, 0.85);
  } else {
    void liveCtx
      .resume()
      .then(() => {
        if (desiredEnabled && !document.hidden) {
          startScheduler(graph, 1.1);
        }
      })
      .catch(() => {
        // Autoplay policy will unlock on first pointerdown/keydown via installAutoplayUnlock
      });
  }
}

export function isBgmPlaying(): boolean {
  return isPlaying;
}

/**
 * Unlocks AudioContext seamlessly on the user's very first interaction (satisfying Chrome/Safari
 * autoplay policy without popups) and pauses BGM automatically when the browser tab is hidden.
 */
export function installAutoplayUnlock(getEnabled: () => boolean): () => void {
  if (typeof window === "undefined") return () => {};

  const tryUnlock = () => {
    if (!getEnabled() || document.hidden) return;
    const graph = getLiveAudioGraph(true);
    if (!graph) return;
    const liveCtx = graph.ctx as AudioContext;
    if (liveCtx.state === "running") {
      startScheduler(graph, 1.1);
      cleanupGestureListeners();
    } else {
      void liveCtx
        .resume()
        .then(() => {
          if (getEnabled() && !document.hidden) {
            startScheduler(graph, 1.1);
            cleanupGestureListeners();
          }
        })
        .catch(() => {});
    }
  };

  const cleanupGestureListeners = () => {
    window.removeEventListener("pointerdown", tryUnlock, true);
    window.removeEventListener("keydown", tryUnlock, true);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopScheduler(getLiveAudioGraph(false), 0.18);
    } else if (getEnabled()) {
      syncBgmState(true);
    }
  };

  window.addEventListener("pointerdown", tryUnlock, { capture: true, passive: true });
  window.addEventListener("keydown", tryUnlock, { capture: true, passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);

  // Attempt immediately in case browser already permits audio (e.g. navigated within same tab)
  tryUnlock();

  return () => {
    cleanupGestureListeners();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    stopScheduler(getLiveAudioGraph(false), 0.15);
  };
}
