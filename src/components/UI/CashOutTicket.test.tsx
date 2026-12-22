import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CashOutTicket } from './CashOutTicket';

describe('CashOutTicket', () => {
  afterEach(cleanup);

  it('alapállapotban csak a CASH OUT chip látszik', () => {
    render(<CashOutTicket balance={5000} />);
    expect(screen.getByTestId('cashout-toggle')).toBeInTheDocument();
    expect(screen.queryByTestId('tito-ticket')).toBeNull();
  });

  it('kasszára kinyomtatódik a ticket az egyenleggel', () => {
    render(<CashOutTicket balance={4850} />);
    fireEvent.click(screen.getByTestId('cashout-toggle'));
    const ticket = screen.getByTestId('tito-ticket');
    // Az ezres elválasztó locale-függő (hu-HU: szóköz) — a számjámokat nézzük.
    expect(ticket.textContent).toMatch(/4[\u00a0\s,.]?850/);
    expect(ticket).toHaveTextContent('TITO TICKET');
    expect(ticket).toHaveTextContent('THANK YOU');
  });

  it('a ticket bezáródik a saját gombján', () => {
    render(<CashOutTicket balance={5000} />);
    fireEvent.click(screen.getByTestId('cashout-toggle'));
    fireEvent.click(screen.getByRole('button', { name: 'Close ticket' }));
    expect(screen.queryByTestId('tito-ticket')).toBeNull();
  });
});
