// Notte di spoglio: apri la scheda (tocco, strappo in su o spazio), poi lanciala nella pila giusta. Con la tastiera i
// tasti da 1 a 6 scelgono la pila, S stacca due schede attaccate, P mette in pausa. A fine pacco: il verbale.
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le mosse.
import { CASO, VITE, LAMPO, PACCHI, MEDAGLIE, TITOLI, SECONDI_VERBALE, BONUS_STACCO, preparaPartita, nuovoStato, finita, schedaOra, assegna, decidi, verbale,
  nomePila, descrivi, fonte, abitanti, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { disegnaScheda, manifesto, simbolo } from '../src/disegno.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono, striscia } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s);
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'spoglio';

const palco = $('.palco-sp'), tavolo = $('.tavolo-sp'), posto = $('#sp-posto'), chiusa = $('#sp-chiusa'), carta = $('#sp-carta'), polpo = $('.capo-sp .logo-polpo');
let modo = 'libera', seme = '', partita = null, stato = null, mosse = [], errori = [], storia = [], giuste = [];
// la raccolta: le schede difficili assegnate bene in tutte le partite
const RACCOLTA = { totale: Object.keys(CASO).length, cosa: 'schede difficili assegnate bene', valide: Object.keys(CASO) };
let scena = 'ferma';            // intro, chiusa, aperta, volo, spiega, verbale, esito, ferma
let durata = 0, speso = 0, battito = 0, ultimo = 0, pausa = false, staccata = 0, presa = null, giro = 0;
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
inTesta(GIOCO, $('#in-testa'));

const pacco = () => partita[stato.p];
const voce = (t) => { $('#sp-voce').textContent = t; };
const dopo = (ms, f) => { const g = giro; setTimeout(() => { if (g === giro) f(); }, meno ? Math.min(ms, 60) : ms); };

function nuovaPartita(m = modo) {
  modo = m; giro += 1;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  partita = preparaPartita(seme);
  tavolo.classList.remove('spiegando', 'verbalizza'); $('#sp-spiega').hidden = true; $('#sp-verbale').hidden = true;
  stato = nuovoStato(partita); mosse = []; storia = []; giuste = []; errori = []; pausa = false;
  $('#apertura').hidden = true; $('#fine').hidden = true; tavolo.hidden = false; $('#sp-pausa').hidden = true;
  palco.classList.remove('nebbia');
  $('#esito').textContent = '';
  apriPacco();
}

function aggiornaBarra() {
  $('#punti').textContent = stato.punti;
  $('#numero').textContent = `${pacco().numero} / ${PACCHI.length}`;
  $('#vite').textContent = '♥'.repeat(Math.max(0, stato.vite)) + '♡'.repeat(Math.max(0, VITE - stato.vite));
  $('#vite').setAttribute('aria-label', `${stato.vite} vite su ${VITE}`);
  $('#serie').textContent = stato.serie >= 2 ? `serie ${stato.serie}${stato.serie >= 3 ? ' · +5' : ''}` : '';
}

/** Riporta il tavolo in vista: la barra in alto o, sugli schermi bassi, le pile in basso (sono loro che servono). */
function inVista(fondo = $('#sp-sotto')) {
  const alto = $('.barra-gioco').getBoundingClientRect().top - 6, basso = fondo.getBoundingClientRect().bottom - innerHeight + 6, limite = palco.getBoundingClientRect().top - 4;
  const y = Math.max(alto, Math.min(basso, limite));
  if (Math.abs(y) > 3) window.scrollBy({ top: y, behavior: 'auto' });
}
function di(testo, tono = '') { const e = $('#esito'); e.textContent = testo; e.dataset.tono = tono; }

// ---------------------------------------------------------------- il pacco

const ICONA = { nulla: '<path d="M-9 -9 L9 9 M9 -9 L-9 9"/><circle r="14"/>', bianca: '<path d="M-9 -13 H9 V13 H-9 Z"/>', contestata: '<path d="M-5 -6 C-5 -14 7 -13 6 -5 C5 0 0 0 0 5 M0 10 V11"/>', si: '', no: '' };

function scriviPile() {
  const p = pacco(), su = p.pile.slice(0, -3), giu = p.pile.slice(-3);
  const una = (id, n) => {
    const righe = manifesto(p, id), nome = nomePila(p, id);
    const testa = id[0] === 'l' ? `<svg class="sim" viewBox="-18 -18 36 36" aria-hidden="true">${simbolo(p.liste[+id[1]].simbolo)}</svg>` : ICONA[id] ? `<svg class="sim" viewBox="-18 -18 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${ICONA[id]}</svg>` : '';
    const sotto = id[0] === 'l' ? `<span class="nomi">${righe[0].cognomi.map((c) => `<i>${esc(c)}</i>`).join('')}</span>`
      : righe.length ? righe.map((r) => `<span class="nomi riga-lista"><svg viewBox="-18 -18 36 36" aria-hidden="true">${simbolo(r.simbolo)}</svg><span>${r.cognomi.map((c) => `<i>${esc(c)}</i>`).join('')}</span></span>`).join('')
        : id === 'contestata' ? '<span class="nomi"><i>decide lui</i></span>' : '';
    const candidati = righe.map((r) => r.cognomi.join(', ')).join('; ');
    return `<button type="button" class="pila" data-pila="${id}" aria-label="${esc(`${n}: pila ${id === 'contestata' ? 'del presidente, schede contestate' : nome}${candidati ? `, candidati ${candidati}` : ''}`)}"><span class="testa-pila">${testa}<b>${esc(nome)}</b></span>${sotto}<span class="conta" data-conta>${stato.pile[id]}</span><kbd aria-hidden="true">${n}</kbd></button>`;
  };
  $('#sp-sopra').style.setProperty('--n', su.length);
  $('#sp-sopra').innerHTML = su.map((id, i) => una(id, i + 1)).join('');
  $('#sp-sotto').innerHTML = giu.map((id, i) => una(id, su.length + i + 1)).join('');
  tavolo.querySelectorAll('.pila').forEach((b) => b.addEventListener('click', () => scegli(b.dataset.pila)));
}

function apriPacco() {
  const p = pacco();
  aggiornaBarra(); scriviPile();
  scena = 'intro'; nascondiScheda();
  $('#sp-ora').textContent = `Ore ${p.ora}`;
  $('#sp-dove').textContent = p.abitanti ? `${p.paese}, ${abitanti(p.abitanti)} abitanti` : 'Referendum';
  $('#sp-votanti').textContent = p.votanti;
  $('#sp-intro-titolo').textContent = p.abitanti ? `${p.paese}: ${abitanti(p.abitanti)} abitanti` : 'Ultima urna: il referendum';
  $('#sp-intro-ora').textContent = `Ore ${p.ora} · pacco ${p.numero} di ${PACCHI.length} · ${p.votanti} votanti`;
  $('#sp-intro-regole').innerHTML = p.regole.map((r) => `<li>${esc(r)}</li>`).join('') + (p.numero === 1 ? '<li>Se dietro la scheda ne spunta un\'altra, premi <b>Stacca</b> prima di lanciarla: a fine pacco il conto deve tornare.</li>' : '');
  $('#sp-intro').hidden = false;
  if (p.numero > 1) suona('serie');
  $('#sp-apri-urna').focus({ preventScroll: true });
  inVista();
}

function nascondiScheda() { chiusa.hidden = true; carta.hidden = true; $('#sp-stacca').disabled = true; $('#sp-tempo i').style.width = '100%'; posto.classList.remove('doppia', 'prima'); }

// ---------------------------------------------------------------- una scheda

function prossima() {
  const s = schedaOra(partita, stato);
  scena = 'chiusa'; staccata = 0;
  carta.hidden = true; chiusa.hidden = false;
  chiusa.classList.remove('esce-urna'); void chiusa.offsetWidth; chiusa.classList.add('esce-urna');
  posto.classList.toggle('doppia', s.doppia);
  posto.classList.toggle('prima', stato.viste < 2);
  posto.classList.toggle('guida', stato.p === 0); // nel primo pacco il pulsante «Stacca» si accende da solo
  $('#sp-stacca').disabled = true;
  $('#sp-tempo i').style.width = '100%';
  if (document.activeElement === document.body || posto.contains(document.activeElement) || !tavolo.contains(document.activeElement)) chiusa.focus({ preventScroll: true });
}

function apri() {
  if (scena !== 'chiusa' || pausa) return;
  const s = schedaOra(partita, stato), p = pacco();
  scena = 'aperta';
  $('#sp-foglio').innerHTML = disegnaScheda(p, s);
  carta.style.transform = ''; carta.style.opacity = ''; carta.classList.remove('vola', 'torna', 'apre'); delete carta.dataset.verso;
  chiusa.hidden = true; carta.hidden = false;
  void carta.offsetWidth; carta.classList.add('apre');
  const d = descrivi(p, s) + (s.doppia ? ' Dietro spunta un\'altra scheda: premi S per staccarla.' : '');
  carta.setAttribute('aria-label', `Scheda aperta. ${d}`);
  voce(d);
  $('#sp-stacca').disabled = false;
  avvia(p.secondi);
  carta.focus({ preventScroll: true });
}

/** Il tempo: va a piccoli passi e si ferma da solo con la pausa o quando la scheda del browser non si vede. */
function avvia(secondi) {
  durata = secondi * 1000 * (meno ? 1.5 : 1); speso = 0; ultimo = performance.now();
  clearInterval(battito);
  battito = setInterval(passo, 80);
}
function passo() {
  const ora = performance.now(), d = Math.min(250, ora - ultimo);
  ultimo = ora;
  if (pausa || (scena !== 'aperta' && scena !== 'verbale')) return;
  speso += d;
  const barra = scena === 'verbale' ? $('#sp-tempo-verbale i') : $('#sp-tempo i');
  const r = Math.max(0, 1 - speso / durata);
  barra.style.width = `${r * 100}%`;
  barra.parentElement.classList.toggle('poco', r < 0.3);
  if (r <= 0) (scena === 'verbale' ? () => firma('-') : () => scegli('-'))();
}
const rimasto = () => Math.round(Math.max(0, 1 - speso / durata) * 100) / 100; // arrotondato: la classifica rifà gli stessi conti

function stacca() {
  if (scena !== 'aperta' || staccata || pausa) return;
  const s = schedaOra(partita, stato);
  staccata = 1;
  $('#sp-stacca').disabled = true;
  if (s.doppia) { posto.classList.remove('doppia'); posto.classList.add('staccata'); dopo(500, () => posto.classList.remove('staccata')); suona('serie'); di(`Erano due attaccate! Separate: +${BONUS_STACCO} se la lanci in tempo. La seconda torna in fila.`, 'si'); }
  else { suona('no'); di('È una sola: hai perso tempo (3 punti in meno).', 'forse'); }
}

function scegli(pila) {
  if (scena !== 'aperta' || pausa) return;
  clearInterval(battito);
  const s = schedaOra(partita, stato), p = pacco(), c = CASO[s.caso], r = pila === '-' ? 0 : rimasto();
  const mossa = [pila, r, staccata];
  mosse.push(mossa);
  const prima = stato;
  const x = assegna(partita, stato, mossa);
  stato = x.stato;
  if (x.esito !== 'sbagliata' && x.esito !== 'tempo' && x.esito !== 'difendibile') giuste.push(s.caso);
  storia.push(x.esito === 'sbagliata' ? false : x.esito === 'tempo' ? null : x.esito === 'difendibile' ? 'quasi' : true); // un quadratino per scheda
  const dove = x.esito === 'difendibile' ? pila : s.pila;
  scena = 'volo';
  aggiornaBarra();
  polpo.classList.remove('contento', 'triste'); void polpo.getBoundingClientRect(); polpo.classList.add(x.esito === 'sbagliata' || x.esito === 'tempo' ? 'triste' : 'contento');
  if (x.esito === 'sbagliata' || x.esito === 'tempo' || x.esito === 'difendibile') {
    if (x.esito !== 'difendibile') errori.push({ caso: c, tipo: p.tipo, dove: nomePila(p, dove), detto: pila === '-' ? 'tempo scaduto' : nomePila(p, pila) });
    spiega(x, p, s, c, pila, dove);
    return;
  }
  vola(dove);
  if (x.esito === 'prudente') { suona('si'); di(`Il presidente la legge e la mette in «${nomePila(p, dove)}». ${c.breve}`, 'forse'); }
  else { di(`Giusto! +${x.punti}. ${c.breve}`, 'si'); festeggia(prima, r, s); }
  voce(`${x.esito === 'prudente' ? 'Decide il presidente' : `Giusto, ${x.punti} punti`}. ${c.breve}`);
  dopo(330, avanti);
}

/** La scheda vola nella sua pila. */
function vola(pila) {
  const b = tavolo.querySelector(`[data-pila="${pila}"]`), q = b.getBoundingClientRect(), z = posto.getBoundingClientRect();
  carta.classList.remove('torna', 'apre'); carta.classList.add('vola');
  carta.style.transform = `translate(${q.left + q.width / 2 - z.left - z.width / 2}px, ${q.top + q.height / 2 - z.top - z.height / 2}px) scale(.16) rotate(${pila === 'nulla' ? 14 : -6}deg)`;
  carta.style.opacity = '.25';
  posto.classList.remove('doppia');
  b.querySelector('[data-conta]').textContent = stato.pile[pila];
  b.classList.remove('presa'); void b.offsetWidth; b.classList.add('presa');
  $('#sp-stacca').disabled = true;
}

function avanti() {
  if (finita(stato)) return fine();
  if (stato.fase === 'verbale') return scriviVerbale();
  prossima();
}

function festeggia(prima, r, s) {
  const b = posto.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 3;
  if (s.pila === 'contestata') { annuncioGrande(palco, 'Il dubbio giusto! +10'); coriandoli(x, y, 24); suona('premio'); return; }
  if (stato.serie > 0 && stato.serie % 10 === 0) { annuncioGrande(palco, `${stato.serie} di fila!`); coriandoli(x, y, 30); suona('premio'); return; }
  if (stato.serie === 3 || stato.serie % 5 === 0) { annuncioGrande(palco, stato.serie === 3 ? 'Serie da 3: +5 a scheda' : `Serie da ${stato.serie}!`); suona('serie'); return; }
  suona(r >= LAMPO ? 'serie' : 'si');
}

const citazione = (c, tipo) => { const f = fonte(c, tipo); return `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}, pagina ${f.pagina}</a>; ${esc(f.norma)}.`; };

function spiega(x, p, s, c, pila, dove) {
  scena = 'spiega';
  const t = $('#sp-spiega-titolo');
  const casa = s.pila === 'contestata' ? 'Andava al presidente' : `Andava in «${nomePila(p, dove)}»`;
  t.textContent = x.esito === 'difendibile' ? `Si può difendere: +${x.punti}` : x.esito === 'tempo' ? `Tempo scaduto. ${casa}` : casa;
  t.dataset.tono = x.esito === 'difendibile' ? 'forse' : 'no';
  $('#sp-spiega-perche').textContent = c.perche;
  $('#sp-spiega-fonte').innerHTML = citazione(c, p.tipo);
  di(`${t.textContent}. ${c.breve}`, x.esito === 'difendibile' ? 'forse' : 'no');
  carta.style.transform = ''; carta.dataset.verso = '';
  $('#sp-spiega').hidden = false; tavolo.classList.add('spiegando');
  $('#sp-avanti').textContent = stato.vite <= 0 ? 'Vedi il risultato' : 'Avanti';
  suona(x.esito === 'difendibile' ? 'si' : 'no');
  if (stato.vite <= 0) annuncioGrande(palco, 'Il presidente ti manda a dormire');
  $('#sp-spiega').dataset.pila = dove;
  $('#sp-stacca').disabled = true;
  $('#sp-avanti').focus({ preventScroll: true });
  const q = $('#sp-spiega').getBoundingClientRect();
  if (q.bottom > innerHeight) window.scrollBy({ top: q.bottom - innerHeight + 10, behavior: meno ? 'auto' : 'smooth' });
}
function chiudiSpiega() {
  if (scena !== 'spiega') return;
  scena = 'volo';
  $('#sp-spiega').hidden = true; tavolo.classList.remove('spiegando'); inVista();
  vola($('#sp-spiega').dataset.pila);
  dopo(280, avanti);
}

// ---------------------------------------------------------------- il verbale

const nomeRiga = (p, pila) => ({ contestata: 'Contestate', nulla: 'Nulle', bianca: 'Bianche' }[pila] || nomePila(p, pila));
function scriviVerbale() {
  const p = pacco(), v = verbale(partita, stato);
  scena = 'attesa'; nascondiScheda();
  $('#sp-verbale-titolo').textContent = p.abitanti ? `Verbale di ${p.paese}` : 'Verbale del referendum';
  $('#sp-verbale-votanti').textContent = p.votanti;
  $('#sp-verbale-righe').innerHTML = v.righe.map((r, i) => `<tr style="--k:${i}"><th scope="row">${esc(nomeRiga(p, r.pila))}</th><td>${r.n}</td></tr>`).join('');
  $('#sp-verbale-domanda').textContent = 'Somma le righe: fanno i votanti?';
  $('#sp-verbale-scelte').hidden = false; $('#sp-verbale-esito').hidden = true; $('#sp-prossimo').hidden = true;
  $('#sp-timbro').hidden = true; $('#sp-tempo-verbale').hidden = false; $('#sp-tempo-verbale i').style.width = '100%';
  $('#sp-verbale').hidden = false; tavolo.classList.add('verbalizza');
  inVista($('#sp-verbale-scelte'));
  di('Urna vuota. Il segretario ha copiato i numeri: controlla prima di firmare.');
  voce(`Verbale. Votanti ${p.votanti}. ${v.righe.map((r) => `${nomeRiga(p, r.pila)} ${r.n}`).join(', ')}. Premi 1 se il conto torna, 2 se non torna.`);
  v.righe.forEach((_, i) => dopo(170 * (i + 1), () => suona('tic')));
  $('#sp-firma').disabled = $('#sp-riconta').disabled = true;
  dopo(170 * v.righe.length + 260, () => { $('#sp-firma').disabled = $('#sp-riconta').disabled = false; scena = 'verbale'; avvia(SECONDI_VERBALE); $('#sp-verbale').focus({ preventScroll: true }); });
}

function firma(scelta) {
  if (scena !== 'verbale' || pausa) return;
  clearInterval(battito);
  scena = 'esito';
  mosse.push([scelta === '-' ? '-v' : scelta]);
  const p = pacco(), x = decidi(partita, stato, scelta), v = x.verbale;
  stato = x.stato;
  const somma = `Le righe fanno ${v.totale}, i votanti sono ${v.votanti}.`;
  let testo;
  if (v.quadra) testo = x.ok ? 'Il conto torna: il verbale è buono.' : scelta === '-' ? 'Il conto tornava: si poteva firmare.' : 'Il conto tornava. Si riconta tutto per niente, e sono le tre di notte.';
  else {
    const perche = v.mancanti ? `Ne manca ${v.mancanti === 1 ? 'una' : `${v.mancanti}`}: era attaccata dietro a un'altra e non l'hai staccata.` : `Il segretario ha scritto ${v.svista.n} invece di ${v.svista.vera} alla riga «${nomeRiga(p, v.svista.pila)}».`;
    testo = `${perche} ${x.ok ? 'Te ne sei accorto in tempo.' : scelta === '-' ? 'Nessuno ha firmato, per fortuna.' : 'E tu hai firmato.'} Se votanti e schede non coincidono, il presidente deve scriverne il motivo nel verbale.`;
  }
  $('#sp-verbale-domanda').textContent = somma;
  $('#sp-verbale-esito').textContent = `${testo}${x.punti ? ` ${x.punti > 0 ? '+' : '−'}${Math.abs(x.punti)} punti.` : ''}${x.immacolato ? ' Pacco senza un errore: +25 compresi.' : ''}${x.vita ? ' Il Polpo ti ridà una vita.' : ''}`;
  $('#sp-verbale-esito').dataset.tono = x.ok ? 'si' : 'no';
  $('#sp-verbale-esito').hidden = false; $('#sp-verbale-scelte').hidden = true; $('#sp-tempo-verbale').hidden = true;
  const timbro = $('#sp-timbro');
  timbro.textContent = v.quadra ? 'QUADRA' : 'NON QUADRA'; timbro.dataset.tono = v.quadra ? 'si' : 'no'; timbro.hidden = false;
  $('#punti').textContent = stato.punti;
  $('#vite').textContent = '♥'.repeat(stato.vite) + '♡'.repeat(VITE - stato.vite);
  $('#vite').setAttribute('aria-label', `${stato.vite} vite su ${VITE}`);
  di(x.ok ? `Verbale giusto: +${x.punti}.` : scelta === '-' ? 'Tempo scaduto: verbale lasciato a metà.' : 'Verbale sbagliato.', x.ok ? 'si' : 'no');
  if (x.ok) { const b = $('#sp-verbale').getBoundingClientRect(); coriandoli(b.left + b.width / 2, b.top + 90, x.immacolato ? 44 : 22); suona('premio'); if (x.immacolato) annuncioGrande(palco, 'Verbale immacolato!'); } else suona('no');
  const n = $('#sp-prossimo');
  n.hidden = false; n.textContent = finita(stato) ? 'Chiudi il seggio' : 'Prossimo pacco';
  n.focus({ preventScroll: true });
  const q = n.getBoundingClientRect(); if (q.bottom > innerHeight) window.scrollBy({ top: q.bottom - innerHeight + 14, behavior: meno ? 'auto' : 'smooth' });
}
function dopoVerbale() {
  if (scena !== 'esito') return;
  $('#sp-verbale').hidden = true; tavolo.classList.remove('verbalizza');
  if (finita(stato)) return fine();
  apriPacco();
}

// ---------------------------------------------------------------- fine

function fine() {
  scena = 'ferma'; clearInterval(battito);
  $('#fine-punti').textContent = stato.punti;
  $('#t-fine').textContent = stato.completa ? 'Seggio chiuso' : 'Finisce qui il tuo turno';
  $('#fine-dettaglio').textContent = `${stato.giuste} schede giuste su ${stato.viste} · serie migliore ${stato.migliore} · ${stato.verbali} ${stato.verbali === 1 ? 'verbale giusto' : 'verbali giusti'}${stato.perse ? ` · ${stato.perse} ${stato.perse === 1 ? 'scheda persa' : 'schede perse'}` : ''}`;
  chiudiPartita({ gioco: GIOCO, punti: stato.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE,
    guadagnate: medaglieGuadagnate(stato), soglie: TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: giuste } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { mosse } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  $('#fine-errori').innerHTML = errori.length
    ? errori.map((e) => `<li><b>${esc(e.caso.nome)}</b>: ${e.dove === 'Presidente' ? 'al presidente' : `in «${esc(e.dove)}»`}, non ${e.detto === 'tempo scaduto' ? 'in attesa' : `in «${esc(e.detto)}»`}. ${esc(e.caso.perche)} <small>${citazione(e.caso, e.tipo)}</small></li>`).join('')
    : '<li>Nessuna scheda sbagliata. Il presidente ti offre il caffè.</li>';
  tavolo.hidden = true; $('#fine').hidden = false;
  $('#rigioca').focus({ preventScroll: true });
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
}

// ---------------------------------------------------------------- pausa

function metti(si) {
  if (!partita || ['ferma', 'intro', 'spiega', 'esito'].includes(scena) || pausa === si) return;
  pausa = si; ultimo = performance.now();
  $('#sp-pausa').hidden = !si;
  palco.classList.toggle('nebbia', si); // in pausa la scheda non si legge: il tempo è fermo
  if (si) $('#sp-riprendi').focus({ preventScroll: true }); else if (scena === 'aperta') carta.focus({ preventScroll: true });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) metti(true); });
$('#sp-riprendi').addEventListener('click', () => metti(false));

// ---------------------------------------------------------------- comandi: dito e mouse

/** La pila verso cui va lo strappo: quella sotto il dito, o quella in quella direzione. */
function bersaglio(x, y, dx, dy) {
  let migliore = null, alto = 0.72;
  const z = posto.getBoundingClientRect(), cx = z.left + z.width / 2, cy = z.top + z.height / 2, d = Math.hypot(dx, dy);
  for (const b of tavolo.querySelectorAll('.pila')) {
    const q = b.getBoundingClientRect();
    if (x >= q.left - 4 && x <= q.right + 4 && y >= q.top - 4 && y <= q.bottom + 4) return b;
    if (d < 46) continue;
    const bx = q.left + q.width / 2 - cx, by = q.top + q.height / 2 - cy;
    const c = (dx * bx + dy * by) / (d * Math.hypot(bx, by));
    if (c > alto) { alto = c; migliore = b; }
  }
  return migliore;
}
function accendi(b) { tavolo.querySelectorAll('.pila').forEach((x) => x.classList.toggle('mira', x === b)); }

carta.addEventListener('pointerdown', (e) => {
  if (scena !== 'aperta' || pausa || e.button > 0) return;
  presa = { id: e.pointerId, x: e.clientX, y: e.clientY };
  carta.setPointerCapture?.(e.pointerId); carta.classList.remove('torna', 'apre');
});
carta.addEventListener('pointermove', (e) => {
  if (!presa || presa.id !== e.pointerId || scena !== 'aperta') return;
  const dx = e.clientX - presa.x, dy = e.clientY - presa.y;
  carta.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-14, Math.min(14, dx / 12))}deg) scale(.92)`;
  accendi(bersaglio(e.clientX, e.clientY, dx, dy));
});
function lascia(e, annulla = false) {
  if (!presa || presa.id !== e.pointerId) return;
  const dx = e.clientX - presa.x, dy = e.clientY - presa.y;
  presa = null; accendi(null);
  if (scena !== 'aperta') return;
  const b = annulla ? null : bersaglio(e.clientX, e.clientY, dx, dy);
  if (b) return scegli(b.dataset.pila);
  carta.classList.add('torna'); carta.style.transform = '';
}
carta.addEventListener('pointerup', (e) => lascia(e));
carta.addEventListener('pointercancel', (e) => lascia(e, true));
chiusa.addEventListener('pointerup', (e) => { e.preventDefault(); apri(); });
chiusa.addEventListener('click', apri);
$('#sp-stacca').addEventListener('click', stacca);
$('#sp-avanti').addEventListener('click', chiudiSpiega);
$('#sp-apri-urna').addEventListener('click', () => { if (scena !== 'intro') return; $('#sp-intro').hidden = true; prossima(); });
$('#sp-firma').addEventListener('click', () => firma('firma'));
$('#sp-riconta').addEventListener('click', () => firma('riconta'));
$('#sp-prossimo').addEventListener('click', dopoVerbale);

// ---------------------------------------------------------------- comandi: tastiera

document.addEventListener('keydown', (e) => {
  if (!partita || tavolo.hidden || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { metti(!pausa); e.preventDefault(); return; }
  if (pausa) return;
  if (scena === 'chiusa' && (k === ' ' || k === 'arrowup' || (k === 'enter' && document.activeElement !== chiusa))) { apri(); e.preventDefault(); }
  else if (scena === 'aperta' && /^[1-6]$/.test(k)) { const x = pacco().pile[+k - 1]; if (x) scegli(x); e.preventDefault(); }
  else if (scena === 'aperta' && k === 's') { stacca(); e.preventDefault(); }
  else if (scena === 'aperta' && k === ' ' && document.activeElement === carta) e.preventDefault();
  else if (scena === 'verbale' && (k === '1' || k === '2')) { firma(k === '1' ? 'firma' : 'riconta'); e.preventDefault(); }
});

$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Notte di spoglio', testo: `${testoCondivisione(stato)}\n${striscia(storia)}\n`, punti: stato.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));

// Solo per le prove automatiche (#prova nell'indirizzo)
if (location.hash === '#prova') {
  window.spoglioProva = { seme: () => seme, stato: () => ({ ...stato }), scena: () => scena, mosse: () => JSON.parse(JSON.stringify(mosse)), scheda: () => (stato && !finita(stato) ? schedaOra(partita, stato) : null),
    pacco: () => partita && pacco(), verbale: () => verbale(partita, stato), mostra: (p, s) => disegnaScheda(p, s), partita: (x) => preparaPartita(x), rimasto, avanti: (sec) => { speso += sec * 1000; } };
}
