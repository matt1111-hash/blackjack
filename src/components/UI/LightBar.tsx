import type { GamePhase } from '../../types';
import './LightBar.css';

export interface LightBarState {
  label: string;
  /** A sáv fizikailag kigyullad-e (piros izzók). */
  lit: boolean;
}

/**
 * Az asztal fény-sávja (07): a kaszinó klasszikus „PLACE YOUR BETS /
 * NO MORE BETS” táblája. Állapota tisztán a fázisból és az osztás-folyamatból
 * számolódik — nincs saját időzítés.
 */
export function lightBarState(phase: GamePhase, dealing: boolean): LightBarState {
  if (dealing) return { label: 'NO MORE BETS', lit: true };
  if (phase === 'betting') return { label: 'PLACE YOUR BETS', lit: false };
  if (phase === 'insurance') return { label: 'INSURANCE?', lit: true };
  return { label: 'GOOD LUCK', lit: false };
}

interface LightBarProps {
  phase: GamePhase;
  /** Osztás/felfedés zajlik — a tétvétel le van zárva. */
  dealing: boolean;
}

/** Fizikai fény-sáv a pult tetején: kettős izzó + gravírozott felirat. */
export function LightBar({ phase, dealing }: LightBarProps) {
  const { label, lit } = lightBarState(phase, dealing);
  return (
    <div className={`light-bar ${lit ? 'light-bar--lit' : ''}`} aria-hidden="true">
      <span className="light-bar__lamp" />
      <span className="light-bar__text">{label}</span>
      <span className="light-bar__lamp" />
    </div>
  );
}
