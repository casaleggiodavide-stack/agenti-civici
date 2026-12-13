// Interfaccia di «Il mio mutuo». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, eur, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaMutuo, VERIFICATO, fmtPct } from '../src/regole.js';
import { lettera, oggetto, destinatario, titolo } from '../src/documento.js';

const ESEMPI = {
  surroga: { obiettivo: 'surroga', capitale_residuo: 128000, anni_residui: 19, periodicita: 'mensile', tipo_tasso: 'variabile', indice: 'euribor_3m', valore_indice: 2.05, spread: 1.4, tasso_offerto: 2.85, tipo_offerto: 'fisso', taeg_offerto: 3.02, intestatario: 'persona' },
  ritardo: { obiettivo: 'surroga', capitale_residuo: 95000, anni_residui: 14, periodicita: 'mensile', tipo_tasso: 'fisso', tasso_fisso: 3.9, intestatario: 'persona', data_richiesta_surroga: '2026-09-01', surroga_fatta: false, colpa: 'vecchia' },
  estinzione: { obiettivo: 'estinzione', capitale_residuo: 64000, anni_residui: 11, periodicita: 'mensile', tipo_tasso: 'fisso', tasso_fisso: 3.4, intestatario: 'persona', scopo: 'prima_casa', data_stipula: '2016-03-15', importo_versamento: 15000, modo_versamento: 'durata', penale_chiesta: false, polizza: true, premio_polizza: 2400, anni_polizza: 21 },
  sospensione: { obiettivo: 'sospensione', capitale_residuo: 140000, anni_residui: 22, periodicita: 'mensile', tipo_tasso: 'variabile', valore_indice: 2.05, spread: 1.1, scopo: 'prima_casa', data_stipula: '2019-06-20', importo_originario: 185000, evento: 'riduzione_orario', giorni_evento: 160, data_evento: '2026-10-05', isee: 21500, ritardo_90: false, agevolazioni: false, assicurazione_eventi: false, procedura_esecutiva: false },
  usura: { obiettivo: 'usura', capitale_residuo: 72000, anni_residui: 9, periodicita: 'mensile', tipo_tasso: 'fisso', tasso_fisso: 5.6, data_stipula: '2012-02-10', taeg_contratto: 6.1, tipo_tasso_firma: 'fisso' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'mutuo-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const lunga = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let ordine = { col: 'anno', giu: false };

function numeri(v) {
  if (!v.numeri.length) return '';
  return `<section class="pannello"><div class="occhiello">I conti</div><dl class="numeri">${v.numeri.map(([a, b, d]) => `<div><dt>${esc(a)}</dt><dd><b>${esc(b)}</b>${d ? `<small>${esc(d)}</small>` : ''}</dd></div>`).join('')}</dl>
    ${v.calcolo?.tassoRighe ? `<p class="nota">Tasso usato: ${esc(v.calcolo.tassoRighe.join('; '))}. Rata costante (ammortamento alla francese), tasso annuo diviso per il numero di rate dell'anno.</p>` : ''}</section>`;
}

function confronto(c) {
  if (!c) return '';
  const riga = (nome, a, b, euro = true) => `<tr><th scope="row">${esc(nome)}</th><td class="euro-c">${euro ? esc(eur(a)) : esc(a)}</td><td class="euro-c">${euro ? esc(eur(b)) : esc(b)}</td></tr>`;
  return `<section class="pannello" aria-labelledby="t-conf"><div class="occhiello">Il confronto</div><h2 id="t-conf">Oggi e con il nuovo tasso</h2>
    <div class="scorri"><table class="confronto"><thead><tr><th scope="col"></th><th scope="col">Oggi</th><th scope="col">Nuovo</th></tr></thead><tbody>
    ${riga('Tasso', fmtPct(c.attuale.tasso), fmtPct(c.nuovo.tasso), false)}
    ${riga('Rate che restano', String(c.attuale.n), String(c.nuovo.n), false)}
    ${riga('Rata', c.attuale.rata, c.nuovo.rata)}
    ${riga('Interessi da pagare', c.attuale.interessi, c.nuovo.interessi)}
    ${riga('Totale da pagare', c.attuale.totale, c.nuovo.totale + c.costi)}
    </tbody></table></div>
    <p class="nota">${c.risparmio >= 0 ? `Risparmio totale: <b>${esc(eur(c.risparmio))}</b>` : `Costo in più: <b>${esc(eur(-c.risparmio))}</b>`}${c.costi ? `, compresi ${esc(eur(c.costi))} di costi` : ''}. Calcolato con il tasso di oggi per tutta la durata.</p></section>`;
}

function pianoTabella(calc) {
  if (!calc?.perAnno?.length) return '';
  const colonne = [['anno', 'Anno'], ['rate', 'Rate'], ['pagato', 'Pagato'], ['capitale', 'Quota capitale'], ['interessi', 'Quota interessi'], ['residuo', 'Debito a fine anno']];
  const righe = [...calc.perAnno].sort((a, b) => (ordine.giu ? -1 : 1) * (a[ordine.col] - b[ordine.col]));
  return `<section class="pannello" aria-labelledby="t-piano"><div class="occhiello">Il piano di ammortamento</div><h2 id="t-piano">Anno per anno</h2>
    <div class="scorri-x"><table class="tab-piano"><thead><tr>${colonne.map(([k, nome]) => `<th class="num" aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(nome)}</button></th>`).join('')}</tr></thead>
    <tbody>${righe.map((r) => `<tr>${colonne.map(([k]) => `<td class="num">${['anno', 'rate'].includes(k) ? r[k] : esc(eur(r[k]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <details><summary>Tutte le ${calc.righe.length} rate</summary><div class="scorri-x"><table class="tab-piano"><thead><tr><th class="num">Rata n.</th><th class="num">Rata</th><th class="num">Capitale</th><th class="num">Interessi</th><th class="num">Debito residuo</th></tr></thead>
    <tbody>${calc.righe.map((x) => `<tr><td class="num">${x.k}</td><td class="num">${esc(eur(x.rata))}</td><td class="num">${esc(eur(x.capitale))}</td><td class="num">${esc(eur(x.interessi))}</td><td class="num">${esc(eur(x.residuo))}</td></tr>`).join('')}</tbody></table></div></details></section>`;
}

function usura(lista) {
  const ok = lista.filter((u) => u.soglia);
  if (!ok.length) return '';
  return `<section class="pannello" aria-labelledby="t-usura"><div class="occhiello">La soglia dell'usura</div><h2 id="t-usura">Il confronto con la soglia del trimestre</h2>
    <div class="scorri"><table class="confronto"><thead><tr><th scope="col"></th><th scope="col">Trimestre</th><th scope="col">Tasso medio</th><th scope="col">Soglia</th><th scope="col">TAEG</th></tr></thead><tbody>
    ${ok.map((u) => `<tr><th scope="row">${esc(u.cosa)}</th><td>${esc(lunga(u.dal))} – ${esc(lunga(u.al))}<br><small>mutui ${u.categoria === 'unica' ? 'ipotecari' : u.categoria === 'fisso' ? 'a tasso fisso' : 'a tasso variabile'}</small></td><td class="euro-c">${esc(fmtPct(u.tegm))}</td><td class="euro-c">${esc(fmtPct(u.soglia, 4))}</td><td class="euro-c">${esc(fmtPct(u.taeg))}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="nota">Un TAEG sopra la soglia è un segnale da verificare, non un'accusa: la verifica usa il TEG calcolato con le istruzioni della Banca d'Italia. <a href="${esc(ok[0].url)}" target="_blank" rel="noopener">La tabella del trimestre</a>.</p></section>`;
}

function pannelloDocumento(r, v) {
  if (!v.documento) return '';
  const html = lettera(r, v);
  if (!html) return '';
  const d = destinatario(r, v);
  const come = v.documento.tipo === 'surroga' ? 'Consegnala alla nuova banca e fatti dare una copia con la data di ricevimento: da lì partono i 30 giorni lavorativi.'
    : v.documento.tipo === 'sospensione' ? 'Consegnala alla banca del mutuo insieme al modulo Consap e ai documenti elencati.'
      : `Mandala per PEC o raccomandata${d.pec ? ` a <b>${esc(d.pec)}</b>` : ''} e conserva la ricevuta.`;
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">La lettera</div>
    <h2 id="t-doc">${esc(titolo(v).split(' (')[0].split(' - ')[0])}</h2>
    <p style="margin:0 0 10px">${come} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.pec || '', oggetto(r, v), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaMutuo(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.obiettivo ? 'Cosa dicono i conti e le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${numeri(v)}
    ${confronto(v.confronto)}
    ${usura(v.usura)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Il mio mutuo. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${pianoTabella(v.calcolo)}
    ${v.rimandi.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${v.rimandi.map((x) => `<li><a class="btn" href="${esc(x.url)}">${esc(x.titolo)}</a><span>${esc(x.testo)}</span></li>`).join('')}</ul></section>` : ''}
    ${v.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div>${v.avvertenze.map((a) => `<p>${esc(a)}</p>`).join('')}</section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.ordina; ordine = { col: k, giu: ordine.col === k ? !ordine.giu : false }; disegna(modulo.risposte, stato); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Il mio mutuo', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'l\'avviso di scadenza della rata, il piano di ammortamento o il documento di sintesi del mutuo',
  note: 'Leggi solo numeri: debito residuo, anni o rate che mancano, tasso fisso o indice e spread, rata, TAEG, data di stipula, importo del mutuo. Non trascrivere nomi, indirizzi, codici fiscali, IBAN o numeri del mutuo.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
