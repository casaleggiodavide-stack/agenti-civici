// Interfaccia di «Amministratore di sostegno». Tutto gira nel browser: nomi, codici fiscali
// e indirizzi non lasciano il dispositivo; nell'indirizzo della pagina va al massimo il codice
// ISTAT del Comune (#istat=075035).

import { $, $$, esc, eur, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE, situazione } from '../src/domande.js';
import { valutaSostegno, VERIFICATO, GIUSTIZIA_MAP } from '../src/regole.js';
import { documento, oggetto, TITOLI } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  demenza: { obiettivo: 'nomina', chi: 'figlio', eta: 84, condizione: 'demenza', capisce: 'no', interdetto: false, invalidita: true, pensione_conti: true, firma_banca: true, pratiche: true, cure: true, casa: true, eredita: false, rischi: false, procura: 'no', cointestato: false, dat: false, designato: false, servizi_seguono: true, proposto: 'ricorrente', urgente: false, si_sposta: false, contrasti: false, _istat: '075035' },
  procura: { obiettivo: 'capire', chi: 'figlio', eta: 79, condizione: 'fisica', capisce: 'si', interdetto: false, pensione_conti: true, firma_banca: true, pratiche: false, cure: false, casa: false, eredita: false, rischi: false, procura: 'no', cointestato: true, designato: false, _istat: '058091' },
  vicino: { obiettivo: 'capire', chi: 'altro', eta: 88, condizione: 'fragilita', capisce: 'a_volte', pensione_conti: true, rischi: true, _istat: '015146' },
  designo: { obiettivo: 'designare', chi: 'se_stesso' },
  incorso: { obiettivo: 'in_corso', chi: 'figlio', data_nomina: tra(-300), cadenza: 'annuale', _istat: '001272' },
};

let elenco = null;
const caricaComuni = async () => (elenco ||= fetch(new URL('../dati/comuni.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
const daRiga = (c) => (c ? { istat: c[0], nome: c[1], sigla: c[2], pec: c[3] || '' } : null);
const comuneDa = async (istat) => daRiga((await caricaComuni()).comuni.find((c) => c[0] === istat));
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Cerca un Comune per nome (con la sigla della provincia in fondo, se serve: «Castro LE»). */
function cercaComune(righe, testo, limite = 8) {
  let t = norm(testo), sigla = '';
  const m = t.match(/^(.*?)\s+([a-z]{2})$/);
  if (m && righe.some((c) => c[2].toLowerCase() === m[2] && norm(c[1]).startsWith(m[1]))) { t = m[1]; sigla = m[2].toUpperCase(); }
  if (!t) return [];
  const punti = (n) => (n === t ? 3 : n.startsWith(t) ? 2 : n.includes(` ${t}`) ? 1 : -1);
  return righe.map((c) => ({ c, p: punti(norm(c[1])) })).filter((x) => x.p >= 0 && (!sigla || x.c[2] === sigla))
    .sort((a, b) => b.p - a.p || a.c[1].localeCompare(b.c[1], 'it')).slice(0, limite).map((x) => daRiga(x.c));
}

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'amministratore-sostegno-v1', alCambio: disegna });

// ---------- la ricerca del Comune ----------

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.id = 'd-comune';
box.innerHTML = `
  <label for="cerca-comune">Il Comune in cui vive la persona</label>
  <input type="text" id="cerca-comune" placeholder="es. Lecce, Monza, Castro LE" autocomplete="off" aria-controls="risultati-comune" enterkeyhint="search">
  <ul class="risultati-enti" id="risultati-comune" hidden></ul>
  <div id="scelto-comune"></div>`;
const titoloDove = $('#s-dove h2');
(titoloDove?.nextElementSibling?.classList.contains('aiuto') ? titoloDove.nextElementSibling : titoloDove)?.after(box);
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
      const d = await caricaComuni();
      trovati = cercaComune(d.comuni, campo.value);
      lista.innerHTML = trovati.length
        ? trovati.map((c, i) => `<li><button type="button" data-c="${i}">${esc(c.nome)}<small>${esc(`${c.sigla} · ${d.regioni[c.sigla] || ''}`)}</small></button></li>`).join('')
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
function mostraComune(c) {
  $('#scelto-comune').innerHTML = c
    ? `<div class="ente-scelto"><b>${esc(c.nome)} (${esc(c.sigla)})</b><span><button type="button" class="link" id="togli-comune">Cambia Comune</button></span></div>`
    : '';
  $('#togli-comune')?.addEventListener('click', () => { delete modulo.risposte.comune; modulo.aggiorna(); campo.focus(); });
}

// ---------- l'esito ----------

const SEGNI = { si: ['c-si', '✓'], forse: ['c-nd', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
NOMI.comune = 'Il Comune in cui vive la persona';
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let docScelto = null;

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
    <ul class="controlli">${v.voci.map((m) => {
      const [c, s] = SEGNI[m.esito] || SEGNI.dato;
      return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${m.dato}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`;
    }).join('')}</ul></section>`;
}

function alternative(v) {
  if (!v.alternative.length) return '';
  return `<section class="pannello" aria-labelledby="t-alt"><div class="occhiello">Quando serve e quando no</div><h2 id="t-alt">Le alternative e i loro limiti</h2>
    <ul class="strade">${v.alternative.map((a) => `<li data-tono="${a.basta === false ? 'forse' : ''}"><b>${esc(a.titolo)}${a.basta === true ? ': può bastare' : a.basta === false ? ': non basta' : ''}</b><span>${esc(a.testo)}</span>${a.fonte ? `<small>${fonte(a.fonte)}</small>` : ''}</li>`).join('')}</ul></section>`;
}

function tribunale(v, r) {
  const t = v.tribunale;
  if (!t) return '';
  return `<section class="pannello tribunale" aria-labelledby="t-trib"><div class="occhiello">Dove presentare il ricorso</div><h2 id="t-trib">Giudice tutelare del ${esc(t.nome)}</h2>
    ${t.sede ? `<p>Per questo Comune c'è anche la <b>${esc(t.sede.nome.split(' - ')[1] || t.sede.nome)}</b>${t.sede.indirizzo ? `, ${esc(t.sede.indirizzo)}` : ''}: chiedi in cancelleria dove depositare.</p>` : ''}
    <p>${esc(t.indirizzo)}${t.citta ? `, ${esc(t.cap ? t.cap + ' ' : '')}${esc(t.citta)}` : ''}. Cancelleria della volontaria giurisdizione.</p>
    ${t.pec ? `<p>PEC <span class="pec">${esc(t.pec)}</span></p>` : ''}${t.email ? `<p>Email <span class="pec">${esc(t.email)}</span></p>` : ''}
    ${t.tel_volontaria ? `<p>Telefono della volontaria giurisdizione: ${esc(t.tel_volontaria)}</p>` : t.telefono ? `<p>Telefono: ${esc(t.telefono)}</p>` : ''}
    ${t.sito ? `<p><a href="${esc(/^https?:/.test(t.sito) ? t.sito : 'https://' + t.sito)}" target="_blank" rel="noopener">Sito del tribunale</a>: moduli e orari.</p>` : ''}
    <p class="nota">Dalla Giustizia Map del Ministero della Giustizia, letta il ${esc(lungo(t.letto))}. ${r.comune ? `Comune: ${esc(r.comune.nome)}.` : ''} <a href="${esc(GIUSTIZIA_MAP)}" target="_blank" rel="noopener">Controlla</a>.</p>
  </section>`;
}

function costi(v) {
  if (!v.costi.length) return '';
  return `<section class="pannello" aria-labelledby="t-costi"><div class="occhiello">Quanto costa</div><h2 id="t-costi">Costi</h2>
    <ul class="costi">${v.costi.map((c) => `<li><b class="cifra">${c.importo === 0 ? 'Niente' : c.importo ? eur(c.importo) : 'Dipende'}</b><div><b>${esc(c.titolo)}</b><br><span>${esc(c.testo)}</span></div></li>`).join('')}</ul></section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai dato</div><h2 id="t-scad">Entro quando</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Amministratore di sostegno»: fa fede il decreto del giudice.`, anticipo: s.id === 'reclamo' ? 2 : 15 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

const lista_ = (titolo, occhiello, righe, cls = 'passi') => (righe.length ? `<section class="pannello"><div class="occhiello">${occhiello}</div><h2>${titolo}</h2><ul class="${cls}">${righe.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></section>` : '');

function passi(v) {
  if (!v.passi.length) return '';
  return `<section class="pannello" aria-labelledby="t-passi"><div class="occhiello">Cosa fare e dove</div><h2 id="t-passi">I passi, in ordine</h2>
    <ol class="passi">${v.passi.map((x) => `<li><b>${esc(x.titolo)}</b>. ${esc(x.testo)}${x.dove ? ` <em>Dove: ${esc(x.dove)}.</em>` : ''}${x.link ? ` <a href="${esc(altroStrumento(x.link))}">Apri lo strumento</a>` : ''}</li>`).join('')}</ol></section>`;
}

function pannelloDocumenti(r, v) {
  if (!v.lettere.length) return '';
  if (!v.lettere.includes(docScelto)) docScelto = v.lettere[0];
  const html = documento(docScelto, r, v);
  const email = docScelto === 'servizi' ? (r.servizi_ufficio || '').match(/[\w.+-]+@[\w.-]+/)?.[0] || r.comune?.pec || '' : '';
  const schede = v.lettere.length > 1 ? `<div class="schede-lettere" role="tablist">${v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === docScelto}" data-doc="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>` : '';
  const come = {
    ricorso: 'Stampalo, completa i campi tra parentesi quadre, firmalo e depositalo in cancelleria con gli allegati. Se non sei d\'accordo con qualcosa, cambialo: è il tuo ricorso.',
    allegati: 'Spunta i documenti man mano che li raccogli.',
    servizi: r.comune?.pec ? `Mandala con PEC al protocollo del Comune (${r.comune.pec}), che la gira ai servizi sociali, o consegnala allo sportello.` : 'Mandala con PEC o consegnala allo sportello dei servizi sociali, facendoti dare una copia con il protocollo.',
    designazione: 'Portala al notaio: la designazione vale solo come atto pubblico o firma autenticata.',
  }[docScelto];
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">I documenti</div>
    <h2 id="t-doc">${esc(TITOLI[docScelto])}</h2>
    ${schede}
    <p style="margin:0 0 10px">${esc(come)}</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      ${docScelto === 'servizi' ? `<a class="btn" href="${esc(mailto(email, oggetto(docScelto, r), testoDa(html)))}">Apri nel programma di posta</a>` : ''}
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  mostraComune(r.comune);
  box.hidden = r.obiettivo === 'designare';
  if ($('#s-dove')) $('#s-dove').hidden = r.obiettivo === 'designare';
  const v = valutaSostegno(situazione(r));
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const prossima = v.scadenze.find((x) => !x.scaduta);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.obiettivo ? 'Con le tue risposte' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${v.legittimazione || prossima ? `<ul class="sintesi">${v.legittimazione ? `<li><b>Chi può chiedere</b> ${v.legittimazione.puo ? 'Puoi presentare tu il ricorso' : 'Non tu: puoi segnalare ai servizi sociali'}</li>` : ''}${v.tribunale ? `<li><b>Dove</b> Giudice tutelare del ${esc(v.tribunale.nome)}</li>` : ''}${prossima ? `<li><b>Prossima scadenza</b> ${esc(lungo(prossima.data))}: ${esc(prossima.titolo.charAt(0).toLowerCase() + prossima.titolo.slice(1))}</li>` : ''}</ul>` : ''}
    </section>
    ${scadenze(v)}
    ${voci(v)}
    ${alternative(v)}
    ${tribunale(v, r)}
    ${costi(v)}
    ${lista_('I poteri da chiedere al giudice', 'Nel decreto', v.poteri.map((p) => p.testo.charAt(0).toUpperCase() + p.testo.slice(1)))}
    ${passi(v)}
    ${lista_('Da allegare al ricorso', 'I documenti', v.documenti)}
    ${lista_('Quando può servire un avvocato o un notaio', 'Oltre le regole semplici', v.professionista).replace('class="pannello"', 'class="pannello attenzione"')}
    ${pannelloDocumenti(r, v)}
    ${v.avvisi.map((a) => `<section class="pannello"><p class="nota" style="margin:0">${esc(a)}</p></section>`).join('')}
    ${v.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => (b.dataset.vai === 'comune' ? campo.focus() : vaiAllaDomanda(b.dataset.vai))));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-doc]').forEach((b) => b.addEventListener('click', () => { docScelto = b.dataset.doc; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

// ---------- esempi, ancora, cancella ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const { _istat, ...es } = ESEMPI[b.dataset.esempio];
  const comune = _istat ? await comuneDa(_istat).catch(() => undefined) : undefined;
  modulo.imposta({ ...es, ...(comune ? { comune } : {}) }, { esempio: true });
}));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => { modulo.azzera(); try { history.replaceState(null, '', location.pathname); } catch { /* niente */ } });

(async () => {
  // dallo sportello o da un altro strumento: #istat=075035 (solo il codice pubblico del Comune)
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  const daPolpo = modulo.risposte.istat && !modulo.risposte.comune ? modulo.risposte.istat : null;
  const cod = ancora || daPolpo;
  if (cod && modulo.risposte.comune?.istat !== cod) {
    const c = await comuneDa(cod).catch(() => undefined);
    if (c) { scegli(c, false); }
  }
  modulo.aggiorna();
})();

montaFoto({
  contenitore: $('#foto'), strumento: 'Amministratore di sostegno', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'il decreto del giudice tutelare o la sua comunicazione dalla cancelleria',
  note: 'Leggi solo le date (del decreto e della comunicazione) e la cadenza del rendiconto. Non trascrivere nomi, codici fiscali, indirizzi, numeri di ruolo né dati sanitari.',
  alRisultato: (x) => modulo.imposta({ ...modulo.risposte, ...x }),
});
