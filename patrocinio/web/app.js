// Interfaccia di «L'avvocato pagato dallo Stato». Tutto gira nel browser: nomi, codici fiscali,
// redditi e indirizzi non lasciano il dispositivo; nell'indirizzo della pagina va al massimo il
// codice ISTAT del Comune (#istat=058091).

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE, situazione } from '../src/domande.js';
import { valutaPatrocinio, euro, VERIFICATO, GIUSTIZIA_MAP, CNF_RICERCA } from '../src/regole.js';
import { documento, TITOLI } from '../src/documento.js';

const ESEMPI = {
  sfratto: { tipo: 'civile', fase: 'in_corso', ruolo: 'convenuto', cessione_crediti: false, cittadinanza: 'italiana', conviventi: 2, conflitto: false, reddito_tuo: 9800, redditi_esenti_tuoi: 0, reddito_familiari: 2400, _istat: '063049' },
  imputato: { tipo: 'penale_indagato', fase_penale: 'indagini', condanna: 'no', piu_difensori: false, cittadinanza: 'italiana', conviventi: 3, conflitto: false, reddito_tuo: 14200, redditi_esenti_tuoi: 0, reddito_familiari: 1500, _istat: '072006' },
  stalking: { tipo: 'penale_offeso', fase_penale: 'indagini', reato: 'stalking', piu_difensori: false, cittadinanza: 'italiana', _istat: '015146' },
  separazione: { tipo: 'separazione', fase: 'prima', ruolo: 'attore', cittadinanza: 'italiana', conviventi: 2, reddito_tuo: 11800, redditi_esenti_tuoi: 300, reddito_familiari: 0, _istat: '048017' },
  licenziamento: { tipo: 'lavoro', fase: 'prima', ruolo: 'attore', cittadinanza: 'permesso', conviventi: 1, conflitto: false, reddito_tuo: 16200, redditi_esenti_tuoi: 0, reddito_familiari: 0, _istat: '001272' },
};

let elenco = null;
const caricaComuni = async () => (elenco ||= fetch(new URL('../dati/comuni.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
const daRiga = (c) => (c ? { istat: c[0], nome: c[1], sigla: c[2] } : null);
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

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'patrocinio-v1', alCambio: disegna });

// ---------- la ricerca del Comune ----------

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.id = 'd-comune';
box.innerHTML = `
  <label for="cerca-comune">Il Comune del giudice</label>
  <input type="text" id="cerca-comune" placeholder="es. Napoli, Monza, Castro LE" autocomplete="off" aria-controls="risultati-comune" enterkeyhint="search">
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
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const sito = (u) => (/^https?:/.test(u) ? u : `https://${u}`);
let docScelto = null;

function conto(v) {
  if (!v.tipo || v.deroga) return '';
  const r = v.reddito, s = v.soglia;
  const riga = (t, n, cls = '') => `<li class="${cls}"><span>${esc(t)}</span><b class="cifra">${n === null || n === undefined ? '?' : esc(euro(n))}</b></li>`;
  const pct = r.completo ? Math.min(100, Math.round((r.totale / s.totale) * 100)) : 0;
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">Il conto, ${esc(v.anno.testo)}</div><h2 id="t-conto">Reddito e soglia</h2>
    <ul class="conto-reddito">
      ${riga('Il tuo reddito, compresi esenti e tassati alla fonte', r.proprio)}
      ${r.soloProprio ? '' : riga('I familiari che vivono con te', r.familiari)}
      ${riga('Reddito che conta', r.totale, 'totale')}
      ${riga(s.maggiorazione ? `Soglia: ${euro(s.base)} più ${euro(s.maggiorazione)} per ${s.familiari} familiar${s.familiari === 1 ? 'e' : 'i'}` : 'Soglia di legge', s.totale, 'totale')}
    </ul>
    ${r.completo ? `<div class="barra" role="img" aria-label="Reddito pari al ${pct}% della soglia"><span style="width:${pct}%" data-tono="${r.totale <= s.totale ? 'si' : 'no'}"></span></div>` : ''}
    <p class="nota">Soglia aggiornata dal <a href="${esc(s.decreto.url)}" target="_blank" rel="noopener">decreto del 22 aprile 2025</a> (${esc(s.decreto.gu)}).${r.soloProprio && v.reddito.motivo ? ` Conta solo il tuo reddito: ${esc(v.reddito.motivo)}.` : ''}</p>
  </section>`;
}

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
    <ul class="controlli">${v.voci.map((m) => {
      const [c, s] = SEGNI[m.esito] || SEGNI.dato;
      return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${m.dato}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}${m.fonte ? ` <span class="fonte-voce">${fonte(m.fonte)}</span>` : ''}</small></div></li>`;
    }).join('')}</ul></section>`;
}

function dove(v, r) {
  const d = v.dove;
  if (!d) return '';
  const o = d.ordine, t = d.tribunale;
  const ordine = o && d.chi === 'coa' ? `
    <p><b>${esc(o.nome)}</b>${o.pec ? `<br>PEC <span class="pec">${esc(o.pec)}</span>` : ''}</p>
    ${o.sito ? `<p><a href="${esc(sito(o.sito))}" target="_blank" rel="noopener">Sito dell'ordine</a>: modulo dell'istanza, orari dello sportello ed elenco degli avvocati per il patrocinio a spese dello Stato.</p>` : '<p>Il sito dell\'ordine non è indicato correttamente nell\'Indice della PA: chiedi in tribunale o cerca il modulo e l\'elenco degli avvocati per il patrocinio dal sito del tribunale.</p>'}` : '';
  const elencoAvv = o && d.chi !== 'coa' ? `<p>L'elenco degli avvocati per il patrocinio lo tiene il <b>${esc(o.nome)}</b>${o.sito ? `: <a href="${esc(sito(o.sito))}" target="_blank" rel="noopener">sito dell'ordine</a>` : ''}.</p>` : '';
  const trib = t ? `<p>${esc(t.nome)}: ${esc(t.indirizzo)}${t.citta ? `, ${esc(t.cap ? t.cap + ' ' : '')}${esc(t.citta)}` : ''}${t.sito ? `. <a href="${esc(sito(t.sito))}" target="_blank" rel="noopener">Sito del tribunale</a>` : ''}.</p>` : '';
  const senza = !r.comune && ['coa', 'giudice'].includes(d.chi) && r.fase !== 'impugnazione' ? `<p class="nota">Scegli il Comune qui a sinistra e ti dico l'ordine e il tribunale. <button type="button" class="link" data-vai="comune">Scegli il Comune</button></p>` : '';
  return `<section class="pannello tribunale" aria-labelledby="t-dove"><div class="occhiello">Dove si presenta</div><h2 id="t-dove">${esc(d.titolo)}</h2>
    <p>${esc(d.testo)}</p>
    ${ordine}${elencoAvv}${trib}${senza}
    ${d.link ? `<p><a href="${esc(d.link)}" target="_blank" rel="noopener">Giustizia amministrativa</a>: le commissioni del patrocinio di ogni TAR.</p>` : ''}
    <p class="nota">Ordini dal <a href="${esc(CNF_RICERCA)}" target="_blank" rel="noopener">Consiglio nazionale forense</a> (dove controlli anche che un avvocato sia iscritto), siti e PEC dall'Indice della PA, tribunali dalla <a href="${esc(GIUSTIZIA_MAP)}" target="_blank" rel="noopener">Giustizia Map</a> del Ministero della Giustizia${t?.letto ? `, letta il ${esc(lungo(t.letto))}` : ''}.</p>
  </section>`;
}

const lista_ = (titolo, occhiello, righe, cls = 'passi', extra = '') => (righe.length ? `<section class="pannello${extra}"><div class="occhiello">${occhiello}</div><h2>${titolo}</h2><ul class="${cls}">${righe.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></section>` : '');

function copre(v) {
  if (!v.copre.length) return '';
  return `<section class="pannello" aria-labelledby="t-copre"><div class="occhiello">Cosa paga lo Stato</div><h2 id="t-copre">Cosa copre e cosa no</h2>
    <h3 class="sottotitolo">Copre</h3><ul class="controlli">${v.copre.map((x) => `<li class="c-si"><span class="segno" aria-hidden="true">✓</span><div>${esc(x)}</div></li>`).join('')}</ul>
    <h3 class="sottotitolo">Non copre</h3><ul class="controlli">${v.non_copre.map((x) => `<li class="c-no"><span class="segno" aria-hidden="true">–</span><div>${esc(x)}</div></li>`).join('')}</ul></section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai dato</div><h2 id="t-scad">Entro quando</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «L'avvocato pagato dallo Stato»: fanno fede gli atti del procedimento.`, anticipo: s.id === 'ricorso_rigetto' ? 3 : 15 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function passi(v) {
  if (!v.passi.length) return '';
  return `<section class="pannello" aria-labelledby="t-passi"><div class="occhiello">Cosa fare</div><h2 id="t-passi">I passi, in ordine</h2>
    <ol class="passi">${v.passi.map((x) => `<li><b>${esc(x.titolo)}</b>. ${esc(x.testo)}</li>`).join('')}</ol></section>`;
}

function pannelloDocumenti(r, v) {
  if (!v.lettere.length) return '';
  if (!v.lettere.includes(docScelto)) docScelto = v.lettere[0];
  const html = documento(docScelto, r, v);
  const schede = v.lettere.length > 1 ? `<div class="schede-lettere" role="tablist">${v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === docScelto}" data-doc="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>` : '';
  const come = {
    istanza: 'Stampala, completa i campi tra parentesi quadre, firmala e presentala con gli allegati. Se qualcosa non corrisponde al tuo caso, cambialo: l\'istanza è tua e le dichiarazioni sono sotto la tua responsabilità.',
    allegati: 'Spunta i documenti man mano che li raccogli.',
    variazioni: 'Da mandare ogni anno, entro 30 giorni dalla scadenza dell\'anno dall\'istanza, finché il processo non finisce.',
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
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  mostraComune(r.comune);
  const s = situazione(r);
  const v = valutaPatrocinio(s);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const tono = v.verdetto.tono === 'dato' ? 'neutro' : v.verdetto.tono;
  const prossima = v.scadenze.find((x) => !x.scaduta);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(tono)}">
      <div class="occhiello">${r.tipo ? esc(v.etichetta) : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${r.tipo ? `<ul class="sintesi">${v.deroga ? '<li><b>Reddito</b> Non conta, per il reato subito</li>' : `<li><b>Soglia</b> ${esc(euro(v.soglia.totale))} all'anno</li>`}${v.dove ? `<li><b>Dove</b> ${esc(v.dove.ordine && v.dove.chi === 'coa' ? v.dove.ordine.nome : v.dove.titolo)}</li>` : ''}${prossima ? `<li><b>Prossima scadenza</b> ${esc(lungo(prossima.data))}: ${esc(prossima.titolo.charAt(0).toLowerCase() + prossima.titolo.slice(1))}</li>` : ''}</ul>` : ''}
    </section>
    ${scadenze(v)}
    ${conto(v)}
    ${voci(v)}
    ${dove(v, r)}
    ${copre(v)}
    ${passi(v)}
    ${pannelloDocumenti(s, v)}
    ${lista_('Revoca e false dichiarazioni', 'Da sapere', v.revoca, 'passi', ' attenzione')}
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
  // dallo sportello o da un altro strumento: #istat=058091 (solo il codice pubblico del Comune)
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  if (ancora && modulo.risposte.comune?.istat !== ancora) {
    const c = await comuneDa(ancora).catch(() => undefined);
    if (c) scegli(c, false);
  }
  modulo.aggiorna();
})();

montaFoto({
  contenitore: $('#foto'), strumento: 'L\'avvocato pagato dallo Stato', domande: DOMANDE.filter((d) => d.sezione !== 'istanza'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la dichiarazione dei redditi (730 o modello Redditi) o la Certificazione Unica',
  note: 'Leggi solo il reddito imponibile (rigo del reddito imponibile) e l\'anno. Non trascrivere nomi, codici fiscali, indirizzi né altri dati personali.',
  alRisultato: (x) => modulo.imposta({ ...modulo.risposte, ...x }),
});
