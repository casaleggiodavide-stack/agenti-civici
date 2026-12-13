// Il promemoria da stampare o da portare al patronato: i conti fatti, le date e cosa
// controllare sull'estratto conto. Nessun dato personale: solo date, settimane e importi.

import { euro, lungo } from './regole.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** HTML del promemoria, oppure '' se mancano i conti. */
export function promemoria(e) {
  if (!e?.prestazione || !e.calcolo) return '';
  const nome = e.nome;
  const righe = [];
  righe.push(`<h3>Promemoria per la domanda di ${esc(nome)}</h3>`);
  righe.push(`<p>Conti fatti con le regole verificate il ${esc(lungo(e.verificato))} e i valori ${esc(e.calcolo.anno)} della circolare INPS 4/2026. È una stima: l'importo esatto lo calcola l'INPS sull'estratto conto contributivo.</p>`);
  righe.push('<ul>');
  for (const x of e.calcolo.righe) righe.push(`<li>${esc(x)}</li>`);
  if (e.durata) righe.push(`<li>Durata: ${esc(e.durata.testo)}${e.durata.dal ? `, dal ${esc(lungo(e.durata.dal))}` : ''}${e.durata.al ? ` al ${esc(lungo(e.durata.al))}` : ''}</li>`);
  if (e.totale) righe.push(`<li>Totale stimato: ${esc(euro(e.totale))} lordi</li>`);
  righe.push(`<li>Contributi figurativi per la pensione su ${esc(euro(e.calcolo.figurativi))} al mese</li>`);
  righe.push('</ul>');
  const date = e.scadenze.filter((s) => !s.scaduta);
  if (date.length) {
    righe.push('<p><b>Le date</b></p><ul>');
    for (const s of date) righe.push(`<li>${esc(lungo(s.data))}: ${esc(s.titolo)}</li>`);
    righe.push('</ul>');
  }
  righe.push('<p><b>Da controllare</b></p><ul>');
  righe.push(`<li>Le settimane (o i mesi) di contributi e la retribuzione nell'estratto conto contributivo su MyINPS.</li>`);
  righe.push(`<li>Che la data di fine del lavoro sia giusta: da lì partono i 68 giorni per la domanda.</li>`);
  for (const q of e.requisiti.filter((x) => x.esito !== 'si')) righe.push(`<li>${esc(q.titolo)}</li>`);
  righe.push('</ul>');
  return righe.join('\n');
}
