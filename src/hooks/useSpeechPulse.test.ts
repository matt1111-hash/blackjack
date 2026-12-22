import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SPEECH_PULSE_BASE_MS,
  SPEECH_PULSE_MAX_MS,
  SPEECH_PULSE_MIN_MS,
  SPEECH_PULSE_WORD_MS,
  speechPulseDuration,
  useSpeechPulse,
} from './useSpeechPulse';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('speechPulseDuration', () => {
  it('a szavak számával nő', () => {
    expect(speechPulseDuration('Nincs több tét!')).toBe(SPEECH_PULSE_BASE_MS + 3 * SPEECH_PULSE_WORD_MS);
  });

  it('rövid mondatra a minimumot adja', () => {
    expect(speechPulseDuration('')).toBe(SPEECH_PULSE_MIN_MS);
  });

  it('hosszú mondatot a maximumon vágja le', () => {
    const long = Array.from({ length: 30 }, (_, index) => `szo${index}`).join(' ');
    expect(speechPulseDuration(long)).toBe(SPEECH_PULSE_MAX_MS);
  });
});

describe('useSpeechPulse', () => {
  it('beszél, majd a becsült idő után elhallgat', () => {
    const { result } = renderHook(() => useSpeechPulse('Place your bets'));
    const duration = speechPulseDuration('Place your bets');

    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(duration - 1);
    });
    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(false);
  });

  it('új mondatnál újraindul a pulzus', () => {
    const { result, rerender } = renderHook(
      ({ text }: { text: string | null }) => useSpeechPulse(text),
      { initialProps: { text: 'Nincs több tét!' } },
    );

    act(() => {
      vi.advanceTimersByTime(speechPulseDuration('Nincs több tét!'));
    });
    expect(result.current).toBe(false);

    rerender({ text: 'Place your bets' });
    expect(result.current).toBe(true);
  });

  it('null mondatra nem beszél', () => {
    const { result } = renderHook(() => useSpeechPulse(null));
    expect(result.current).toBe(false);
  });
});
