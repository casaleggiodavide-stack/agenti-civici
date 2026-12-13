// Interfaccia di «Colf, badanti e baby sitter». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { calcolaCosto, tabellaMinimi, fmtEur, fmtNum, VERIFICATO, FONTI } from '../src/regole.js';
import { lettera, prospetto, TITOLO_LETTERA, TITOLO_PROSPETTO } from '../src/documento.js';

const ESEMPI = {
  badante: { convivenza: 'convivente', livello: 'CS', ore_settimana: 54, data_inizio: '2027-01-11', vitto_alloggio: 'natura', tempo_determinato: false, parente: false, piu_persone: false, non_autosufficiente: true, reddito: 31000, eta_assistito: 86, accompagnamento: true, isee_sociosanitario: 5200, orario_testo: 'dal lunedì al sabato, 7-13 e 15-19', ferie_periodo: 'agosto' },
  colf: { convivenza: 'non_convivente', livello: 'B', ore_settimana: 10, data_inizio: '2026-12-21', tempo_determinato: false, parente: false, paga: 9, orario_testo: 'lunedì e giovedì, dalle 9 alle 14' },
  baby: { convivenza: 'non_convivente', livello: 'BS', ore_settimana: 25, bambini_6: true, data_inizio: '2027-01-07', tempo_determinato: false, parente: false, orario_testo: 'dal lunedì al venerdì, dalle 13 alle 18' },
  regolarizzare: { convivenza: 'non_convivente', livello: 'CS', ore_settimana: 30, data_inizio: '2024-03-04', tempo_determinato: false, parente: false, paga: 8, non_autosufficiente: true, reddito: 24000, eta_assistito: 79 },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'colf-badanti-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-nd', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const link = (f) => `<a href="${esc(f.url)}"${/^https?:/.test(f.url) ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${esc(id)}">Rispondi: ${esc(NOMI[id])}</button>` : '');
let ordine = { k: 'conviventi', verso: 1 };
let foglio = 'lettera';
let ultime = null;

function conto(e) {
  const c = e.conto;
  if (!c) return '';
  const k = e.contributi;
  const u = (x) => (x.unita === 'mese' ? 'al mese' : 'l\'ora');
  const riga = (voce, importo, nota = '') => `<tr><td>${voce}${nota ? `<small>${nota}</small>` : ''}</td><td class="n">${importo}</td></tr>`;
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">Il conto, con i valori 2026</div><h2 id="t-conto">Quanto costa davvero</h2>
    <div class="scorri"><table class="tabella-conto"><tbody>
      ${c.righe.map((x) => riga(esc(x.voce), `${fmtEur(x.importo)} ${u(x)}`)).join('')}
      ${c.denaroMese ? riga('<b>Paga lorda del mese</b>', `<b>${fmtEur(c.denaroMese)}</b>`, c.mensile ? '' : `${fmtEur(c.pagaOraria)} × ${fmtNum(k?.ore ?? 0)} ore × 52 settimane / 12`) : ''}
      ${c.vittoMese && !c.vittoDenaro ? riga('Vitto e alloggio in natura', `${fmtEur(c.vittoMese)} al mese`, 'Non si pagano in busta ma contano per tredicesima, TFR e contributi') : ''}
      ${c.tredicesima ? riga('Tredicesima, a dicembre', fmtEur(c.tredicesima)) : ''}
      ${c.tfrAnno ? riga('TFR da accantonare', `${fmtEur(c.tfrAnno)} l'anno`, 'Si paga alla fine del rapporto, rivalutato') : ''}
      ${k ? riga('Contributi INPS', `${fmtEur(k.orario)} l'ora`, `${esc(k.fascia)}${k.td ? ', contratto a termine' : ''}${k.cuaf ? '' : ', senza CUAF'}; di cui ${fmtEur(k.lavoratore)} del lavoratore`) : ''}
      ${k ? riga('Cassa Colf', `${fmtEur(FONTI.cassacolf.orario)} l'ora`, `di cui ${fmtEur(FONTI.cassacolf.lavoratore)} del lavoratore`) : ''}
      ${k ? riga('Contributi e Cassa Colf ogni trimestre', `circa ${fmtEur(k.trimestre)}`, `13 settimane da ${fmtNum(k.ore)} ore`) : ''}
      ${c.costoAnno ? riga('<b>Costo totale per te</b>', `<b>${fmtEur(c.costoAnno)} l'anno</b>`, `Circa ${fmtEur(c.costoMese)} al mese: paga, tredicesima, TFR, la tua parte di contributi e Cassa Colf`) : ''}
      ${c.nettoMese ? riga('Al lavoratore restano', `circa ${fmtEur(c.nettoMese)} al mese`, 'Dopo le sue trattenute di contributi; l\'IRPEF la paga lui con la dichiarazione, se dovuta') : ''}
    </tbody></table></div>
  </section>`;
}

function preavvisoPannello(p) {
  if (!p) return '';
  return `<section class="pannello" aria-labelledby="t-preav"><div class="occhiello">Se il rapporto finisce</div><h2 id="t-preav">Il preavviso</h2>
    <p style="margin:0 0 6px">Se licenzi: <b>${fmtNum(p.licenziamento)} giorni di calendario</b> di preavviso, oppure l'indennità di ${fmtEur(p.indennitaLicenziamento)}.</p>
    <p style="margin:0 0 6px">Se si dimette: <b>${fmtNum(p.dimissioni)} giorni</b>${p.pieno ? ' (la metà, perché lavora almeno 25 ore)' : ''}.</p>
    <p class="aiuto" style="margin:0">${esc(FONTI.regole.preavviso.testo)} Al termine spettano anche TFR, tredicesima e ferie non godute in proporzione.</p>
  </section>`;
}

function agevolazioni(e) {
  if (!e.agevolazioni.length) return '';
  return `<section class="pannello" aria-labelledby="t-agev"><div class="occhiello">Tasse e bonus</div><h2 id="t-agev">Le agevolazioni</h2>
    <ul class="controlli">${e.agevolazioni.map((a) => { const [c, s] = SEGNI[a.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(a.titolo)}</b><small>${esc(a.testo)}${a.fonte ? ` Fonte: ${link(a.fonte)}.` : ''}${vai(a.dato)}</small></div></li>`; }).join('')}</ul>
  </section>`;
}

function documenti(r, e) {
  if (!e.documento) return '';
  const html = foglio === 'prospetto' ? prospetto(r, e) : lettera(r, e);
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">I documenti</div>
    <h2 id="t-doc">${esc(foglio === 'prospetto' ? TITOLO_PROSPETTO : TITOLO_LETTERA)}</h2>
    <div class="scelta-doc" role="group" aria-label="Quale documento">
      <button type="button" class="btn${foglio === 'lettera' ? ' btn-primario' : ''}" data-foglio="lettera" aria-pressed="${foglio === 'lettera'}">Lettera di assunzione</button>
      <button type="button" class="btn${foglio === 'prospetto' ? ' btn-primario' : ''}" data-foglio="prospetto" aria-pressed="${foglio === 'prospetto'}"${e.prospetto ? '' : ' disabled'}>Prospetto paga del mese</button>
    </div>
    <p style="margin:10px 0">${foglio === 'prospetto' ? 'Due copie: una firmata da te per il lavoratore, una firmata da lui per te.' : 'Stampala in due copie e firmatela tutti e due. I campi gialli sono da completare.'}</p>
    ${html ? `<div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>` : '<p class="aiuto">Servono le ore settimanali.</p>'}
  </section>`;
}

function righeMinimi() {
  const t = tabellaMinimi().sort((a, b) => {
    const x = a[ordine.k], y = b[ordine.k];
    if (typeof x === 'number' || typeof y === 'number') return ((x ?? -1) - (y ?? -1)) * ordine.verso;
    return String(x).localeCompare(String(y), 'it') * ordine.verso;
  });
  return t.map((x) => `<tr><td><b>${esc(x.nome)}</b><small>${esc(x.profilo)}</small></td><td class="n">${fmtEur(x.conviventi)}</td><td class="n">${x.ridotto ? fmtEur(x.ridotto) : '–'}</td><td class="n">${fmtEur(x.orario)}</td></tr>`).join('');
}

function minimi() {
  return `<section class="pannello" aria-labelledby="t-min"><div class="occhiello">Contratto collettivo, dal 1° gennaio 2026</div><h2 id="t-min">I minimi per livello</h2>
    <div class="scorri"><table class="confronto ordinabile" id="tab-minimi"><thead><tr>
      <th scope="col" data-k="livello"><button type="button">Livello</button></th>
      <th scope="col" data-k="conviventi"><button type="button">Conviventi, al mese</button></th>
      <th scope="col" data-k="ridotto"><button type="button">Conviventi fino a 30 ore</button></th>
      <th scope="col" data-k="orario"><button type="button">A ore, l'ora</button></th>
    </tr></thead><tbody>${righeMinimi()}</tbody></table></div>
    <p class="aiuto">Valori lordi. In più: vitto e alloggio ${fmtEur(FONTI.vitto_alloggio.totale)} al giorno per chi vive in casa, scatti di anzianità, indennità per baby sitter con bambini sotto i 6 anni e per chi assiste più persone non autosufficienti. I minimi del 2027 escono a gennaio.</p>
  </section>`;
}

function disegna(r, stato) {
  ultime = r;
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = calcolaCosto(r);
  if (!e.prospetto && foglio === 'prospetto') foglio = 'lettera';
  const verificato = lungo(VERIFICATO);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono)}">
      <div class="occhiello">${r.convivenza ? 'Il conto delle regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${conto(e)}
    ${e.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Da segnare in calendario</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 7 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Colf, badanti e baby sitter. Verifica sempre le date.`, anticipo: 5 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${e.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il controllo</div><h2 id="t-voci">Cosa dice il contratto</h2>
      <ul class="controlli">${e.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${vai(m.dato)}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${preavvisoPannello(e.preavviso)}
    ${agevolazioni(e)}
    ${documenti(r, e)}
    ${e.passi.length ? `<section class="pannello"><div class="occhiello">Come si fa</div><h2>I passi</h2><ol class="passi">${e.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol>
      <ul class="fonti">${Object.values(FONTI.rimandi).map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}
    ${minimi()}
    ${e.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="conto-righe">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    <section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-foglio]').forEach((b) => b.addEventListener('click', () => { foglio = b.dataset.foglio; disegna(ultime, stato); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML.replace(/<\/tr>/g, '<br>').replace(/<\/t[dh]>/g, ' · ')), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  const t = $('#tab-minimi');
  $$('th', t).forEach((th) => { th.removeAttribute('aria-sort'); if (th.dataset.k === ordine.k) th.setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending'); });
  $$('th button', t).forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('th').dataset.k;
    ordine = { k, verso: ordine.k === k ? -ordine.verso : 1 };
    $$('th', t).forEach((x) => x.removeAttribute('aria-sort'));
    b.closest('th').setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending');
    $('tbody', t).innerHTML = righeMinimi();
  }));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
