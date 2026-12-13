// Interfaccia di «Bollo, RC e revisione dell'auto». Tutto gira nel browser: le risposte restano sul
// dispositivo e nell'indirizzo della pagina va solo, se c'è, la Regione (#regione=lombardia).

import { $, $$, esc, copia, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE, daRisposte } from '../src/domande.js';
import { valuta, testo, euro, bolloAnnuo, VERIFICATO, TERRITORI } from '../src/regole.js';

const ESEMPI = {
  utilitaria: { regione: 'lombardia', kw: 70, euro: '6', alimentazione: 'benzina', immatricolazione: '2021-03-12', uso: 'privato', mese_bollo: '3', anno_bollo: 2027, intestatario: 'persona', altra_auto: false, ultima_revisione: '2025-03-20', classe_cu: 9, sinistri: 0, scadenza_rc: '2027-02-10' },
  potente: { regione: 'lazio', kw: 220, euro: '6', alimentazione: 'benzina', immatricolazione: '2020-05-15', uso: 'privato', mese_bollo: '5', anno_bollo: 2027, ultima_revisione: '2025-05-10', classe_cu: 4, sinistri: 1, scadenza_rc: '2027-05-15' },
  elettrica: { regione: 'piemonte', kw: 150, alimentazione: 'elettrica', immatricolazione: '2023-09-04', uso: 'privato', mese_bollo: '8', anno_bollo: 2027, scadenza_rc: '2027-09-04', classe_cu: 6, sinistri: 0 },
  storica: { regione: 'toscana', kw: 95, euro: '3', alimentazione: 'benzina', immatricolazione: '2004-06-01', uso: 'privato', storica: true, mese_bollo: '6', anno_bollo: 2027, arretrato_anno: 2022, ultima_revisione: '2025-06-15', classe_cu: 1, sinistri: 0 },
  familiare: { regione: 'campania', kw: 55, euro: '6', alimentazione: 'gpl_metano', immatricolazione: '2026-11-25', uso: 'privato', intestatario: 'persona', altra_auto: false, nuova_auto: true, classe_familiare: 3, sinistri_familiare: false, scadenza_rc: '2027-11-25', non_rinnova: false },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'auto-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-info', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${id}">Rispondi: ${esc(NOMI[id])}</button>` : '');
const CARTELLE = '../cartelle/';
const DISABILITA = '../disabilita/';

function voci(elenco) {
  return `<ul class="controlli">${elenco.map((m) => {
    const [c, s] = SEGNI[m.esito] || SEGNI.dato;
    let sp = esc(m.spiegazione);
    sp = sp.replace('Una cartella o un avviso da pagare', `<a href="${CARTELLE}">Una cartella o un avviso da pagare</a>`).replace('Disabilità: permessi e agevolazioni', `<a href="${DISABILITA}">Disabilità: permessi e agevolazioni</a>`).replace('Preventivass', '<a href="https://www.preventivass.it/" target="_blank" rel="noopener">Preventivass</a>');
    return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${sp}${vai(m.dato)}</small></div></li>`;
  }).join('')}</ul>`;
}

function numeri(e) {
  const b = e.bollo, n = [];
  if (b.totale !== null && b.totale !== undefined) {
    n.push(['Bollo da pagare', euro(b.importo), b.pieno !== undefined && b.pieno !== b.importo ? `pieno: ${euro(b.pieno)} l'anno` : 'per dodici mesi']);
    if (b.superbollo) n.push(['Superbollo', euro(b.superbollo.importo), 'allo Stato, con F24']);
    if (b.scadenza) n.push(['Entro il', lungo(b.scadenza.entro), b.scadenza.periodo]);
  }
  if (e.rc.prossima) n.push(['Classe CU al rinnovo', String(e.rc.prossima), `oggi ${e.rc.classe}`]);
  else if (e.rc.classe) n.push(['Classe CU', String(e.rc.classe), '']);
  if (e.revisione.entro) n.push(['Revisione', lungo(e.revisione.entro), e.revisione.scaduta ? 'scaduta' : 'entro questa data']);
  if (!n.length) return '';
  return `<section class="pannello"><div class="occhiello">I conti</div><dl class="numeri">${n.map(([a, v, d]) => `<div><dt>${esc(a)}</dt><dd><b>${esc(v)}</b>${d ? `<small>${esc(d)}</small>` : ''}</dd></div>`).join('')}</dl></section>`;
}

// ---------- confronto tra Regioni, tabella ordinabile ----------
let ordine = { col: 'importo', giu: false };
function confronto(r) {
  const kw = Number(r.kw), cl = r.alimentazione === 'elettrica' ? '4' : r.euro;
  if (!(kw > 0) || cl === undefined) return '';
  const righe = Object.entries(TERRITORI).map(([id, t]) => {
    const b = bolloAnnuo(id, kw, cl);
    return { id, nome: t.nome, importo: b ? b.importo : null, stato: t.stato === 'verificato' ? 'tariffa 2026' : 'base, da verificare' };
  });
  righe.sort((a, b) => {
    const x = a[ordine.col], y = b[ordine.col];
    const v = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'it');
    return ordine.giu ? -v : v;
  });
  const th = (k, nome, num) => `<th${num ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(nome)}</button></th>`;
  return `<section class="pannello" aria-labelledby="t-conf"><div class="occhiello">La stessa auto nelle altre Regioni</div><h2 id="t-conf">Bollo pieno per ${esc(String(kw))} kW, Euro ${esc(cl === '6' ? '6' : cl)}</h2>
    <p class="aiuto">Senza esenzioni né riduzioni, per un anno. Paghi alla Regione dove risiedi: questa tabella serve solo a confrontare.</p>
    <div class="scorri-x"><table class="tab-regioni"><thead><tr>${th('nome', 'Regione')}${th('importo', 'Bollo', 1)}${th('stato', 'Tariffa')}</tr></thead>
    <tbody>${righe.map((x) => `<tr${x.id === r.regione ? ' class="tua"' : ''}><td>${esc(x.nome)}</td><td class="num">${x.importo === null ? '–' : esc(euro(x.importo))}</td><td>${esc(x.stato)}</td></tr>`).join('')}</tbody></table></div></section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valuta(daRisposte(r));
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const sezione = (occhiello, titolo, v) => (v.length ? `<section class="pannello"><div class="occhiello">${esc(occhiello)}</div><h2>${esc(titolo)}</h2>${voci(v)}</section>` : '');
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${e.verdetto.tono}">
      <div class="occhiello">${e.bollo.regione ? `Bollo in ${esc(e.bollo.regione)}` : 'Inizia da qui'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${numeri(e)}
    ${e.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze e i promemoria</h2>
      <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Bollo, RC e revisione dell'auto.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${sezione('Il bollo', e.bollo.regione ? `Quanto paghi in ${e.bollo.regione}` : 'Quanto paghi', e.bollo.voci)}
    ${sezione('L\'assicurazione', 'RC auto: classe, rinnovo, tolleranza', e.rc.voci)}
    ${sezione('La revisione', 'Quando farla', e.revisione.voci)}
    ${confronto(r)}
    ${e.avvertenze.length ? `<section class="pannello"><div class="occhiello">Da sapere</div><ul class="passi">${e.avvertenze.map((a) => `<li><b>${esc(a.titolo)}</b>. ${esc(a.testo)}</li>`).join('')}</ul></section>` : ''}
    <section class="pannello"><div class="occhiello">Da tenere</div><div class="azioni-doc"><button type="button" class="btn" id="copia">Copia il riepilogo</button><span class="esito-copia" id="esito-copia" role="status"></span></div>
      <p class="aiuto">Per l'importo esatto e per pagare: il servizio di calcolo e pagamento del bollo della tua Regione (o dell'ACI), con pagoPA. Il bollo si paga anche in banca, alle poste, dal tabaccaio e nelle delegazioni ACI.</p></section>
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine = { col: k, giu: ordine.col === k ? !ordine.giu : false };
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $('#copia')?.addEventListener('click', () => copia(testo(e), $('#esito-copia')));
}

// #regione=<id>: solo un codice pubblico, per arrivare da «Per te» con la Regione già scelta.
const ancora = new URLSearchParams(location.hash.slice(1)).get('regione');
if (ancora && TERRITORI[ancora] && !modulo.risposte.regione) modulo.imposta({ ...modulo.risposte, regione: ancora });

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
