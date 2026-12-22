import { describe, expect, it, vi } from 'vitest';
import { CROWD_DURATIONS, CROWD_LEVELS, playCrowd, type CrowdKind } from './crowdSynth';

type GainMock = {
  connect: ReturnType<typeof vi.fn>;
  gain: {
    value: number;
    setValueCurveAtTime: ReturnType<typeof vi.fn>;
    setValueAtTime: ReturnType<typeof vi.fn>;
    linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
};

function fakeAudioHost() {
  const gains: GainMock[] = [];
  const masterGain = { connect: vi.fn() };
  const ctx = {
    currentTime: 0,
    sampleRate: 1000,
    createBuffer: vi.fn((_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    })),
    createBufferSource: vi.fn(() => ({ buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() })),
    createBiquadFilter: vi.fn(() => ({
      type: '',
      frequency: { value: 0 },
      Q: { value: 0 },
      connect: vi.fn(),
    })),
    createGain: vi.fn(() => {
      const gain = {
        connect: vi.fn(),
        gain: {
          value: 1,
          setValueCurveAtTime: vi.fn(),
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
      };
      gains.push(gain);
      return gain;
    }),
    createOscillator: vi.fn(() => ({
      type: '',
      frequency: { value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
  };
  return { ctx, masterGain, gains };
}

describe('CROWD_LEVELS / CROWD_DURATIONS', () => {
  it('az ujjongás a leghangosabb, minden szólam rövid', () => {
    expect(CROWD_LEVELS.cheer).toBeGreaterThan(CROWD_LEVELS.murmur);
    expect(CROWD_LEVELS.cheer).toBeGreaterThan(CROWD_LEVELS.groan);
    expect(CROWD_LEVELS.murmur).toBeGreaterThan(0);
    for (const duration of Object.values(CROWD_DURATIONS)) {
      expect(duration).toBeLessThanOrEqual(2);
    }
  });
});

describe('playCrowd', () => {
  it('Web Audio nélkül csendben hamisat ad', () => {
    expect(playCrowd('cheer', {})).toBe(false);
  });

  it.each(['murmur', 'cheer', 'groan', 'ooh'] as CrowdKind[])('%s szólam a mastergain-re csatlakozik', (kind) => {
    const { ctx, masterGain, gains } = fakeAudioHost();
    const host = { ctx: ctx as unknown as AudioContext, masterGain: masterGain as unknown as GainNode };
    expect(playCrowd(kind, host)).toBe(true);
    const wired = gains.some((gain) => gain.connect.mock.calls.some((call) => call[0] === masterGain));
    expect(wired).toBe(true);
  });
});
