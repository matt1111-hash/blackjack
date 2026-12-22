import '@testing-library/jest-dom/vitest';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DealerFigure } from './DealerFigure';

describe('DealerFigure', () => {
  it('beszéd közben mozgatja a szájat', () => {
    const { container } = render(<DealerFigure name="MARCO" dealing={false} revealing={false} speaking />);
    expect(container.querySelector('.dealer-head__mouth')).toHaveClass('dealer-head__mouth--speaking');
  });

  it('csendben áll a száj', () => {
    const { container } = render(<DealerFigure name="MARCO" dealing={false} revealing={false} />);
    expect(container.querySelector('.dealer-head__mouth')).not.toHaveClass('dealer-head__mouth--speaking');
  });
});
