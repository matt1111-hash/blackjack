import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LightBar, lightBarState } from './LightBar';

describe('lightBarState', () => {
  it('tétvételkor hív, de sötétben', () => {
    expect(lightBarState('betting', false)).toEqual({ label: 'PLACE YOUR BETS', lit: false });
  });

  it('osztás közben zár és kigyullad', () => {
    expect(lightBarState('betting', true)).toEqual({ label: 'NO MORE BETS', lit: true });
    expect(lightBarState('playing', true)).toEqual({ label: 'NO MORE BETS', lit: true });
  });

  it('biztosítás is gyújt, játék közben semleges', () => {
    expect(lightBarState('insurance', false)).toEqual({ label: 'INSURANCE?', lit: true });
    expect(lightBarState('playing', false)).toEqual({ label: 'GOOD LUCK', lit: false });
    expect(lightBarState('finished', false)).toEqual({ label: 'GOOD LUCK', lit: false });
  });
});

describe('LightBar', () => {
  afterEach(cleanup);

  it('kigyullad osztás közben', () => {
    const { container } = render(<LightBar phase="playing" dealing />);
    expect(container.querySelector('.light-bar')).toHaveClass('light-bar--lit');
    expect(container.querySelector('.light-bar__text')).toHaveTextContent('NO MORE BETS');
  });

  it('sötét marad tétvételkor', () => {
    const { container } = render(<LightBar phase="betting" dealing={false} />);
    expect(container.querySelector('.light-bar')).not.toHaveClass('light-bar--lit');
    expect(container.querySelector('.light-bar__text')).toHaveTextContent('PLACE YOUR BETS');
  });
});
