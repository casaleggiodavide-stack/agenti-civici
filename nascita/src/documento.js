// Le lettere al datore di lavoro e il promemoria delle domande. Nome, datore e luogo li scrive
// la persona e restano nel browser; se mancano, al loro posto c'è uno spazio da completare a mano.

import { lungo, giorniLavorativi } from './regole.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const o = (v, segnaposto) => (v ? esc(v) : `<span class="campo-vuoto">[${esc(segnaposto)}]</span>`);
const oggiLungo = (oggi) => lungo(oggi);

/**
 * Comunicazione del congedo di paternità obbligatorio (art. 27-bis, comma 6: per iscritto,
 * almeno 5 giorni prima). '' se il congedo non spetta.
 */
export function letteraPaternita(r, e, oggi) {
  const p = e?.paternita;
  if (!p || p.spetta !== 'si') return '';
  const dal = p.scelti?.dal, al = p.scelti?.al;
  const nascita = e.evento === 'parto'
    ? (e.stimata ? `la cui nascita è prevista per il ${lungo(e.riferimento)} (data presunta del parto)` : `nato il ${lungo(e.riferimento)}`)
    : `entrato in famiglia il ${lungo(e.riferimento)}`;
  const periodo = dal
    ? (al && al !== dal ? `dal ${lungo(dal)} al ${lungo(al)} (${giorniLavorativi(dal, al)} giorni lavorativi)` : `il ${lungo(dal)}`)
    : '<span class="campo-vuoto">[indica i giorni]</span>';
  return [
    `<p class="destra">Spett.le ${o(r.datore, 'datore di lavoro')}<br>Ufficio del personale</p>`,
    `<p class="oggetto">Oggetto: comunicazione dei giorni di congedo di paternità obbligatorio (art. 27-bis, d.lgs. 151/2001)</p>`,
    `<p>Io sottoscritto/a ${o(r.nome, 'nome e cognome')}, dipendente di codesta azienda, genitore del bambino ${nascita},</p>`,
    `<p>comunico che fruirò del congedo di paternità obbligatorio di ${p.giorni} giorni lavorativi previsto dall'art. 27-bis del d.lgs. 151/2001 nei seguenti giorni: ${periodo}.${p.giorni === 20 ? ' Si tratta di parto plurimo.' : ''}</p>`,
    `<p>La comunicazione è inviata con almeno cinque giorni di anticipo, come previsto dal comma 6 dello stesso articolo. Il congedo è fruibile tra il ${lungo(p.dal)} e il ${lungo(p.al)}; mi riservo di comunicare per iscritto gli eventuali giorni restanti.</p>`,
    `<p>${o(r.luogo, 'luogo')}, ${esc(oggiLungo(oggi))}</p>`,
    `<p class="destra">Firma<br><br>______________________</p>`,
  ].join('\n');
}

/**
 * Richiesta di congedo parentale (art. 32, comma 3: preavviso di almeno 5 giorni, 2 se a ore,
 * con inizio e fine). '' se nessun genitore dipendente.
 */
export function letteraParentale(r, e, oggi) {
  const chi = e?.parentaleScelto?.chi || r.parentale_chi;
  const x = (e?.parentale || []).find((p) => p.regime === 'dipendente' && (!chi || p.chi === chi)) || (e?.parentale || []).find((p) => p.regime === 'dipendente');
  if (!x) return '';
  const dal = e.parentaleScelto?.dal, al = e.parentaleScelto?.al;
  const nascita = e.evento === 'parto'
    ? (e.stimata ? `con nascita prevista il ${lungo(e.riferimento)}` : `nato il ${lungo(e.riferimento)}`)
    : `entrato in famiglia il ${lungo(e.riferimento)}`;
  const ore = r.parentale_ore === true;
  return [
    `<p class="destra">Spett.le ${o(r.datore, 'datore di lavoro')}<br>Ufficio del personale</p>`,
    `<p class="oggetto">Oggetto: richiesta di congedo parentale (artt. 32 e 34, d.lgs. 151/2001)</p>`,
    `<p>Io sottoscritto/a ${o(r.nome, 'nome e cognome')}, dipendente di codesta azienda, genitore del bambino ${nascita},</p>`,
    `<p>comunico che intendo fruire del congedo parentale ${ore ? 'su base oraria ' : ''}dal ${dal ? esc(lungo(dal)) : '<span class="campo-vuoto">[giorno di inizio]</span>'} al ${al ? esc(lungo(al)) : '<span class="campo-vuoto">[giorno di fine]</span>'}.</p>`,
    `<p>Il preavviso rispetta il termine di ${ore ? 'due' : 'cinque'} giorni dell'art. 32, comma 3. Ho presentato (o presenterò prima dell'inizio) la domanda di indennità all'INPS${x.lavoro === 'dipendente_pubblica' ? ', o a codesta amministrazione secondo le sue procedure' : ''}.</p>`,
    `<p>${o(r.luogo, 'luogo')}, ${esc(oggiLungo(oggi))}</p>`,
    `<p class="destra">Firma<br><br>______________________</p>`,
  ].join('\n');
}

/** Il promemoria delle domande, con quando farle: da stampare o portare al patronato. */
export function promemoria(e) {
  if (!e?.domande?.length) return '';
  const righe = [`<h3>Le domande per ${e.evento === 'parto' ? 'la nascita' : 'l\'arrivo'} del bambino</h3>`];
  righe.push(`<p>Calcolate con le regole verificate il ${esc(lungo(e.verificato))}${e.stimata ? ', sulla data presunta del parto: dopo la nascita ricalcola le date' : ''}.</p>`);
  righe.push('<ol>');
  for (const d of e.domande) righe.push(`<li><b>${esc(d.titolo)}</b>. ${esc(d.chi)}. ${esc(d.quando)}.</li>`);
  righe.push('</ol>');
  const futuri = (e.scadenze || []).filter((s) => !s.scaduta && s.tipo === 'termine');
  if (futuri.length) {
    righe.push('<p><b>Le scadenze</b></p><ul>');
    for (const s of futuri) righe.push(`<li>${esc(lungo(s.data))}: ${esc(s.titolo)}${s.stimata ? ' (stimata)' : ''}</li>`);
    righe.push('</ul>');
  }
  return righe.join('\n');
}
