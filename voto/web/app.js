// Interfaccia di «Come si vota». Tutto gira nel browser: le risposte restano sul dispositivo;
// nell'indirizzo della pagina va al massimo il codice ISTAT del Comune (#istat=058091).
// Solo procedure: nessun partito, nessuna lista, nessun candidato, nessuna indicazione di voto.

import { $, $$, esc, copia, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE, argomenti } from '../src/domande.js';
import { comeSiVota, testo, cercaComune, comuneDaRiga, REGIONI, VERIFICATO, dataBreve } from '../src/regole.js';

const ESEMPI = {
  fuorisede: { tipo: 'politiche', cittadinanza: 'italiana', eta: 21, estero: 'no', fuori_sede: 'studio', mesi_fuori: 10, dal: '2026-09-15', tessera: 'piena', _istat: '058091', _domicilio: '037006' },
  aire: { tipo: 'referendum', referendum: 'costituzionale', cittadinanza: 'italiana', eta: 34, estero: 'aire', _istat: '001272' },
  casa: { tipo: 'europee', cittadinanza: 'italiana', eta: 84, estero: 'no', fuori_sede: 'no', casa: true, tessera: 'ok', _istat: '063049' },
  ue: { tipo: 'comunali', cittadinanza: 'ue', eta: 29, ue_iscritto: false, tessera: 'mai', _istat: '001272' },
  tessera: { tipo: 'regionali', cittadinanza: 'italiana', eta: 67, estero: 'no', fuori_sede: 'no', aiuto_cabina: true, barriere: true, tessera: 'piena', _istat: '026086' },
};

// ---------- i Comuni ----------

let elenco = null;
const caricaComuni = async () => (elenco ||= fetch(new URL('../dati/comuni.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
const comuneDa = async (istat) => comuneDaRiga((await caricaComuni()).comuni.find((c) => c[0] === istat));
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'voto-v1', alCambio: disegna });

/** Una casella di ricerca del Comune dentro una sezione del questionario; la scelta va in risposte[chiave]. */
function ricerca({ sezione, chiave, etichetta, esempio, ancora = false }) {
  const box = document.createElement('div');
  box.className = 'domanda cerca-ente';
  box.id = `d-${chiave}`;
  box.innerHTML = `
    <label for="cerca-${chiave}">${esc(etichetta)}</label>
    <input type="text" id="cerca-${chiave}" placeholder="${esc(esempio)}" autocomplete="off" aria-controls="risultati-${chiave}" enterkeyhint="search">
    <ul class="risultati-enti" id="risultati-${chiave}" hidden></ul>
    <div id="scelto-${chiave}"></div>`;
  $(`#s-${sezione} h2`).nextElementSibling?.classList.contains('aiuto') ? $(`#s-${sezione} h2`).nextElementSibling.after(box) : $(`#s-${sezione} h2`).after(box);
  const campo = $(`#cerca-${chiave}`), lista = $(`#risultati-${chiave}`);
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
          ? trovati.map((c, i) => `<li><button type="button" data-c="${i}">${esc(c.nome)}<small>${esc(`${c.sigla} · ${REGIONI[c.regione] || ''}`)}</small></button></li>`).join('')
          : '<li><button type="button" disabled>Nessun Comune con questo nome: controlla come è scritto.</button></li>';
        $$('[data-c]', lista).forEach((b) => b.addEventListener('click', () => scegli(trovati[Number(b.dataset.c)])));
      } catch {
        lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
      }
    }, 120);
  });
  campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (trovati[0]) scegli(trovati[0]); } });
  function scegli(c, aggiorna = true) {
    modulo.risposte[chiave] = c;
    lista.hidden = true;
    campo.value = '';
    if (ancora) { try { history.replaceState(null, '', `#istat=${c.istat}`); } catch { /* niente */ } }
    if (aggiorna) modulo.aggiorna();
  }
  function mostra(c) {
    $(`#scelto-${chiave}`).innerHTML = c
      ? `<div class="ente-scelto"><b>${esc(c.nome)} (${esc(c.sigla)})</b><span>${esc(REGIONI[c.regione] || '')}</span><span><button type="button" class="link" data-togli="${chiave}">Cambia Comune</button></span></div>`
      : '';
    $(`[data-togli="${chiave}"]`)?.addEventListener('click', () => { delete modulo.risposte[chiave]; modulo.aggiorna(); campo.focus(); });
  }
  return { box, scegli, mostra };
}

const iscritto = ricerca({ sezione: 'dove', chiave: 'comune', etichetta: 'Il tuo Comune', esempio: 'es. Treviso, Bari, Castro LE', ancora: true });
const domicilio = ricerca({ sezione: 'fuori', chiave: 'comune_domicilio', etichetta: 'Il Comune dove abiti per studio, lavoro o cure', esempio: 'es. Bologna, Padova, Pisa' });
$('#d-fuori_sede').after(domicilio.box);

// ---------- l'esito ----------

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
NOMI.comune = 'Il tuo Comune';
NOMI.comune_domicilio = 'Il Comune dove abiti';
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const giorno = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
let ultimo = null;

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  iscritto.mostra(r.comune);
  domicilio.mostra(r.comune_domicilio);
  const vediDomicilio = r.cittadinanza === 'italiana' && r.estero === 'no' && ['studio', 'lavoro', 'cure', 'caregiver'].includes(r.fuori_sede) && ['politiche', 'europee', 'referendum'].includes(r.tipo);
  domicilio.box.hidden = !vediDomicilio;
  if (!vediDomicilio && r.comune_domicilio) delete r.comune_domicilio;

  const { persona, elezione } = argomenti(r);
  const v = comeSiVota(persona, elezione);
  ultimo = v;
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const d = v.dove;
  const uff = d?.ufficio;
  const sintesi = v.elezione.tipo && v.verdetto.tono !== 'no' ? [
    v.elezione.data ? `<li><b>Quando</b> ${esc(dataBreve(v.elezione.data))}${v.elezione.origine_data === 'ufficiale' ? ' (data ufficiale)' : ''}</li>` : '<li><b>Quando</b> Data non ancora indicata</li>',
    d ? `<li><b>Dove</b> ${esc(d.testo)}</li>` : '',
    v.documenti.length ? `<li><b>Da portare</b> ${esc(v.documenti.join('; '))}</li>` : '',
  ].join('') : '';
  const serve = v.serve.filter((s) => NOMI[s.dato]);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${v.verdetto.tono}">
      <div class="occhiello">${v.elezione.tipo ? esc(v.elezione.etichetta) : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${sintesi ? `<ul class="sintesi">${sintesi}</ul>` : ''}
    </section>
    ${serve.length && v.elezione.tipo ? `<section class="pannello"><div class="occhiello">Serve un dato</div><ul class="controlli">${serve.map((s) => `<li class="c-nd"><span class="segno" aria-hidden="true">?</span><div><b>${esc(s.titolo)}</b><small><button type="button" class="vai-a" data-vai="${esc(s.dato)}">Rispondi: ${esc(NOMI[s.dato])}</button></small></div></li>`).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">${v.elezione.data ? 'Calcolate dalla data del voto' : 'Fissate dalla legge'}</div><h2 id="t-scad">Entro quando muoverti</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(giorno(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Fonte: ${s.fonte.titolo}. Promemoria creato con Come si vota: verifica sempre le istruzioni del Ministero e del tuo Comune.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${d && v.elezione.tipo && v.verdetto.tono !== 'no' ? `<section class="pannello"><div class="occhiello">Dove si vota</div><h2>${esc(d.titolo)}</h2><p style="margin:0">${esc(d.testo)}</p>
      ${uff ? `<p style="margin:8px 0 0">Per tessera, domande e dichiarazioni: <b>${esc(uff.nome)}</b>${uff.tipo === 'comune' ? ' (in IndicePA il Comune non indica una PEC dell\'ufficio elettorale)' : ''}<br><span class="pec">PEC ${esc(uff.pec)}</span>${d.comune?.sito ? ` · <a href="${esc(d.comune.sito)}" target="_blank" rel="noopener">sito del Comune</a>` : ''}</p>` : d.comune ? '<p class="aiuto">Non ho trovato la PEC di questo Comune in IndicePA: cercala sul sito del Comune.</p>' : ''}
      ${d.ufficio_domicilio ? `<p style="margin:8px 0 0">Per la domanda di voto fuori sede: <b>${esc(d.ufficio_domicilio.nome)}</b>${d.ufficio_domicilio.tipo === 'comune' ? '' : ` del Comune di ${esc(d.domicilio.nome)}`}<br><span class="pec">PEC ${esc(d.ufficio_domicilio.pec)}</span>${d.domicilio.sito ? ` · <a href="${esc(d.domicilio.sito)}" target="_blank" rel="noopener">sito del Comune</a>` : ''}</p>` : ''}</section>` : ''}
    ${v.blocchi.map((b) => `<section class="pannello"><div class="occhiello">${esc(b.occhiello)}</div><h2>${esc(b.titolo)}</h2><ul class="controlli">${b.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.testo)}</small></div></li>`; }).join('')}</ul></section>`).join('')}
    ${v.avvertenze.length && v.elezione.tipo ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="avvertenze">${v.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    ${v.elezione.tipo ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento) + l.ancora)}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul>
      <p style="margin:10px 0 0"><button type="button" class="btn" id="copia">Copia il riepilogo</button> <span class="esito-copia" id="esito-copia" role="status"></span></p></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.vai;
    if (id === 'comune' || id === 'comune_domicilio') $(`#cerca-${id}`)?.focus();
    else vaiAllaDomanda(id);
  }));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testo(ultimo), $('#esito-copia')));
}

// ---------- esempi, ancora, cancella ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const { _istat, _domicilio, ...es } = ESEMPI[b.dataset.esempio];
  const [comune, comune_domicilio] = await Promise.all([_istat && comuneDa(_istat), _domicilio && comuneDa(_domicilio)].map((x) => Promise.resolve(x).catch(() => undefined)));
  modulo.imposta({ ...es, ...(comune ? { comune } : {}), ...(comune_domicilio ? { comune_domicilio } : {}) }, { esempio: true });
}));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => { modulo.azzera(); try { history.replaceState(null, '', location.pathname); } catch { /* niente */ } });

(async () => {
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  if (ancora && modulo.risposte.comune?.istat !== ancora) {
    const c = await comuneDa(ancora).catch(() => undefined);
    if (c) { iscritto.scegli(c, false); modulo.aggiorna(); return; }
  }
  modulo.aggiorna();
})();
