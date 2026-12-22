import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mockHand } from '../test-utils';
import type { RoundResult } from '../logic/rules';
import { compsTier, EMPTY_LEDGER, roundMark, roundProfit, useRoundLedger } from './useRoundLedger';

function makeResult(kind: RoundResult['result'], hand = 0, payout = 1): RoundResult {
  return { playerHandIndex: hand, result: kind, payout } as RoundResult;
}

describe('roundMark', () => {
  it('a legerősebb kimenet nyer: blackjack > nyerés > vesztés > push', () => {
    expect(roundMark([makeResult('blackjack')])).toBe('B');
    expect(roundMark([makeResult('win'), makeResult('lose')])).toBe('W');
    expect(roundMark([makeResult('lose'), makeResult('lose')])).toBe('L');
    expect(roundMark([makeResult('push')])).toBe('P');
    expect(roundMark([makeResult('lose'), makeResult('push')])).toBe('P');
  });
});

describe('roundProfit', () => {
  it('nyerésnél a kifizetés, vesztésnél mínusz tét', () => {
    expect(roundProfit([makeResult('win', 0, 1.5)], [100])).toBe(150);
    expect(roundProfit([makeResult('blackjack', 0, 2.5)], [100])).toBe(250);
    expect(roundProfit([makeResult('lose')], [100])).toBe(-100);
    expect(roundProfit([makeResult('push')], [100])).toBe(0);
  });
});

describe('compsTier', () => {
  it('bronzról ezüstre 600 tétvolumennél lép', () => {
    expect(compsTier(0).tier).toBe('BRONZE');
    expect(compsTier(599).tier).toBe('BRONZE');
    expect(compsTier(600).tier).toBe('SILVER');
    expect(compsTier(5000).tier).toBe('PLATINUM');
    expect(compsTier(99999).tierProgress).toBe(1);
  });

  it('a haladás 0 és 1 közé esik', () => {
    expect(compsTier(300).tierProgress).toBeCloseTo(0.5);
    expect(compsTier(100).tierProgress).toBeGreaterThan(0);
    expect(compsTier(100).tierProgress).toBeLessThan(1);
  });
});

describe('useRoundLedger', () => {
  afterEach(cleanup);

  it('üres sessionben a főkönyv üres', () => {
    const { result } = renderHook(() => useRoundLedger(null, [], 5000));
    expect(result.current).toEqual(EMPTY_LEDGER);
  });

  it('első elszámolt kör után napló, bankroll és nettó frissül', () => {
    const hands = [mockHand([], 100)];
    const { result, rerender } = renderHook(
      ({ results, balance }: { results: RoundResult[] | null; balance: number }) =>
        useRoundLedger(results, hands, balance),
      { initialProps: { results: null as RoundResult[] | null, balance: 5000 } },
    );

    act(() => {
      rerender({ results: [makeResult('win', 0, 1.5)], balance: 5150 });
    });

    expect(result.current.history).toEqual(['W']);
    expect(result.current.net).toBe(150);
    expect(result.current.wagered).toBe(100);
    expect(result.current.bankroll).toEqual([5000, 5150]);
    expect(result.current.tier).toBe('BRONZE');
  });

  it('több kör halmozódik és a napló max 12 jelet tart', () => {
    const hands = [mockHand([], 50)];
    const { result, rerender } = renderHook(
      ({ results, balance }: { results: RoundResult[] | null; balance: number }) =>
        useRoundLedger(results, hands, balance),
      { initialProps: { results: null as RoundResult[] | null, balance: 5000 } },
    );

    for (let i = 0; i < 14; i++) {
      const results: RoundResult[] = [i % 2 === 0 ? makeResult('lose') : makeResult('push')];
      act(() => rerender({ results, balance: 5000 - 7 * 50 }));
    }

    expect(result.current.history).toHaveLength(12);
    expect(result.current.profits).toHaveLength(14);
    expect(result.current.wagered).toBe(14 * 50);
  });
});
