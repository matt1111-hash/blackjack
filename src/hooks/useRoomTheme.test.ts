import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { normalizeRoomTheme, ROOM_THEME_ORDER, ROOM_THEME_LABELS, useRoomTheme } from './useRoomTheme';

describe('normalizeRoomTheme', () => {
  it('elfogadja az ismert szobákat, elutasít minden mást', () => {
    expect(normalizeRoomTheme('vip')).toBe('vip');
    expect(normalizeRoomTheme('main')).toBe('main');
    expect(normalizeRoomTheme('bursa')).toBeNull();
    expect(normalizeRoomTheme(null)).toBeNull();
  });
});

describe('useRoomTheme', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('alaphelyzetben a main szobával indul', () => {
    const { result } = renderHook(() => useRoomTheme());
    expect(result.current.theme).toBe('main');
    expect(result.current.label).toBe(ROOM_THEME_LABELS.main);
    expect(document.documentElement.dataset.theme).toBe('main');
    expect(window.localStorage.getItem('blackjack:room-theme')).toBe('main');
  });

  it('a körkörös léptetés végigmegy minden szobán és visszaüt', () => {
    const { result } = renderHook(() => useRoomTheme());
    for (let step = 1; step <= ROOM_THEME_ORDER.length; step++) {
      act(() => result.current.cycle());
      expect(result.current.theme).toBe(ROOM_THEME_ORDER[step % ROOM_THEME_ORDER.length]);
    }
    //ROOM_THEME_ORDER.length lépés után visszaér a main szobába
    expect(result.current.theme).toBe('main');
  });

  it('a tárolt választás betöltődik induláskor', () => {
    window.localStorage.setItem('blackjack:room-theme', 'vegas');
    const { result } = renderHook(() => useRoomTheme());
    expect(result.current.theme).toBe('vegas');
  });

  it('káros tárolt érték esetén a main szoba a biztonságos választás', () => {
    window.localStorage.setItem('blackjack:room-theme', '<script>');
    const { result } = renderHook(() => useRoomTheme());
    expect(result.current.theme).toBe('main');
  });
});
