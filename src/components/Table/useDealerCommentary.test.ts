import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDealerCommentary, type DealerCommentaryInputs } from './useDealerCommentary';
import type { Hand, Rank } from '../../types';
import type { RoundResult } from '../../logic/rules';

vi.mock('../../hooks/useDealerVoice', () => ({
  useDealerVoice: () => ({ voiceOn: true, engine: 'audio', toggle: vi.fn() }),
}));

function hand(ranks: Rank[], overrides: Partial<Hand> = {}): Hand {
  return {
    cards: ranks.map((rank) => ({ rank, suit: 'hearts', faceUp: true })),
    bet: 100,
    isDoubled: false,
    isStanding: false,
    isBusted: false,
    isBlackjack: false,
    ...overrides,
  };
}

const winResult: RoundResult[] = [{ playerHandIndex: 0, result: 'win', payout: 200 }];

const BASE: DealerCommentaryInputs = {
  phase: 'finished',
  roundResults: null,
  dealerHand: hand(['10', '7', '5', '9']),
  playerHands: [hand(['10', '9'])],
  holeRevealed: false,
  dealerVisible: 2,
  reshuffled: false,
  choreographyDone: false,
  muted: false,
};

function commentary(overrides: Partial<DealerCommentaryInputs>) {
  return renderHook(() => useDealerCommentary({ ...BASE, ...overrides })).result.current;
}

describe('useDealerCommentary — az eredmény nem szivároghat a felfedés előtt', () => {
  it('a hole card fel fordítása előtt néma marad, még ismert eredménnyel is', () => {
    const { line } = commentary({ roundResults: winResult });
    expect(line).toBeNull();
  });

  it('a felfedés alatt csak a látható lapok összegét mondja, nem az eredményt', () => {
    const { line } = commentary({ roundResults: winResult, holeRevealed: true, dealerVisible: 2 });
    expect(line).toBe('Dealer has 17');
  });

  it('a dealer bust sem derül ki, amíg a lapok le vannak fordítva', () => {
    const { line } = commentary({
      roundResults: winResult,
      dealerHand: hand(['10', '6', '10'], { isBusted: true }),
      holeRevealed: true,
      dealerVisible: 2,
    });
    expect(line).toBe('Dealer has 16');
  });

  it('a koreográfia után kimondja az eredményt', () => {
    const { line } = commentary({
      roundResults: winResult,
      holeRevealed: true,
      dealerVisible: 4,
      choreographyDone: true,
    });
    expect(line).toBe('Player wins');
  });

  it('a koreográfia után a dealer bust is kimondásra kerül', () => {
    const { line } = commentary({
      roundResults: winResult,
      dealerHand: hand(['10', '6', '10'], { isBusted: true }),
      holeRevealed: true,
      dealerVisible: 3,
      choreographyDone: true,
    });
    expect(line).toBe('Dealer busts');
  });
});
