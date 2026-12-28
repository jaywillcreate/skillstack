// Downloads a ticket: one game's progress in a small file.
import { el } from './catalog.js';
import { ticket, ticketTaken } from './saves.js';

export function takeTicket(g) {
  const t = ticket(g);
  if (!t) return false;
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(t)], { type: 'application/json' })), download: `skillstack-${g.id}-ticket.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  ticketTaken(g);
  return true;
}
