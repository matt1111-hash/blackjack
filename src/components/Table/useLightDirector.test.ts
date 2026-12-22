import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { resolveRoomMood, useLightDirector } from './useLightDirector';

describe('resolveRoomMood', () => {
  it('a feszült felfedés a legerősebb jel', () => {
    expect(resolveRoomMood({ tense: true, revealing: true, dealing: true })).toBe('reveal');
  });

  it('osztás alatt a deal hangulat él', () => {
    expect(resolveRoomMood({ tense: false, revealing: false, dealing: true })).toBe('dealing');
  });

  it('nyugalmi állapotban idle', () => {
    expect(resolveRoomMood({ tense: false, revealing: false, dealing: false })).toBe('idle');
  });

  it('a rutin felfedés nem húz feszt', () => {
    expect(resolveRoomMood({ tense: false, revealing: true, dealing: false })).toBe('idle');
  });
});

describe('useLightDirector', () => {
  it('visszaadja a rendező hangulatát', () => {
    const { result, rerender } = renderHook(
      (input: { tense: boolean; revealing: boolean; dealing: boolean }) => useLightDirector(input),
      { initialProps: { tense: true, revealing: true, dealing: false } },
    );

    expect(result.current).toBe('reveal');

    rerender({ tense: false, revealing: false, dealing: true });
    expect(result.current).toBe('dealing');
  });
});
