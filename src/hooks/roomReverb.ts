/**
 * Közös terem-akusztika: minden Web Audio-hang (lap, zseton, eredmény) ugyanazon
 * a szintetizált „kaszinóterem” lecsengésen megy át, így egy térből szólnak,
 * nem külön-külön a fülhallgatóból. A jelút:
 *   masterGain ─┬─► destination              (száraz jel)
 *               └─► convolver ─► wet ─► destination  (lecsengés)
 * Az impulzusválasz determinisztikus (seedelt zaj) — nincs külső asset.
 * A szoba-téma (14) a wet/lecsengés presetjét váltja, a látvánnyal együtt.
 */

/** Szoba-nevek — a téma-választó és az akusztika közös nyelve. */
export type RoomAcousticsName = 'main' | 'monte' | 'vegas' | 'vip';

export interface RoomAcoustics {
  /** Lecsengés hossza másodpercben. */
  seconds: number;
  /** Zengés aránya a száraz jelhez. */
  wet: number;
  /** Korai visszaverődés előtti szünet (s). */
  predelay: number;
  /** Farok-esés kitevője — nagyobb = gyorsabban elhaló visszhang. */
  decay: number;
}

/** Szobánkénti akusztika: main = mai közepes terem; vip = szűk, száraz salon. */
export const ROOM_ACOUSTICS: Record<RoomAcousticsName, RoomAcoustics> = {
  main: { seconds: 1.1, wet: 0.16, predelay: 0.018, decay: 3.2 },
  monte: { seconds: 1.5, wet: 0.22, predelay: 0.026, decay: 2.6 },
  vegas: { seconds: 0.85, wet: 0.12, predelay: 0.012, decay: 3.6 },
  vip: { seconds: 0.6, wet: 0.09, predelay: 0.008, decay: 4.2 },
};

/** Alapértelmezett arányok (main szoba) — backward-kompatibilis exportok. */
export const REVERB_WET = ROOM_ACOUSTICS.main.wet;
export const REVERB_SECONDS = ROOM_ACOUSTICS.main.seconds;
export const REVERB_PREDELAY = ROOM_ACOUSTICS.main.predelay;

/** Kis, determinisztikus PRNG — a lecsengés minden futásnál ugyanaz. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Egy csatorna impulzusválasza: pre-delay + exponenciálisan csengő zaj. */
export function buildImpulseChannel(
  sampleRate: number,
  seed: number,
  preset: RoomAcoustics = ROOM_ACOUSTICS.main,
): Float32Array {
  const length = Math.floor(sampleRate * preset.seconds);
  const preDelay = Math.floor(sampleRate * preset.predelay);
  const data = new Float32Array(length);
  const random = mulberry32(seed);
  for (let i = preDelay; i < length; i++) {
    const t = (i - preDelay) / (length - preDelay);
    // Gyors kezdeti esés + hosszú farok: szőnyeg/függöny elnyelte terem.
    const envelope = Math.pow(1 - t, preset.decay) * (0.55 + 0.45 * Math.exp(-t * 9));
    data[i] = (random() * 2 - 1) * envelope;
  }
  return data;
}

interface ReverbHost {
  ctx?: AudioContext;
  masterGain?: GainNode;
}

interface ReverbHandles {
  convolver: ConvolverNode;
  wet: GainNode;
  applied: RoomAcousticsName;
}

const wired = new WeakMap<AudioContext, ReverbHandles>();

function buildImpulseBuffer(ctx: AudioContext, preset: RoomAcoustics): AudioBuffer {
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * preset.seconds), ctx.sampleRate);
  impulse.getChannelData(0).set(buildImpulseChannel(ctx.sampleRate, 7, preset));
  impulse.getChannelData(1).set(buildImpulseChannel(ctx.sampleRate, 11, preset));
  return impulse;
}

/**
 * Idempotens bekötés a Howler globális lánca közé. Ha nincs Web Audio
 * (html5-mód, jsdom, régi böngésző), csendben nem csinál semmit.
 */
export function ensureRoomReverb(host: ReverbHost, room: RoomAcousticsName = 'main'): boolean {
  const { ctx, masterGain } = host;
  if (!ctx || !masterGain || typeof ctx.createConvolver !== 'function') return false;
  if (wired.has(ctx)) return true;

  const preset = ROOM_ACOUSTICS[room];
  const convolver = ctx.createConvolver();
  convolver.buffer = buildImpulseBuffer(ctx, preset);
  const wet = ctx.createGain();
  wet.gain.value = preset.wet;

  masterGain.connect(convolver);
  convolver.connect(wet);
  wet.connect(ctx.destination);
  wired.set(ctx, { convolver, wet, applied: room });
  return true;
}

/**
 * Szoba-váltás (14): a már bekötött convolver új impulzusválaszt és wet
 * szintet kap — így vált a hang és a látvány egyszerre szobát. Ha még nincs
 * bekötve a lánc, most köti be a kért presettel.
 */
export function applyRoomAcoustics(host: ReverbHost, room: RoomAcousticsName): boolean {
  const { ctx } = host;
  if (!ctx) return false;
  const handles = wired.get(ctx);
  if (!handles) return ensureRoomReverb(host, room);
  if (handles.applied === room) return true;

  const preset = ROOM_ACOUSTICS[room];
  handles.convolver.buffer = buildImpulseBuffer(ctx, preset);
  handles.wet.gain.value = preset.wet;
  handles.applied = room;
  return true;
}
