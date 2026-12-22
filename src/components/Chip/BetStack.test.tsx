import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BetStack } from './BetStack';

describe('BetStack', () => {
  afterEach(cleanup);

  it('a nagy címlet kerül alulra, a zsetonok látható sorrendben', () => {
    const { container } = render(<BetStack amount={125} />);
    const chips = container.querySelectorAll<HTMLElement>('.bet-stack__chip');
    expect(chips).toHaveLength(2);
    expect(chips[0]).toHaveTextContent('$100');
    expect(chips[1]).toHaveTextContent('$25');
  });

  it('legfeljebb 12 zsetont rajzol, a többlet nem töri a layoutot', () => {
    const { container } = render(<BetStack amount={6500} />);
    expect(container.querySelectorAll('.bet-stack__chip')).toHaveLength(12);
  });

  it('a kifizetés az osztó tálcájáról jön (forrás-osztály)', () => {
    const { container } = render(<BetStack amount={50} source="dealer" />);
    expect(container.querySelector('.bet-stack')).toHaveClass('bet-stack--dealer');
  });

  it('összeg-címke a stack alatt', () => {
    const { container } = render(<BetStack amount={125} />);
    expect(container.querySelector('.bet-stack__amount')).toHaveTextContent('$125');
  });
});
