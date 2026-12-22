import { Howler } from 'howler';

/** A tömeg reakcióinak fajtái — az esemény-leképezés (useCrowdReactions) nyelve. */
export type CrowdKind = 'murmur' | 'cheer' | 'groan' | 'ooh';

/** Hangossság a fő-áramkörhöz képest — a Howler masterGain örökli a hangerőt/mute-ot. */
export const CROWD_LEVELS: Record<CrowdKind, number> = {
  murmur: 0.13,
  cheer: 0.3,
  groan: 0.15,
  ooh: 0.11,
};

/** Időtartamok (s) — minden szólam ennyi idő után elhallgat. */
export const CROWD_DURATIONS: Record<CrowdKind, number> = {
  murmur: 1.8,
  cheer: 1.5,
  groan: 0.9,
  ooh: 0.5,
};

/** A Howler Web Audio láncának csatlakozási pontja (mute + hangerő + terem-zengés). */
export interface AudioHost {
  ctx?: AudioContext;
  masterGain?: GainNode;
}

export function howlerHost(): AudioHost {
  return { ctx: Howler.ctx ?? undefined, masterGain: Howler.masterGain ?? undefined };
}

const brownCache = new WeakMap<AudioContext, AudioBuffer>();
const whiteCache = new WeakMap<AudioContext, AudioBuffer>();

/** Barna zaj (mély morajlás) — gyorsítótárazva kontextusonként. */
function brownNoise(ctx: AudioContext): AudioBuffer {
  const cached = brownCache.get(ctx);
  if (cached) return cached;
  const length = Math.floor(ctx.sampleRate * 2.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  brownCache.set(ctx, buffer);
  return buffer;
}

/** Fehér zaj (éles sercenés, taps) — gyorsítótárazva kontextusonként. */
function whiteNoise(ctx: AudioContext): AudioBuffer {
  const cached = whiteCache.get(ctx);
  if (cached) return cached;
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  whiteCache.set(ctx, buffer);
  return buffer;
}

function curve(points: number[], level: number): Float32Array {
  return Float32Array.from(points, (value) => value * level);
}

/** Várakozás-moraj: a tömeg felzúg a feszült felfedés alatt, aztán elhalkul. */
function playMurmur(ctx: AudioContext, out: GainNode): void {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = brownNoise(ctx);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 620;
  band.Q.value = 0.7;
  const gain = ctx.createGain();
  gain.gain.setValueCurveAtTime(curve([0, 0.3, 0.75, 1, 0.8, 0.5, 0.25, 0], CROWD_LEVELS.murmur), t, CROWD_DURATIONS.murmur);
  src.connect(band);
  band.connect(gain);
  gain.connect(out);
  src.start(t);
  src.stop(t + CROWD_DURATIONS.murmur + 0.05);
}

/** Ujjongás: zaj-duzzanat + taps-sorozat + pár fütty — blackjackre, nyerésre. */
function playCheer(ctx: AudioContext, out: GainNode): void {
  const t = ctx.currentTime;
  const white = whiteNoise(ctx);
  const level = CROWD_LEVELS.cheer;

  const swell = ctx.createBufferSource();
  swell.buffer = white;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1500;
  band.Q.value = 0.6;
  const swellGain = ctx.createGain();
  swellGain.gain.setValueCurveAtTime(curve([0, 0.3, 0.7, 1, 0.9, 0.65, 0.35, 0], level), t, CROWD_DURATIONS.cheer);
  swell.connect(band);
  band.connect(swellGain);
  swellGain.connect(out);
  swell.start(t);
  swell.stop(t + CROWD_DURATIONS.cheer + 0.05);

  for (let i = 0; i < 9; i++) {
    const clap = ctx.createBufferSource();
    clap.buffer = white;
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 2600;
    const clapGain = ctx.createGain();
    const at = t + 0.06 + i * 0.115 + Math.random() * 0.03;
    clapGain.gain.setValueAtTime(0, at);
    clapGain.gain.linearRampToValueAtTime(level * 0.9, at + 0.004);
    clapGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    clap.connect(high);
    high.connect(clapGain);
    clapGain.connect(out);
    clap.start(at);
    clap.stop(at + 0.08);
  }

  for (let i = 0; i < 3; i++) {
    const whistle = ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.value = 1900 + Math.random() * 1300;
    const whistleGain = ctx.createGain();
    const at = t + 0.25 + i * 0.3 + Math.random() * 0.1;
    whistleGain.gain.setValueAtTime(0, at);
    whistleGain.gain.linearRampToValueAtTime(level * 0.12, at + 0.03);
    whistleGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.13);
    whistle.connect(whistleGain);
    whistleGain.connect(out);
    whistle.start(at);
    whistle.stop(at + 0.16);
  }
}

/** Morajlás lefelé: a tömeg együtt sajnálja — minden kéz elveszett. */
function playGroan(ctx: AudioContext, out: GainNode, kind: 'groan' | 'ooh'): void {
  const t = ctx.currentTime;
  const duration = CROWD_DURATIONS[kind];
  const level = CROWD_LEVELS[kind];
  const from = kind === 'groan' ? 190 : 240;
  const to = kind === 'groan' ? 135 : 185;

  const voice = ctx.createOscillator();
  voice.type = 'sine';
  voice.frequency.setValueAtTime(from, t);
  voice.frequency.linearRampToValueAtTime(to, t + duration);
  const voiceGain = ctx.createGain();
  voiceGain.gain.setValueCurveAtTime(curve([0, 0.5, 0.9, 0.7, 0.4, 0], level), t, duration);
  voice.connect(voiceGain);
  voiceGain.connect(out);
  voice.start(t);
  voice.stop(t + duration + 0.05);

  const breath = ctx.createBufferSource();
  breath.buffer = brownNoise(ctx);
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = kind === 'groan' ? 500 : 650;
  const breathGain = ctx.createGain();
  breathGain.gain.setValueCurveAtTime(curve([0, 0.6, 1, 0.7, 0.3, 0], level * 0.7), t, duration);
  breath.connect(low);
  low.connect(breathGain);
  breathGain.connect(out);
  breath.start(t);
  breath.stop(t + duration + 0.05);
}

/**
 * Tömeg-hang szólaltatása meg (tömeg-reakció): a szintetizált szólamok a
 * Howler masterGain-ére csatlakoznak, így követik a fő hangerőt, a mute-ot
 * és a szoba-akusztikát (reverb) is. Nincs külső asset — 100% szintetizált.
 */
export function playCrowd(kind: CrowdKind, host: AudioHost = howlerHost()): boolean {
  const { ctx, masterGain } = host;
  if (!ctx || !masterGain || typeof ctx.createBufferSource !== 'function') return false;
  if (kind === 'murmur') playMurmur(ctx, masterGain);
  else if (kind === 'cheer') playCheer(ctx, masterGain);
  else playGroan(ctx, masterGain, kind);
  return true;
}
