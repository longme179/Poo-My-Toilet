import { isWholesomeDrop, type PooType } from "@shared/catalog";

const AUDIO_KEY = "pmt_sfx_enabled";

export interface AudioGraph {
  ctx: BaseAudioContext;
  sfxBus: GainNode;
  bgmBus: GainNode;
  reverbSend: GainNode;
  pinkBuffer: AudioBuffer;
  brownBuffer: AudioBuffer;
}

let liveGraph: AudioGraph | null = null;
let flushDuckHandler: ((durationSec: number) => void) | null = null;

export function registerFlushDuckHandler(fn: (durationSec: number) => void): void {
  flushDuckHandler = fn;
}

function makePrng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paul Kellet pink noise (1/f) — organic water spray, paper rustle & brush texture */
function createPinkNoiseBuffer(ctx: BaseAudioContext, seconds = 2.0): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  const rng = makePrng(0x50494e4b);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = rng() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
  return buffer;
}

/** Leaky-integrator brown noise (1/f^2) — warm ceramic basin rumble & water thump */
function createBrownNoiseBuffer(ctx: BaseAudioContext, seconds = 2.0): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  const rng = makePrng(0x42524f57);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = rng() * 2 - 1;
    last = (last + 0.032 * white) / 1.032;
    out[i] = Math.max(-0.95, Math.min(0.95, last * 3.4));
  }
  return buffer;
}

/** Stereo tiled-bathroom convolution impulse response (bright early tile reflections + warm diffuse tail) */
function createBathroomReverbIR(ctx: BaseAudioContext): AudioBuffer {
  const seconds = 0.42;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
  const earlyTaps: Array<[number, number, number]> = [
    [0.011, 0.55, 0.25],
    [0.019, 0.22, 0.52],
    [0.029, 0.44, 0.32],
    [0.041, 0.28, 0.40],
    [0.056, 0.30, 0.26],
  ];

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    const rng = makePrng(ch === 0 ? 0x74696c65 : 0x62617468);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const white = rng() * 2 - 1;
      lp = lp * 0.56 + white * 0.44; // Warm tile damping (avoids harsh metallic ringing)
      data[i] = lp * Math.exp(-t * 8.2) * 0.42;
    }
    for (const [sec, lGain, rGain] of earlyTaps) {
      const idx = Math.floor(sec * ctx.sampleRate);
      if (idx < len) data[idx] += ch === 0 ? lGain : rGain;
    }
  }
  return buffer;
}

/** Builds the shared acoustic bus on either a live AudioContext or an OfflineAudioContext */
export function createAudioGraph(ctx: BaseAudioContext, initialBgmGain = 0.0001): AudioGraph {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 12;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.006;
  compressor.release.value = 0.18;
  compressor.connect(ctx.destination);

  const sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.78;
  sfxBus.connect(compressor);

  const bgmWarmth = ctx.createBiquadFilter();
  bgmWarmth.type = "lowpass";
  bgmWarmth.frequency.value = 4400;
  bgmWarmth.Q.value = 0.55;
  bgmWarmth.connect(compressor);

  const bgmBus = ctx.createGain();
  bgmBus.gain.value = initialBgmGain;
  bgmBus.connect(bgmWarmth);

  const reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.24;
  const convolver = ctx.createConvolver();
  convolver.buffer = createBathroomReverbIR(ctx);
  const reverbHp = ctx.createBiquadFilter();
  reverbHp.type = "highpass";
  reverbHp.frequency.value = 160;
  reverbSend.connect(convolver);
  convolver.connect(reverbHp);
  reverbHp.connect(compressor);

  return {
    ctx,
    sfxBus,
    bgmBus,
    reverbSend,
    pinkBuffer: createPinkNoiseBuffer(ctx),
    brownBuffer: createBrownNoiseBuffer(ctx),
  };
}

export function getLiveAudioGraph(autoResume = true): AudioGraph | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!liveGraph) {
    liveGraph = createAudioGraph(new Ctor(), 0.0001);
  }
  const liveCtx = liveGraph.ctx as AudioContext;
  if (autoResume && liveCtx.state === "suspended") {
    void liveCtx.resume().catch(() => {});
  }
  return liveGraph;
}

/** Audio is ON by default; returns false only when the user explicitly muted it */
export function loadSfxEnabled(): boolean {
  try {
    return localStorage.getItem(AUDIO_KEY) !== "0";
  } catch {
    return true;
  }
}

export function saveSfxEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AUDIO_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

/** Real acoustic Minnaert bubble-cavitation water plop + splash spray + item personality */
export function schedulePlop(
  graph: AudioGraph,
  now: number,
  pooType?: PooType,
  jitter = Math.random(),
): void {
  const { ctx, sfxBus, reverbSend, pinkBuffer, brownBuffer } = graph;
  const isHeavy = pooType === "brick" || pooType === "golden" || pooType === "king";
  const isWholesome = pooType ? isWholesomeDrop(pooType) : false;

  const baseFreq = (isHeavy ? 126 : isWholesome ? 212 : 164) * (0.88 + jitter * 0.24);
  const thudLevel = isHeavy ? 0.36 : isWholesome ? 0.14 : 0.24;
  const sprayLevel = isHeavy ? 0.22 : isWholesome ? 0.15 : 0.18;

  // 1. Water displacement low thump (brown noise through low-pass)
  const thudSrc = ctx.createBufferSource();
  thudSrc.buffer = brownBuffer;
  const thudFilter = ctx.createBiquadFilter();
  thudFilter.type = "lowpass";
  thudFilter.frequency.setValueAtTime(isHeavy ? 145 : 210, now);
  const thudGain = ctx.createGain();
  thudGain.gain.setValueAtTime(0.001, now);
  thudGain.gain.linearRampToValueAtTime(thudLevel, now + 0.008);
  thudGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);
  thudSrc.connect(thudFilter).connect(thudGain);
  thudGain.connect(sfxBus);
  thudSrc.start(now, jitter * 0.8, 0.07);

  // 2. Minnaert cavitation bubble bloop (smooth upward-chirping pure sine into tile reverb)
  const bloop = ctx.createOscillator();
  bloop.type = "sine";
  bloop.frequency.setValueAtTime(baseFreq, now + 0.012);
  bloop.frequency.exponentialRampToValueAtTime(baseFreq * 2.55, now + 0.095);
  bloop.frequency.exponentialRampToValueAtTime(baseFreq * 2.1, now + 0.145);

  const bloopGain = ctx.createGain();
  bloopGain.gain.setValueAtTime(0.0008, now + 0.01);
  bloopGain.gain.linearRampToValueAtTime(isHeavy ? 0.32 : 0.26, now + 0.022);
  bloopGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.155);
  bloop.connect(bloopGain);
  bloopGain.connect(sfxBus);
  bloopGain.connect(reverbSend);
  bloop.start(now + 0.01);
  bloop.stop(now + 0.165);

  // 3. Pink-noise water spray + two tiny falling micro-droplet blips
  const spraySrc = ctx.createBufferSource();
  spraySrc.buffer = pinkBuffer;
  const sprayFilter = ctx.createBiquadFilter();
  sprayFilter.type = "bandpass";
  sprayFilter.frequency.setValueAtTime(1400, now + 0.015);
  sprayFilter.frequency.exponentialRampToValueAtTime(2450, now + 0.095);
  sprayFilter.Q.value = 1.7;
  const sprayGain = ctx.createGain();
  sprayGain.gain.setValueAtTime(0.0008, now + 0.012);
  sprayGain.gain.linearRampToValueAtTime(sprayLevel, now + 0.03);
  sprayGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
  spraySrc.connect(sprayFilter).connect(sprayGain);
  sprayGain.connect(sfxBus);
  sprayGain.connect(reverbSend);
  spraySrc.start(now + 0.012, jitter * 0.9, 0.13);

  for (let d = 0; d < 2; d++) {
    const dt = now + 0.055 + d * 0.044 + jitter * 0.015;
    const drop = ctx.createOscillator();
    drop.type = "sine";
    const f = baseFreq * (3.2 + d * 1.15);
    drop.frequency.setValueAtTime(f, dt);
    drop.frequency.exponentialRampToValueAtTime(f * 1.48, dt + 0.038);
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.0005, dt);
    dg.gain.linearRampToValueAtTime(0.055 - d * 0.018, dt + 0.005);
    dg.gain.exponentialRampToValueAtTime(0.0005, dt + 0.045);
    drop.connect(dg);
    dg.connect(sfxBus);
    dg.connect(reverbSend);
    drop.start(dt);
    drop.stop(dt + 0.05);
  }

  // 4. Special wholesome character layer (rubber-ducky squeak or warm kalimba bubble sparkle)
  if (pooType === "ducky") {
    const sq = ctx.createOscillator();
    sq.type = "triangle";
    sq.frequency.setValueAtTime(670, now + 0.03);
    sq.frequency.exponentialRampToValueAtTime(980, now + 0.085);
    sq.frequency.exponentialRampToValueAtTime(600, now + 0.16);
    const formant = ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.frequency.value = 1350;
    formant.Q.value = 3.2;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0005, now + 0.03);
    sg.gain.linearRampToValueAtTime(0.11, now + 0.05);
    sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.17);
    sq.connect(formant).connect(sg);
    sg.connect(sfxBus);
    sg.connect(reverbSend);
    sq.start(now + 0.03);
    sq.stop(now + 0.18);
  } else if (isWholesome) {
    const notes = [587.33, 880]; // Warm D5 -> A5 kalimba sparkle
    notes.forEach((freq, idx) => {
      const t = now + 0.025 + idx * 0.048;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.24);
      osc.connect(g);
      g.connect(sfxBus);
      g.connect(reverbSend);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }
}

export function playPlop(enabled: boolean, pooType?: PooType): void {
  if (!enabled) return;
  const graph = getLiveAudioGraph(true);
  if (!graph) return;
  schedulePlop(graph, graph.ctx.currentTime, pooType);
}

/** Crisp single acoustic droplet plink when tapping water directly */
export function scheduleWaterTap(graph: AudioGraph, now: number, jitter = Math.random()): void {
  const { ctx, sfxBus, reverbSend, pinkBuffer } = graph;
  const f = 300 + jitter * 95;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(f, now);
  osc.frequency.exponentialRampToValueAtTime(f * 2.15, now + 0.052);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0005, now);
  g.gain.linearRampToValueAtTime(0.16, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0005, now + 0.095);
  osc.connect(g);
  g.connect(sfxBus);
  g.connect(reverbSend);
  osc.start(now);
  osc.stop(now + 0.1);

  const spr = ctx.createBufferSource();
  spr.buffer = pinkBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2100;
  bp.Q.value = 2.0;
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.05, now);
  sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);
  spr.connect(bp).connect(sg).connect(sfxBus);
  spr.start(now, jitter * 0.5, 0.04);
}

export function playWaterTap(enabled: boolean): void {
  if (!enabled) return;
  const graph = getLiveAudioGraph(true);
  if (!graph) return;
  scheduleWaterTap(graph, graph.ctx.currentTime);
}

/** 3-stage porcelain flush Foley: chrome handle clank -> swirling S-trap vortex -> tank refill hiss */
export function scheduleFlush(graph: AudioGraph, now: number): void {
  const { ctx, sfxBus, reverbSend, pinkBuffer, brownBuffer } = graph;

  // Stage 1: Chrome flush lever metallic clank (0.00-0.08s)
  for (const [freq, amp] of [
    [1460, 0.09],
    [2940, 0.045],
  ] as const) {
    const ping = ctx.createOscillator();
    ping.type = "sine";
    ping.frequency.setValueAtTime(freq, now);
    ping.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.055);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0005, now);
    pg.gain.linearRampToValueAtTime(amp, now + 0.003);
    pg.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
    ping.connect(pg);
    pg.connect(sfxBus);
    pg.connect(reverbSend);
    ping.start(now);
    ping.stop(now + 0.065);
  }

  // Stage 2: Swirling pink-noise rush with LFO vortex modulation + brown porcelain sub-rumble
  const rushSrc = ctx.createBufferSource();
  rushSrc.buffer = pinkBuffer;
  rushSrc.loop = true;
  const rushFilter = ctx.createBiquadFilter();
  rushFilter.type = "bandpass";
  rushFilter.frequency.setValueAtTime(980, now + 0.05);
  rushFilter.frequency.exponentialRampToValueAtTime(340, now + 0.65);
  rushFilter.frequency.exponentialRampToValueAtTime(175, now + 1.18);
  rushFilter.Q.value = 1.75;

  const swirlLfo = ctx.createOscillator();
  swirlLfo.type = "sine";
  swirlLfo.frequency.setValueAtTime(5.2, now + 0.05);
  const swirlDepth = ctx.createGain();
  swirlDepth.gain.value = 95;
  swirlLfo.connect(swirlDepth).connect(rushFilter.frequency);

  const rushGain = ctx.createGain();
  rushGain.gain.setValueAtTime(0.0008, now + 0.04);
  rushGain.gain.linearRampToValueAtTime(0.32, now + 0.22);
  rushGain.gain.setValueAtTime(0.28, now + 0.72);
  rushGain.gain.exponentialRampToValueAtTime(0.001, now + 1.28);

  rushSrc.connect(rushFilter).connect(rushGain);
  rushGain.connect(sfxBus);
  rushGain.connect(reverbSend);
  rushSrc.start(now + 0.04);
  rushSrc.stop(now + 1.32);
  swirlLfo.start(now + 0.04);
  swirlLfo.stop(now + 1.32);

  // Porcelain basin low rumble
  const subSrc = ctx.createBufferSource();
  subSrc.buffer = brownBuffer;
  subSrc.loop = true;
  const subLp = ctx.createBiquadFilter();
  subLp.type = "lowpass";
  subLp.frequency.setValueAtTime(240, now + 0.06);
  subLp.frequency.exponentialRampToValueAtTime(95, now + 1.15);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.0008, now + 0.05);
  subGain.gain.linearRampToValueAtTime(0.26, now + 0.25);
  subGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.2);
  subSrc.connect(subLp).connect(subGain).connect(sfxBus);
  subSrc.start(now + 0.05);
  subSrc.stop(now + 1.25);

  // S-trap suction glug-gurgle bubbles
  const glugTimes = [0.54, 0.69, 0.84, 0.99];
  glugTimes.forEach((offset, idx) => {
    const gt = now + offset;
    const gOsc = ctx.createOscillator();
    gOsc.type = "sine";
    const startF = 135 + (idx % 2) * 35;
    gOsc.frequency.setValueAtTime(startF, gt);
    gOsc.frequency.exponentialRampToValueAtTime(startF * 1.95, gt + 0.065);
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.0005, gt);
    gg.gain.linearRampToValueAtTime(0.11, gt + 0.015);
    gg.gain.exponentialRampToValueAtTime(0.0005, gt + 0.085);
    gOsc.connect(gg);
    gg.connect(sfxBus);
    gg.connect(reverbSend);
    gOsc.start(gt);
    gOsc.stop(gt + 0.09);
  });

  // Stage 3: Soft cistern refill hiss fading gently (0.95-1.78s)
  const hissSrc = ctx.createBufferSource();
  hissSrc.buffer = pinkBuffer;
  hissSrc.loop = true;
  const hissBp = ctx.createBiquadFilter();
  hissBp.type = "bandpass";
  hissBp.frequency.value = 2350;
  hissBp.Q.value = 1.3;
  const hissGain = ctx.createGain();
  hissGain.gain.setValueAtTime(0.0005, now + 0.92);
  hissGain.gain.linearRampToValueAtTime(0.05, now + 1.12);
  hissGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.78);
  hissSrc.connect(hissBp).connect(hissGain).connect(sfxBus);
  hissSrc.start(now + 0.92);
  hissSrc.stop(now + 1.82);
}

export function playFlush(enabled: boolean): void {
  if (!enabled) return;
  const graph = getLiveAudioGraph(true);
  if (!graph) return;
  flushDuckHandler?.(1.65);
  scheduleFlush(graph, graph.ctx.currentTime);
}

/** Realistic soft toilet-paper cardboard spindle click + fibrous paper unroll rustle */
export function schedulePaperUnroll(graph: AudioGraph, now: number): void {
  const { ctx, sfxBus, reverbSend, pinkBuffer } = graph;

  // Quiet hollow cardboard tube knock
  const tube = ctx.createOscillator();
  tube.type = "triangle";
  tube.frequency.setValueAtTime(175, now);
  tube.frequency.exponentialRampToValueAtTime(108, now + 0.032);
  const tg = ctx.createGain();
  tg.gain.setValueAtTime(0.0005, now);
  tg.gain.linearRampToValueAtTime(0.065, now + 0.004);
  tg.gain.exponentialRampToValueAtTime(0.0005, now + 0.036);
  tube.connect(tg).connect(sfxBus);
  tube.start(now);
  tube.stop(now + 0.04);

  // 3 fluttering fibrous pink-noise rustle sweeps
  const puffs = [
    [0.01, 0.075, 1650, 0.11],
    [0.072, 0.08, 2150, 0.13],
    [0.135, 0.07, 2550, 0.085],
  ] as const;
  for (const [offset, dur, freq, amp] of puffs) {
    const t = now + offset;
    const src = ctx.createBufferSource();
    src.buffer = pinkBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freq, t);
    bp.frequency.exponentialRampToValueAtTime(freq * 1.25, t + dur);
    bp.Q.value = 1.45;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(amp, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    src.connect(bp).connect(g);
    g.connect(sfxBus);
    g.connect(reverbSend);
    src.start(t, offset * 2, dur + 0.02);
  }
}

export function playPaperUnroll(enabled: boolean): void {
  if (!enabled) return;
  const graph = getLiveAudioGraph(true);
  if (!graph) return;
  schedulePaperUnroll(graph, graph.ctx.currentTime);
}
