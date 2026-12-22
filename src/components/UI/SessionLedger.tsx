import type { RoundLedgerState } from '../../hooks/useRoundLedger';
import './SessionLedger.css';

/** Sparkline mérete (viewBox). */
const SPARK_W = 64;
const SPARK_H = 14;

/** Bankroll-görbe SVG polyline pontjai — tiszta függvény, 0..w × 0..h közé normalizálva. */
export function sparkPoints(bankroll: number[], width = SPARK_W, height = SPARK_H): string {
  if (bankroll.length < 2) return '';
  const min = Math.min(...bankroll);
  const max = Math.max(...bankroll);
  const span = max - min || 1;
  return bankroll
    .map((value, index) => {
      const x = (index / (bankroll.length - 1)) * width;
      const y = height - ((value - min) / span) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

function signedNet(net: number): string {
  return net > 0 ? `+$${net.toLocaleString()}` : net < 0 ? `−$${(-net).toLocaleString()}` : '±$0';
}

/**
 * A session „főkönyve” a pulton (kör-napló): az elmúlt körök jelei, a nettó,
 * a bankroll sparkline-ja és a comps-szint mérője — az élő asztal emlékezete.
 */
export function SessionLedger({ ledger }: { ledger: RoundLedgerState }) {
  if (ledger.history.length === 0) return null;

  return (
    <div className="session-ledger" aria-label="Round ledger" data-testid="session-ledger">
      <div className="session-ledger__dots">
        {ledger.history.map((mark, index) => (
          <span key={index} className={`session-ledger__mark session-ledger__mark--${mark}`}>
            {mark === 'B' ? 'BJ' : mark}
          </span>
        ))}
      </div>
      <div className="session-ledger__figures">
        <span
          className={`session-ledger__net ${
            ledger.net > 0 ? 'session-ledger__net--up' : ledger.net < 0 ? 'session-ledger__net--down' : ''
          }`}
        >
          {signedNet(ledger.net)}
        </span>
        <svg className="session-ledger__spark" viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} aria-hidden="true">
          <polyline points={sparkPoints(ledger.bankroll)} />
        </svg>
      </div>
      <div className="session-ledger__comps">
        <span className="session-ledger__tier">{ledger.tier}</span>
        <span className="session-ledger__bar">
          <span className="session-ledger__fill" style={{ width: `${Math.round(ledger.tierProgress * 100)}%` }} />
        </span>
      </div>
    </div>
  );
}
