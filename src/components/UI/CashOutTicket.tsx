import { useState } from 'react';
import './CashOutTicket.css';

interface CashOutTicketProps {
  balance: number;
}

/**
 * Kassza (kör-napló csomag): a CASH OUT chip megnyomására kinyomtatódik a
 * TITO-ticket — a kifizetés rituáléja, amivel az ülés szépen lezárul.
 */
export function CashOutTicket({ balance }: CashOutTicketProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="cashout">
      <button
        className="console-chip"
        onClick={() => setOpen(true)}
        data-testid="cashout-toggle"
        title="Print cash out ticket"
      >
        CASH OUT
      </button>

      {open && (
        <div className="cashout__backdrop" onClick={() => setOpen(false)}>
          <div
            className="tito-ticket"
            role="dialog"
            aria-label="Cash out ticket"
            data-testid="tito-ticket"
            onClick={(event) => event.stopPropagation()}
          >
            <b className="tito-ticket__star">★ TITO TICKET ★</b>
            <span className="tito-ticket__dash" aria-hidden="true" />
            <span className="tito-ticket__row">
              CASHOUT&nbsp;&nbsp;<b>${balance.toLocaleString()}</b>
            </span>
            <span className="tito-ticket__row">TABLE&nbsp;&nbsp;BJ-07&nbsp;&nbsp;SEAT&nbsp;3</span>
            <span className="tito-ticket__row">{new Date().toLocaleDateString()}</span>
            <span className="tito-ticket__dash" aria-hidden="true" />
            <span className="tito-ticket__thanks">THANK YOU — PLAY AGAIN</span>
            <button className="tito-ticket__close" onClick={() => setOpen(false)} aria-label="Close ticket">
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
