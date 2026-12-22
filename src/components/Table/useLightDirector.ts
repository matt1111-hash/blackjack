import { useMemo } from 'react';

/** A terem hangulata: nyugalmi, osztás alatti vagy felfedés alatti. */
export type RoomMood = 'idle' | 'dealing' | 'reveal';

export interface LightDirectorInputs {
  /** Szoros a helyzet: a hole card dönthet a körről. */
  tense: boolean;
  /** Épp fordul/felfedődik a hole card. */
  revealing: boolean;
  /** Épp osztás van. */
  dealing: boolean;
}

/**
 * A vizuális rendező: a useTableDirector jeleiből a terem fény-hangulatát
 * választja. A feszült felfedés a legerősebb jel, ezért élvezi az elsőbbséget.
 */
export function resolveRoomMood({ tense, revealing, dealing }: LightDirectorInputs): RoomMood {
  if (tense && revealing) return 'reveal';
  if (dealing) return 'dealing';
  return 'idle';
}

/** A terem fény-hangulata a játék rendezője alapján (09 — kereszt-modális rendező). */
export function useLightDirector({ tense, revealing, dealing }: LightDirectorInputs): RoomMood {
  return useMemo(() => resolveRoomMood({ tense, revealing, dealing }), [tense, revealing, dealing]);
}
