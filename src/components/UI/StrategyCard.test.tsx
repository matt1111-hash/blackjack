import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StrategyCard } from './StrategyCard';
import { buildStrategyChart, UPCARD_COLUMNS } from '../../logic/strategyChart';

describe('StrategyCard', () => {
  afterEach(cleanup);

  it('csukva nem renderel semmit', () => {
    const { container } = render(<StrategyCard open={false} onClose={() => {}} />);
    expect(container.firstChild).toBeNull();
  });

  it('nyitva mindhárom szekció teljes sorral renderel', () => {
    const chart = buildStrategyChart();
    const { container } = render(<StrategyCard open onClose={() => {}} />);
    for (const section of ['HARD TOTALS', 'SOFT TOTALS', 'PAIRS']) {
      expect(container.querySelector(`[aria-label="${section}"]`)).toBeInTheDocument();
    }
    const rows = container.querySelectorAll('.strategy-card__row:not(.strategy-card__row--head)');
    const expected = chart.hard.length + chart.soft.length + chart.pairs.length;
    expect(rows).toHaveLength(expected);
    const cells = container.querySelectorAll('.strategy-card__cell');
    expect(cells).toHaveLength(expected * UPCARD_COLUMNS.length);
  });

  it('az Escape bezárja, a panel-kattintás nem', () => {
    const onClose = vi.fn();
    const { container } = render(<StrategyCard open onClose={onClose} />);
    fireEvent.click(container.querySelector('.strategy-card__panel') as HTMLElement);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('backdrop-kattintás bezárja', () => {
    const onClose = vi.fn();
    const { getByTestId } = render(<StrategyCard open onClose={onClose} />);
    fireEvent.click(getByTestId('strategy-card'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
