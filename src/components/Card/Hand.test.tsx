import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mockCard } from '../../test-utils';
import { Hand } from './Hand';

const cards = [mockCard('A', 'spades'), mockCard('K', 'hearts', false), mockCard('5')];

describe('Hand', () => {
  afterEach(cleanup);

  it('minden lap saját wrapperben ül, tulajdonos-osztállyal', () => {
    const { container } = render(<Hand cards={cards} owner="player" />);
    expect(container.querySelectorAll('.hand__card-wrapper')).toHaveLength(3);
    expect(container.querySelector('.hand')).toHaveClass('hand--player');
  });

  it('a hole card emelése lift-osztályt kap (peek előjele)', () => {
    const { container } = render(<Hand cards={cards} owner="dealer" flipHole liftHole />);
    const wrappers = container.querySelectorAll<HTMLElement>('.hand__card-wrapper');
    expect(wrappers[1].firstElementChild).toHaveClass('hand__lift--up');
  });

  it('emelés nélkül nincs lift-osztály', () => {
    const { container } = render(<Hand cards={cards} owner="dealer" flipHole />);
    expect(container.querySelector('.hand__lift--up')).toBeNull();
  });
});
