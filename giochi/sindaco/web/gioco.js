// Sindaco per un mandato: l'interfaccia. Due richieste per semestre: tocca la borsa con cui pagarle, o «Non ora».
// Le borse vietate dalla legge non pagano e dicono quale regola lo impedisce: la prima volta è gratis, poi costa punti.
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le mosse.
import { BORSE, breve, semeBreve, REGOLE, MISSIONI, PER_ID, TIPI, MEDAGLIE, TITOLI, LIVELLI, EQUILIBRIO, RATA, ANNI_MUTUO, COSTO_ERRORE, preparaPartita, nuovoStato, prova, chiudi, indicatori,
  previsione, annoDi, fasciaDi, resa, attesa, costoRinviata, soldi, migliaia, testo, finale, contiInOrdine, scelteCheHannoPesato, spesaPerMissione, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { classeDi } from '../src/mediane.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono } from '../../comune/premi.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'sindaco';
const ICONE = { c: '💶', i: '🏗️', m: '🏦', a: '🐖', n: '⏳', d: '🩹' };
const TASTI = { c: 'Corrente', i: 'Opere', m: 'Mutuo', a: 'Avanzo', n: 'Non ora', d: 'Disavanzo' };
const INDICATORI = { c: 'Conti', s: 'Servizi', m: 'Manutenzione', f: 'Fiducia' };
const ORDINALI = ['1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°'];
const SPIEGA = {
  c: ['triennio', 'Serve per la spesa di ogni giorno, ma può pagare anche un\'opera. Il fondo crediti dubbi è già tolto. Quello che resta a fine anno diventa avanzo.'],
  i: ['investimenti', 'Contributi per opere e permessi di costruire: pagano solo opere. Quello che resta si porta all\'anno dopo.'],
  m: ['mutuo', 'Solo per le opere. La rata pesa sulla spesa corrente dal prossimo anno, e i debiti abbassano i Conti.'],
  a: ['avanzo', 'I risparmi degli anni passati. Pagano opere e spese di una volta sola, mai un servizio che torna ogni anno.'],
};
const CHIP = { peggiora: 'Peggiora se rinvii', perde: 'Scade ora', passa: 'Solo ora' };
const VIETATE = ['mutuo', 'investimenti', 'avanzo']; // le regole sul tipo di spesa: si scoprono toccando

const palco = $('.palco-sindaco'), scena = $('#si-scena');
let modo = 'libera', seme = '', partita = null, stato = null, scelte = [], mosse = [], vietate = 0, errori = 0, spiegate = new Set(), corrente = 0, inizio = null, prima = null, chiuso = true;
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca') });
inTesta(GIOCO, $('#in-testa'));
const eu = (x) => soldi(x, partita.abitanti);
const riscuoti = (el) => { el.classList.remove('scossa'); void el.offsetWidth; el.classList.add('scossa'); };
const inCima = (el, modoScorri = 'auto') => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 6, behavior: modoScorri });
/** Un annuncio alla volta: chi gioca in fretta non li vede accavallati. */
const zitto = () => $$('.annuncio-grande', palco).forEach((x) => x.remove());
const annuncia = (t) => { zitto(); annuncioGrande(palco, t); };

/** corta: la partita breve (due anni). La sfida del giorno lo è sempre; la sfida di un amico ha la durata scritta nel suo seme. */
function nuovaPartita(m = modo, corta = partita ? breve(partita) : false) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : corta ? semeBreve(semeNuovo()) : semeNuovo();
  partita = preparaPartita(seme);
  stato = nuovoStato(partita); mosse = []; vietate = 0; errori = 0; spiegate = new Set(); prima = null; inizio = indicatori(stato);
  $('#apertura').hidden = true; $('#fine').hidden = true; $('.tavolo-sindaco').hidden = false;
  $('#si-comune').textContent = partita.nome;
  $('#si-abitanti').textContent = `${migliaia(partita.abitanti)} abitanti, tutti inventati`;
  chiuso = false;
  notizie([{ tono: 'neutro', e: '🎗️', testo: `Primo giorno. Tocca la borsa con cui pagare ogni richiesta, oppure «Non ora».${breve(stato) ? ' Partita breve: erediti un Comune un po\' trascurato e hai due anni per rimetterlo in equilibrio.' : ''}` }]);
  nuovoSemestre();
  inCima($('.barra-gioco'));
  annuncia(LIVELLI[1]);
}

function nuovoSemestre() {
  scelte = stato.carte.map(() => ''); errori = 0; corrente = 0;
  $('#si-spiega').hidden = true;
  $$('.borsa').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  disegnaCarte(); aggiorna();
  $('.richiesta')?.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- il tavolo

/** Le frecce dicono quanto rende davvero adesso: la stessa spesa vale di più su un indicatore debole. */
function effetti(x) {
  const v = indicatori(stato);
  const e = ['m', 's', 'f'].filter((k) => x[k] > 0).map((k) => {
    const n = resa(v[k], x[k]), g = n >= 9 ? ['▲▲▲', 'molto'] : n >= 4.5 ? ['▲▲', 'abbastanza'] : ['▲', 'poco'], serve = v[k] < EQUILIBRIO;
    return `<span class="eff${serve ? ' eff-serve' : ''}"><span aria-hidden="true">${g[0]}</span> ${INDICATORI[k]}<span class="sr-only"> sale ${g[1]}</span>${serve ? ', è debole' : ''}</span>`;
  });
  if (x.usura) e.push('<span class="eff">tutto si consuma più piano</span>');
  if (x.veloce) e.push('<span class="eff">opere più veloci</span>');
  if (x.fcde) e.push('<span class="eff">più margine, fra un anno</span>');
  if (x.risparmio) e.push(`<span class="eff">risparmi ${esc(eu(x.risparmio))} l'anno</span>`);
  if (x.gestione) e.push(`<span class="eff eff-no">poi costa ${esc(eu(x.gestione))} l'anno</span>`);
  return e.join('');
}

/** Cosa comporta la scelta appena fatta, in una riga. */
function conseguenza(i, f) {
  const c = stato.carte[i], x = PER_ID[c.id], pr = prova(stato, scelte), q = pr.carte[i], s = pr.stato;
  if (f === 'n') {
    const torna = x.rinvio === 'peggiora' ? `Torna fra un anno${c.volta ? ' come obbligo' : ''}, a circa ${eu(costoRinviata(c))}.` : x.rinvio === 'torna' && !c.volta ? 'Può tornare una volta.' : x.rinvio === 'perde' ? 'Il contributo va ad altri Comuni.' : 'Non torna più.';
    return torna + (x.rf ? ` Fiducia −${x.rf}.` : '');
  }
  if (f === 'd') return 'Quello che manca lo pagano i prossimi anni.';
  if (f === 'm') return `Rata: ${eu(q.netto * RATA)} l'anno per ${ANNI_MUTUO} anni.`;
  if (x.tipo === 'inv' && f !== 'i' && !q.perche.i) return `Bastavano i soldi per opere. ${f === 'a' ? `Per gli imprevisti restano ${eu(s.borse.a)}` : 'Questi diventavano avanzo'}.`;
  if (f === 'a') return `Per gli imprevisti restano ${eu(s.borse.a)}.`;
  if (x.tipo === 'ric') return `Il margine dell'anno prossimo scende a ${eu(previsione(s))}.`;
  const n = attesa(stato, c.id);
  return n > 1 ? `Effetto fra ${n === 2 ? 'due' : 'tre'} semestri.` : 'Effetto dal prossimo semestre.';
}

function disegnaCarte() {
  $('#si-carte').innerHTML = stato.carte.map((c, i) => {
    const x = PER_ID[c.id], etichetta = c.obbligo ? 'Obbligo' : c.volta ? 'È tornata' : CHIP[x.rinvio] || '';
    const tasti = ['c', 'i', 'm', 'a', 'n', 'd'].map((f) => `<button type="button" class="tasto" data-f="${f}" aria-pressed="false"><span class="t-icona" aria-hidden="true">${ICONE[f]}</span><span>${TASTI[f]}</span></button>`).join('');
    return `<article class="richiesta" data-i="${i}" tabindex="-1" aria-labelledby="si-t${i}" data-obbligo="${c.obbligo ? 1 : ''}">
      <div class="r-testa"><span class="r-emoji" aria-hidden="true">${x.e}</span>
        <div><h3 id="si-t${i}">${esc(x.t)}</h3><p class="r-tipo"><span class="r-chip">${esc(TIPI[x.tipo].nome)}</span>${etichetta ? `<span class="r-chip r-forte">${etichetta}</span>` : ''}</p></div></div>
      <p class="r-costo"><b data-costo></b> <small data-nota></small></p>
      <p class="r-testo">${esc(x.x)}${c.trascurato ? ' <span class="r-rinvio">Con la manutenzione debole costa di più.</span>' : ''}</p>
      <p class="r-effetti">${effetti(x)}</p>
      <div class="r-tasti" role="group" aria-label="Con quali soldi paghi?">${tasti}</div>
      <p class="r-regola" data-regola aria-live="polite" hidden></p>
      <span class="r-timbro" aria-hidden="true"></span>
    </article>`;
  }).join('');
}

/** Ridisegna borse, tasti, indicatori e paese secondo le scelte fatte finora. */
function aggiorna() {
  const pr = prova(stato, scelte);
  stato.carte.forEach((c, i) => {
    const el = $(`.richiesta[data-i="${i}"]`), q = pr.carte[i], x = PER_ID[c.id];
    $('[data-costo]', el).textContent = x.tipo === 'ric' ? `${eu(c.costo)} l'anno` : eu(q.netto);
    $('[data-nota]', el).textContent = q.sconto ? `più ${eu(q.sconto)} di contributo vincolato` : x.tipo === 'ric' && stato.turno % 2 ? `quest'anno ${eu(q.base)}` : c.prima && c.prima < c.costo ? `prima erano ${eu(c.prima)}` : '';
    $$('.tasto', el).forEach((b) => {
      const f = b.dataset.f, o = VIETATE.includes(q.perche[f]?.regola) ? null : q.perche[f];
      b.hidden = f === 'd' ? !q.scoperto : f === 'n' ? c.obbligo : false;
      b.setAttribute('aria-disabled', String(!!o));
      b.setAttribute('aria-pressed', String(scelte[i] === f));
      const nome = f === 'n' ? 'Non ora, rinvia' : f === 'd' ? 'Usa quello che c\'è e lascia un disavanzo' : `Paga con ${BORSE[f].toLowerCase()}`;
      b.setAttribute('aria-label', `${nome}${f === 'm' && !o ? `, rata di ${eu(q.netto * RATA)} l'anno` : ''}${o ? ` (non si può: ${o.testo})` : ''}`);
    });
    el.dataset.scelta = scelte[i];
    $('.r-timbro', el).textContent = { n: 'RINVIATA', d: 'IN DISAVANZO', '': '' }[scelte[i]] ?? 'PAGATA';
  });
  const q = pr.stato, prev = previsione(q);
  for (const f of ['c', 'i', 'a']) $(`#si-b-${f}`).textContent = eu(q.borse[f]);
  $('#si-b-m').textContent = q.rate ? `rate ${eu(q.rate)}` : 'nessuno';
  $('#si-prev').innerHTML = `Margine previsto l'anno prossimo: <b>${esc(eu(prev))}</b>${prev < 0 ? ' · non è in pareggio' : prev < 5 ? ' · sei al limite' : ''}`;
  $('#si-prev').dataset.tono = prev < 0 ? 'no' : prev < 5 ? 'forse' : '';
  const note = Object.entries(q.vincoli).filter(([, v]) => v > 0).map(([k, v]) => `Contributo vincolato: ${eu(v)} per opere sulle ${k === 'scuola' ? 'scuole' : 'strade'}.`);
  if (q.disavanzo) note.push(`Disavanzo da recuperare: ${eu(q.disavanzo)}.`);
  $('#si-note').textContent = note.join(' ');
  const mancano = scelte.filter((x) => !x).length, b = $('#si-chiudi');
  b.setAttribute('aria-disabled', String(!pr.pronto));
  b.textContent = pr.pronto ? (stato.turno === stato.turni - 1 ? (breve(stato) ? 'Chiudi i due anni' : 'Chiudi il mandato') : 'Chiudi il semestre') : mancano === 1 ? 'Manca una scelta' : `Mancano ${mancano} scelte`;
  $('#punti').textContent = Math.max(0, stato.punti - COSTO_ERRORE * errori);
  $('#numero').textContent = `${stato.turno + 1} / ${stato.turni}`;
  $('#fase').textContent = `anno ${annoDi(stato.turno)}`;
  $('#serie').textContent = stato.serie >= 2 ? `in equilibrio ×${stato.serie}` : '';
  disegnaIndicatori(indicatori(q));
  disegnaPaese(q);
}

function disegnaIndicatori(v) {
  for (const k of Object.keys(INDICATORI)) {
    const el = $(`.indicatore[data-k="${k}"]`), d = prima ? v[k] - prima[k] : 0;
    $('b', el).textContent = v[k];
    $('.ind-barra i', el).style.width = `${v[k]}%`;
    const [, nome, tono, punti] = fasciaDi(v[k]);
    el.dataset.tono = tono;
    $('.ind-stato', el).textContent = `${nome} ${punti < 0 ? '−' : '+'}${Math.abs(punti)}`;
    $('.ind-delta', el).textContent = d ? `${d > 0 ? '▲' : '▼'}${Math.abs(d)}` : '';
  }
}

/** Il paese: strade, finestre, lampioni e persone seguono gli indicatori; i cantieri aperti si vedono subito. */
function disegnaPaese(q) {
  const v = indicatori(q), gradino = (n) => (n < 30 ? 0 : n < 45 ? 1 : n < 62 ? 2 : 3);
  scena.dataset.m = gradino(v.m); scena.dataset.s = gradino(v.s); scena.dataset.f = gradino(v.f);
  const lavori = [...stato.arrivi.map((a) => a.id), ...stato.carte.filter((_, i) => scelte[i] && scelte[i] !== 'n').map((c) => c.id)].slice(-7);
  $('#si-cantieri').innerHTML = lavori.map((id, k) => `<g transform="translate(${62 + k * 86} 171)"><rect class="sc-cartello" x="-17" y="-21" width="34" height="26" rx="4"/><path class="sc-palo" d="M0 5V14"/><text y="-2" text-anchor="middle" font-size="16">${PER_ID[id].e}</text></g>`).join('');
}

function notizie(lista) {
  const segno = { si: '+', no: '−', neutro: '·' };
  $('#si-notizie').innerHTML = lista.map((n) => `<li data-tono="${n.tono}"><span class="n-segno" aria-hidden="true">${segno[n.tono]}</span><span><span aria-hidden="true">${n.e}</span> ${esc(testo(n.testo, partita.abitanti))}${n.nomi ? `<span class="sr-only">${esc(n.nomi)}</span>` : ''}${n.regola ? ` <small>${esc(REGOLE[n.regola][2])}</small>` : ''}</span></li>`).join('');
}

// ---------------------------------------------------------------- le scelte

/** Una moneta vola dalla borsa alla richiesta. */
function vola(da, a) {
  if (meno || !da || !a || !da.animate) return;
  const p = da.getBoundingClientRect(), q = a.getBoundingClientRect(), m = document.createElement('span');
  m.className = 'moneta-vola'; m.setAttribute('aria-hidden', 'true');
  m.style.left = `${p.left + p.width / 2 - 9}px`; m.style.top = `${p.top + p.height / 2 - 9}px`;
  document.body.appendChild(m);
  const dx = q.left + q.width / 2 - p.left - p.width / 2, dy = q.top + 24 - p.top - p.height / 2;
  m.animate([{ transform: 'none' }, { transform: `translate(${dx / 2}px, ${dy / 2 - 40}px) scale(1.4)` }, { transform: `translate(${dx}px, ${dy}px) scale(.7)`, opacity: 0.4 }], { duration: 420, easing: 'ease-in-out' });
  setTimeout(() => m.remove(), 430);
}

function scegli(i, f) {
  if (chiuso || !stato.carte[i]) return;
  corrente = i;
  const el = $(`.richiesta[data-i="${i}"]`), reg = $('[data-regola]', el), x = PER_ID[stato.carte[i].id];
  reg.hidden = true;
  if (scelte[i] === f) { scelte[i] = ''; $('#esito').textContent = `${x.t}: scelta annullata.`; aggiorna(); return; }
  const o = prova(stato, scelte).carte[i].perche[f];
  if (o) {
    const r = REGOLE[o.regola];
    let costo = '';
    if (VIETATE.includes(o.regola)) {
      vietate += 1;
      if (spiegate.has(o.regola)) { if (errori < 9) errori += 1; costo = ` <b>−${COSTO_ERRORE} punti</b>: la regola la sapevi già.`; } else { spiegate.add(o.regola); costo = ' La prima volta è gratis.'; }
      $('#punti').textContent = Math.max(0, stato.punti - COSTO_ERRORE * errori);
    }
    reg.innerHTML = `<b>Non si può.</b> ${esc(o.testo)} <a href="${esc(r[3])}" target="_blank" rel="noopener">${esc(r[2])}</a>.${costo}`;
    reg.dataset.tono = 'no'; reg.hidden = false;
    riscuoti(el); suona('no');
    return;
  }
  scelte[i] = f;
  // se un'altra scelta adesso non sta più in piedi, si riapre
  const pr = prova(stato, scelte);
  let riaperta = '';
  stato.carte.forEach((c, k) => { if (k !== i && scelte[k] && pr.carte[k].perche[scelte[k]]) { scelte[k] = ''; riaperta = ` Da rivedere: ${PER_ID[c.id].t}.`; } });
  if ('cima'.includes(f)) vola($(`.borsa[data-b="${f}"]`), el);
  suona(f === 'n' || f === 'd' ? 'no' : 'si');
  $('#esito').textContent = (f === 'n' ? `${x.t}: rinviata.` : f === 'd' ? `${x.t}: si usa quello che c'è, il resto diventa disavanzo.` : `${x.t}: pagata (${BORSE[f].toLowerCase()}).`) + riaperta;
  reg.textContent = conseguenza(i, f); reg.dataset.tono = f === 'n' || f === 'd' ? 'forse' : ''; reg.hidden = false;
  aggiorna();
}

function chiudiSemestre() {
  if (chiuso) return;
  if (!prova(stato, scelte).pronto) {
    const i = scelte.findIndex((x) => !x);
    $('#esito').textContent = 'Prima decidi per tutte le richieste.';
    if (i >= 0) { const el = $(`.richiesta[data-i="${i}"]`); el.focus(); riscuoti(el); }
    return;
  }
  const pagati = errori, mossa = scelte.join('') + (errori || ''), serieDiPrima = stato.serie;
  prima = indicatori(stato);
  const r = chiudi(partita, stato, mossa);
  mosse.push(mossa);
  stato = r.stato;
  if (stato.finito) { fine(r); return; }
  const v = indicatori(stato), rossi = Object.keys(INDICATORI).filter((k) => fasciaDi(v[k])[2] === 'no');
  const parti = [...(r.premio ? [`${r.premio} per l'equilibrio`] : []), ...(pagati ? [`−${COSTO_ERRORE * pagati} di errori`] : [])];
  const punti = `${r.guadagno >= 0 ? '+' : '−'}${Math.abs(r.guadagno)} punti`;
  const ordine = { no: 0, si: 1, neutro: 2 };
  notizie([{ tono: r.guadagno < 30 ? 'no' : 'neutro', e: '🗞️', testo: `${ORDINALI[stato.turno - 1]} semestre: ${punti}${parti.length ? ` (${parti.join(', ')})` : ''}.` }, ...[...r.notizie].sort((a, b) => ordine[a.tono] - ordine[b.tono])]);
  const brutta = r.notizie.some((n) => ['squilibrio', 'riequilibrio', 'taglio'].includes(n.tipo));
  annuncia(brutta ? 'I conti non tornano!' : stato.serie === 3 ? 'Tre semestri in equilibrio!' : stato.turno % 2 === 0 ? LIVELLI[annoDi(stato.turno)] : punti);
  suona(brutta || rossi.length ? 'no' : stato.serie > serieDiPrima && stato.serie >= 3 ? 'serie' : 'si');
  if (stato.serie === 3 || stato.serie === 8) { const b = palco.getBoundingClientRect(); coriandoli(b.left + b.width / 2, Math.max(120, b.top + 90), 30); }
  nuovoSemestre();
  inCima($('#si-cima'), meno ? 'auto' : 'smooth');
  $('#esito').textContent = `Semestre ${stato.turno + 1}. Conti ${v.c}, servizi ${v.s}, manutenzione ${v.m}, fiducia ${v.f}.`;
}

// ---------------------------------------------------------------- la relazione di fine mandato

function fine(r) {
  chiuso = true; zitto();
  const v = indicatori(stato);
  $('#t-fine').textContent = stato.dissesto ? 'Il Comune è in dissesto' : breve(stato) ? 'Il bilancio dei primi due anni' : 'Relazione di fine mandato';
  $('#fine-punti').textContent = stato.punti;
  $('#fine-dettaglio').textContent = stato.dissesto
    ? `${ORDINALI[stato.turno - 1]} semestre: debiti che il Comune non riesce a pagare in nessuno dei modi previsti (TUEL, art. 244).`
    : `punti, di cui ${finale(stato)} per come ${breve(stato) ? 'sta' : 'lasci'} ${partita.nome}${contiInOrdine(stato) ? ', senza disavanzo' : ''}${breve(stato) ? '. Il mandato intero dura cinque anni: lì si vede cosa lasci davvero.' : ''}`;
  $('#si-fine-ind').innerHTML = Object.entries(INDICATORI).map(([k, n]) => `<li data-tono="${fasciaDi(v[k])[2]}"><span>${n}</span><b>${v[k]}</b><small>all'inizio ${inizio[k]}</small></li>`).join('');
  $('#fine-errori').innerHTML = scelteCheHannoPesato(stato).map((x) => `<li data-tono="${x.tono}"><span class="n-segno" aria-hidden="true">${x.tono === 'si' ? '+' : '−'}</span><span><span aria-hidden="true">${x.e}</span> ${esc(testo(x.testo, partita.abitanti))}</span></li>`).join('')
    || '<li><span class="n-segno" aria-hidden="true">·</span><span>Hai rinviato quasi tutto: non c\'è molto da raccontare.</span></li>';
  confronto();
  $('.tavolo-sindaco').hidden = true;
  $('#fine').hidden = false;
  chiudiPartita({ gioco: GIOCO, punti: stato.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE,
    guadagnate: medaglieGuadagnate(stato, { vietate }), soglie: TITOLI, el: $('#fine-premi'), palco });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { mosse } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  $('#mandato-intero').hidden = !breve(stato);
  if (stato.dissesto) suona('no');
  $('#punti').textContent = stato.punti;
  $('#esito').textContent = r.notizie.filter((n) => n.tipo === 'dissesto').map((n) => n.testo).join(' ');
  inCima($('.barra-gioco'));
  $('#rigioca').focus({ preventScroll: true });
}

/** «Un Comune vero della stessa taglia spende così»: su 100 euro, le tue scelte e la mediana dei Comuni della classe. */
function confronto() {
  const k = classeDi(partita.abitanti), mie = spesaPerMissione(stato), tot = mie.reduce((t, x) => t + x.anno, 0);
  const per = Object.fromEntries(mie.map((x) => [x.mis, x.su100]));
  const righe = Object.keys(MISSIONI).map((m) => ({ m, io: per[m] || 0, vero: Math.round((100 * (k.missioni[m] || 0)) / k.spesa) })).filter((x) => x.io || x.vero >= 2).sort((a, b) => b.vero - a.vero);
  const max = Math.max(...righe.flatMap((x) => [x.io, x.vero]), 1);
  $('#si-confronto').innerHTML = `<p>Tu hai deciso circa <b>${migliaia(tot)} €</b> per abitante all'anno. Un Comune vero ${esc(k.nome)} ne spende <b>${migliaia(k.spesa)} €</b> (mediana di ${migliaia(k.comuni)} rendiconti). Il resto tiene in piedi quello che c'è già: uffici, rifiuti, scuole, strade.</p>
    <p class="conf-legenda"><span><i class="io"></i>le tue scelte, su 100 €</span><span><i class="vero"></i>Comune vero, su 100 €</span></p>
    <ul class="conf">${righe.map((x) => `<li><span class="conf-nome">${esc(MISSIONI[x.m])}</span><span class="conf-barre"><span><i class="io" style="width:${(82 * x.io) / max}%"></i><em>${x.io}</em></span><span><i class="vero" style="width:${(82 * x.vero) / max}%"></i><em>${x.vero}</em></span></span></li>`).join('')}</ul>
    <p class="vicino">Le due barre misurano cose diverse: le tue solo le spese che hai deciso, quelle del Comune vero tutta la spesa. Le mediane di voci diverse non sommano a 100.</p>`;
}

// ---------------------------------------------------------------- comandi

$('#si-carte').addEventListener('click', (e) => { const b = e.target.closest('.tasto'); if (b) scegli(+b.closest('.richiesta').dataset.i, b.dataset.f); });
$('#si-carte').addEventListener('focusin', (e) => { const r = e.target.closest('.richiesta'); if (r) corrente = +r.dataset.i; });
$('#si-chiudi').addEventListener('click', chiudiSemestre);
$$('.borsa').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.b, g = $('#si-spiega'), aperta = !g.hidden && g.dataset.b === k, r = SPIEGA[k];
  $$('.borsa').forEach((x) => x.setAttribute('aria-expanded', String(x === b && !aperta)));
  g.hidden = aperta; g.dataset.b = k;
  g.innerHTML = `<b>${BORSE[k]}.</b> ${esc(r[1])} <a href="${esc(REGOLE[r[0]][3])}" target="_blank" rel="noopener">${esc(REGOLE[r[0]][2])}</a>`;
}));
document.addEventListener('keydown', (e) => {
  if (chiuso || e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase(), n = stato.carte.length;
  const vai = (i) => { corrente = (i + n) % n; $(`.richiesta[data-i="${corrente}"]`).focus(); e.preventDefault(); };
  if (['1', '2'].includes(k) && +k <= n) vai(+k - 1);
  else if (k === 'arrowdown') vai(corrente + 1);
  else if (k === 'arrowup') vai(corrente - 1);
  else if (k.length === 1 && 'cimand'.includes(k)) {
    const b = $(`.richiesta[data-i="${corrente}"] .tasto[data-f="${k}"]`);
    if (b && !b.hidden) { scegli(corrente, k); e.preventDefault(); }
  } else if (k === 'enter' && !document.activeElement?.closest('button, a, summary, select')) { chiudiSemestre(); e.preventDefault(); }
});
$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera', false));
$('#gioca-breve').addEventListener('click', () => nuovaPartita('libera', true));
$('#mandato-intero').addEventListener('click', () => nuovaPartita('libera', false));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Sindaco per un mandato', testo: testoCondivisione(stato, partita), punti: stato.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));

if (location.hash === '#prova') window.sindacoProva = { seme: () => seme, stato: () => stato, scelte: () => [...scelte], mosse: () => [...mosse], vietate: () => vietate, errori: () => errori };
