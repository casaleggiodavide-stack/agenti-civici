// Interfaccia di «Troppi debiti: come uscirne». Tutto gira nel browser: redditi, debiti, nomi e
// codici fiscali non lasciano il dispositivo; nell'indirizzo della pagina va al massimo il codice
// ISTAT del Comune (#istat=072006).

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaDebiti, tabellaSoglie, VERIFICATO, eur, lungo } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  famiglia: { chi: 'consumatore', reddito_mensile: 1450, mensilita: '13', spese: 1250, persone: 3, prestiti_residuo: 18000, prestiti_rata: 390, carte_residuo: 6500, carte_rata: 220, finanziarie_residuo: 3200, finanziarie_rata: 150, casa: 'affitto', beni: false, pignoramenti: false, debiti_esclusi: false, esdebitato_prima: 'no', taeg: 23.9, categoria_taeg: 'revolving', data_contratto: '2024-03-10', documento: 'rientro', rientro_tipo: 'carte', _istat: '072006' },
  pensionata: { chi: 'consumatore', reddito_mensile: 780, mensilita: '13', spese: 690, persone: 1, prestiti_residuo: 9500, prestiti_rata: 160, fisco_residuo: 4200, casa: 'altro', beni: false, pignoramenti: true, debiti_esclusi: false, esdebitato_prima: 'no', documento: 'occ', _istat: '058091' },
  casa: { chi: 'consumatore', reddito_mensile: 2300, mensilita: '14', spese: 1300, persone: 4, mutuo_residuo: 96000, mutuo_rata: 610, prestiti_residuo: 22000, prestiti_rata: 450, carte_residuo: 4800, carte_rata: 160, finanziarie_residuo: 7000, finanziarie_rata: 230, casa: 'proprieta_mutuo', mutuo_in_regola: true, beni: false, pignoramenti: false, esdebitato_prima: 'no', documento: 'cr', _istat: '015146' },
  artigiano: { chi: 'impresa', sopra_soglie: false, attivita_prosegue: true, reddito_mensile: 1900, mensilita: '12', spese: 1200, persone: 2, fisco_residuo: 38000, fisco_rata: 420, fornitori_residuo: 21000, fornitori_rata: 600, prestiti_residuo: 15000, prestiti_rata: 310, casa: 'affitto', beni: true, esdebitato_prima: 'no', documento: 'occ', _istat: '001272' },
  usura: { taeg: 27.4, categoria_taeg: 'personale', data_contratto: '2026-11-03' },
};

// ---------- l'elenco dei Comuni e la ricerca ----------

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

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'debiti-v1', alCambio: disegna });

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.id = 'd-comune';
box.innerHTML = `
  <label for="cerca-comune">Il Comune dove abiti</label>
  <input type="text" id="cerca-comune" placeholder="es. Bari, Monza, Castro LE" autocomplete="off" aria-controls="risultati-comune" enterkeyhint="search">
  <ul class="risultati-enti" id="risultati-comune" hidden></ul>
  <div id="scelto-comune"></div>`;
$('#s-dove')?.append(box);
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
  delete modulo.risposte.istat;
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

const SEGNI = { si: ['c-si', '✓'], forse: ['c-nd', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-info', 'i'] };
const ESITI = { si: 'Puoi provarci', forse: 'Da verificare', no: 'Non è per te', dato: 'Serve un dato' };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
NOMI.comune = 'Il Comune dove abiti';
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const rispondi = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${esc(id)}">Rispondi: ${esc(NOMI[id])}</button>` : '');
let ordineSoglie = { col: null, giu: false };

function pannelloConti(c) {
  if (c.redditoMese === null) return '';
  const riga = (et, val, cl = '') => `<tr class="${cl}"><th scope="row">${esc(et)}</th><td class="num">${esc(val)}</td></tr>`;
  return `<section class="pannello" aria-labelledby="t-conti"><div class="occhiello">I conti del mese</div><h2 id="t-conti">Quanto resta per le rate</h2>
    <table class="conti"><tbody>
      ${riga(`Entrate${c.mensilita !== 12 ? ` (${c.mensilita} mensilità su 12 mesi)` : ''}`, eur(c.redditoMese))}
      ${c.spese !== null ? riga('Spese essenziali', `− ${eur(c.spese)}`) : ''}
      ${c.disponibile !== null ? riga('Restano per le rate', eur(c.disponibile), 'parziale') : ''}
      ${c.perTipo.filter((x) => x.rata).map((x) => riga(`Rata: ${x.nome.toLowerCase()}`, `− ${eur(x.rata)}`)).join('')}
      ${c.resta !== null && c.rate ? riga(c.resta < 0 ? 'Mancano ogni mese' : 'Resta ogni mese', eur(Math.abs(c.resta)), c.resta < 0 ? 'totale negativo' : 'totale') : ''}
    </tbody></table>
    ${c.residui ? `<p class="aiuto">Debiti ancora da pagare: <b>${esc(eur(c.residui))}</b>${c.quota !== null && c.rate ? `. Le rate prendono il ${esc(String(c.quota).replace('.', ','))}% delle entrate` : ''}.</p>` : ''}
    ${c.minimoMese !== null ? `<p class="aiuto">Minimo per vivere secondo la legge per la tua famiglia: <b>${esc(eur(c.minimoMese))} al mese</b>. Soglia di reddito per chi non può pagare: <b>${esc(eur(c.sogliaIncapiente))} l'anno</b>.</p>` : ''}
  </section>`;
}

function pannelloStrade(v) {
  if (!v.strade.length) return '';
  return `<section class="pannello" aria-labelledby="t-strade"><div class="occhiello">Codice della crisi d'impresa e dell'insolvenza</div><h2 id="t-strade">Le strade per uscirne</h2>
    <ul class="strade">${v.strade.map((s) => `<li data-tono="${s.esito === 'si' ? 'si' : s.esito === 'no' ? 'neutro' : 'forse'}">
      <div class="testa-strada"><b>${esc(s.titolo)}</b><span class="esito-strada">${esc(ESITI[s.esito])}</span></div>
      <span>${esc(s.perche)}${rispondi(s.dato)}</span>
      <details><summary>Requisiti, casa e stipendio</summary>
        <p class="sottotitolo">Requisiti</p><ul class="aiuto-lista">${s.requisiti.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <p class="sottotitolo">La casa</p><p>${esc(s.casa)}</p>
        <p class="sottotitolo">Lo stipendio e la pensione</p><p>${esc(s.stipendio)}</p>
        <p class="aiuto">D.lgs. 14/2019, ${esc(s.articoli)}.</p>
      </details></li>`).join('')}</ul></section>`;
}

function pannelloVoci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Da sapere</h2>
    <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${rispondi(m.dato)}</small></div></li>`; }).join('')}</ul></section>`;
}

function tabellaUsura(t) {
  const COL = [['nome', 'Tipo di finanziamento'], ['classe', 'Importo'], ['tegm', 'Tasso medio', true], ['soglia', 'Soglia', true]];
  const righe = [...t.righe];
  if (ordineSoglie.col) righe.sort((a, b) => { const x = a[ordineSoglie.col], y = b[ordineSoglie.col]; const d = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'it'); return ordineSoglie.giu ? -d : d; });
  const p = (n) => `${n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}%`;
  return `<details class="soglie"><summary>La tabella dei tassi soglia dal ${esc(lungo(t.dal))} al ${esc(lungo(t.al))}</summary>
    <div class="scorri-x"><table class="tab-soglie">
      <thead><tr>${COL.map(([k, nome, n]) => `<th${n ? ' class="num"' : ''} aria-sort="${ordineSoglie.col === k ? (ordineSoglie.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(nome)}</button></th>`).join('')}</tr></thead>
      <tbody>${righe.map((r) => `<tr><td>${esc(r.nome)}</td><td>${esc(r.classe)}</td><td class="num">${esc(p(r.tegm))}</td><td class="num"><b>${esc(p(r.soglia))}</b></td></tr>`).join('')}</tbody>
    </table></div>
    <p class="aiuto">${fonte(t.fonte)}${t.scaduta ? '. Attenzione: questa tabella non è più in vigore, guarda il decreto del trimestre in corso' : ''}.</p></details>`;
}

function pannelloUsura(v) {
  const t = tabellaSoglie(v.oggi);
  const u = v.usura;
  const tono = !u ? 'neutro' : u.esito === 'sopra' ? 'no' : u.esito === 'vicino' || u.esito === 'dato' ? 'forse' : 'si';
  return `<section class="pannello" aria-labelledby="t-usura"><div class="occhiello">Segnali di usura</div><h2 id="t-usura">Il tasso e la soglia</h2>
    ${u ? `<div class="parere" data-tono="${tono}"><b>${esc(u.titolo)}</b><p>${esc(u.testo)}${rispondi(u.dato)}${u.link ? ` <a href="${esc(u.link)}" target="_blank" rel="noopener">Serie storica della Banca d'Italia</a>` : ''}</p></div>` : '<p>Se un prestito ti sembra troppo caro, scrivi il TAEG nella sezione «Un tasso troppo alto?»: lo confrontiamo con la soglia del trimestre in cui hai firmato.</p>'}
    ${u?.esito === 'sopra' ? `<p>Se qualcuno ti presta soldi fuori da banche e finanziarie, o ti minaccia, chiama il 112. Le fondazioni e associazioni antiusura riconosciute ascoltano gratis e possono aiutarti ad avere un prestito in banca con la loro garanzia. <a href="${esc(altroStrumento('denuncia'))}">Come presentare una denuncia</a>.</p>` : ''}
    ${tabellaUsura(t)}
  </section>`;
}

function pannelloTribunale(v) {
  const t = v.tribunale;
  if (!t) return `<section class="pannello"><div class="occhiello">Dove</div><h2>Il tuo tribunale e l'OCC</h2><p>Scrivi il Comune dove abiti nella sezione «Dove abiti»: ti diciamo il tribunale del tuo circondario.${rispondi('comune')}</p><p class="aiuto"><a href="${esc(v.registroOcc)}" target="_blank" rel="noopener">Il registro degli OCC del Ministero della Giustizia</a>.</p></section>`;
  return `<section class="pannello" aria-labelledby="t-trib"><div class="occhiello">Dove presentare la domanda</div><h2 id="t-trib">${esc(t.nome)}</h2>
    <p>${esc(t.indirizzo)}${t.citta ? `, ${t.cap ? `${esc(t.cap)} ` : ''}${esc(t.citta)}` : ''}${t.pec ? `<br>PEC ${esc(t.pec)}` : ''}${t.telefono ? `<br>Telefono ${esc(t.telefono)}` : ''}</p>
    <p>La domanda non la porti tu in tribunale: passa da un <b>Organismo di composizione della crisi (OCC)</b> di questo circondario. ${esc(v.occChi)} Se nel circondario non c'è un OCC, il presidente del tribunale nomina un professionista.</p>
    <p class="azioni-doc"><a class="btn" href="${esc(v.registroOcc)}" target="_blank" rel="noopener">Il registro degli OCC</a>${t.sito ? `<a class="btn" href="${esc(t.sito)}" target="_blank" rel="noopener">Il sito del tribunale</a>` : ''}</p>
    <p class="aiuto">Il registro del Ministero si consulta con Microsoft Edge in «modalità Internet Explorer», come spiega la pagina del Ministero. Tribunale: ${esc(t.fonte)}, letta il ${esc(lungo(t.letto))}.</p>
  </section>`;
}

function pannelloDocumento(r) {
  const tipo = r.documento || 'cr';
  const html = lettera(r, tipo);
  const d = destinatario(r, tipo);
  const nota = {
    cr: 'Puoi anche fare la richiesta online, gratis, dal portale «Servizi online» della Banca d\'Italia con SPID, CIE o CNS: è il modo più veloce. Questa lettera serve se preferisci la posta o lo sportello di una Filiale.',
    sic: 'Scrivi a ogni archivio (CRIF, Experian, CTC, Assilea): gli indirizzi sono sui loro siti. Allega un documento d\'identità.',
    rientro: 'Mandala per PEC o raccomandata con ricevuta di ritorno e conserva la ricevuta. La rata proposta divide quello che ti resta dopo le spese tra tutti i creditori.',
    occ: 'Mandala per PEC o email all\'OCC scelto. Il primo colloquio serve a capire la strada e i costi.',
  }[tipo];
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">Le lettere</div>
    <h2 id="t-doc">${esc(oggetto(r, tipo).split(' - ')[0])}</h2>
    <div class="scelta-doc" role="group" aria-label="Scegli la lettera">${DOMANDE.find((x) => x.id === 'documento').opzioni.map(([k, t]) => `<button type="button" class="btn" data-doc="${esc(k)}" aria-pressed="${k === tipo}">${esc(t.replace(/^La (richiesta|proposta) (di |a |all')?/, '').replace(/^(.)/, (c) => c.toUpperCase()))}</button>`).join('')}</div>
    <p style="margin:0 0 10px">${esc(nota)} I campi gialli sono da completare nella sezione «I dati per le lettere».</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.pec || '', oggetto(r, tipo), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div></section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  mostraComune(r.comune);
  const v = valutaDebiti(r);
  const lista_ = (occhiello, titolo, voci, cls = '') => (voci.length ? `<section class="pannello ${cls}"><div class="occhiello">${esc(occhiello)}</div><h2>${esc(titolo)}</h2><ol class="passi">${voci.join('')}</ol></section>` : '');
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono === 'dato' ? 'neutro' : v.verdetto.tono)}">
      <div class="occhiello">${v.conti.redditoMese === null ? 'Inizia da qui' : 'Il tuo bilancio'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${pannelloConti(v.conti)}
    ${pannelloStrade(v)}
    ${pannelloVoci(v)}
    ${pannelloTribunale(v)}
    ${pannelloUsura(v)}
    ${pannelloDocumento(r)}
    ${lista_('Come si procede', 'I passi', v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`))}
    <section class="pannello"><div class="occhiello">Persone vere</div><h2>A chi chiedere aiuto</h2><ul class="aiuto-lista">${v.aiuto.map((x) => `<li><b>${esc(x.chi)}</b>. ${esc(x.quando)}</li>`).join('')}</ul></section>
    <section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.rimandi.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>
    <section class="pannello attenzione"><div class="occhiello">Da sapere</div><ul class="aiuto-lista">${v.avvertenze.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
    <section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => (b.dataset.vai === 'comune' ? campo.focus() : vaiAllaDomanda(b.dataset.vai))));
  $$('[data-doc]').forEach((b) => b.addEventListener('click', () => { modulo.imposta({ ...modulo.risposte, documento: b.dataset.doc }, { esempio: modulo.esempio }); $('#t-doc')?.scrollIntoView({ block: 'nearest' }); }));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordineSoglie = { col: k, giu: ordineSoglie.col === k ? !ordineSoglie.giu : false };
    disegna(modulo.risposte, { esempio: modulo.esempio });
    $('details.soglie').open = true;
  }));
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
  // dallo sportello o da un altro strumento: #istat=072006 (solo il codice pubblico del Comune)
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  const daPolpo = modulo.risposte.istat && !modulo.risposte.comune ? modulo.risposte.istat : null;
  const cod = ancora || daPolpo;
  if (cod && modulo.risposte.comune?.istat !== cod) {
    const c = await comuneDa(cod).catch(() => undefined);
    if (c) scegli(c, false);
  }
  modulo.aggiorna();
})();
