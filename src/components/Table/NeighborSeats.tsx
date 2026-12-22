import { useEffect, useState } from 'react';
import './NeighborSeats.css';

/** Mire reagál a szomszéd: a kör kimenete (kifizetés után) vagy a feszült felfedés. */
export type NeighborOutcome = 'win' | 'lose' | 'blackjack' | 'push' | null;

export interface NeighborEvent {
  tense: boolean;
  revealing: boolean;
  outcome: NeighborOutcome;
}

/** A szomszéd mondandója a kör eseményeiből — tisztán tesztelhető. */
export function neighborLine({ tense, revealing, outcome }: NeighborEvent): string | null {
  if (outcome === 'blackjack') return 'Blackjack?! No way…';
  if (outcome === 'win') return 'Nice hit!';
  if (outcome === 'lose') return 'Ouch…';
  if (revealing && tense) return 'Hold your breath…';
  return null;
}

/** Meddig látszik a buborék (ms). */
export const NEIGHBOR_BUBBLE_MS = 2600;

/**
 * Élő asztal (10): a félhold nem lehet üres — balra egy játszó szomszéd,
 * jobbra egy foglalt ülés. Csak díszlet: nem játszik valódi kézzel, de
 * reagál a kör drámai pillanataira, ettől lesz az asztal társas tér.
 */
export function NeighborSeats({ tense, revealing, outcome }: NeighborEvent) {
  const line = neighborLine({ tense, revealing, outcome });
  const [bubble, setBubble] = useState<{ line: string | null; visible: boolean }>({
    line: null,
    visible: false,
  });

  // Új mondás: render-időben tükrözzük (dokumentált React minta), így nincs
  // szinkron setState az effectben.
  if (bubble.line !== line) {
    setBubble({ line, visible: Boolean(line) });
  }

  useEffect(() => {
    if (!bubble.visible || bubble.line === null) return;
    const timer = window.setTimeout(() => {
      setBubble((prev) => (prev.line === bubble.line ? { ...prev, visible: false } : prev));
    }, NEIGHBOR_BUBBLE_MS);
    return () => window.clearTimeout(timer);
  }, [bubble]);

  const visibleLine = bubble.visible ? bubble.line : null;

  return (
    <div className="neighbor-seats" aria-hidden="true">
      <div className={`neighbor neighbor--player ${visibleLine ? 'neighbor--talking' : ''}`}>
        <div className="neighbor__bubble">{visibleLine ?? ''}</div>
        <div className="neighbor__avatar">
          <span className="neighbor__initial">V</span>
        </div>
        <div className="neighbor__chips">
          <span className="neighbor__chip neighbor__chip--5" />
          <span className="neighbor__chip neighbor__chip--25" />
          <span className="neighbor__chip neighbor__chip--5" />
        </div>
        <div className="neighbor__plaque">VERA · $35</div>
      </div>

      <div className="neighbor neighbor--reserved">
        <div className="neighbor__avatar neighbor__avatar--reserved">RESERVED</div>
        <div className="neighbor__plaque">SEAT 3</div>
      </div>
    </div>
  );
}
