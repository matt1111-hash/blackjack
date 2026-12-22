import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { neighborLine, NeighborSeats } from './NeighborSeats';

describe('neighborLine', () => {
  it('feszült felfedésnél visszatartott lélegzet', () => {
    expect(neighborLine({ tense: true, revealing: true, outcome: null })).toBe('Hold your breath…');
  });

  it('rutin felfedésre nem szól közbe', () => {
    expect(neighborLine({ tense: false, revealing: true, outcome: null })).toBeNull();
  });

  it('kimenet szerint reagál, blackjack a legerősebb', () => {
    expect(neighborLine({ tense: false, revealing: false, outcome: 'blackjack' })).toContain('Blackjack');
    expect(neighborLine({ tense: false, revealing: false, outcome: 'win' })).toBe('Nice hit!');
    expect(neighborLine({ tense: false, revealing: false, outcome: 'lose' })).toBe('Ouch…');
    expect(neighborLine({ tense: false, revealing: false, outcome: 'push' })).toBeNull();
  });
});

describe('NeighborSeats', () => {
  afterEach(cleanup);

  it('egy játszó és egy foglalt ülőt rajzol, dekoratívan', () => {
    const { container } = render(<NeighborSeats tense={false} revealing={false} outcome={null} />);
    expect(container.querySelector('.neighbor--player')).toBeInTheDocument();
    expect(container.querySelector('.neighbor--reserved')).toBeInTheDocument();
    expect(container.querySelector('.neighbor-seats')).toHaveAttribute('aria-hidden', 'true');
  });

  it('eseménynél megjelenik a buborék', () => {
    const { container } = render(<NeighborSeats tense={true} revealing={true} outcome={null} />);
    expect(container.querySelector('.neighbor--player')).toHaveClass('neighbor--talking');
    expect(container.querySelector('.neighbor__bubble')).toHaveTextContent('Hold your breath…');
  });

  it('csendben nincs beszélő osztály', () => {
    const { container } = render(<NeighborSeats tense={false} revealing={false} outcome={null} />);
    expect(container.querySelector('.neighbor--player')).not.toHaveClass('neighbor--talking');
  });
});
