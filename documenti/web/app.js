// Interfaccia di «Carta d'identità, passaporto e patente». Tutto gira nel browser: le risposte
// (compresa la data di nascita) restano sul dispositivo; nell'indirizzo della pagina va al massimo
// il codice ISTAT del Comune (#istat=058091).

import { $, $$, esc, eur, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE, argomenti } from '../src/domande.js';
import { valutaDocumenti, testo, cercaComune, comuneDaRiga, REGIONI, VERIFICATO, LINK, dataBreve } from '../src/regole.js';
import { lettera, TITOLI } from '../src/documento.js';

const ESEMPI = {
  cartacea: { per_chi: 'me', nascita: '1968-05-14', ci_tipo: 'cartacea', ci_scadenza: '2028-05-14', pass_ha: false, pat_cat: 'ab', pat_scadenza: '2029-05-14', perso: 'nessuno', viaggio: 'no', _istat: '026086' },
  patente: { per_chi: 'me', nascita: '1977-02-11', ci_tipo: 'cie', ci_scadenza: '2031-02-11', ci_espatrio: true, pass_ha: false, pat_cat: 'ab', pat_scadenza: '2027-02-11', perso: 'nessuno', viaggio: 'no', _istat: '015146' },
  minore: { per_chi: 'figlio', nascita: '2017-06-03', ci_tipo: 'cie', ci_rilascio: '2022-04-20', ci_espatrio: true, pass_ha: false, pat_cat: 'nessuna', perso: 'nessuno', viaggio: 'extra', partenza: '2027-07-15', assenso: 'uno_assente', con_chi: 'altri', _istat: '058091' },
  furto: { per_chi: 'me', eta: 41, ci_tipo: 'cie', ci_scadenza: '2030-09-30', ci_espatrio: true, pass_ha: true, pass_scadenza: '2029-03-02', pat_cat: 'ab', pat_scadenza: '2027-04-30', perso: 'tutti', perso_dove: 'italia', viaggio: 'no', _istat: '072006' },
  viaggio: { per_chi: 'me', nascita: '1990-10-22', ci_tipo: 'cie', ci_scadenza: '2030-10-22', ci_espatrio: true, pass_ha: true, pass_rilascio: '2017-05-09', pat_cat: 'nessuna', perso: 'nessuno', viaggio: 'extra', partenza: '2027-04-10', _istat: '037006' },
};

// ---------- i Comuni ----------

let elenco = null;
const caricaComuni = async () => (elenco ||= fetch(new URL('../dati/comuni.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
const comuneDa = async (istat) => comuneDaRiga((await caricaComuni()).comuni.find((c) => c[0] === istat));

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'documenti-v1', alCambio: disegna });

/** La casella di ricerca del Comune; la scelta va in risposte.comune e il codice ISTAT nell'ancora. */
function ricerca() {
  const box = document.createElement('div');
  box.className = 'domanda cerca-ente';
  box.id = 'd-comune';
  box.innerHTML = `
    <label for="cerca-comune">Comune di residenza</label>
    <input type="text" id="cerca-comune" placeholder="es. Treviso, Bari, Castro LE" autocomplete="off" aria-controls="risultati-comune" enterkeyhint="search">
    <ul class="risultati-enti" id="risultati-comune" hidden></ul>
    <div id="scelto-comune"></div>`;
  const aiuto = $('#s-comune h2').nextElementSibling;
  (aiuto?.classList.contains('aiuto') ? aiuto : $('#s-comune h2')).after(box);
  const campo = $('#cerca-comune'), lista = $('#risultati-comune');
  let attesa, trovati = [];
  campo.addEventListener('focus', () => { caricaComuni().catch(() => {}); });
  campo.addEventListener('input', () => {
    clearTimeout(attesa);
    attesa = setTimeout(async () => {
      if (campo.value.trim().length < 2) { lista.hidden = true; return; }
      lista.hidden = false;
      if (!elenco) lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco dei Comuni…</button></li>';
      try {
        trovati = cercaComune((await caricaComuni()).comuni, campo.value);
        lista.innerHTML = trovati.length
          ? trovati.map((c, i) => `<li><button type="button" data-c="${i}">${esc(c.nome)}<small>${esc(`${c.sigla} · ${REGIONI[c.regione] || REGIONI[Number(c.regione)] || ''}`)}</small></button></li>`).join('')
          : '<li><button type="button" disabled>Nessun Comune con questo nome: controlla come è scritto.</button></li>';
        $$('[data-c]', lista).forEach((b) => b.addEventListener('click', () => scegli(trovati[Number(b.dataset.c)])));
      } catch {
        lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
      }
    }, 120);
  });
  campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (trovati[0]) scegli(trovati[0]); } });
  function scegli(c, aggiorna = true) {
    modulo.risposte.comune = c;
    lista.hidden = true;
    campo.value = '';
    try { history.replaceState(null, '', `#istat=${c.istat}`); } catch { /* niente */ }
    if (aggiorna) modulo.aggiorna();
  }
  function mostra(c) {
    $('#scelto-comune').innerHTML = c
      ? `<div class="ente-scelto"><b>${esc(c.nome)} (${esc(c.sigla)})</b><span>${esc(REGIONI[c.regione] || REGIONI[Number(c.regione)] || '')}</span><span><button type="button" class="link" data-togli-comune>Cambia Comune</button></span></div>`
      : '';
    $('[data-togli-comune]')?.addEventListener('click', () => {
      delete modulo.risposte.comune;
      try { history.replaceState(null, '', location.pathname); } catch { /* niente */ }
      modulo.aggiorna();
      campo.focus();
    });
  }
  return { scegli, mostra };
}
const comune = ricerca();

// ---------- l'esito ----------

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const STATI = { valido: 'Valido', in_scadenza: 'Da rinnovare presto', scaduto: 'Scaduto', non_valido: 'Non vale per l\'estero', nessuno: 'Non ce l\'hai', dato: 'Serve una data' };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const link = (l, testoLink) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(testoLink || l.titolo)}</a>`;
const giorno = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const voci = (vv) => `<ul class="controlli">${vv.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.testo)}</small></div></li>`; }).join('')}</ul>`;
let ultimo = null;
let letteraScelta = 'passaporto';

function schedaDocumento(d) {
  if (d.stato === 'dato' && !d.voci.length) return '';
  if (d.stato === 'nessuno' && !d.voci.length) return '';
  const date = [
    d.scadenza ? `<div><b>Scade${d.stimata ? ' (stima)' : ''}</b><span>${esc(dataBreve(d.scadenza))}</span></div>` : '',
    d.rinnovoDal && d.id !== 'passaporto' && d.tipo !== 'cartacea' ? `<div><b>Rinnovabile dal</b><span>${esc(dataBreve(d.rinnovoDal))}</span></div>` : '',
    d.nuovaScadenza ? `<div><b>Dopo il rinnovo</b><span>${esc(dataBreve(d.nuovaScadenza))}</span></div>` : '',
  ].join('');
  const costi = d.costi.length ? `<table class="costi"><caption class="occhiello" style="text-align:left">Quanto costa</caption><tbody>${d.costi.map((c) => `<tr><th scope="row">${esc(c.voce)}<small>${esc(c.fonte)}</small></th><td class="num">${c.euro === null ? 'varia' : esc(eur(c.euro))}</td></tr>`).join('')}</tbody>${d.totale ? `<tfoot><tr><th scope="row">${d.costi.some((c) => c.euro === null) ? 'Totale fisso' : 'Totale'}</th><td class="num">${esc(eur(d.totale))}</td></tr></tfoot>` : ''}</table>` : '';
  const portare = d.portare.length ? `<details class="portare"><summary>Cosa portare allo sportello</summary><ul>${d.portare.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></details>` : '';
  return `<section class="pannello documento" data-stato="${esc(d.stato)}" aria-labelledby="t-${d.id}">
    <span class="stato">${esc(STATI[d.stato] || '')}</span>
    <h2 id="t-${d.id}">${esc(d.nome)}${d.id === 'ci' && d.tipo === 'cartacea' ? ' di carta' : d.id === 'ci' && d.tipo === 'cie' ? ' elettronica' : ''}</h2>
    ${date ? `<div class="date-doc">${date}</div>` : ''}
    ${voci(d.voci)}${costi}${portare}
  </section>`;
}

function pannelloSportelli(v) {
  const s = v.sportelli;
  const c = s.comune;
  return `<section class="pannello" aria-labelledby="t-sportelli"><div class="occhiello">Dove si fanno</div><h2 id="t-sportelli">Prenotazioni e uffici</h2>
    <ul class="passi">
      <li><b>Carta d'identità</b>: al Comune di residenza o di dimora. ${link(LINK.agenda_cie, 'Prenota su Agenda CIE')} (scegli il Comune, puoi caricare la foto).${c?.ufficio ? `<br>${esc(c.ufficio.nome)} del Comune di ${esc(c.nome)}: <span class="pec">PEC ${esc(c.ufficio.pec)}</span>${c.sito ? ` · <a href="${esc(c.sito)}" target="_blank" rel="noopener">sito del Comune</a>` : ''}` : c ? '<br>Non ho trovato la PEC di questo Comune in IndicePA: cercala sul sito del Comune.' : ''}</li>
      <li><b>Passaporto</b>: in Questura o al commissariato. ${link(LINK.agenda_passaporto, 'Prenota sull\'Agenda passaporto')} (con SPID o CIE).</li>
      <li><b>Patente</b>: visita da un medico abilitato (${link(LINK.medici_patente, 'chi sono')}); paghi con ${link(LINK.pagopa_mit, 'PagoPA')}.${s.tariffe_speciali ? ` In ${esc(s.tariffe_speciali.regione)} le tariffe sono diverse: ${link(s.tariffe_speciali, 'controlla qui')}.` : ''}</li>
      <li><b>Prima di partire</b>: ${link(LINK.viaggiare_sicuri, 'Viaggiare sicuri')} dice che documento chiede ogni Paese.</li>
    </ul></section>`;
}

function pannelloLettera(v, r) {
  if (!v.lettere.includes('assenso')) return '';
  const html = lettera(letteraScelta, { eta: v.eta });
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">La traccia</div>
    <h2 id="t-doc">Dichiarazione di assenso del genitore che non viene allo sportello</h2>
    <div class="schede-lettere" role="tablist">${Object.entries(TITOLI).map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === letteraScelta}" data-lettera="${k}">${esc(t)}</button>`).join('')}</div>
    <p style="margin:0 0 10px">${r.assenso === 'uno_assente' ? 'Il genitore che non può venire la completa, la firma e ci unisce la fotocopia fronte e retro di un suo documento, firmata. ' : 'Serve solo se uno dei genitori non può andare allo sportello. '}I campi gialli sono da completare a mano. La Polizia ha anche ${link(LINK.assenso_polizia, 'un suo modello')}; per un minore di 14 anni che viaggia senza genitori c'è ${link(LINK.accompagno_polizia, 'la dichiarazione di accompagnamento')}, da firmare in Questura.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia-doc">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <span class="esito-copia" id="esito-copia-doc" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  comune.mostra(r.comune);
  const v = valutaDocumenti(argomenti(r));
  ultimo = v;
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const prossime = v.scadenze.filter((s) => !s.scaduta);
  const serve = v.serve.filter((s) => NOMI[s.dato]);
  const sintesi = v.documenti.filter((d) => d.scadenza && !['nessuno'].includes(d.stato)).map((d) => `<li><b>${esc(d.nome)}</b> ${esc(STATI[d.stato])}${d.scadenza ? `, scade il ${esc(dataBreve(d.scadenza))}` : ''}</li>`).join('');
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${v.documenti.some((d) => d.scadenza) ? 'I tuoi documenti' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${sintesi ? `<ul class="sintesi">${sintesi}</ul>` : ''}
    </section>
    ${serve.length ? `<section class="pannello"><div class="occhiello">Serve un dato</div><ul class="controlli">${serve.map((s) => `<li class="c-nd"><span class="segno" aria-hidden="true">?</span><div><b>${esc(s.titolo)}</b><small><button type="button" class="vai-a" data-vai="${esc(s.dato)}">Rispondi: ${esc(NOMI[s.dato])}</button></small></div></li>`).join('')}</ul></section>` : ''}
    ${v.blocchi.filter((b) => b.id === 'perso').map((b) => `<section class="pannello urgente"><div class="occhiello">${esc(b.occhiello)}</div><h2>${esc(b.titolo)}</h2>${voci(b.voci)}</section>`).join('')}
    ${prossime.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Da segnare in calendario</div><h2 id="t-scad">Le date</h2>
      <ul class="scadenze">${prossime.map((s) => `<li class="${s.giorniMancanti <= 30 ? 'vicina' : ''}"><span class="quando">${esc(giorno(s.data))}<small>${s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Fonte: ${s.fonte.titolo}. Promemoria creato con Carta d'identità, passaporto e patente: conta sempre la data stampata sul documento.`, anticipo: s.tipo === 'scadenza' ? 30 : 3 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${v.documenti.map(schedaDocumento).join('')}
    ${v.blocchi.filter((b) => b.id !== 'perso').map((b) => `<section class="pannello"><div class="occhiello">${esc(b.occhiello)}</div><h2>${esc(b.titolo)}</h2>${voci(b.voci)}</section>`).join('')}
    ${pannelloLettera(v, r)}
    ${pannelloSportelli(v)}
    ${v.avvertenze.length ? `<section class="pannello attenzione"><div class="occhiello">Da sapere</div><ul class="avvertenze">${v.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    <section class="pannello"><p style="margin:0"><button type="button" class="btn" id="copia">Copia il riepilogo</button> <span class="esito-copia" id="esito-copia" role="status"></span></p></section>
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-lettera]').forEach((b) => b.addEventListener('click', () => { letteraScelta = b.dataset.lettera; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $('#copia')?.addEventListener('click', () => copia(testo(ultimo), $('#esito-copia')));
  $('#copia-doc')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia-doc')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

// ---------- esempi, ancora, cancella ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const { _istat, ...es } = ESEMPI[b.dataset.esempio];
  const c = _istat ? await comuneDa(_istat).catch(() => undefined) : undefined;
  modulo.imposta({ ...es, ...(c ? { comune: c } : {}) }, { esempio: true });
}));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => { modulo.azzera(); try { history.replaceState(null, '', location.pathname); } catch { /* niente */ } });

(async () => {
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  if (ancora && modulo.risposte.comune?.istat !== ancora) {
    const c = await comuneDa(ancora).catch(() => undefined);
    if (c) { comune.scegli(c, false); modulo.aggiorna(); return; }
  }
  modulo.aggiorna();
})();
