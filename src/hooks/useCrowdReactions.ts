import { useEffect, useRef, useState } from 'react';
import { playCrowd, type CrowdKind } from './crowdSynth';

export interface CrowdInputs {
  /** Szoros helyzet: a hole card dönthet a körről. */
  tense: boolean;
  /** Épp a hole card felfedése zajlik. */
  revealing: boolean;
  /** Elszámolt kör-eredmények (csak a koreográfia után), vagy null. */
  results: Array<{ result: string }> | null;
  /** Hány játékos kéz ment bust-ra. */
  bustedCount: number;
  /** Az osztó bust-ra ment és a hole card már felfedve. */
  dealerBusted: boolean;
  muted: boolean;
}

/**
 * Milyen tömeg-hang illik az állapot-átmenethez — tiszta függvény:
 * eredmény a legerősebb (blackjack/nyerés → ujjongás, mind vesztes → sajnálat),
 * majd a feszült felfedés moraja, majd a játék közbeni bust „ooh”-ja.
 */
export function crowdSoundFor(prev: CrowdInputs, next: CrowdInputs): CrowdKind | null {
  if (next.muted) return null;
  if (next.results && !prev.results) {
    const outcomes = next.results.map((result) => result.result);
    if (outcomes.includes('blackjack') || outcomes.includes('win')) return 'cheer';
    if (outcomes.length > 0 && outcomes.every((outcome) => outcome === 'lose')) return 'groan';
    return null;
  }
  if (next.revealing && next.tense && !(prev.revealing && prev.tense)) return 'murmur';
  if (next.bustedCount > prev.bustedCount) return 'ooh';
  return null;
}

/** Kamera-rázás kell-e az átmenetre — bust üt (játékos vagy osztó). */
export function crowdShakeFor(prev: CrowdInputs, next: CrowdInputs): boolean {
  return next.bustedCount > prev.bustedCount || (next.dealerBusted && !prev.dealerBusted);
}

/** Meddig rázkódik a kamera bust-nál (ms). */
export const SHAKE_MS = 450;

/**
 * A terem tömegének reagálása (tömeg-reakció): az asztal állapot-átmenetei
 * tömeg-hangot indítanak, a bust pillanat rázza a kamerát. A hang a
 * crowdSynthen keresztül a fő láncra megy — mute-olva minden elhallgat.
 */
export function useCrowdReactions(inputs: CrowdInputs, play: (kind: CrowdKind) => boolean = playCrowd) {
  const { tense, revealing, results, bustedCount, dealerBusted, muted } = inputs;
  const prevRef = useRef<CrowdInputs>(inputs);
  const [shake, setShake] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const next: CrowdInputs = { tense, revealing, results, bustedCount, dealerBusted, muted };
    const prev = prevRef.current;
    prevRef.current = next;

    const sound = crowdSoundFor(prev, next);
    if (sound) play(sound);

    if (crowdShakeFor(prev, next)) {
      // Állapotot csak időzítőből írunk (react-hooks szabály), a rázás 0 ms-mal később indul.
      timersRef.current.push(window.setTimeout(() => setShake(true), 0));
      timersRef.current.push(window.setTimeout(() => setShake(false), SHAKE_MS));
    }
  }, [tense, revealing, results, bustedCount, dealerBusted, muted, play]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  return { shake };
}
