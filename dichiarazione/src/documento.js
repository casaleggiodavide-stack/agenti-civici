// Il promemoria stampabile di «Il 730 senza perdere soldi»: la lista delle ricevute da cercare,
// voce per voce, con il pagamento richiesto e le scadenze. Nessun dato personale: solo le voci e,
// se li hai scritti, gli importi.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { promemoria, euro } from './regole.js';

const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * HTML del promemoria.
 * @param {object} esito  il risultato di calcola()
 * @param {{ tutte?: boolean }} o  tutte: anche le voci senza importo (la lista completa da spuntare)
 */
export function promemoriaHtml(esito, { tutte = true } = {}) {
  const gruppi = promemoria(esito)
    .map((g) => ({ ...g, voci: g.voci.filter((v) => tutte || v.spesa > 0) }))
    .filter((g) => g.voci.length);
  const scad = (esito?.scadenze || []).filter((s) => !s.scaduta).slice(0, 7);
  const intesta = `<p class="oggetto">Le ricevute da cercare per la dichiarazione ${esc(String(esito?.dichiarazione || 2027))} (spese del ${esc(String(esito?.anno || 2026))})</p>
    <p>Spunta ogni voce quando hai trovato i documenti. Conservali finché l'Agenzia delle Entrate può fare controlli: fino al 31 dicembre del quinto anno dopo la dichiarazione.</p>`;
  const corpo = gruppi.map((g) => `<p><b>${esc(g.titolo)}</b></p>
    <ul class="spunte">${g.voci.map((v) => `<li><span aria-hidden="true">☐</span> <b>${esc(v.etichetta)}</b>${v.spesa ? ` (hai scritto ${esc(euro(v.spesa))})` : ''}: ${esc(v.aliquota)}, ${esc(v.tetto)}.<br>
      Documenti: ${v.documenti.map(esc).join(' ')}<br>
      Pagamento: ${esc(v.pagamento)}</li>`).join('')}</ul>`).join('');
  const date = scad.length ? `<p><b>Le date</b></p><ul>${scad.map((s) => `<li>${esc(lungo(s.data))}: ${esc(s.titolo)}.</li>`).join('')}</ul>` : '';
  return `${intesta}${corpo || '<p>Nessuna voce con un importo: scegli «tutta la lista» per stamparla intera.</p>'}${date}`;
}
