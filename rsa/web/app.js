// Interfaccia di «Un genitore non autosufficiente: casa o RSA». Tutto gira nel browser: nomi, recapiti,
// soldi e notizie sulla salute non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaAssistenza, fmtEur, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI, COME } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  inizio: { momento: 'inizio', ruolo: 'figlio', eta: 83, uvm: 'no', accompagnamento: 'no', bisogni: 'non si lava e non si veste da solo, dimentica le medicine, è caduto due volte nell\'ultimo mese' },
  casa: { momento: 'casa', ruolo: 'figlio', eta: 87, uvm: 'chiesta', data_uvm: tra(-45), accompagnamento: 'si', gravissimo: true, isee: 5200, data_dimissione: tra(-8), bisogni: 'non si alza dal letto, va girata ogni tre ore, imboccata e cambiata' },
  cerca: { momento: 'cerca', ruolo: 'figlio', eta: 85, uvm: 'fatta', accompagnamento: 'si', demenza: true, struttura: 'convenzionata', unita: 'giorno', quota_ospite: 64, quota_asl: 64, pensione: 1080, tredicesima: true, spese_personali: 80, isee: 8900, comune_domanda: 'no', coniuge: false, figlio_ise: 28000, figlio_nucleo: 3 },
  figli: { momento: 'dentro', ruolo: 'figlio', eta: 90, uvm: 'fatta', accompagnamento: 'si', demenza: false, struttura: 'convenzionata', unita: 'mese', quota_ospite: 1950, pensione: 940, tredicesima: true, comune_domanda: 'attesa', data_comune: tra(-20), isee: 7400, richiesta_figli: 'struttura', firma: 'rappresentante', chi_paga: 'persona', disabilita_104: true, spesa_sanitaria: 7800 },
  comune: { momento: 'dentro', ruolo: 'ads', eta: 88, uvm: 'fatta', accompagnamento: 'si', demenza: true, struttura: 'convenzionata', unita: 'giorno', quota_ospite: 58, quota_asl: 47, pensione: 870, tredicesima: true, comune_domanda: 'negata', data_comune_no: tra(-15), isee: 11200, richiesta_figli: 'comune' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'rsa-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-nd', 'i'] };
const ESITI = { si: 'sì', no: 'no', forse: 'da accertare', dato: 'serve un dato' };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?.*$/, '')]));
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
let letteraScelta = null;
let primaLettera = '';

const rispondi = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${esc(id)}">Rispondi: ${esc(NOMI[id])}</button>` : '');
const riga = (nome, nota, cifra, classe = '') => `<tr${classe ? ` class="${classe}"` : ''}><th scope="row">${esc(nome)}${nota ? `<small>${esc(nota)}</small>` : ''}</th><td>${esc(cifra)}</td></tr>`;

function conto(v) {
  const c = v.conto;
  if (!c) return '';
  const righe = [riga('Quota chiesta alla famiglia', `${fmtEur(c.quota)} al ${c.unita}, per ${c.perAnno} ${c.unita === 'mese' ? 'mesi' : 'giorni'}`, fmtEur(c.annua))];
  if (c.personali) righe.push(riga('Spese personali', 'da lasciare alla persona', fmtEur(c.personali)));
  for (const x of c.entrate) righe.push(riga(x.nome, x.come, `− ${fmtEur(x.euro)}`));
  if (c.resta === null) righe.push(riga('Resta da pagare', '', 'manca la pensione', 'totale'));
  else if (c.resta > 0) righe.push(riga('Resta da pagare in un anno', '', fmtEur(c.resta), 'totale'), riga('Cioè, al mese', '', fmtEur(c.restaMese), 'totale'));
  else righe.push(riga('La quota è coperta. Avanzano in un anno', '', fmtEur(c.avanza), 'totale'));
  let barra = '';
  if (c.resta !== null) {
    const resta = Math.min(100, (c.resta / (c.annua + c.personali)) * 100);
    barra = `<div class="barra-retta" role="img" aria-label="Coperto il ${Math.round(100 - resta)}%, resta il ${Math.round(resta)}%"><span style="width:${100 - resta}%"></span><span class="b-resta" style="width:${resta}%"></span></div>`;
  }
  const asl = c.aslAnnua ? `La ASL paga a parte circa ${esc(fmtEur(Math.round(c.aslAnnua)))} l'anno. ` : '';
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">Stima di un anno, sulle cifre che hai scritto</div><h2 id="t-conto">Il conto della retta</h2>
    ${barra}<table class="conti"><tbody>${righe.join('')}</tbody></table>
    <p class="nota">${asl}Non ci sono i supplementi, le tasse e il risparmio nella dichiarazione dei redditi.${c.resta === null ? rispondi('pensione') : ''}</p></section>`;
}

function prestazione(v) {
  const p = v.prestazione;
  if (!p) return '';
  const req = p.requisiti.map((q) => `<li><span>${esc(q.testo)}${q.esito === 'dato' ? rispondi(q.dato) : ''}</span><b>${ESITI[q.esito]}</b></li>`).join('');
  return `<section class="pannello" aria-labelledby="t-pu"><div class="occhiello">Aiuto INPS per restare a casa</div><h2 id="t-pu">${esc(p.titolo)}</h2><p>${esc(p.testo)}</p><ul class="requisiti">${req}</ul></section>`;
}

function fisco(v) {
  const f = v.fisco;
  if (!f) return '';
  return `<section class="pannello" aria-labelledby="t-fisco"><div class="occhiello">Dichiarazione dei redditi</div><h2 id="t-fisco">${esc(f.titolo)}</h2><p>${esc(f.testo)}</p>
    <p class="nota">Conserva fatture, certificazione della struttura e ricevute dei pagamenti.</p></section>`;
}

function voci(v) {
  if (!v.voci.length) return '';
  const li = v.voci.map((m) => {
    const [c, s] = SEGNI[m.esito] || SEGNI.dato;
    return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${rispondi(m.dato)}</small></div></li>`;
  });
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Punto per punto</div><h2 id="t-voci">Cosa sapere</h2><ul class="controlli">${li.join('')}</ul></section>`;
}

function quando(s) {
  if (s.scaduta) return 'passata';
  if (s.giorniMancanti === 0) return 'oggi';
  if (s.giorniMancanti === 1) return 'domani';
  return `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  const li = v.scadenze.map((s) => {
    const classe = s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 && s.tipo === 'tuo' ? 'vicina' : '';
    const cal = s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Verifica sempre le date.` }, { conIcs: !incorporata() });
    return `<li class="${classe}"><span class="quando">${esc(breve(s.data))}<small>${quando(s)}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${cal}</span></li>`;
  });
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2><ul class="scadenze">${li.join('')}</ul></section>`;
}

function pannelloLettere(r, v) {
  if (!r.momento || !v.lettere.length) return '';
  // se cambia la situazione si torna alla lettera più utile
  if (primaLettera !== v.lettere[0] || !v.lettere.includes(letteraScelta)) { primaLettera = v.lettere[0]; letteraScelta = primaLettera; }
  const html = lettera(letteraScelta, r, v);
  const d = destinatario(letteraScelta, r);
  const schede = v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === letteraScelta}" data-lettera="${t}">${esc(TITOLI[t])}</button>`).join('');
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Le lettere</div>
    <h2 id="t-doc">${esc(TITOLI[letteraScelta])}, pronta da firmare</h2>
    <div class="schede-lettere" role="tablist">${schede}</div>
    <p style="margin:0 0 10px">${esc(COME[letteraScelta])} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.recapito || '', oggetto(letteraScelta, r), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

const elenco = (occhiello, titolo, corpo) => `<section class="pannello"><div class="occhiello">${esc(occhiello)}</div>${titolo ? `<h2>${esc(titolo)}</h2>` : ''}${corpo}</section>`;

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaAssistenza(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const pezzi = [
    `<section class="pannello verdetto" data-tono="${esc(v.verdetto.tono === 'dato' ? 'neutro' : v.verdetto.tono)}"><div class="occhiello">${r.momento ? 'La cosa da sapere adesso' : 'Inizia da qui'}</div><p class="titolo">${esc(v.verdetto.titolo)}</p><p>${esc(v.verdetto.testo)}</p></section>`,
    v.passi.length ? elenco('In ordine', 'I passi', `<ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol>`) : '',
    conto(v), scadenze(v), prestazione(v), voci(v), fisco(v), pannelloLettere(r, v),
    v.avvertenze.length ? elenco('Da ricordare', '', v.avvertenze.map((a) => `<p>${esc(a)}</p>`).join('')) : '',
    v.rimandi.length ? elenco('Altri strumenti', '', `<ul class="rimandi">${v.rimandi.map((x) => `<li><a href="${esc(x.href)}">${esc(x.testo)}</a></li>`).join('')}</ul>`) : '',
    v.fonti.length ? elenco(`Fonti, verificate il ${verificato}`, '', `<ul class="fonti">${v.fonti.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a></li>`).join('')}</ul>`) : '',
  ];
  $('#esito').innerHTML = pezzi.join('');
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-lettera]').forEach((b) => b.addEventListener('click', () => { letteraScelta = b.dataset.lettera; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Un genitore non autosufficiente: casa o RSA', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la fattura o il listino della struttura',
  note: 'Leggi solo importi della retta (quota a carico dell\'ospite e quota sanitaria), se sono al giorno o al mese, e date. Non trascrivere nomi, codici fiscali, indirizzi o diagnosi.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
