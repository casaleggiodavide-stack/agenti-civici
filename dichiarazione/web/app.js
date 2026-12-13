// Interfaccia di «Il 730 senza perdere soldi». Tutto gira nel browser: le risposte restano
// sul dispositivo e nell'indirizzo della pagina non va nessun dato.

import { $, $$, esc, copia, stampa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE, daRisposte } from '../src/domande.js';
import { calcola, testo, euro, VOCI, GRUPPI, VERIFICATO } from '../src/regole.js';
import { promemoriaHtml } from '../src/documento.js';

const ESEMPI = {
  famiglia: { anno: '2026', reddito: 38000, tracciabile: true, sanitarie: 1400, scuola: 1300, scuola_n: 2, sport: 450, sport_n: 2, mutuo: 2200, trasporti: 300 },
  studente: { anno: '2026', reddito: 45000, tracciabile: true, sanitarie: 600, universita: 2100, universita_tipo: 'statale', affitto_studenti: 4800 },
  giovane: { anno: '2026', reddito: 14000, tracciabile: true, affitto_tipo: 'giovani', affitto_canone: 6600, affitto_mesi: 12, sanitarie: 300, veterinario: 400 },
  cura: { anno: '2026', reddito: 28000, tracciabile: true, sanitarie: 3200, ausili: 900, badante: 6000, colf: 1300, funerali: 3500, funerali_n: 1 },
  alto: { anno: '2026', reddito: 130000, figli_carico: 1, figlio_disabile: false, tracciabile: true, sanitarie: 2500, scuola: 1000, scuola_n: 1, mutuo: 3500, mutuo_dal_2025: true, ass_vita: 600, polizze_dal_2025: true, ets: 1000, ets_odv: false, previdenza: 6000, altri_oneri: 4000 },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'dichiarazione-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const STATI = { si: 'Spetta', forse: 'Da verificare', dato: 'Serve un dato', no: 'Non spetta' };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${id}">Rispondi: ${esc(NOMI[id])}</button>` : '');
const quanto = (v) => (v.tipo === 'deduzione' ? v.deduzione : v.detrazione);
let tutteNelPromemoria = true;

// ---------- tabella delle voci, ordinabile ----------
let ordine = { col: 'recupero', giu: true };
const COLONNE = [['etichetta', 'Voce'], ['spesa', 'Spesa', 1], ['percentuale', 'Quanto', 1], ['ammessa', 'Conta', 1], ['recupero', 'Detrazione o deduzione', 1], ['stato', 'Esito']];
function tabella(voci) {
  const righe = voci.map((v) => ({ ...v, percentuale: v.tipo === 'deduzione' ? 'dal reddito' : v.tipo === 'affitto' ? 'fissa' : `${v.aliquota}%`, recupero: quanto(v) }))
    .sort((a, b) => {
      const x = a[ordine.col] ?? -1, y = b[ordine.col] ?? -1;
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return ordine.giu ? -r : r;
    });
  const cella = (v, [k, , n]) => {
    let t = v[k];
    if (['spesa', 'ammessa', 'recupero'].includes(k)) t = t ? euro(t) : '–';
    else if (k === 'stato') t = STATI[t] || t;
    return `<td${n ? ' class="num"' : ''}>${esc(t)}</td>`;
  };
  return `<div class="scorri-x"><table class="tab-voci">
    <thead><tr>${COLONNE.map(([k, nome, n]) => `<th${n ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(nome)}</button></th>`).join('')}</tr></thead>
    <tbody>${righe.map((v) => `<tr data-stato="${v.stato}">${COLONNE.map((c) => cella(v, c)).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function pannelloVoci(e) {
  if (!e.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Voce per voce</div><h2 id="t-voci">Percentuale, tetto e chi può detrarre</h2>
    ${tabella(e.voci)}
    <ul class="controlli">${e.voci.map((v) => { const [c, s] = SEGNI[v.stato] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(v.etichetta)}${quanto(v) ? `: ${esc(euro(quanto(v)))} ${v.tipo === 'deduzione' ? 'di deduzione' : 'di detrazione'}` : ''}</b><small>Tetto: ${esc(v.tetto)}. ${esc(v.motivo || '')} Chi: ${esc(v.chi)} Pagamento: ${esc(v.pagamento)}${v.alternativa ? ` In alternativa: deduzione di ${esc(euro(v.alternativa.deduzione))}, circa ${esc(euro(v.alternativa.risparmio))} di imposta.` : ''}${v.norma ? ` <a href="${esc(v.norma.url)}" target="_blank" rel="noopener">Norma</a>` : ''}</small></div></li>`; }).join('')}</ul>
  </section>`;
}

function numeri(e) {
  const t = e.totale;
  if (!t?.recupero && !t?.deduzioni) return '';
  const n = [];
  if (t.detrazioni) n.push(['Detrazioni', euro(t.detrazioni), 'tolte dall\'imposta']);
  if (t.deduzioni) n.push(['Deduzioni', euro(t.deduzioni), t.risparmioDeduzioni !== null ? `circa ${euro(t.risparmioDeduzioni)} di imposta in meno` : 'tolte dal reddito: scrivi il reddito per sapere quanto valgono']);
  if (e.limite?.applicato) n.push(['Perse per il limite oltre 75.000 euro', euro(e.limite.persa), `tetto delle spese: ${euro(e.limite.tetto)}`]);
  if (e.riduzione?.persa) n.push(['Perse oltre 120.000 euro', euro(e.riduzione.persa), 'detrazioni al 19% ridotte']);
  if (e.taglio?.importo) n.push(['Taglio oltre 200.000 euro', euro(e.taglio.importo), 'sulle detrazioni al 19%']);
  return `<section class="pannello"><div class="occhiello">I conti</div><dl class="numeri">${n.map(([a, b, d]) => `<div><dt>${esc(a)}</dt><dd><b>${esc(b)}</b>${d ? `<small>${esc(d)}</small>` : ''}</dd></div>`).join('')}</dl>
    ${e.limite ? `<p class="aiuto">${esc(e.limite.testo)}</p>` : ''}</section>`;
}

/** Le voci della lista ancora vuote: è lì che si perdono i soldi. */
function dimenticate(e, r) {
  const scritte = new Set(e.voci.map((v) => v.id));
  const prima = { affitto: 'affitto_tipo', assicurazioni: 'ass_vita' };
  const gruppi = Object.entries(GRUPPI).map(([g, titolo]) => [titolo, Object.entries(VOCI).filter(([id, d]) => d.gruppo === g && !scritte.has(id))]).filter(([, l]) => l.length);
  if (!gruppi.length) return '';
  return `<section class="pannello" aria-labelledby="t-dim"><div class="occhiello">Spesso dimenticate</div><h2 id="t-dim">${e.voci.length ? 'Le voci che non hai ancora scritto' : 'La lista da controllare'}</h2>
    <p class="aiuto">Una per una: se l'hai pagata${r.anno === '2025' ? ' nel 2025' : ' nel 2026'}, scrivi l'importo.</p>
    ${gruppi.map(([t, l]) => `<p class="gruppo-dim"><b>${esc(t)}</b></p><ul class="lista-dim">${l.map(([id, d]) => `<li><button type="button" class="vai-a" data-vai="${prima[id] || id}">${esc(d.etichetta)}</button> <small>${esc(d.tetto)}</small></li>`).join('')}</ul>`).join('')}
  </section>`;
}

function pannelloPromemoria(e) {
  const html = promemoriaHtml(e, { tutte: tutteNelPromemoria });
  return `<section class="pannello" aria-labelledby="t-prom"><div class="occhiello">Da stampare</div><h2 id="t-prom">Il promemoria delle ricevute da cercare</h2>
    <div class="schede-lettere" role="tablist">
      <button type="button" role="tab" aria-selected="${tutteNelPromemoria}" data-promemoria="tutte">Tutta la lista</button>
      <button type="button" role="tab" aria-selected="${!tutteNelPromemoria}" data-promemoria="mie">Solo le voci che hai scritto</button>
    </div>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="stampa">Stampa o salva in PDF</button>
      <button type="button" class="btn" id="copia">Copia il riepilogo per il CAF</button>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = calcola({ ...daRisposte(r) });
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${e.verdetto.tono}">
      <div class="occhiello">Spese pagate nel ${e.anno}, dichiarazione ${e.dichiarazione}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${numeri(e)}
    ${pannelloVoci(e)}
    ${e.voci.length ? `<section class="pannello" aria-labelledby="t-req"><div class="occhiello">Il nostro controllo</div><h2 id="t-req">Le condizioni, una per una</h2>
      <ul class="controlli">${e.requisiti.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${vai(m.dato)}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${dimenticate(e, r)}
    <section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Le date della dichiarazione ${e.dichiarazione}</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Il 730 senza perdere soldi.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>
    ${e.avvertenze.length ? `<section class="pannello"><div class="occhiello">Da sapere</div><ul class="passi">${e.avvertenze.map((a) => `<li><b>${esc(a.titolo)}</b>. ${esc(a.testo)}</li>`).join('')}</ul></section>` : ''}
    ${pannelloPromemoria(e)}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine = { col: k, giu: ordine.col === k ? !ordine.giu : !['etichetta', 'stato'].includes(k) };
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $$('[data-promemoria]').forEach((b) => b.addEventListener('click', () => {
    tutteNelPromemoria = b.dataset.promemoria === 'tutte';
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  $('#copia')?.addEventListener('click', () => copia(testo(e), $('#esito-copia')));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
