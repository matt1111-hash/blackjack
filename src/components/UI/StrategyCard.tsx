import { useEffect } from 'react';
import { buildStrategyChart, upcardLabel, UPCARD_COLUMNS, type StrategyRow } from '../../logic/strategyChart';
import './StrategyCard.css';

/** A tábla egyszer épül fel — a coach-dal közös forrásból. */
const CHART = buildStrategyChart();

interface StrategyCardProps {
  open: boolean;
  onClose: () => void;
}

function Section({ title, rows }: { title: string; rows: StrategyRow[] }) {
  return (
    <section className="strategy-card__section">
      <h3 className="strategy-card__section-title">{title}</h3>
      <div className="strategy-card__table" role="table" aria-label={title}>
        <div className="strategy-card__row strategy-card__row--head" role="row">
          <span className="strategy-card__label" />
          {UPCARD_COLUMNS.map((up) => (
            <span key={up} className="strategy-card__head" role="columnheader">
              {upcardLabel(up)}
            </span>
          ))}
        </div>
        {rows.map((row) => (
          <div className="strategy-card__row" role="row" key={row.label}>
            <span className="strategy-card__label" role="rowheader">
              {row.label}
            </span>
            {row.codes.map((code, index) => (
              <span key={index} className={`strategy-card__cell strategy-card__cell--${code}`} role="cell">
                {code}
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * A zseb-szabálykártya (wallet card): a teljes basic-strategy tábla —
 * ugyanabból a chart-logikából generálva, amit az edző használ, így a
 * kártya és a coach sosem mondhat ellent egymásnak.
 */
export function StrategyCard({ open, onClose }: StrategyCardProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="strategy-card" onClick={onClose} data-testid="strategy-card">
      <div
        className="strategy-card__panel"
        role="dialog"
        aria-modal="false"
        aria-label="Basic strategy card"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="strategy-card__head">
          <h2 className="strategy-card__title">BASIC STRATEGY</h2>
          <span className="strategy-card__rules">6 DECKS · S17 · DAS · NO SURRENDER</span>
          <button className="strategy-card__close" onClick={onClose} aria-label="Close strategy card">
            ×
          </button>
        </header>

        <Section title="HARD TOTALS" rows={CHART.hard} />
        <Section title="SOFT TOTALS" rows={CHART.soft} />
        <Section title="PAIRS" rows={CHART.pairs} />

        <footer className="strategy-card__foot">
          <span className="strategy-card__legend">
            <b className="strategy-card__cell--H">H</b> Hit
            <b className="strategy-card__cell--S">S</b> Stand
            <b className="strategy-card__cell--D">D</b> Double
            <b className="strategy-card__cell--X">X</b> Double/Stand
            <b className="strategy-card__cell--P">P</b> Split
          </span>
          <span className="strategy-card__note">5,5 = play as hard 10</span>
        </footer>
      </div>
    </div>
  );
}
