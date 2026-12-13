// Interfaccia di «Comprare casa: tasse e controlli». Tutto gira nel browser: le risposte
// restano sul dispositivo e nell'indirizzo della pagina non va nessun dato.

import { $, $$, esc, eur, copia, stampa, mailto, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaAcquisto, testo, alla, VERIFICATO, FONTI } from '../src/regole.js';
import { TITOLI, oggetto, letteraVenditore, promemoriaNotaio } from '../src/documento.js';

const ESEMPI = {
  privato: { venditore: 'privato', prezzo: 220000, categoria: 'A/2', rendita: 650, pertinenza: false, prezzo_valore: true, prima_casa: true, residenza: 'gia', altra_casa_comune: false, altra_casa_agevolata: false, data_rogito: '2027-03-15', mutuo: 190000, tasso: 3.2, durata: 25, eta: 31, categoria_fondo: 'under36', isee: 28000, proprietario_altri: false, oneri: 12000, provvigione_percento: 3, data_preliminare: '2027-01-20', caparra: 20000, tipo_caparra: 'confirmatoria' },
  costruttore: { venditore: 'impresa_iva', prezzo: 310000, categoria: 'A/2', pertinenza: true, pertinenze_stessa_categoria: false, prima_casa: true, residenza: 'entro18', altra_casa_comune: false, altra_casa_agevolata: false, data_rogito: '2027-04-30', mutuo: 200000, tasso: 3, durata: 30, eta: 40, categoria_fondo: 'nessuna' },
  seconda: { venditore: 'privato', prezzo: 150000, categoria: 'A/3', rendita: 480, pertinenza: false, prezzo_valore: true, prima_casa: false, provvigione_percento: 3 },
  cambio: { venditore: 'privato', prezzo: 340000, categoria: 'A/2', rendita: 1100, pertinenza: true, rendita_pertinenze: 150, pertinenze_stessa_categoria: false, prezzo_valore: true, prima_casa: true, residenza: 'gia', altra_casa_comune: true, altra_casa_agevolata: true, vendo_vecchia: true, data_rogito: '2027-02-10', venduta_agevolata: false },
  famiglia: { venditore: 'privato', prezzo: 260000, categoria: 'A/3', rendita: 720, pertinenza: false, prezzo_valore: true, prima_casa: true, residenza: 'gia', altra_casa_comune: false, altra_casa_agevolata: false, mutuo: 230000, tasso: 3.1, durata: 30, eta: 41, categoria_fondo: 'numerosa', figli_under21: 4, isee: 38000, proprietario_altri: false, oneri: 15000 },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'comprare-casa-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-nd', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const link = (f) => (f ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo.split(':')[0])}</a>` : '');
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${id}">Rispondi: ${esc(NOMI[id])}</button>` : '');
const voceLista = (esito, titolo, testoV, extra = '') => { const [c, s] = SEGNI[esito] || SEGNI.info; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(titolo)}</b><small>${esc(testoV)}${extra}</small></div></li>`; };

function pannelloConfronto(c, scelto) {
  if (!c?.senza || c.senza.totale === null) return '';
  const col = (x) => (x ? x : null);
  const righe = [
    ['Come si paga', (x) => `${x.regime === 'iva' ? 'IVA' : 'Registro'} ${x.aliquota}%`],
    ['Su quanto', (x) => (x.base === null ? '–' : `${eur(x.base)}${x.base_tipo === 'catastale' ? '<small>valore catastale</small>' : ''}`)],
    [c.senza.regime === 'iva' ? 'IVA' : 'Registro', (x) => eur(x.regime === 'iva' ? x.iva : x.registro)],
    [c.senza.regime === 'iva' ? 'Registro' : '', (x) => (x.regime === 'iva' ? eur(x.registro) : '')],
    ['Ipotecaria', (x) => eur(x.ipotecaria)],
    ['Catastale', (x) => eur(x.catastale)],
    ['Totale', (x) => `<b>${eur(x.totale)}</b>`],
  ].filter(([n]) => n);
  const con = col(c.con);
  return `<section class="pannello" aria-labelledby="t-conf"><div class="occhiello">Le imposte</div><h2 id="t-conf">Con e senza agevolazione prima casa</h2>
    <div class="scorri-x"><table class="tab-conti">
      <thead><tr><th></th>${con ? `<th class="num"${scelto === con ? ' data-scelto' : ''}>Prima casa</th>` : ''}<th class="num"${scelto === c.senza ? ' data-scelto' : ''}>Altrimenti</th></tr></thead>
      <tbody>${righe.map(([n, f]) => `<tr><td>${esc(n)}</td>${con ? `<td class="num">${con.totale === null ? '–' : f(con)}</td>` : ''}<td class="num">${f(c.senza)}</td></tr>`).join('')}</tbody>
    </table></div>
    ${c.risparmio ? `<p class="aiuto">Con l'agevolazione risparmi <b>${esc(eur(c.risparmio))}</b>.</p>` : ''}
    <p class="aiuto">Le imposte le calcola il notaio e le versa con il rogito. ${[...new Set([...(c.con?.fonti || []), ...c.senza.fonti])].map((id) => link(FONTI[id])).join(' · ')}</p>
  </section>`;
}

function pannelloRequisiti(e) {
  if (!e.requisiti.length) return '';
  return `<section class="pannello" aria-labelledby="t-req"><div class="occhiello">Il nostro controllo</div><h2 id="t-req">I requisiti della prima casa, uno per uno</h2>
    <ul class="controlli">${e.requisiti.map((m) => voceLista(m.esito, m.titolo, m.spiegazione, ` ${link(m.fonte)}${vai(m.dato)}`)).join('')}</ul></section>`;
}

function pannelloVoci(e) {
  const v = [...e.voci];
  if (e.credito) v.push({ esito: e.credito.esito, titolo: `Credito d'imposta per il riacquisto${e.credito.importo && e.credito.esito !== 'no' ? `: ${eur(e.credito.importo)}` : ''}`, testo: `${e.credito.motivo} ${e.credito.esito !== 'no' ? e.credito.uso : ''}`, fonti: [e.credito.fonte] });
  if (e.under36) v.push({ esito: 'no', titolo: e.under36.titolo, testo: e.under36.testo, fonti: [e.under36.fonte] });
  if (!v.length) return '';
  return `<section class="pannello"><div class="occhiello">Da sapere sul tuo caso</div><ul class="controlli">${v.map((x) => voceLista(x.esito, x.titolo, x.testo, ` ${(x.fonti || []).map(link).join(' · ')}`)).join('')}</ul></section>`;
}

function pannelloMutuo(m) {
  if (!m) return '';
  const n = [];
  if (m.sostitutiva) n.push([`Imposta sul mutuo (${String(m.sostitutiva.aliquota).replace('.', ',')}%)`, eur(m.sostitutiva.imposta), 'la trattiene la banca']);
  if (m.primo_anno) n.push(['Rata mensile', eur(m.primo_anno.rata), `interessi del primo anno: ${eur(m.primo_anno.interessi)}`]);
  if (m.detrazione) n.push(['Detrazione interessi', `${eur(m.detrazione.detrazione)} l'anno`, '19% degli interessi, fino a 4.000 euro']);
  const f = m.fondo;
  return `<section class="pannello" aria-labelledby="t-mutuo"><div class="occhiello">Il mutuo</div><h2 id="t-mutuo">Imposta, interessi e garanzia</h2>
    ${n.length ? `<dl class="numeri">${n.map(([a, b, d]) => `<div><dt>${esc(a)}</dt><dd><b>${esc(b)}</b>${d ? `<small>${esc(d)}</small>` : ''}</dd></div>`).join('')}</dl>` : ''}
    ${f ? `<ul class="controlli">${voceLista(f.esito, f.percentuale ? `Fondo prima casa: garanzia ${f.esito === 'forse' ? 'almeno ' : ''}${alla(f.percentuale)}${f.garanzia ? ` (${eur(f.garanzia)})` : ''}` : f.esito === 'no' ? 'Fondo prima casa: non spetta' : 'Fondo prima casa: serve un dato', f.motivi.join(' '), ` ${f.fonti.map(link).join(' · ')}${vai(f.dato)}`)}</ul>` : ''}
  </section>`;
}

function pannelloConto(e) {
  if (!e.righe.length) return '';
  return `<section class="pannello"><div class="occhiello">Il conto</div><h2>Quanto metti da parte oltre al prezzo</h2>
    <table class="tab-conti"><tbody>${e.righe.map(([n, v]) => `<tr><td>${esc(n)}</td><td class="num">${esc(eur(v))}</td></tr>`).join('')}
    <tr class="totale"><td><b>Totale</b></td><td class="num"><b>${esc(eur(e.totale))}</b></td></tr></tbody></table>
    ${e.mediazione?.detrazione ? `<p class="aiuto">Della provvigione detrai il 19% fino a 1.000 euro: ${esc(eur(e.mediazione.detrazione))}, una volta sola.</p>` : ''}
    ${e.notaio ? '' : '<p class="aiuto">Manca il notaio: il compenso è libero, chiedi un preventivo scritto. Con il prezzo-valore gli onorari sono ridotti del 30%.</p>'}
  </section>`;
}

function pannelloScadenze(e) {
  if (!e.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
    <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 30 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)} ${link(s.fonte)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Comprare casa: tasse e controlli.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function pannelloControlli(e) {
  return `<section class="pannello" aria-labelledby="t-contr"><div class="occhiello">Prima del rogito</div><h2 id="t-contr">I controlli da fare</h2>
    <ul class="passi">${e.controlli.map((c) => `<li><b>${esc(c.titolo)}</b>. ${esc(c.testo)} <small>${[c.fonte, ...(c.altre || [])].map(link).join(' · ')}</small></li>`).join('')}</ul></section>`;
}

let documento = 'venditore';
function pannelloDocumenti(e, r) {
  const t = documento === 'venditore' ? letteraVenditore(r) : promemoriaNotaio(e);
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">Pronti da completare</div><h2 id="t-doc">${esc(TITOLI[documento])}</h2>
    <div class="scelta-doc" role="group" aria-label="Quale testo">${Object.entries(TITOLI).map(([k, n]) => `<button type="button" class="btn${k === documento ? ' btn-primario' : ''}" data-doc="${k}" aria-pressed="${k === documento}">${esc(n)}</button>`).join('')}</div>
    <p class="aiuto">Le parti tra parentesi quadre le completi tu.</p>
    <div class="foglio" id="foglio">${esc(t)}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia-doc">Copia il testo</button>
      <button type="button" class="btn" id="stampa-doc">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto('', oggetto(documento), t))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-doc" role="status"></span>
    </div></section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaAcquisto(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const iniziato = Boolean(r.venditore || r.prezzo);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${e.verdetto.tono}">
      <div class="occhiello">${e.agevolazione ? 'Con l\'agevolazione prima casa' : 'Le imposte dell\'acquisto'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}${vai(e.verdetto.dato)}</p>
    </section>
    ${pannelloConfronto(e.confronto, e.scelto)}
    ${pannelloRequisiti(e)}
    ${pannelloVoci(e)}
    ${pannelloMutuo(e.mutuo)}
    ${pannelloConto(e)}
    ${pannelloScadenze(e)}
    ${iniziato ? pannelloControlli(e) : ''}
    ${iniziato ? pannelloDocumenti(e, r) : ''}
    ${iniziato ? `<section class="pannello"><div class="occhiello">Da sapere</div><ul class="passi">${e.avvertenze.map((a) => `<li><b>${esc(a.titolo)}</b>. ${esc(a.testo)}</li>`).join('')}</ul>
      <div class="azioni-doc"><button type="button" class="btn" id="copia">Copia il riepilogo</button><span class="esito-copia" id="esito-copia" role="status"></span></div></section>` : ''}
    ${iniziato && e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a></li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-doc]').forEach((b) => b.addEventListener('click', () => { documento = b.dataset.doc; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $('#copia')?.addEventListener('click', () => copia(testo(e), $('#esito-copia')));
  $('#copia-doc')?.addEventListener('click', () => copia($('#foglio').textContent, $('#esito-doc')));
  $('#stampa-doc')?.addEventListener('click', () => stampa(esc($('#foglio').textContent).replace(/\n/g, '<br>')));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
