import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { crowdShakeFor, crowdSoundFor, useCrowdReactions, type CrowdInputs } from './useCrowdReactions';

const base: CrowdInputs = {
  tense: false,
  revealing: false,
  results: null,
  bustedCount: 0,
  dealerBusted: false,
  muted: false,
};

describe('crowdSoundFor', () => {
  it('eredménynél a kimenet dönt: blackjack és nyerés → ujjongás', () => {
    expect(crowdSoundFor(base, { ...base, results: [{ result: 'blackjack' }] })).toBe('cheer');
    expect(crowdSoundFor(base, { ...base, results: [{ result: 'win' }, { result: 'lose' }] })).toBe('cheer');
  });

  it('minden kéz vesztes → sajnálat-moraj', () => {
    expect(crowdSoundFor(base, { ...base, results: [{ result: 'lose' }, { result: 'lose' }] })).toBe('groan');
  });

  it('push-ra a tömeg nem reagál', () => {
    expect(crowdSoundFor(base, { ...base, results: [{ result: 'push' }] })).toBeNull();
  });

  it('feszült felfedés indul → moraj, rutin felfedésre csend', () => {
    expect(crowdSoundFor(base, { ...base, tense: true, revealing: true })).toBe('murmur');
    expect(crowdSoundFor(base, { ...base, revealing: true })).toBeNull();
  });

  it('játék közbeni bust → ooh', () => {
    expect(crowdSoundFor(base, { ...base, bustedCount: 1 })).toBe('ooh');
  });

  it('némítva semmilyen átmenetre sem szól', () => {
    expect(crowdSoundFor(base, { ...base, muted: true, results: [{ result: 'blackjack' }] })).toBeNull();
    expect(crowdSoundFor(base, { ...base, muted: true, bustedCount: 1 })).toBeNull();
  });
});

describe('crowdShakeFor', () => {
  it('bust ráz — játékosnál és az osztónál is', () => {
    expect(crowdShakeFor(base, { ...base, bustedCount: 1 })).toBe(true);
    expect(crowdShakeFor(base, { ...base, dealerBusted: true })).toBe(true);
  });

  it('rutin átmenetre nincs rázás', () => {
    expect(crowdShakeFor(base, { ...base, tense: true, revealing: true })).toBe(false);
    expect(crowdShakeFor(base, base)).toBe(false);
  });
});

describe('useCrowdReactions', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  function setup() {
    const play = vi.fn(() => true);
    const hook = renderHook(({ inputs }: { inputs: CrowdInputs }) => useCrowdReactions(inputs, play), {
      initialProps: { inputs: base },
    });
    return { play, ...hook };
  }

  it('bust-ra ooh szól és a kamera rázásba kezd, majd lecsillapul', () => {
    const { play, result, rerender } = setup();
    rerender({ inputs: { ...base, bustedCount: 1 } });
    expect(play).toHaveBeenCalledWith('ooh');

    act(() => vi.advanceTimersByTime(20));
    expect(result.current.shake).toBe(true);

    act(() => vi.advanceTimersByTime(600));
    expect(result.current.shake).toBe(false);
  });

  it('eredmény-elszámolásra ujjongás, rázás nélkül', () => {
    const { play, result, rerender } = setup();
    rerender({ inputs: { ...base, results: [{ result: 'blackjack' }] } });
    expect(play).toHaveBeenCalledWith('cheer');
    act(() => vi.advanceTimersByTime(600));
    expect(result.current.shake).toBe(false);
  });

  it('némítva egyetlen hang sem indul', () => {
    const { play, rerender } = setup();
    rerender({ inputs: { ...base, muted: true } });
    rerender({ inputs: { ...base, muted: true, bustedCount: 1, results: [{ result: 'win' }] } });
    expect(play).not.toHaveBeenCalled();
  });

  it('unmount után az időzítők nem írnak állapotot', () => {
    const { rerender, unmount } = setup();
    rerender({ inputs: { ...base, bustedCount: 1 } });
    unmount();
    act(() => vi.advanceTimersByTime(600));
  });
});
