import { useEffect, useRef, useState } from 'react';
import type { RoundResult } from '../logic/rules';
import type { Hand } from '../types';

/** Kör-jel a naplóban: W = nyerés, L = vesztés, P = push, B = blackjack. */
export type RoundMark = 'W' | 'L' | 'P' | 'B';

/** Comps-szintek: a megtekintett teljes tétvolumen (wagered) alapján. */
export const COMP_TIERS: ReadonlyArray<{ name: string; floor: number }> = [
  { name: 'BRONZE', floor: 0 },
  { name: 'SILVER', floor: 600 },
  { name: 'GOLD', floor: 2000 },
  { name: 'PLATINUM', floor: 5000 },
];

export interface RoundLedgerState {
  /** Utolsó körök jelei (legújabb jobbra), max 12. */
  history: RoundMark[];
  /** Körönkénti nettó profit ($). */
  profits: number[];
  /** Egyenleg a körök után (sparkline-hoz), induló egyenleggel kezdve. */
  bankroll: number[];
  net: number;
  /** Session teljes tétvolumene (comps alapja). */
  wagered: number;
  tier: string;
  /** Haladás a következő comps-szint felé (0..1); Platinumon 1. */
  tierProgress: number;
}

export const EMPTY_LEDGER: RoundLedgerState = {
  history: [],
  profits: [],
  bankroll: [],
  net: 0,
  wagered: 0,
  tier: COMP_TIERS[0].name,
  tierProgress: 0,
};

/** Egy kör jele — a legerősebb kimenet nyer (B > W > L > P). */
export function roundMark(results: RoundResult[]): RoundMark {
  const outcomes = results.map((result) => result.result);
  if (outcomes.includes('blackjack')) return 'B';
  if (outcomes.includes('win')) return 'W';
  if (outcomes.every((outcome) => outcome === 'lose')) return 'L';
  return 'P';
}

/** Egy kör nettó profitja ($). */
export function roundProfit(results: RoundResult[], bets: number[]): number {
  let profit = 0;
  for (const result of results) {
    if (result.result === 'win' || result.result === 'blackjack') {
      profit += Math.floor(bets[result.playerHandIndex] * result.payout);
    } else if (result.result === 'lose') {
      profit -= bets[result.playerHandIndex];
    }
  }
  return profit;
}

/** Comps-szint a tétvolumenből — tiszta függvény. */
export function compsTier(wagered: number): { tier: string; tierProgress: number } {
  let index = 0;
  for (let i = 0; i < COMP_TIERS.length; i++) {
    if (wagered >= COMP_TIERS[i].floor) index = i;
  }
  const current = COMP_TIERS[index];
  const next = COMP_TIERS[index + 1];
  if (!next) return { tier: current.name, tierProgress: 1 };
  const span = next.floor - current.floor;
  return {
    tier: current.name,
    tierProgress: Math.min(1, Math.max(0, (wagered - current.floor) / span)),
  };
}

const HISTORY_LIMIT = 12;

/**
 * A session „főkönyve”: kör-napló, nettó, bankroll-görbe és comps-mérő —
 * az elszámolt kör-eredményekből, az ülés alatt felhalmozva.
 */
export function useRoundLedger(
  roundResults: RoundResult[] | null,
  hands: Hand[],
  balance: number,
): RoundLedgerState {
  const [state, setState] = useState<RoundLedgerState>(EMPTY_LEDGER);
  const prevResultsRef = useRef<RoundResult[] | null>(null);
  const handsRef = useRef(hands);
  const balanceRef = useRef(balance);
  // Az induló egyenleg a sparkline kiindulópontja — mount-kori érték.
  const [startBalance] = useState(balance);

  useEffect(() => {
    handsRef.current = hands;
    balanceRef.current = balance;
  }, [hands, balance]);

  useEffect(() => {
    if (!roundResults || roundResults === prevResultsRef.current) return;
    prevResultsRef.current = roundResults;

    const bets = handsRef.current.map((hand) => hand.bet);
    const wagered = bets.reduce((sum, bet) => sum + bet, 0);
    const profit = roundProfit(roundResults, bets);

    setState((prev) => {
      const history = [...prev.history, roundMark(roundResults)].slice(-HISTORY_LIMIT);
      const bankroll = [...(prev.bankroll.length ? prev.bankroll : [startBalance]), balanceRef.current];
      return {
        history,
        profits: [...prev.profits, profit],
        bankroll,
        net: prev.net + profit,
        wagered: prev.wagered + wagered,
        ...compsTier(prev.wagered + wagered),
      };
    });
  }, [roundResults, startBalance]);

  return state;
}
