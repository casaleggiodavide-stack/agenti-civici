// Non far saltare il contatore: la casa in sezione, il contatore da 3 kW e una giornata che corre. Tocca un
// elettrodomestico per accenderlo o metterlo in pausa, tocca le spie per spegnere gli sprechi. Le regole stanno in
// src/regole.js e vanno a passi di un minuto: qui si decide solo quanto in fretta passano (quando stai per far
// scattare il contatore il tempo rallenta, così i due minuti di tolleranza si possono giocare davvero).
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le mosse.
import { APPARECCHI, CONTATORE, SPRECHI, BATTERIA, PREZZI } from '../src/dati.js';
import { GIORNO, CUORI, LIVELLI, MEDAGLIE, TITOLI, orologio, fascia, prezzo, potenza, livelloDelSeme, preparaPartita, nuovoStato, richiestaDi, applica, passo,
  carichi, bolletta, costoMedio, medaglieGuadagnate, testoCondivisione, virgola, euro, kw, durata } from '../src/regole.js';
import { pianoMigliore } from '../src/piano.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono, striscia } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'contatore', LETTERE = Object.keys(APPARECCHI);
const FACCE = { Marco: '👨', Ada: '👵', Nina: '👧', Teo: '👦' };
const palco = $('.palco-contatore'), casa = $('#casa'), polpo = $('#polpo-testa');

let modo = 'libera', seme = '', partita = null, stato = null, mosse = [], inCorso = false, lasciaSfida = false, pausa = false, ultimo = 0, resto = 0, storia = [], livello = 1, fineTimer = 0;
let ultimoDisegno = -99, firma = '', allarme = false;
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca') });
inTesta(GIOCO, $('#in-testa'));

// ---------------------------------------------------------------- scelta del livello

const CHIAVE = 'polpo-contatore-livello';
try { livello = Math.max(1, Math.min(4, +localStorage.getItem(CHIAVE) || 1)); } catch { /* niente */ }
function scegliLivello(l) {
  livello = l;
  try { localStorage.setItem(CHIAVE, l); } catch { /* niente */ }
  $$('#livelli button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.livello === l)));
  $('#livello-testo').textContent = `${LIVELLI[l].nome}. ${LIVELLI[l].testo}`;
}
$$('#livelli button').forEach((b) => b.addEventListener('click', () => scegliLivello(+b.dataset.livello)));
scegliLivello(livello);
if (sfida?.seme) $('#scelta-livello').hidden = true; // la sfida ha già il suo livello
$('#livello-giorno').textContent = LIVELLI[livelloDelSeme(semeDelGiorno())].nome;

function nuovaPartita(m = modo) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : `L${livello}-${semeNuovo()}`;
  partita = preparaPartita(seme);
  stato = nuovoStato(partita); mosse = []; storia = []; resto = 0; pausa = false; allarme = false; firma = ''; ultimoDisegno = -99;
  clearTimeout(fineTimer);
  $('#apertura').hidden = true; $('#fine').hidden = true; $('#tavolo').hidden = false; $('#pausa').hidden = false;
  testo($('#pausa'), '⏸ Pausa'); palco.dataset.pausa = '';
  casa.dataset.sole = partita.sole ? '1' : '';
  for (const b of $$('.app')) b.hidden = !partita.richieste.some((r) => r.app === b.dataset.app);
  $('#batteria').hidden = !partita.batteria;
  $('#fase').textContent = `livello ${partita.livello}`;
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
  annuncioGrande(casa, LIVELLI[partita.livello].nome);
  const r = partita.richieste[0];
  annuncia(`${r.chi} vuole: ${r.testo.toLowerCase()}, entro le ${orologio(r.entro)}. Tocca ${APPARECCHI[r.app].emoji} per accendere ${APPARECCHI[r.app].il}.`);
  leggiColori();
  disegna(true);
  $(`.app[data-app="${r.app}"]`).focus({ preventScroll: true });
  ultimo = performance.now();
  if (!inCorso) { inCorso = true; requestAnimationFrame(giro); }
}

// ---------------------------------------------------------------- il tempo

/** Quanti millisecondi dura un minuto di gioco: la notte corre, il pericolo rallenta. */
function battito() {
  let ms = 104;
  if (allarme) ms = 1700;
  else if (stato.buio) ms = 130;
  else if (stato.m >= 1080) ms = quieta() ? 8 : 60;
  else if (partita.livello === 1 && stato.m < 120) ms = 150;
  return ms * (meno ? 1.45 : 1);
}
const quieta = () => !Object.keys(stato.accesi).length && !partita.richieste.some((r, i) => !stato.esiti[i]) && !partita.sprechi.some((x, i) => stato.sprechi[i] === null && x.m <= stato.m);

function giro(ora) {
  if (!inCorso) return;
  const dt = Math.min(250, Math.max(0, ora - ultimo));
  ultimo = ora;
  if (!pausa) {
    resto += dt;
    let b = battito();
    while (inCorso && resto >= b) { resto -= b; minuto(); if (inCorso) b = battito(); }
    if (inCorso) disegna(false);
  }
  requestAnimationFrame(giro);
}

function minuto() {
  const eraFascia = fascia(stato.m);
  stato = passo(partita, stato);
  storia.push(stato.kw.rete);
  for (const f of stato.fatti) racconta(f);
  if (stato.finita) { inCorso = false; disegna(true); fineTimer = setTimeout(fine, 700); return; }
  if (fascia(stato.m) !== eraFascia) annuncia(`${orologio(stato.m)}: comincia la fascia ${fascia(stato.m)}, ${virgola(prezzo(stato.m) * 100)} centesimi a kWh.`);
  avvisi();
  if (stato.giallo === 1 && !stato.rosso) annuncia(`${kwRete(stato.kw.rete)} kW: sopra i 3,3 il contatore resiste tre ore, poi stacca. E non salire oltre i 4.`, 'forse');
  controllaAllarme();
}

/** Quello che la casa chiede alla rete in questo istante, in kW. */
function reteOra(s = stato) {
  if (s.buio) return 0;
  const k = Math.min(GIORNO - 1, s.m), casaKw = carichi(partita, { ...s, m: k }).reduce((t, [, x]) => t + x, 0), manca = Math.max(0, casaKw - (partita.sole ? partita.sole[k] : 0));
  return manca - (partita.batteria && !s.riserva ? Math.min(BATTERIA.kw, manca, s.batteria * 60) : 0);
}

/** I kW dalla rete, con due decimali quando si è a un soffio da un limite. */
const kwRete = (x) => virgola(x, [CONTATORE.disponibile, CONTATORE.tolleranza].some((l) => Math.abs(x - l) < 0.05) ? 2 : 1);

/** Sopra i 4 kW: il tempo rallenta subito e il Polpo avvisa. */
function controllaAllarme() {
  const x = reteOra(), prima = allarme;
  allarme = x > CONTATORE.tolleranza + 1e-9;
  if (!allarme || prima) return;
  resto = 0; suona('no'); scuoti();
  annuncia(`${kwRete(x)} kW: sopra i 4 il contatore scatta entro due minuti. Metti in pausa qualcosa, subito!`, 'no');
}

/** Le novità: una richiesta nuova, una scadenza vicina, qualcuno che accende qualcosa. */
function avvisi() {
  partita.richieste.forEach((r, i) => {
    if (r.da === stato.m && r.da > 0) { annuncia(`${FACCE[r.chi]} ${r.chi}: ${r.testo.toLowerCase()}. ${APPARECCHI[r.app].nome}, ${durata(r.minuti)}, entro le ${orologio(r.entro)}.`); suona('si'); }
    if (!stato.esiti[i] && stato.m === r.entro - 45 - (r.minuti - stato.fatto[i]) && !stato.accesi[r.app]) annuncia(`Sta per diventare tardi: ${r.testo.toLowerCase()} (${r.chi}).`, 'forse');
  });
  for (const e of partita.eventi) {
    const cosa = e.tipo === 'phon' ? 'il phon' : 'l\'aspirapolvere';
    if (stato.m === e.m - 45) { annuncia(`${FACCE[e.chi]} ${e.chi} alle ${orologio(e.m)} accende ${cosa}: ${virgola(e.kw)} kW per ${e.minuti} minuti. Fai posto!`, 'forse'); suona('serie'); }
    if (stato.m === e.m) annuncia(`${FACCE[e.chi]} ${e.chi} ha acceso ${cosa}: +${virgola(e.kw)} kW.`, 'forse');
  }
}

function racconta(f) {
  if (f.tipo === 'ok' || f.tipo === 'tardi') {
    const r = partita.richieste[f.i], ok = f.tipo === 'ok', el = $(`.app[data-app="${r.app}"]`);
    galleggia(el, `+${f.punti}`, ok);
    annuncia(ok ? `${r.testo}: fatto, ${r.chi} ringrazia. +${f.punti}` : `${r.testo}: fatto, ma in ritardo. +${f.punti}`, ok ? 'si' : 'forse');
    umore(ok ? 'contento' : 'triste');
    if (ok && [3, 6, 9].includes(stato.serie)) {
      const b = el.getBoundingClientRect();
      annuncioGrande(casa, `${stato.serie} di fila in orario!`); coriandoli(b.left + b.width / 2, b.top, 22); suona('serie');
    } else suona(ok ? 'si' : 'no');
  } else if (f.tipo === 'persa') {
    const r = partita.richieste[f.i];
    annuncia(`${r.chi} ha perso la pazienza: «${r.testo}» non è arrivato in tempo. Un cuore in meno.`, 'no');
    umore('triste'); suona('no');
  } else if (f.tipo === 'scatto') {
    annuncia(f.perche === 'oltre' ? `È scattato: ${kwRete(f.kw)} kW per due minuti, il massimo è 4. Riattivalo e riaccendi una cosa alla volta.` : 'È scattato: tre ore di fila sopra i 3,3 kW. Riattivalo e riaccendi una cosa alla volta.', 'no');
    umore('triste'); suona('no'); scuoti();
    if (!stato.finita) { $('#riarma').hidden = false; $('#riarma').focus({ preventScroll: true }); }
  } else if (f.tipo === 'luce') annuncia('La luce è tornata. Niente riparte da solo: riaccendi tu.', 'si');
}

function annuncia(t, tono = 'info') { const e = $('#esito'); e.textContent = t; e.dataset.tono = tono; }
function umore(x) { polpo.classList.remove('contento', 'triste'); void polpo.getBoundingClientRect(); polpo.classList.add(x); }
function scuoti() { if (meno) return; casa.classList.remove('scossa'); void casa.offsetWidth; casa.classList.add('scossa'); }
function galleggia(el, t, ok) {
  const s = document.createElement('span');
  s.className = `galleggia ${ok ? 'si' : 'forse'}`; s.textContent = t; s.setAttribute('aria-hidden', 'true');
  s.style.left = `${el.offsetLeft + el.offsetWidth / 2}px`; s.style.top = `${el.offsetTop}px`;
  casa.appendChild(s); setTimeout(() => s.remove(), 1100);
}

// ---------------------------------------------------------------- le mosse

function mossa(c) {
  if (!inCorso) return false;
  if (pausa) riprendi();
  const t = applica(partita, stato, c);
  if (!t) {
    if (stato.buio && c !== 'R') annuncia('Senza corrente non parte niente: prima riattiva il contatore.', 'no');
    else if (APPARECCHI[c]) annuncia(`${APPARECCHI[c].nome}: adesso non serve a nessuno.`);
    suona('no');
    return false;
  }
  mosse.push([stato.m, c]);
  const eraAcceso = stato.accesi[c];
  stato = t;
  if (c === 'R') { $('#riarma').hidden = true; suona('serie'); racconta({ tipo: 'luce' }); } else if (c === 'B') {
    suona('si');
    annuncia(stato.riserva ? 'Batteria in serbo: si riempie con il sole e non si scarica.' : 'Batteria in uso: dà corrente alla casa quando il sole non basta.');
  } else if (/^s\d/.test(c)) {
    const f = stato.fatti[0], x = SPRECHI[partita.sprechi[f.i].tipo], el = $(`.spreco[data-luogo="${x.luogo}"]`);
    galleggia(el, `+${f.punti}`, true); tentacolo(el); suona('si'); umore('contento');
    const medio = (PREZZI.kwh.F1 + PREZZI.kwh.F2 + PREZZI.kwh.F3) / 3;
    annuncia(`${x.nome}: ${kw(x.kw)}. ${x.standby ? `Lasciato così tutto l'anno: ${euro(x.kw * 8760 * medio)}.` : `Ogni ora a vuoto: ${virgola(x.kw * prezzo(stato.m) * 100)} centesimi.`} +${f.punti}`, 'si');
  } else {
    const el = $(`.app[data-app="${c}"]`), a = APPARECCHI[c], i = richiestaDi(partita, stato, c), r = partita.richieste[i], resta = r.minuti - stato.fatto[i];
    tentacolo(el); suona(eraAcceso ? 'spento' : 'si');
    annuncia(eraAcceso ? `${a.nome} in pausa: ancora ${durata(resta)}.` : `${a.nome}: ${kw(potenza(c, stato.fatto[i]))}${a.fasi ? ' mentre scalda l\'acqua' : ''}. Ancora ${durata(resta)}, serve a ${r.chi} entro le ${orologio(r.entro)}.`);
  }
  controllaAllarme();
  disegna(true);
  return true;
}

/** Il Polpo allunga un braccio dalla soffitta fino a quello che hai toccato. */
function tentacolo(el) {
  const g = $('#braccio'), box = casa.getBoundingClientRect(), b = el.getBoundingClientRect();
  const x = ((b.left + b.width / 2 - box.left) / box.width) * 360, y = ((b.top + b.height * 0.3 - box.top) / box.height) * 312;
  g.setAttribute('d', `M180 52 C ${180 + (x - 180) * 0.1} ${52 + (y - 52) * 0.7}, ${x + (x > 180 ? 26 : -26)} ${52 + (y - 52) * 0.4}, ${x} ${y}`);
  g.classList.remove('tocca'); void g.getBoundingClientRect(); g.classList.add('tocca');
}

const spreco = (luogo) => partita.sprechi.findIndex((x, i) => x.m <= stato.m && stato.sprechi[i] === null && (!luogo || SPRECHI[x.tipo].luogo === luogo));
for (const b of $$('.app')) b.addEventListener('click', () => mossa(b.dataset.app));
for (const b of $$('.spreco')) b.addEventListener('click', () => { const i = spreco(b.dataset.luogo); if (i >= 0) mossa(`s${i}`); });
$('#batteria').addEventListener('click', () => mossa('B'));
$('#riarma').addEventListener('click', () => mossa('R'));
$('#richieste').addEventListener('click', (e) => { const b = e.target.closest('button[data-app]'); if (b) mossa(b.dataset.app); });

// ---------------------------------------------------------------- il disegno

function testo(el, t) { if (el.textContent !== t) el.textContent = t; }

function disegna(subito) {
  const s = stato;
  testo($('#punti'), String(s.punti)); testo($('#ora'), orologio(s.m));
  testo($('#vite'), '♥'.repeat(Math.max(0, s.cuori)) + '♡'.repeat(Math.max(0, CUORI - s.cuori)));
  $('#vite').setAttribute('aria-label', `pazienza di casa: ${s.cuori} su ${CUORI}`);
  testo($('#serie'), s.serie >= 2 ? `serie ${s.serie}` : '');
  disegnaContatore(s);
  if (!subito && Math.abs(s.m - ultimoDisegno) < 4) return;
  ultimoDisegno = s.m;
  disegnaCasa(s); disegnaRichieste(s); disegnaGiornata(s);
}

function disegnaContatore(s) {
  const k = Math.min(GIORNO - 1, s.m);
  const sole = partita.sole && !s.buio ? partita.sole[k] : 0, rete = reteOra(s);
  const come = s.buio ? 'buio' : rete > CONTATORE.tolleranza + 1e-9 ? 'rosso' : rete > CONTATORE.disponibile + 1e-9 ? 'giallo' : 'verde';
  const el = $('#contatore');
  if (el.dataset.stato !== come) el.dataset.stato = come;
  testo($('#kw'), `${kwRete(rete)} kW`);
  $('#ago').style.width = `${Math.min(100, (rete / 6) * 100)}%`;
  testo($('#kw-stato'), { buio: '✖ Scattato', rosso: `✖ Stacca fra ${CONTATORE.minutiOltre - s.rosso} min!`, giallo: `▲ Stacca fra ${durata(CONTATORE.minutiTolleranza - s.giallo)}`, verde: '✓ Tutto bene' }[come]);
  testo($('#fascia'), `${fascia(k)} · ${virgola(prezzo(k) * 100)} c/kWh`);
  testo($('#spesa'), euro(Object.values(s.conti).reduce((t, x) => t + x.euro, 0)));
  testo($('#sole'), partita.sole ? `☀️ ${virgola(sole)} kW${partita.batteria ? ` · 🔋 ${virgola(s.batteria)} kWh` : ''}` : '');
}

function disegnaCasa(s) {
  casa.dataset.buio = s.buio ? '1' : '';
  if (!s.buio) $('#riarma').hidden = true;
  const h = (6 + s.m / 60) % 24, alba = partita.sole ? 5.75 : 7.5, tramonto = partita.sole ? 20.75 : 17, giorno = h > alba && h < tramonto;
  casa.dataset.notte = giorno ? '' : '1';
  const x = giorno ? (h - alba) / (tramonto - alba) : ((h + 24 - tramonto) % 24) / (24 - tramonto + alba);
  const astro = $('#astro'); testo(astro, giorno ? '☀️' : '🌙');
  astro.style.left = `${2 + x * 90}%`; astro.style.top = `${13 - Math.sin(Math.PI * x) * 13}%`;
  $('#nuvola').hidden = !partita.nuvole.some((n) => s.m >= n.da && s.m < n.a);
  $('#nuvola').style.left = `${Math.max(0, x * 90 - 2)}%`;
  for (const b of $$('.app')) {
    if (b.hidden) continue;
    const app = b.dataset.app, a = APPARECCHI[app], i = richiestaDi(partita, s, app), r = partita.richieste[i], acceso = !!s.accesi[app];
    b.dataset.stato = acceso ? 'acceso' : i >= 0 ? 'serve' : 'fermo';
    b.setAttribute('aria-pressed', String(acceso));
    b.style.setProperty('--fatto', i >= 0 ? `${(s.fatto[i] / r.minuti) * 100}%` : '0%');
    testo(b.querySelector('small'), acceso ? kw(potenza(app, s.fatto[i])) : i >= 0 && s.fatto[i] ? 'pausa' : kw(a.kw));
    const et = `${a.nome}, ${acceso ? 'acceso' : i >= 0 ? (s.fatto[i] ? 'in pausa' : 'da accendere') : 'non serve adesso'}${i >= 0 ? `: ${r.testo}, entro le ${orologio(r.entro)}` : ''}`;
    if (b.getAttribute('aria-label') !== et) b.setAttribute('aria-label', et);
  }
  for (const b of $$('.spreco')) {
    const i = spreco(b.dataset.luogo), t = i >= 0 ? SPRECHI[partita.sprechi[i].tipo] : null;
    b.hidden = !t || !!s.buio;
    if (t) { b.dataset.tipo = t.standby ? 'spia' : 'acceso'; testo(b.querySelector('span'), t.standby ? '' : t.emoji); b.setAttribute('aria-label', `Spreco: ${t.nome}. Spegni.`); }
  }
  for (const g of $$('[data-evento]')) {
    const e = partita.eventi.find((q) => q.tipo === g.dataset.evento && s.m >= q.m - 45 && s.m < q.m + q.minuti);
    g.hidden = !e || !!s.buio;
    if (e) { g.dataset.ora = s.m >= e.m ? '1' : ''; testo(g, `${FACCE[e.chi]}${e.emoji}`); }
  }
  const bat = $('#batteria');
  if (!bat.hidden) {
    bat.style.setProperty('--fatto', `${(s.batteria / BATTERIA.kwh) * 100}%`);
    bat.dataset.stato = s.riserva ? 'serve' : 'acceso'; bat.setAttribute('aria-pressed', String(!s.riserva));
    testo(bat.querySelector('small'), s.riserva ? 'serbo' : 'in uso');
    bat.setAttribute('aria-label', `Batteria ${s.riserva ? 'in serbo' : 'in uso'}, ${Math.round(s.batteria)} kWh su 6`);
  }
}

function disegnaRichieste(s) {
  const ul = $('#richieste');
  const aperte = partita.richieste.map((r, i) => ({ r, i })).filter(({ r, i }) => !s.esiti[i] && r.da <= s.m).sort((a, b) => a.r.entro - b.r.entro);
  const arrivo = partita.eventi.find((e) => s.m >= e.m - 45 && s.m < e.m + e.minuti);
  const f = `${aperte.map((x) => x.i).join()}|${arrivo ? arrivo.m : ''}`;
  if (f !== firma) { // si riscrive solo quando cambia l'elenco, così il dito e il focus restano dove sono
    firma = f;
    const attivo = document.activeElement?.closest?.('#richieste') ? document.activeElement.dataset.i : null;
    const prima = arrivo ? `<li class="imprevisto"><b>${FACCE[arrivo.chi]}${arrivo.emoji} ${esc(arrivo.chi)}, ${orologio(arrivo.m)}</b><span>${esc(arrivo.nome)}: ${virgola(arrivo.kw)} kW</span><small>${arrivo.minuti} min</small></li>` : '';
    const altre = aperte.map(({ r, i }) => `<li><button type="button" data-app="${r.app}" data-i="${i}"><i class="ri-barra"></i><b><em>${APPARECCHI[r.app].emoji}</em> entro ${orologio(r.entro)}</b><span><em>${FACCE[r.chi]}</em> ${esc(r.testo)}</span><small></small></button></li>`).join('');
    ul.innerHTML = prima + altre || '<li class="vuoto">Nessuna richiesta: occhio alle spie accese.</li>';
    if (attivo !== null) ul.querySelector(`[data-i="${attivo}"]`)?.focus({ preventScroll: true });
  }
  for (const b of ul.querySelectorAll('button')) {
    const i = +b.dataset.i, r = partita.richieste[i], va = s.accesi[r.app] && richiestaDi(partita, s, r.app) === i, resta = r.minuti - s.fatto[i], margine = r.entro - s.m - resta;
    b.dataset.stato = s.m > r.entro ? 'tardi' : va ? 'acceso' : margine < 45 ? 'stretto' : 'attesa';
    b.querySelector('.ri-barra').style.width = `${(s.fatto[i] / r.minuti) * 100}%`;
    testo(b.querySelector('small'), s.m > r.entro ? `😠 tardi, ${durata(resta)}` : va ? `● ancora ${durata(resta)}` : margine < 45 ? `⏰ ora! ${durata(resta)}` : durata(resta));
  }
}

// la giornata: fasce, sole, consumi già fatti, cicli in corso
const tela = $('#giornata'), ctx = tela.getContext('2d');
let colori = {};
function leggiColori() {
  const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
  colori = { fondo: v('--fondo'), ink: v('--inchiostro'), ink2: v('--inchiostro-2'), ink3: v('--inchiostro-3'), rosso: v('--accento'), si: v('--si'), forse: v('--forse') };
}
function disegnaGiornata(s) {
  const L = tela.clientWidth, H = 104;
  if (!L) return;
  const d = Math.min(2, devicePixelRatio || 1);
  if (tela.width !== Math.round(L * d)) { tela.width = Math.round(L * d); tela.height = H * d; }
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, L, H);
  const X = (k) => (k / GIORNO) * L, base = H - 15, alto = 34, Y = (w) => base - (Math.min(5, w) / 5) * (base - alto);
  const carattere = (n, peso = 600) => { ctx.font = `${peso} ${n}px "Atkinson Hyperlegible Mono", ui-monospace, monospace`; };
  // le fasce, con il nome e il prezzo
  for (const [a, b] of [[0, 60], [60, 120], [120, 780], [780, 1020], [1020, 1440]]) {
    const f = fascia(a), largo = X(b) - X(a), t = `${f} ${virgola(PREZZI.kwh[f] * 100)}`;
    ctx.fillStyle = f === 'F2' ? colori.forse : f === 'F1' ? colori.ink3 : colori.si;
    ctx.globalAlpha = 0.17; ctx.fillRect(X(a), 0, largo, base); ctx.globalAlpha = 1;
    ctx.strokeStyle = colori.fondo; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(a), 0); ctx.lineTo(X(a), base); ctx.stroke();
    carattere(11); ctx.textAlign = 'center'; ctx.fillStyle = colori.ink;
    if (ctx.measureText(t).width < largo - 4) ctx.fillText(t, X((a + b) / 2), 13); else if (ctx.measureText(f).width < largo) ctx.fillText(f, X((a + b) / 2), 13);
  }
  if (partita.sole) { // il sole previsto, nuvole comprese
    ctx.beginPath(); ctx.moveTo(0, base);
    for (let k = 0; k < GIORNO; k += 8) ctx.lineTo(X(k), Y(partita.sole[k]));
    ctx.lineTo(L, base);
    ctx.fillStyle = colori.forse; ctx.globalAlpha = 0.28; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = colori.forse; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
  }
  // quello che hai già preso dalla rete
  const colonna = (k, w, colore, alfa) => { ctx.globalAlpha = alfa; ctx.fillStyle = colore; ctx.fillRect(X(k), Y(w), Math.max(1, X(6)), base - Y(w)); ctx.globalAlpha = 1; };
  for (let k = 0; k < storia.length; k += 6) { const w = Math.max(...storia.slice(k, k + 6)); colonna(k, w, w > CONTATORE.disponibile + 1e-9 ? colori.rosso : colori.ink2, 1); }
  // quello che devono ancora fare i cicli accesi: così il secondo riscaldamento non è una sorpresa
  const poi = new Float64Array(GIORNO);
  for (const app of Object.keys(s.accesi)) { const i = richiestaDi(partita, s, app); if (i >= 0) for (let k = s.fatto[i]; k < partita.richieste[i].minuti; k++) { const t = s.m + k - s.fatto[i]; if (t < GIORNO) poi[t] += potenza(app, k); } }
  for (const e of partita.eventi) if (s.m >= e.m - 45) for (let k = Math.max(s.m, e.m); k < e.m + e.minuti; k++) poi[k] += e.kw;
  for (let k = s.m; k < GIORNO; k += 6) { const w = Math.max(...poi.subarray(k, k + 6)); if (w) colonna(k, w, colori.ink, 0.35); }
  // i due limiti del contatore
  for (const [w, c, t] of [[3.3, colori.forse, '3,3'], [4, colori.rosso, '4']]) {
    ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.setLineDash(w === 4 ? [] : [6, 3]); ctx.beginPath(); ctx.moveTo(0, Y(w)); ctx.lineTo(L - 22, Y(w)); ctx.stroke(); ctx.setLineDash([]);
    carattere(10, 400); ctx.textAlign = 'right'; ctx.fillStyle = colori.ink2; ctx.fillText(t, L - 1, Y(w) + (w === 4 ? 1 : 6));
  }
  // adesso, e le scadenze aperte
  ctx.strokeStyle = colori.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(s.m), 0); ctx.lineTo(X(s.m), base + 3); ctx.stroke();
  ctx.textAlign = 'center'; ctx.font = '13px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  partita.richieste.forEach((r, i) => { if (!s.esiti[i] && r.da <= s.m) ctx.fillText(APPARECCHI[r.app].emoji, Math.max(8, Math.min(L - 8, X(r.entro))), 29); });
  carattere(10, 400); ctx.fillStyle = colori.ink3;
  for (const h of [6, 9, 12, 15, 18, 21, 24, 27]) { ctx.textAlign = h === 6 ? 'left' : 'center'; ctx.fillText(String(h % 24), X((h - 6) * 60), H - 3); }
}

// ---------------------------------------------------------------- la fine

function fine() {
  const s = stato, p = partita, b = bolletta(s), piano = pianoMigliore(p), bp = bolletta(piano.stato);
  const conta = (...x) => s.esiti.filter((e) => x.includes(e)).length;
  const ok = conta('ok'), mancate = p.richieste.length - conta('ok', 'tardi'), spenti = s.sprechi.filter((x) => x !== null).length;
  testo($('#t-fine'), s.cuori <= 0 ? 'La casa ha perso la pazienza' : 'Sono le sei: giornata finita');
  testo($('#fine-punti'), String(s.punti));
  testo($('#fine-dettaglio'), `${ok} ${ok === 1 ? 'richiesta' : 'richieste'} in orario su ${p.richieste.length} · sprechi spenti: ${spenti} su ${p.sprechi.length} · ${s.scatti === 0 ? 'nessuno scatto' : `${s.scatti} ${s.scatti === 1 ? 'scatto' : 'scatti'}`}`);
  testo($('#fine-conti'), s.cuori > 0 ? `Premi della giornata: spesa +${s.premi.spesa}, zero scatti +${s.premi.scatti}, pazienza rimasta +${s.premi.cuori}.` : 'Con la pazienza a zero non ci sono i premi di fine giornata.');
  chiudiPartita({ gioco: GIOCO, punti: s.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE, guadagnate: medaglieGuadagnate(p, s, mosse), soglie: TITOLI, el: $('#fine-premi'), palco });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { mosse } });

  const massimo = Math.max(...b.righe.map((r) => r.euro), 0.01);
  $('#bolletta tbody').innerHTML = b.righe.map((r) => `<tr><td>${r.emoji} ${esc(r.nome)}<i class="b-barra" style="width:${Math.round((r.euro / massimo) * 100)}%"></i></td><td class="n">${virgola(r.kwh, r.kwh < 0.1 ? 2 : 1)}${r.gratis > 0.05 ? `<small>${Math.round((r.gratis / r.kwh) * 100)}% dal sole</small>` : ''}</td><td class="n">${euro(r.euro)}</td></tr>`).join('');
  $('#bolletta tfoot').innerHTML = `<tr><th scope="row">Totale</th><td class="n">${virgola(b.kwh)}</td><td class="n">${euro(b.euro)}</td></tr>`;
  const diff = b.euro - bp.euro;
  $('#fine-meglio').innerHTML = mancate || s.cuori <= 0
    ? `Hai lasciato indietro ${mancate} ${mancate === 1 ? 'richiesta' : 'richieste'}, quindi la spesa non si può confrontare. Il piano del Polpo le accontenta tutte con <b>${euro(bp.euro)}</b>.`
    : diff > 0.005 ? `Con le scelte migliori trovate dal Polpo: <b>${euro(bp.euro)}</b>, cioè ${euro(diff)} in meno. Se fosse così ogni giorno, in un anno sarebbero circa ${Math.round(diff * 365)} €.`
      : `Hai speso quanto il piano migliore trovato dal Polpo (${euro(bp.euro)}), o perfino meno. Non c'era altro da limare.`;
  // la lezione di questa partita, presa dai numeri
  const L = [], scarto = (PREZZI.kwh.F2 - PREZZI.kwh.F3) * 100;
  if (p.sole) L.push(`Il sole ha coperto il ${Math.round(costoMedio(s).gratis * 100)}% dell'energia delle richieste; con il piano del Polpo il ${Math.round(costoMedio(piano.stato).gratis * 100)}%. Con i pannelli conviene consumare quando producono.`);
  else L.push(`Fra la fascia più cara e la meno cara ci sono ${virgola(scarto)} centesimi a kWh: spostare una lavatrice fa risparmiare circa ${virgola(0.91 * scarto, 0)} centesimi. Pesa di più quello che non accendi.`);
  if (s.scatti) L.push('Il contatore non guarda quanto consumi in un giorno, ma quanto chiedi nello stesso momento: lavatrice e lavastoviglie insieme, mentre scaldano, fanno 4,7 kW.');
  p.richieste.forEach((r, i) => { if (s.esiti[i] === 'persa' && piano.inizio[i] !== null && L.length < 5) L.push(`${APPARECCHI[r.app].emoji} ${esc(r.testo)}: il Polpo avrebbe cominciato alle ${orologio(piano.inizio[i])}.`); });
  const persi = [...new Set(p.sprechi.filter((x, i) => s.sprechi[i] === null).map((x) => x.tipo))];
  if (persi.length) L.push(`Sprechi rimasti accesi: ${persi.map((t) => `${SPRECHI[t].emoji} ${esc(SPRECHI[t].nome)} (${kw(SPRECHI[t].kw)})`).join(', ')}.`);
  $('#fine-errori').innerHTML = L.map((x) => `<li>${x}</li>`).join('');
  testo($('#rigioca'), modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora');
  const dopo = modo === 'libera' && p.livello < 4 && s.cuori > 0 && ok >= p.richieste.length - 2;
  $('#avanti').hidden = !dopo;
  if (dopo) testo($('#avanti'), `Livello ${p.livello + 1}: ${LIVELLI[p.livello + 1].nome}`);
  testo($('#condividi'), 'Sfida un amico');
  $('#tavolo').hidden = true; $('#pausa').hidden = true; $('#fine').hidden = false;
  $('#t-fine').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- comandi

function fermati(perche) { if (!inCorso || pausa) return; pausa = true; testo($('#pausa'), '▶ Riprendi'); palco.dataset.pausa = '1'; annuncia(perche); }
function riprendi() { if (!pausa) return; pausa = false; ultimo = performance.now(); testo($('#pausa'), '⏸ Pausa'); palco.dataset.pausa = ''; annuncia('Si riparte.'); }
$('#pausa').addEventListener('click', () => (pausa ? riprendi() : fermati('In pausa. Guarda pure la casa con calma, poi premi Riprendi o il tasto P.')));
document.addEventListener('visibilitychange', () => { if (document.hidden) fermati('In pausa: la scheda non era visibile. Premi Riprendi o il tasto P.'); });
document.addEventListener('keydown', (e) => {
  if (!inCorso || e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { if (pausa) riprendi(); else fermati('In pausa. Premi P per riprendere.'); } else if (/^[1-7]$/.test(k)) { const a = LETTERE[+k - 1]; if (!$(`.app[data-app="${a}"]`).hidden) mossa(a); } else if (k === 's') { const i = spreco(); if (i >= 0) mossa(`s${i}`); else annuncia('Nessuno spreco acceso, per ora.'); } else if (k === 'b' && partita.batteria) mossa('B'); else if (k === 'r' && stato.buio) mossa('R'); else return;
  e.preventDefault();
});
$('#gioca').addEventListener('click', () => nuovaPartita(sfida && !lasciaSfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#avanti').addEventListener('click', () => { scegliLivello(partita.livello + 1); nuovaPartita('libera'); });
$('#cambia').addEventListener('click', () => { lasciaSfida = true; testo($('#gioca'), 'Gioca'); $$('.banner-sfida').forEach((b) => b.remove()); $('#fine').hidden = true; $('#scelta-livello').hidden = false; $('#apertura').hidden = false; $('#gioca').focus(); });
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Non far saltare il contatore', testo: `${testoCondivisione(partita, stato)}\n${striscia(stato.esiti.map((x) => (x === 'ok' ? true : x === 'tardi' ? 'quasi' : x === 'persa' ? false : null)))}\n`, punti: stato.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));
let attesa;
addEventListener('resize', () => { clearTimeout(attesa); attesa = setTimeout(() => { if (inCorso) { leggiColori(); disegna(true); } }, 120); });

// Solo per le prove automatiche (#prova nell'indirizzo)
if (location.hash === '#prova') {
  window.contatoreProva = { seme: () => seme, stato: () => stato, partita: () => partita, mosse: () => mosse, mossa, piano: () => pianoMigliore(partita), battito,
    avanti: (n) => { for (let k = 0; k < n && inCorso; k++) minuto(); if (inCorso) disegna(true); } };
}
