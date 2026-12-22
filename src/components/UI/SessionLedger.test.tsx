import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EMPTY_LEDGER } from '../../hooks/useRoundLedger';
import { SessionLedger, sparkPoints } from './SessionLedger';

describe('sparkPoints', () => {
  it('kevés pontnál üres görbe', () => {
    expect(sparkPoints([5])).toBe('');
    expect(sparkPoints([])).toBe('');
  });

  it('a minimum az aljára, a maximum a tetejére esik', () => {
    const points = sparkPoints([100, 50], 100, 10);
    const [first, last] = points.split(' ');
    expect(first).toBe('0.0,0.0'); // 100 = max → a görbe teteje (y = 0)
    expect(last).toBe('100.0,10.0'); // 50 = min → a görbe alja (y = 10)
  });

  it('egyenesen emelkedő adat monoton csökkenő y-t ad', () => {
    const ys = sparkPoints([1, 2, 3, 4], 30, 10)
      .split(' ')
      .map((point) => Number(point.split(',')[1]));
    for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeLessThan(ys[i - 1]);
  });
});

describe('SessionLedger', () => {
  afterEach(cleanup);

  it('üres főkönyvvel nem renderel', () => {
    const { container } = render(<SessionLedger ledger={EMPTY_LEDGER} />);
    expect(container.firstChild).toBeNull();
  });

  it('kör-jelek, nettó és comps-szint látszik', () => {
    const { container } = render(
      <SessionLedger
        ledger={{
          history: ['W', 'L', 'B', 'P'],
          profits: [100, -50, 250, 0],
          bankroll: [5000, 5100, 5050, 5300, 5300],
          net: 300,
          wagered: 600,
          tier: 'SILVER',
          tierProgress: 0.5,
        }}
      />,
    );
    expect(container.querySelectorAll('.session-ledger__mark')).toHaveLength(4);
    expect(container.querySelector('.session-ledger__net')).toHaveTextContent('+$300');
    expect(container.querySelector('.session-ledger__tier')).toHaveTextContent('SILVER');
    expect(container.querySelector('.session-ledger__fill')).toHaveStyle({ width: '50%' });
  });
});
