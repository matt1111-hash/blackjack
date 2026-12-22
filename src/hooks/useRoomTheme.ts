import { useCallback, useEffect, useState } from 'react';
import { Howler } from 'howler';
import { applyRoomAcoustics, type RoomAcousticsName } from './roomReverb';

/** A szobák körkörös sorrendje — a választó ebben léptet. */
export const ROOM_THEME_ORDER: readonly RoomAcousticsName[] = ['main', 'monte', 'vegas', 'vip'];

/** Pult-feliratok szobánként. */
export const ROOM_THEME_LABELS: Record<RoomAcousticsName, string> = {
  main: 'MAIN FLOOR',
  monte: 'MONTE CARLO',
  vegas: 'VEGAS',
  vip: 'VIP SALON',
};

const STORAGE_KEY = 'blackjack:room-theme';

/** Csak ismert szobanév fogadható el; minden más (régi/káros storage) → null. */
export function normalizeRoomTheme(value: string | null): RoomAcousticsName | null {
  return ROOM_THEME_ORDER.includes(value as RoomAcousticsName) ? (value as RoomAcousticsName) : null;
}

/**
 * A szoba választó (14): a data-theme attribútumon a teljes terem palettája
 * vált (tokens.css), a hozzá tartozó terem-akusztikával együtt — a látvány
 * és a hang egyszerre költözik szobát. A választás perzisztál.
 */
export function useRoomTheme() {
  const [theme, setTheme] = useState<RoomAcousticsName>(
    () => normalizeRoomTheme(window.localStorage.getItem(STORAGE_KEY)) ?? 'main',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(STORAGE_KEY, theme);
    applyRoomAcoustics(Howler, theme);
  }, [theme]);

  const cycle = useCallback(() => {
    setTheme((current) => ROOM_THEME_ORDER[(ROOM_THEME_ORDER.indexOf(current) + 1) % ROOM_THEME_ORDER.length]);
  }, []);

  return { theme, label: ROOM_THEME_LABELS[theme], cycle };
}
