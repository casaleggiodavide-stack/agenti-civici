// Interfaccia di «Fondare un'associazione». Tutto gira nel browser: le risposte e i dati per le
// bozze restano sul dispositivo. Nell'indirizzo va solo il codice ISTAT del Comune (#istat=…).

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaAssociazione, comuneDa, FORME, VERIFICATO } from '../src/regole.js';
import { documento, TITOLI, notaSport } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  quartiere: { scopo: 'quartiere', durata: 'temporaneo', persone: 5, volontari: true, pagati: false, quote: false, eventi: true, ricavi: 3000, contributi_pubblici: false, cinque_mille: false, nome_associazione: 'Comitato per il nuovo giardino', finalita: 'raccogliere i fondi per attrezzare il giardino di via dei Tigli con giochi e panchine', data_costituzione: tra(10) },
  cultura: { scopo: 'cultura', durata: 'stabile', beneficiari: 'tutti', sport: false, persone: 9, volontari: true, pagati: false, quote: true, quota_importo: 20, eventi: true, ricavi: 6000, contributi_pubblici: true, cinque_mille: true, tutela: false, nome_associazione: 'Note di quartiere', finalita: 'organizzare concerti, laboratori musicali e una piccola biblioteca di spartiti aperta a tutti', data_costituzione: tra(15) },
  volontariato: { scopo: 'volontariato', durata: 'stabile', beneficiari: 'altri', sport: false, persone: 12, volontari: true, pagati: false, quote: true, quota_importo: 10, eventi: false, contributi_pubblici: true, cinque_mille: true, tutela: false, nome_associazione: 'Spesa sospesa ODV', finalita: 'raccogliere e consegnare la spesa alle famiglie in difficoltà e agli anziani soli', data_costituzione: tra(-5) },
  sport: { scopo: 'sport', beneficiari: 'soci', persone: 8, volontari: true, pagati: true, lavoratori: 2, n_volontari: 6, quote: true, quota_importo: 150, eventi: true, ricavi: 18000, contributi_pubblici: false, cinque_mille: false, tutela: false, affiliazione: 'si', nome_associazione: 'Volley Borgo', finalita: 'promuovere la pallavolo tra ragazze e ragazzi del quartiere', data_costituzione: tra(20) },
  scuola: { scopo: 'scuola', durata: 'stabile', beneficiari: 'soci', sport: false, persone: 6, volontari: true, pagati: false, quote: true, quota_importo: 5, eventi: true, ricavi: 1500, contributi_pubblici: false, cinque_mille: false, tutela: false, nome_associazione: 'Genitori della Rodari', finalita: 'sostenere le attività della scuola primaria Gianni Rodari e organizzare feste e laboratori per le famiglie', data_costituzione: tra(30) },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'associazione-v1', alCambio: disegna });

// ---------- il Comune della sede ----------

let dati = null;
const carica = async () => (dati ||= (await import('../src/dati/comuni.js')).default);
const norma = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let righe = null;
function cerca(testo, limite = 8) {
  righe ||= dati.comuni.map(([istat, nome, sigla]) => ({ istat, nome, sigla, regione: dati.regioni[sigla] || '', n: norma(nome) }));
  let t = norma(testo);
  if (!t) return [];
  let sigla = '';
  const m = t.match(/^(.*?)\s+([a-z]{2})$/);
  if (m && righe.some((r) => r.sigla.toLowerCase() === m[2] && r.n.startsWith(m[1]))) { t = m[1]; sigla = m[2].toUpperCase(); }
  const punti = (r) => (r.n === t ? 3 : r.n.startsWith(t) ? 2 : r.n.includes(` ${t}`) ? 1 : r.n.includes(t) ? 0.5 : -1);
  return righe.filter((r) => (!sigla || r.sigla === sigla) && punti(r) >= 0)
    .sort((a, b) => punti(b) - punti(a) || a.n.length - b.n.length || a.n.localeCompare(b.n)).slice(0, limite);
}

$('#s-dove').insertAdjacentHTML('beforeend', `
  <div class="domanda cerca-ente">
    <label for="cerca-comune">Il Comune della sede legale</label>
    <input type="text" id="cerca-comune" placeholder="es. Bergamo, Lecce, San Lazzaro di Savena" autocomplete="off" aria-controls="risultati-comuni" enterkeyhint="search">
    <ul class="risultati-enti" id="risultati-comuni" hidden></ul>
    <p class="aiuto">Se ci sono più Comuni con lo stesso nome, aggiungi la sigla della provincia: «Castro LE».</p>
  </div>`);
const campo = $('#cerca-comune'), lista = $('#risultati-comuni');
let attesa, trovati = [];
campo.addEventListener('focus', () => { carica().catch(() => {}); });
campo.addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(suggerisci, 120); });
campo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); if (trovati[0]) scegli(trovati[0]); }
  if (e.key === 'ArrowDown') { e.preventDefault(); $('button', lista)?.focus(); }
});
async function suggerisci() {
  if (campo.value.trim().length < 2) { lista.hidden = true; return; }
  lista.hidden = false;
  if (!dati) lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco dei Comuni…</button></li>';
  try {
    await carica();
    trovati = cerca(campo.value);
    lista.innerHTML = trovati.length
      ? trovati.map((r, i) => `<li><button type="button" data-i="${i}">${esc(r.nome)}<small>${esc(`${r.sigla} · ${r.regione}`)}</small></button></li>`).join('')
      : '<li><button type="button" disabled>Nessun Comune con questo nome: controlla come è scritto.</button></li>';
    $$('[data-i]', lista).forEach((b) => b.addEventListener('click', () => scegli(trovati[Number(b.dataset.i)])));
  } catch {
    lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
  }
}
function scegli(riga) {
  lista.hidden = true;
  campo.value = `${riga.nome} (${riga.sigla})`;
  Object.assign(modulo.risposte, { istat: riga.istat, comune: riga.nome, sigla: riga.sigla, regione: riga.regione });
  modulo.aggiorna();
}
async function comuneDaRisposte(r) {
  if (!r.istat) return null;
  await carica();
  return comuneDa(dati, r.istat);
}

// ---------- l'esito ----------

const SEGNI = { si: ['c-si', '✓'], forse: ['c-nd', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const QUANDO = [['prima', 'Prima di firmare'], ['giorno', 'Il giorno della costituzione'], ['trenta', 'Nei primi trenta giorni'], ['poi', 'Dopo']];
const fonte = (f) => (f ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>` : '');
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const soldi = (n) => (n === null ? '—' : `${new Intl.NumberFormat('it-IT', { useGrouping: 'always' }).format(n)} €`);
let docScelto = null;
const ordine = { col: null, giu: false };
let giro = 0;

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
    <ul class="controlli">${v.voci.map((m) => {
      const [c, s] = SEGNI[m.esito] || SEGNI.dato;
      return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.fonte ? ` ${fonte(m.fonte)}.` : ''}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${m.dato}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`;
    }).join('')}</ul></section>`;
}

function alternative(v) {
  if (!v.scelta.alternative.length) return '';
  return `<section class="pannello"><div class="occhiello">Le altre strade</div><h2>Se il gruppo la pensa diversamente</h2>
    <ul class="strade">${v.scelta.alternative.map((a) => `<li><b>${esc(FORME[a.forma].nome)}</b><span>${esc(a.perche)}</span></li>`).join('')}</ul></section>`;
}

function territorio(v, r) {
  const t = v.territorio;
  if (!t) return `<section class="pannello"><div class="occhiello">Dove</div><h2>Il Comune della sede</h2><p>Scegli il Comune nella sezione «Dove avrà sede»: ti diciamo quale ufficio del RUNTS e quale Prefettura sono competenti. <button type="button" class="vai-a" data-vai-sezione="dove">Scegli il Comune</button></p></section>`;
  const enti = t.enti
    ? `<div class="tabella"><table><thead><tr><th scope="col">Sezione del RUNTS</th><th scope="col" class="num">Enti con sede a ${esc(t.comune)}</th></tr></thead><tbody>${t.enti.map((x) => `<tr><th scope="row">${esc(x.nome)}</th><td class="num">${x.n.toLocaleString('it-IT')}</td></tr>`).join('')}</tbody></table></div><p class="nota">Dati del Registro unico nazionale del Terzo settore, letti il ${esc(lungo(t.enti_letto))}.</p>`
    : `<ul class="controlli"><li class="c-nd"><span class="segno" aria-hidden="true">?</span><div><b>Quanti enti ci sono già nel Comune: serve un dato</b><small>${esc(t.enti_motivo || 'I conteggi non sono disponibili.')} <a href="https://servizi.lavoro.gov.it/runts/it-it/" target="_blank" rel="noopener">Cerca sul portale del RUNTS</a>.</small></div></li></ul>`;
  return `<section class="pannello" aria-labelledby="t-uffici"><div class="occhiello">${esc(`${t.comune} · ${t.sigla} · ${t.regione}`)}</div><h2 id="t-uffici">Gli uffici competenti</h2>
    <ul class="passi">
      <li><b>Registro del Terzo settore:</b> ${esc(t.ufficio)}. ${fonte(t.fonte)}.</li>
      <li><b>Personalità giuridica fuori dal Terzo settore:</b> ${t.prefettura ? `${esc(t.prefettura.nome)}${t.prefettura.pec ? `, PEC ${esc(t.prefettura.pec)}` : ''}${t.prefettura.indirizzo ? `, ${esc(t.prefettura.indirizzo)}` : ''}` : 'la Prefettura (o, in Valle d\'Aosta, la Regione) competente per la provincia: l\'elenco che usiamo non la indica per questa sigla'}.</li>
    </ul>
    ${enti}</section>`;
}

const COLONNE = [['voce', 'Voce', false], ['euro', 'Importo', true]];
function costi(v) {
  let righeC = [...v.costi];
  if (ordine.col) righeC.sort((a, b) => { const x = a[ordine.col], y = b[ordine.col]; const d = typeof x === 'string' ? x.localeCompare(y) : (x ?? -1) - (y ?? -1); return ordine.giu ? -d : d; });
  return `<section class="pannello" aria-labelledby="t-costi"><div class="occhiello">Quanto costa partire</div><h2 id="t-costi">I costi, con la norma</h2>
    <div class="tabella"><table><thead><tr>${COLONNE.map(([k, n, num]) => `<th scope="col"${num ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(n)}</button></th>`).join('')}</tr></thead>
    <tbody>${righeC.map((c) => `<tr><th scope="row">${esc(c.voce)}<small>${esc(c.nota)} ${fonte(c.fonte)}</small></th><td class="num">${c.euro === null ? 'dipende' : soldi(c.euro)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Totale${v.costi.some((c) => c.facoltativo) ? ' senza le voci facoltative' : ' delle voci con un importo'}</th><td class="num"><b>${soldi(v.totale)}</b></td></tr></tfoot></table></div></section>`;
}

function passi(v) {
  const gruppi = QUANDO.map(([k, t]) => {
    const p = v.passi.filter((x) => x.quando === k);
    return p.length ? `<h3 class="sottotitolo">${t}</h3><ol class="passi">${p.map((x) => `<li><b>${esc(x.titolo)}</b>. ${esc(x.testo)} <em>${fonte(x.fonte)}</em></li>`).join('')}</ol>` : '';
  }).join('');
  return `<section class="pannello" aria-labelledby="t-passi"><div class="occhiello">Cosa fare e dove</div><h2 id="t-passi">I passi, in ordine</h2>${gruppi}</section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalla data dell'assemblea</div><h2 id="t-scad">Entro quando</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 10 ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)} ${fonte(s.fonte)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Fondare un'associazione»: verifica le date con l'ufficio.`, anticipo: 7 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function blocco(titolo, occhiello, elenco) {
  if (!elenco.length) return '';
  return `<section class="pannello"><div class="occhiello">${esc(occhiello)}</div><h2>${esc(titolo)}</h2><ul class="passi">${elenco.map((o) => `<li><b>${esc(o.titolo)}</b>. ${esc(o.testo)} <em>${fonte(o.fonte)}</em></li>`).join('')}</ul></section>`;
}

function documenti(r, v) {
  if (!v.documenti.length) return '';
  if (!v.documenti.includes(docScelto)) docScelto = v.documenti[0];
  const html = documento(docScelto, r, v.forma);
  const nota = notaSport(r, v.forma);
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Le bozze</div>
    <h2 id="t-doc">${esc(TITOLI[docScelto])}</h2>
    <div class="schede-lettere" role="tablist">${v.documenti.map((t) => `<button type="button" role="tab" aria-selected="${t === docScelto}" data-doc="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>
    <p style="margin:0 0 10px">Bozze da adattare al vostro gruppo: i campi tra parentesi quadre sono da completare. ${v.forma === 'asd' ? 'Prima di firmare, chiedete all\'organismo sportivo a cui vi affiliate se ha un suo modello di statuto.' : FORME[v.forma]?.ets ? 'Prima di firmare, fatele leggere al Centro di servizio per il volontariato (CSV) della vostra provincia: il servizio è gratuito per i volontari.' : ''}${nota ? ` ${esc(nota)}` : ''}</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

async function disegna(r, stato) {
  const mio = ++giro;
  $('#avviso-esempio').hidden = !stato.esempio;
  let comune = null;
  if (r.istat) { try { comune = await comuneDaRisposte(r); } catch { comune = null; } }
  if (mio !== giro) return;
  if (comune && !campo.value) campo.value = `${comune.nome} (${comune.sigla})`;
  if (!r.istat && document.activeElement !== campo) campo.value = '';
  const v = valutaAssociazione(r, { comune });
  const verificato = lungo(VERIFICATO);
  if (!v.forma) {
    $('#esito').innerHTML = `<section class="pannello verdetto" data-tono="dato"><div class="occhiello">Inizia da qui</div><p class="titolo">${esc(v.verdetto.titolo)}</p><p>${esc(v.verdetto.testo)}</p></section>`;
    return;
  }
  const prossima = v.scadenze.find((x) => !x.scaduta);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">La forma che fa per voi</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      <ul class="sintesi">
        <li><b>Per partire</b> ${soldi(v.totale)}${v.costi.some((c) => c.euro === null) ? ', più le voci che dipendono dal fornitore' : ''}</li>
        <li><b>Chi risponde dei debiti</b> ${esc(v.responsabilita.titolo.charAt(0).toLowerCase() + v.responsabilita.titolo.slice(1))}</li>
        ${prossima ? `<li><b>Prossima scadenza</b> ${esc(lungo(prossima.data))}: ${esc(prossima.titolo.charAt(0).toLowerCase() + prossima.titolo.slice(1))}</li>` : ''}
      </ul>
    </section>
    ${v.avvisi.map((a) => `<section class="pannello attenzione"><p style="margin:0">${esc(a)}</p></section>`).join('')}
    ${voci(v)}
    ${alternative(v)}
    ${costi(v)}
    ${passi(v)}
    ${scadenze(v)}
    <section class="pannello"><div class="occhiello">Responsabilità</div><h2>${esc(v.responsabilita.titolo)}</h2><p>${esc(v.responsabilita.testo)} ${fonte(v.responsabilita.fonte)}</p>${v.riconoscimento ? `<p><b>${esc(v.riconoscimento.titolo)}.</b> ${esc(v.riconoscimento.testo)} ${fonte(v.riconoscimento.fonte)}</p>` : ''}</section>
    ${blocco('Cosa fare ogni anno', 'Dopo la nascita', v.obblighi)}
    ${blocco('Le regole fiscali', 'Il fisco', v.fiscale)}
    ${territorio(v, r)}
    ${documenti(r, v)}
    <section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}${f.dal_2027 ? ` · dal 2027: ${fonte(f.dal_2027)}` : ''}</li>`).join('')}</ul></section>`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-vai-sezione]').forEach((b) => b.addEventListener('click', () => { $('#s-dove').scrollIntoView({ block: 'center' }); campo.focus({ preventScroll: true }); }));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-doc]').forEach((b) => b.addEventListener('click', () => { docScelto = b.dataset.doc; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine.giu = ordine.col === k ? !ordine.giu : k !== 'voce';
    ordine.col = k;
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

// ---------- esempi, ancora, memoria ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => {
  const r = { ...ESEMPI[b.dataset.esempio] };
  const tieni = modulo.risposte;
  if (tieni.istat) Object.assign(r, { istat: tieni.istat, comune: tieni.comune, sigla: tieni.sigla, regione: tieni.regione });
  modulo.imposta(r, { esempio: true });
}));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => { campo.value = ''; modulo.azzera(); });

// Apertura da un altro strumento o dallo sportello: #istat=026086 (l'ancora non arriva al server).
function daAncora() {
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  if (!ancora) return;
  carica().then(() => {
    const c = comuneDa(dati, ancora);
    if (!c) return;
    campo.value = `${c.nome} (${c.sigla})`;
    Object.assign(modulo.risposte, { istat: c.istat, comune: c.nome, sigla: c.sigla, regione: c.regione });
    modulo.aggiorna();
  }).catch(() => {});
}
daAncora();
addEventListener('hashchange', daAncora);
modulo.aggiorna();
