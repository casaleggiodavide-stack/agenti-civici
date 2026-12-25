// Controcorrente: il Polpo risale il fiume a bracciate. Ogni tocco (o clic, o freccia) è una bracciata verso
// quel punto; tenendo premuto il Polpo continua da solo, ma chi va a tempo nuota più forte.
// Le regole stanno in src/regole.js e vanno a passi fissi; qui ci sono disegno, suoni e comandi.
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le bracciate.
import { TRATTI, LUNGHEZZA, RIFIUTI, VITE, BRACCIA, PASSI, PASSI_MAX, PIENO, A_TEMPO, LIVELLI, MEDAGLIE, TITOLI, preparaPartita, nuovoStato, avanza, puo,
  direzione, moltiplicatore, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { centro, meta, acqua, tratto, macchia, riparte, sezioneMacchia, doveTronco, SCALA } from '../src/fiume.js';
import { FATTI, FONTI, RITORNI } from '../src/fatti.js';
import { prepara, mescolaColori } from './disegni.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { caso, semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono } from '../../comune/premi.js';

const GIOCO = 'controcorrente';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RITMO_TEMPO = meno ? 0.8 : 1;      // con il movimento ridotto il tempo scorre più piano: più tempo per decidere
const RIPETI = A_TEMPO[1] + 2;           // tenendo premuto: una bracciata ogni tanto, ma fuori tempo

const tela = $('#tela'), g = tela.getContext('2d'), palco = $('.palco-cc');
let L = 0, H = 0, dpr = 1, z = 1, C = {}, D = null;
let modo = 'libera', seme = 'apertura', m = preparaPartita(seme), S = nuovoStato(m);
let inCorso = false, pausa = false, carta = false, ultimo = 0, resto = 0, giro = 0, bracciate = [], ultimaBracciata = 0, incidenti = {}, avvisi = new Set(), avvio = 0;
let prima = { x: S.x, s: S.s }, cam = { x: S.x, s: S.s }, riva = [];
// la raccolta: i tratti del fiume raggiunti in tutte le partite, dalla foce alla sorgente (uno per ogni scheda di FATTI)
const RACCOLTA = { totale: FATTI.length, cosa: 'tratti del fiume risaliti', valide: FATTI.map((_, k) => k) };
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
inTesta(GIOCO, $('#in-testa'));

// ---------------------------------------------------------------- misure e colori

function leggiColori() {
  const cs = getComputedStyle(document.documentElement), v = (n, d) => { const x = cs.getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(x) ? x : d; };
  C = { fondo: v('--fondo', '#0B0B0A'), carta: v('--carta', '#141413'), ink: v('--inchiostro', '#F2EFE8'), ink2: v('--inchiostro-2', '#C9C5BC'), ink3: v('--inchiostro-3', '#8F8B83'),
    riga: v('--riga', '#2B2A28'), rosso: v('--accento', '#FF4A36'), si: v('--si', '#62D29C'), forse: v('--forse', '#F0C252'), no: v('--no', '#EBA184'), neutro: v('--neutro', '#8A8E94'), acqua: v('--cc-acqua', '#17283F') };
  C.acquaScura = mescolaColori(C.acqua, C.fondo, 0.45); C.acquaChiara = mescolaColori(C.acqua, C.ink, 0.28); C.onda = mescolaColori(C.acqua, C.ink, 0.36);
  C.erba = mescolaColori(C.si, C.fondo, 0.62); C.legno = mescolaColori(C.no, C.fondo, 0.4); C.riga2 = mescolaColori(C.riga, C.ink, 0.2); C.rossoScuro = mescolaColori(C.rosso, C.fondo, 0.5);
  C.terre = { foce: mescolaColori(C.fondo, C.forse, 0.1), pianura: mescolaColori(C.fondo, C.si, 0.1), citta: mescolaColori(C.fondo, C.ink, 0.09), collina: mescolaColori(C.fondo, C.no, 0.1), montagna: mescolaColori(C.fondo, C.neutro, 0.17) };
  C.macchia = mescolaColori(C.no, C.fondo, 0.35); C.schiuma = mescolaColori(C.no, C.ink, 0.35);
}

function misura() {
  L = Math.round(palco.clientWidth);
  H = Math.round(Math.min(Math.max(innerHeight - 184, 380), 700)); // barra, percorso e messaggio sopra: tutto in una schermata
  dpr = Math.min(2, devicePixelRatio || 1);
  tela.width = L * dpr; tela.height = H * dpr; tela.style.height = `${H}px`;
  z = Math.min(L / 336, H / 540);
  D = prepara(C, z * dpr);
}

/** Alberi, case e canne lungo le rive: solo scena, non toccano la partita. */
function arreda() {
  const r = caso(`${seme}-rive`); riva = [];
  for (let s = -360; s < LUNGHEZZA + 600; s += 46) for (const lato of [-1, 1]) {
    const t = tratto(s), tipi = D.riva[t.id];
    for (const giu of [34, 120, 215, 310]) if (r() < 0.62) riva.push({ s: s + r() * 34, x: centro(m, s) + lato * (meta(m, s) + giu + r() * 46), id: t.id, k: r() < 0.72 ? 0 : 1 % tipi.length });
  }
  riva.sort((a, b) => b.s - a.s);
  correnti = Array.from({ length: meno ? 26 : 54 }, () => ({ u: r() * 1.9 - 0.95, s: cam.s + r() * 700 - 250, l: 10 + r() * 22 }));
}
let correnti = [];

// ---------------------------------------------------------------- partita

function nuovaPartita(mo = modo) {
  modo = mo;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  m = preparaPartita(seme); S = nuovoStato(m);
  bracciate = []; ultimaBracciata = 0; incidenti = {}; avvisi = new Set(); resto = 0; scritte = []; gocce = []; voli = []; tasti.clear(); punta = null; coda = null; scossa = 0;
  $('#apertura').hidden = true; $('#fine').hidden = true; $('#carta').hidden = true; palco.dataset.velo = '';
  misura();
  prima = { x: S.x, s: S.s }; cam = { x: S.x, s: S.s + 60 }; arreda(); nasceIlPolpo();
  inCorso = true; pausa = false; carta = false; avvio = performance.now(); ultimo = avvio;
  $('#pausa').textContent = 'Pausa';
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
  annuncia('Ogni tocco è una bracciata verso quel punto. Lungo le rive la corrente è più debole.', 'info');
  annuncioGrande(palco, TRATTI[0].nome);
  barra(); tela.focus({ preventScroll: true }); tieni(avvio);
}

function annuncia(t, tono = 'info') { const e = $('#esito'); e.textContent = t; e.dataset.tono = tono; }

const scrittoIn = {};
const scrivi = (id, t) => { if (scrittoIn[id] !== t) { scrittoIn[id] = t; $(id).textContent = t; } };
function barra() {
  scrivi('#punti', String(S.punti)); scrivi('#tempo', String(Math.max(0, Math.ceil((PASSI_MAX - S.t) / PASSI))));
  scrivi('#vite', '♥'.repeat(Math.max(0, S.vite)) + '♡'.repeat(Math.max(0, VITE - S.vite)));
  scrivi('#carico', `${S.braccia}/${BRACCIA}`);
  const x = moltiplicatore(S.serie);
  scrivi('#serie', S.serie >= 3 ? `serie ${S.serie}${x > 1 ? ` · ×${String(x).replace('.', ',')}` : ''}` : '');
  $('#vite').setAttribute('aria-label', `${S.vite} vite su ${VITE}`);
  document.querySelectorAll('#percorso li').forEach((li, i) => {
    const t = TRATTI[i], q = Math.max(0, Math.min(1, (S.s - t.da) / (t.a - t.da)));
    li.style.setProperty('--q', `${Math.round(q * 100)}%`);
    if (i === S.tratto) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}

function passoDiGioco() {
  let dir = -1;
  if (coda && puo(S)) {
    if (coda.tasti) { if (S.t >= coda.da) { dir = versoTasti(); coda = null; } } else { dir = coda.dir; coda = null; }
  } else if (!coda && S.attesa >= RIPETI) {
    if (punta) dir = versoPunta(punta); else if (tasti.size) dir = versoTasti();
  }
  prima.x = S.x; prima.s = S.s;
  avanza(m, S, dir);
  for (const e of S.eventi) {
    if (e.tipo === 'bracciata') { bracciate.push(S.t - ultimaBracciata, e.dir); ultimaBracciata = S.t; }
    reagisci(e);
  }
  const b = m.briglie.find((q) => q.tratto === S.tratto);
  if (b && S.s > b.s - 330 && !avvisi.has(b.s)) { avvisi.add(b.s); annuncia(`Una briglia. Nuota vicino ai pesci: ti seguono. Poi guidali nella scala, lungo la riva ${b.lato > 0 ? 'destra' : 'sinistra'} dello schermo.`, 'forse'); }
  if (S.t === PASSI_MAX - 30 * PASSI) { annuncia('Mancano 30 secondi di luce: consegna quello che hai in braccio.', 'forse'); annuncioGrande(palco, '30 secondi di luce'); }
  if (S.fine && inCorso) { inCorso = false; barra(); setTimeout(fine, S.fine === 'sorgente' ? 900 : 700); }
}

const nomiCarico = (c) => c.length === 1 ? RIFIUTI[c[0]].nome : `${c.length} rifiuti`;

/** Ogni cosa che succede ha una risposta che si vede, si sente e si legge. */
function reagisci(e) {
  if (e.tipo === 'bracciata') { pulsa = 1; spruzzo(S.x, S.s, e.aTempo ? 9 : 5, e.dir); splash(e.forza, e.aTempo ? e.ritmo : 0); if (e.aTempo && e.ritmo > 0 && e.ritmo % 6 === 0) { scritta(S.x, S.s + 34, `a tempo ×${e.ritmo}`, C.forse); } return; }
  if (e.tipo === 'preso') { voli.push({ k: e.k, x: e.x, s: e.s, posto: e.posto, t: 0 }); nota(380 + 45 * Math.min(8, e.braccia)); if (e.braccia === BRACCIA) { annuncia('Otto braccia piene: portale a una cesta verde prima di perderle.', 'forse'); scritta(S.x, S.s + 36, 'piene!', C.forse); } }
  else if (e.tipo === 'pieno') annuncia('Non hai braccia libere: cerca la cesta verde sulla riva.', 'forse');
  else if (e.tipo === 'consegna') {
    e.carico.forEach((k, j) => voli.push({ k, da: { x: S.x, s: S.s }, a: { x: e.x, s: e.s }, t: -j * 4 }));
    scritta(e.x, e.s + 40, `+${e.punti}`, C.si); suona(e.otto ? 'premio' : 'serie');
    annuncia(`A riva ${nomiCarico(e.carico)}: +${e.punti}.${e.braccia < 4 ? ' Se ne porti di più insieme, valgono di più.' : ''}`, 'si');
    if (e.otto) { annuncioGrande(palco, 'Otto braccia piene!'); festa(e.x, e.s, 26); }
  } else if (e.tipo === 'scarico') { conta('scarico'); scossa = meno ? 0 : 9; suona('no'); annuncia(`Acqua sporca: una vita in meno.${e.pesci ? ' I pesci sono scappati.' : ''} ${RITORNI.scarico.testo}`, 'no'); }
  else if (e.tipo === 'rete') { conta('rete'); suona('no'); annuncia(`Impigliato in una rete abbandonata: servono tre bracciate per uscirne.${e.persi ? ' Riprendi quello che è caduto.' : ''}`, 'no'); }
  else if (e.tipo === 'strappo') { scritta(S.x, S.s + 30, `ancora ${e.restano}`, C.forse); nota(200); } else if (e.tipo === 'libero') { scritta(S.x, S.s + 30, 'libero!', C.si); suona('si'); }
  else if (e.tipo === 'tronco') { conta('tronco'); scossa = meno ? 0 : 6; nota(120); annuncia(`Un tronco ti ha spinto indietro.${e.persi ? ' Un rifiuto è caduto: riprendilo.' : ''}`, 'no'); }
  else if (e.tipo === 'urto') { nota(150); spruzzo(S.x, S.s, 4, 16); }
  else if (e.tipo === 'goccia') { suona('premio'); festa(e.x, e.s, 14); scritta(e.x, e.s + 30, e.vita ? '+1 vita' : '+40', C.si); annuncia(e.vita ? 'Acqua pulita: una vita in più.' : 'Acqua pulita: 40 punti.', 'si'); }
  else if (e.tipo === 'pesce') { nota(500 + e.quanti * 70); scritta(S.x, S.s + 34, e.quanti === 1 ? 'ti segue' : `${e.quanti} ti seguono`, C.forse); }
  else if (e.tipo === 'pesceSalvo') { suona('si'); scritta(e.x, e.s + 10, '+25', C.si); if (e.banco) { annuncioGrande(palco, 'Tutto il banco è passato! +25'); festa(e.x, e.s, 22); suona('premio'); } annuncia(e.banco ? 'Tutti i pesci hanno superato la briglia dalla scala.' : 'Un pesce ha superato la briglia.', 'si'); }
  else if (e.tipo === 'tratto') mostraCarta(e.tratto);
  else if (e.tipo === 'sorgente') { annuncioGrande(palco, 'La sorgente!'); festa(S.x, S.s, 40); suona('premio'); annuncia(`Sei alla sorgente con ${e.resta} secondi di luce.`, 'si'); }
}
const conta = (k) => { incidenti[k] = (incidenti[k] || 0) + 1; };

/** Fra un tratto e l'altro: una curiosità vera, con la fonte. Il fiume aspetta. */
function mostraCarta(n) {
  const f = FATTI[n - 1]; carta = true; palco.querySelectorAll('.annuncio-grande').forEach((a) => a.remove()); punta = null; tasti.clear(); coda = null;
  $('#carta-tema').textContent = `${TRATTI[n - 1].nome}: superata · ${f.tema}`;
  $('#carta-titolo').textContent = f.titolo; $('#carta-testo').textContent = f.testo;
  $('#carta-fonti').innerHTML = `Fonte: ${f.fonti.map((k) => `<a href="${esc(FONTI[k].url)}" target="_blank" rel="noopener">${esc(FONTI[k].titolo.split(/[,:]/)[0])}</a>`).join(', ')}`;
  $('#carta-poi').textContent = LIVELLI[n + 1];
  const b = $('#riparti'); b.disabled = true; $('#carta').hidden = false; suona('serie');
  setTimeout(() => { b.disabled = false; b.focus({ preventScroll: true }); }, 700); // chi sta ancora toccando in fretta non la salta per sbaglio
}
$('#riparti').addEventListener('click', () => {
  if (!carta) return;
  carta = false; $('#carta').hidden = true; avvio = performance.now(); ultimo = avvio; resto = 0;
  annuncioGrande(palco, TRATTI[S.tratto].nome); annuncia(`${LIVELLI[S.tratto + 1]}.`, 'info');
  tela.focus({ preventScroll: true });
});

function metti(inPausa) {
  if (!inCorso || carta) return;
  pausa = inPausa; punta = null; tasti.clear(); coda = null;
  $('#pausa').textContent = pausa ? 'Riprendi' : 'Pausa';
  annuncia(pausa ? 'In pausa. Tocca il fiume o premi P per riprendere.' : 'Si riparte.', 'info');
  if (!pausa) { avvio = performance.now(); ultimo = avvio; resto = 0; }
}

function fine() {
  $('#fine-punti').textContent = S.punti;
  const dove = S.fine === 'sorgente' ? 'Sei arrivato alla sorgente' : S.fine === 'buio' ? `Si è fatto buio: ${TRATTI[S.tratto].nome.toLowerCase()}` : `Troppa acqua sporca: ${TRATTI[S.tratto].nome.toLowerCase()}`;
  $('#t-fine').textContent = S.fine === 'sorgente' ? 'La sorgente!' : 'Fine della risalita';
  $('#fine-dettaglio').textContent = `${dove} · ${S.consegnati} braccia di rifiuti a riva in ${S.consegne} ${S.consegne === 1 ? 'consegna' : 'consegne'} · ${S.pesciSalvi} pesci su 12 oltre le briglie · serie migliore ${S.migliore}`;
  palco.dataset.velo = '1'; $('#fine').hidden = false;
  chiudiPartita({ gioco: GIOCO, punti: S.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE, guadagnate: medaglieGuadagnate(S), soglie: TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: Array.from({ length: S.fine === 'sorgente' ? FATTI.length : Math.min(FATTI.length, S.tratto + 1) }, (_, k) => k) } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { b: bracciate } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  const righe = Object.entries(incidenti).map(([k, n]) => `<li><b>${esc(RITORNI[k].nome)}</b>, ${n} ${n === 1 ? 'volta' : 'volte'}. ${esc(RITORNI[k].testo)}${RITORNI[k].fonte ? ` <a href="${esc(FONTI[RITORNI[k].fonte].url)}" target="_blank" rel="noopener">Fonte</a>` : ''}</li>`);
  if (S.braccia) righe.push(`<li><b>Rifiuti ancora in braccio</b>: ${S.braccia}. Contano solo quelli portati a riva.</li>`);
  $('#fine-errori').innerHTML = righe.join('') || '<li>Nessun incidente: hai nuotato come un pesce.</li>';
  const f = FATTI[S.fine === 'sorgente' ? 4 : S.tratto];
  $('#fine-fatto').innerHTML = `<b>${esc(f.titolo)}.</b> ${esc(f.testo)} <small>Fonte: ${f.fonti.map((k) => `<a href="${esc(FONTI[k].url)}" target="_blank" rel="noopener">${esc(FONTI[k].titolo.split(/[,:]/)[0])}</a>`).join(', ')}.</small>`;
  $('#rigioca').focus({ preventScroll: true });
  palco.scrollIntoView({ block: 'start', behavior: 'auto' });
}

// ---------------------------------------------------------------- suoni (brevi, fatti al volo)

let audio = null, rumore = null;
const zitto = () => { try { return localStorage.getItem('polpo-suono') === 'no'; } catch { return false; } };
function conAudio(f) { if (zitto()) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); f(audio, audio.currentTime); } catch { /* niente suono */ } }
function splash(forza, ritmo) {
  conAudio((a, t) => {
    if (!rumore) { rumore = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const n = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
    n.buffer = rumore; f.type = 'lowpass'; f.frequency.setValueAtTime(500 + 900 * forza, t); f.frequency.exponentialRampToValueAtTime(180, t + 0.26);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.03 + 0.1 * forza, t + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    n.connect(f).connect(v).connect(a.destination); n.start(t); n.stop(t + 0.3);
  });
  if (ritmo > 0) nota(330 * 2 ** (Math.min(10, ritmo) / 12), 0.04);
}
function nota(hz, forte = 0.08) {
  conAudio((a, t) => { const o = a.createOscillator(), v = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hz, t); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(forte, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.13); o.connect(v).connect(a.destination); o.start(t); o.stop(t + 0.15); });
}

// ---------------------------------------------------------------- il corpo del Polpo: otto braccia morbide

const NODI = 5, PASSO_BRACCIO = 11;
let braccia = [], verso = Math.PI / 2, pulsa = 0, scossa = 0, scritte = [], gocce = [], voli = [];
function nasceIlPolpo() {
  verso = Math.PI / 2;
  braccia = Array.from({ length: BRACCIA }, (_, k) => ({ a: (k - 3.5) / 3.5, n: Array.from({ length: NODI }, (_, j) => ({ x: S.x, s: S.s - j * PASSO_BRACCIO, px: S.x, ps: S.s - j * PASSO_BRACCIO })) }));
}
const ORDINE = [3, 4, 2, 5, 1, 6, 0, 7]; // da quale braccio si comincia a riempire
/** Le braccia seguono il corpo con la loro inerzia: si aprono mentre riprende fiato, si stringono nella spinta. */
function muoviBraccia(x, s, dt) {
  const v = Math.hypot(S.vx, S.vs), k = dt * 60;
  if (v > 25) { let d = Math.atan2(S.vs, S.vx) - verso; d = Math.atan2(Math.sin(d), Math.cos(d)); verso += d * Math.min(1, 0.11 * k); }
  pulsa = Math.max(0, pulsa - dt * 2.6);
  const apre = 0.34 + 0.75 * Math.min(1, S.attesa / PIENO) * (1 - pulsa), dietro = verso + Math.PI;
  for (const b of braccia) {
    const base = dietro + b.a * 0.95, gia = dietro + b.a * apre * 1.25;
    b.n[0].x = x + Math.cos(base) * 11; b.n[0].s = s + Math.sin(base) * 11;
    for (let j = 1; j < NODI; j++) {
      const n = b.n[j], su = b.n[j - 1], onda = meno ? 0 : Math.sin(giro * 4.2 + j * 0.9 + b.a * 4) * 0.16;
      let dx = (n.x - n.px) * 0.86, ds = (n.s - n.ps) * 0.86; const l = Math.hypot(dx, ds); if (l > 9) { dx *= 9 / l; ds *= 9 / l; }
      n.px = n.x; n.ps = n.s;
      n.x += dx + (su.x + Math.cos(gia + onda) * PASSO_BRACCIO - n.x) * 0.16 * k; n.s += ds + (su.s + Math.sin(gia + onda) * PASSO_BRACCIO - n.s) * 0.16 * k;
      const ex = n.x - su.x, es = n.s - su.s, e = Math.hypot(ex, es) || 1; n.x = su.x + ex / e * PASSO_BRACCIO; n.s = su.s + es / e * PASSO_BRACCIO;
    }
  }
}
const punte = (i) => braccia[ORDINE[i % 8]].n[NODI - 1];

const scritta = (x, s, testo, colore) => scritte.push({ x, s, testo, colore, t: 0 });
function spruzzo(x, s, n, dir) {
  if (meno) return;
  const a = dir * Math.PI / 32 + Math.PI;
  for (let i = 0; i < n && gocce.length < 60; i++) { const q = a + (Math.random() - 0.5) * 1.5, v = 40 + Math.random() * 90; gocce.push({ x: x + Math.cos(q) * 14, s: s + Math.sin(q) * 14, vx: Math.cos(q) * v, vs: Math.sin(q) * v, t: 0, r: 1.5 + Math.random() * 3 }); }
}
function festa(x, s, n) { const b = tela.getBoundingClientRect(); coriandoli(b.left + X(x) * z, b.top + Y(s) * z, n); }

// ---------------------------------------------------------------- disegno

const X = (x) => x - cam.x + L / z / 2, Y = (s) => H / z * 0.63 - (s - cam.s);
const copia = (d, x, y, q = 1) => g.drawImage(d.c, x - d.w * q / 2, y - d.h * q / 2, d.w * q, d.h * q);

function disegna() {
  const alto = H / z, largo = L / z, su = cam.s + alto * 0.63 + 50, giu = cam.s - alto * 0.37 - 50;
  g.setTransform(z * dpr, 0, 0, z * dpr, 0, 0);
  if (scossa > 0.3) { g.translate((Math.random() - 0.5) * scossa, (Math.random() - 0.5) * scossa * 0.5); scossa *= 0.86; }
  // le terre: il colore cambia con il tratto
  for (const t of TRATTI) { const a = t.n === 0 ? giu : Math.max(giu, t.da), b = t.n === 4 ? su : Math.min(su, t.a); if (b > a) { g.fillStyle = C.terre[t.id]; g.fillRect(-20, Y(b) - 1, largo + 40, b - a + 2); } }
  // il letto del fiume
  const passo = 20, s0 = Math.floor(giu / passo) * passo, s1 = su + passo;
  const letto = new Path2D(), sponde = new Path2D();
  for (const lato of [-1, 1]) for (let i = 0, s = lato < 0 ? s0 : s1; lato < 0 ? s <= s1 : s >= s0 - 1; s -= lato * passo, i++) {
    const x = X(centro(m, s) + lato * meta(m, s)), y = Y(s);
    if (lato < 0 && i === 0) letto.moveTo(x, y); else letto.lineTo(x, y);
    if (i === 0) sponde.moveTo(x, y); else sponde.lineTo(x, y);
  }
  letto.closePath();
  g.fillStyle = C.acqua; g.fill(letto);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = C.riga2; g.lineWidth = 9; g.stroke(sponde); g.strokeStyle = C.ink2; g.lineWidth = 2; g.stroke(sponde);
  // le righe della corrente: più veloci al centro, più lente lungo le rive
  const righe = new Path2D(), f = [0, 0];
  for (const p of correnti) {
    if (p.s < giu || p.s > su) { p.s = p.s < giu ? su - Math.random() * 40 : giu + Math.random() * 40; p.u = Math.random() * 1.9 - 0.95; }
    const x = centro(m, p.s) + p.u * meta(m, p.s); acqua(m, x, p.s, f);
    const l = p.l * (0.5 - f[1] / 110); righe.moveTo(X(x), Y(p.s)); righe.lineTo(X(x - f[0] / (f[1] || -1) * l), Y(p.s + l));
  }
  g.strokeStyle = C.onda; g.globalAlpha = 0.42; g.lineWidth = 1.6; g.stroke(righe); g.globalAlpha = 1;
  if (su > LUNGHEZZA - 60) sorgente();
  for (const r of riva) if (r.s < su && r.s > giu) { const x = X(r.x); if (x > -50 && x < largo + 50) { const d = D.riva[r.id][r.k]; copia(d, x, Y(r.s) - d.h / 2); } }

  const cose = new Set(); for (let b = Math.max(0, Math.floor(giu / 100)); b <= Math.min(m.blocchi.length - 1, Math.floor(su / 100)); b++) for (const o of m.blocchi[b]) cose.add(o);
  for (const o of cose) if (o.t === 'vortice') vortice(o); else if (o.t === 'laterale') laterale(o); else if (o.t === 'scarico') scarico(o); else if (o.t === 'punto') raccolta(o);
  for (const b of m.briglie) if (b.s < su + 200 && b.s > giu - 200) briglia(b);
  for (const o of cose) {
    if (o.t === 'scoglio') scoglio(o); else if (o.t === 'muro' && o.tipo === 'pilone') pilone(o); else if (o.t === 'rete' && !S.tolti[o.i]) rete(o);
    else if (o.t === 'rifiuto' && !S.tolti[o.i]) copia(D.rifiuti[o.k], X(o.x), Y(o.s) + (meno ? 0 : Math.sin(giro * 2.4 + o.i) * 2.5));
    else if (o.t === 'goccia' && !S.tolti[o.i]) copia(D.goccia, X(o.x), Y(o.s) + (meno ? 0 : Math.sin(giro * 3) * 4));
  }
  for (const p of S.persi) { g.globalAlpha = p.eta > 560 && p.eta % 20 < 10 ? 0.35 : 1; copia(D.rifiuti[p.k], X(p.x), Y(p.s)); g.globalAlpha = 1; }
  for (const o of m.tronchi) { const [x, s] = doveTronco(m, o, S.t); if (s < su && s > giu) copia(D.tronco, X(x), Y(s)); }
  S.pesci.forEach((p, i) => { if (p.stato === 2 || p.s > su || p.s < giu) return; const q = Math.sin(giro * 5 + i * 2); g.save(); g.translate(X(p.x) + (p.stato === 0 ? q * 5 : 0), Y(p.s)); g.rotate(p.stato === 1 ? -verso + q * 0.12 : -Math.PI / 2 + q * 0.25); copia(D.pesce, 0, 0); g.restore(); });
  polpo();
  if (S.braccia >= 4) bussola(su);
  for (const p of gocce) { g.globalAlpha = 1 - p.t; g.fillStyle = C.onda; g.beginPath(); g.arc(X(p.x), Y(p.s), p.r, 0, 7); g.fill(); } g.globalAlpha = 1;
  for (const v of voli) { if (v.t < 0) continue; const a = v.posto !== undefined ? punte(v.posto) : v.a, q = v.t / 18, e = 1 - (1 - q) * (1 - q), da = v.da || v; copia(D.rifiuti[v.k], X(da.x + (a.x - da.x) * e), Y(da.s + (a.s - da.s) * e) - Math.sin(Math.PI * q) * 22); }
  g.textAlign = 'center'; g.font = '800 17px "Inter Tight", system-ui, sans-serif';
  for (const t of scritte) { const y = Y(t.s) - t.t * 34; g.globalAlpha = Math.min(1, 2.4 - 2.4 * t.t); g.lineWidth = 4; g.strokeStyle = C.fondo; const w = g.measureText(t.testo).width / 2 + 4, x = Math.max(w, Math.min(largo - w, X(t.x))); g.strokeText(t.testo, x, y); g.fillStyle = t.colore; g.fillText(t.testo, x, y); } g.globalAlpha = 1;
  // la luce del giorno che se ne va
  const sera = Math.max(0, (S.t / PASSI_MAX - 0.72) / 0.28); if (sera > 0) { g.globalAlpha = sera * 0.38; g.fillStyle = C.fondo; g.fillRect(-20, -20, largo + 40, alto + 40); g.globalAlpha = 1; }
}

function vortice(o) {
  const x = X(o.x), y = Y(o.s), a = (meno ? 0 : giro * 1.9) * -o.verso;
  g.strokeStyle = C.onda; g.lineWidth = 2.2; g.globalAlpha = 0.75; g.beginPath();
  for (let k = 0; k < 3; k++) for (let i = 0; i <= 14; i++) { const q = i / 14, r = 5 + q * (o.r - 7), b = a + k * 2.094 - o.verso * q * 3.4 * -1; const px = x + Math.cos(b) * r, py = y + Math.sin(b) * r; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.stroke(); g.globalAlpha = 1;
}
function laterale(o) {
  const w = meta(m, o.s), c = centro(m, o.s), riva0 = c + o.lato * w;
  g.fillStyle = C.acqua; g.beginPath(); g.moveTo(X(riva0 - o.lato * 4), Y(o.s + 42)); g.lineTo(X(riva0 + o.lato * 220), Y(o.s + 30)); g.lineTo(X(riva0 + o.lato * 220), Y(o.s - 30)); g.lineTo(X(riva0 - o.lato * 4), Y(o.s - 42)); g.fill();
  g.strokeStyle = C.onda; g.lineWidth = 2.6; g.globalAlpha = 0.8; g.beginPath();
  for (let r = -1; r <= 1; r++) for (let k = 0; k < 5; k++) { // frecce che corrono nel verso della spinta
    const q = ((k / 5 + (meno ? 0 : giro * 0.55) + r * 0.13) % 1 + 1) % 1, x = X(riva0 + o.lato * 50 - o.lato * q * (2 * w + 30)), y = Y(o.s + r * 32);
    g.moveTo(x + o.lato * 15, y); g.lineTo(x, y); g.moveTo(x + o.lato * 6, y - 5); g.lineTo(x, y); g.lineTo(x + o.lato * 6, y + 5);
  }
  g.stroke(); g.globalAlpha = 1;
}
function scarico(o) {
  const mac = macchia(o, S.t), x = X(centro(m, o.s) + o.lato * meta(m, o.s)), y = Y(o.s);
  if (mac) {
    g.fillStyle = C.macchia; g.globalAlpha = 0.9; g.beginPath();
    const giuS = []; for (let d = Math.max(-8, mac[0]); d <= mac[1]; d += 9) { const [c, w] = sezioneMacchia(m, o, d); giuS.push([c, w, d]); }
    giuS.forEach(([c, w, d], i) => { const px = X(c), py = Y(o.s - d), r = w * (0.92 + 0.1 * Math.sin(giro * 5 + i * 1.7)); g.moveTo(px + r, py); g.arc(px, py, r, 0, 7); }); g.fill(); g.globalAlpha = 1;
    g.fillStyle = C.schiuma; g.beginPath(); giuS.forEach(([c, w, d], i) => { if (i % 2) return; for (const q of [-0.5, 0.15, 0.6]) { const px = X(c + w * q), py = Y(o.s - d + (q * 9)), r = 2 + ((i + q * 10) % 3); g.moveTo(px + r, py); g.arc(px, py, Math.abs(r), 0, 7); } }); g.fill(); // la schiuma: si riconosce anche senza colori
  }
  g.strokeStyle = C.neutro; g.lineWidth = 17; g.beginPath(); g.moveTo(x + o.lato * 46, y - 8); g.lineTo(x + o.lato * 4, y); g.stroke();
  g.strokeStyle = C.fondo; g.lineWidth = 2; g.beginPath(); g.ellipse(x - o.lato * 1, y, 4, 9, 0, 0, 7); g.fillStyle = C.fondo; g.fill(); g.stroke();
  const manca = riparte(o, S.t);
  if (mac || manca < 55) { if (mac || manca % 18 < 11) { const bx = x + o.lato * 20, by = y - 27; g.fillStyle = C.forse; g.beginPath(); g.moveTo(bx, by - 13); g.lineTo(bx + 14, by + 11); g.lineTo(bx - 14, by + 11); g.closePath(); g.fill(); g.fillStyle = C.fondo; g.fillRect(bx - 1.6, by - 5, 3.2, 8); g.fillRect(bx - 1.6, by + 5, 3.2, 3.2); } }
}
function raccolta(o) {
  const x = X(o.x), y = Y(o.s);
  if (S.braccia) { g.strokeStyle = C.si; g.lineWidth = 2; g.globalAlpha = 0.5 + (meno ? 0 : 0.3 * Math.sin(giro * 4)); g.setLineDash([7, 8]); g.beginPath(); g.arc(x, y, o.r, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  copia(D.cesta, x, y);
}
function scoglio(o) {
  const x = X(o.x), y = Y(o.s), r = o.r;
  g.strokeStyle = C.onda; g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 3, r + 6, Math.PI * 1.1, Math.PI * 1.9); g.moveTo(x - r, y + r * 0.7); g.lineTo(x - r * 0.5, y + r + 14); g.moveTo(x + r, y + r * 0.7); g.lineTo(x + r * 0.5, y + r + 14); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = C.neutro; g.strokeStyle = C.fondo; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + o.i, q = r * (0.94 + 0.12 * Math.sin(o.i * 3 + i * 2.2)), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = C.ink2; g.beginPath(); g.moveTo(x - r * 0.5, y - r * 0.25); g.lineTo(x - r * 0.1, y - r * 0.6); g.lineTo(x + r * 0.4, y - r * 0.45); g.stroke();
}
function pilone(o) {
  const x = X((o.x0 + o.x1) / 2), y = Y((o.sa + o.sb) / 2), c = centro(m, (o.sa + o.sb) / 2), w = meta(m, (o.sa + o.sb) / 2);
  if (o.x0 < c) { g.globalAlpha = 0.32; g.fillStyle = C.ink3; g.fillRect(X(c - w - 70), y - 24, 2 * w + 140, 48); g.globalAlpha = 1; g.strokeStyle = C.ink3; g.lineWidth = 2; g.strokeRect(X(c - w - 70), y - 24, 2 * w + 140, 48); } // l'ombra del ponte
  g.fillStyle = C.neutro; g.strokeStyle = C.fondo; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 15, y - 26); g.lineTo(x + 15, y + 26); g.lineTo(x, y + 40); g.lineTo(x - 15, y + 26); g.lineTo(x - 15, y - 26); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = C.ink2; g.beginPath(); for (const q of [-13, 0, 13]) { g.moveTo(x - 10, y + q); g.lineTo(x + 10, y + q); } g.stroke();
}
function rete(o) {
  const x0 = X(o.x0), x1 = X(o.x1), y = Y(o.s), n = Math.round((x1 - x0) / 13), mosso = S.rete === o.i ? Math.sin(giro * 30) * 2 : 0;
  g.strokeStyle = C.ink2; g.lineWidth = 1.3; g.globalAlpha = 0.85; g.beginPath();
  for (let i = 0; i < n; i++) { const x = x0 + i * 13; g.moveTo(x, y - 6 + mosso); g.lineTo(x + 13, y + 10); g.moveTo(x + 13, y - 6 + mosso); g.lineTo(x, y + 10); } g.stroke(); g.globalAlpha = 1;
  g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0, y - 6); g.lineTo(x1, y - 6); g.stroke();
  for (let i = 0; i <= n; i += 2) { g.fillStyle = (i / 2) % 2 ? C.ink : C.rosso; g.beginPath(); g.arc(x0 + i * 13, y - 6, 4.4, 0, 7); g.fill(); }
}
function briglia(b) {
  const c = centro(m, b.s), w = meta(m, b.s), y = Y(b.s), da = X(c - b.lato * (w + 4)), a = X(b.muro), x0 = Math.min(da, a), x1 = Math.max(da, a), r0 = X(b.muro), r1 = X(b.riva), q0 = Math.min(r0, r1), q1 = Math.max(r0, r1);
  g.fillStyle = C.onda; g.globalAlpha = 0.3; g.fillRect(q0, Y(b.s + SCALA.lungo), q1 - q0, SCALA.lungo + 14); g.globalAlpha = 1; // la scala: acqua chiara e lenta
  g.fillStyle = C.ink2; g.fillRect(x0, y - 14, x1 - x0, 26); g.fillStyle = C.neutro; g.fillRect(x0, y - 2, x1 - x0, 14);
  g.strokeStyle = C.ink; g.lineWidth = 2; g.globalAlpha = 0.8; g.beginPath(); // la cascata
  for (let x = x0 + 5; x < x1 - 3; x += 10) { const q = meno ? 8 : ((giro * 46 + x * 7.3) % 22); g.moveTo(x, y + 8 + q * 0.4); g.lineTo(x, y + 18 + q); } g.stroke(); g.globalAlpha = 1;
  g.fillStyle = C.ink2; g.fillRect(r0 - 4, Y(b.s + SCALA.lungo), 8, SCALA.lungo + 14);
  const k1 = b.riva - b.lato * 26, k2 = b.muro + b.lato * 26;
  g.fillRect(Math.min(X(k1), r1), Y(b.s + 42), 26, 8); g.fillRect(Math.min(X(k2), r0), Y(b.s + 100), 26, 8);
  const cx = (q0 + q1) / 2, su = meno ? 0 : (giro * 26) % 16; // da dove si sale
  g.strokeStyle = C.forse; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 3; i++) { const yy = y + 66 - i * 16 - su; g.moveTo(cx - 10, yy + 8); g.lineTo(cx, yy - 2); g.lineTo(cx + 10, yy + 8); } g.stroke();
}
function sorgente() {
  const x = X(centro(m, LUNGHEZZA)), y = Y(LUNGHEZZA + 14);
  g.fillStyle = C.terre.montagna; g.fillRect(-20, -60, L / z + 40, y + 60); // oltre la sorgente c'è solo la montagna
  g.fillStyle = C.acquaChiara; g.beginPath(); g.ellipse(x, y, 74, 34, 0, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2.5; g.stroke();
  g.strokeStyle = C.ink; g.beginPath(); for (let i = 0; i < 3; i++) { const r = ((meno ? i * 9 : giro * 14 + i * 12) % 36); g.moveTo(x + r * 1.7, y); g.ellipse(x, y, r * 1.7, r * 0.75, 0, 0, 7); } g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1;
  g.fillStyle = C.neutro; for (const [dx, dy, r] of [[-70, -18, 20], [-38, -34, 24], [0, -40, 27], [40, -34, 23], [70, -16, 19]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); g.strokeStyle = C.fondo; g.stroke(); }
}
function bussola(su) { // dov'è la prossima cesta, quando hai le braccia piene e non la vedi
  const o = m.cose.find((q) => q.t === 'punto' && q.s > S.s - 40); if (!o || o.s < su - 60) return;
  const x = Math.max(40, Math.min(L / z - 40, X(o.x)));
  g.globalAlpha = 0.9; g.fillStyle = C.si; g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 12, 28); g.lineTo(x - 12, 28); g.closePath(); g.fill();
  g.font = '700 13px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = C.fondo; g.strokeText('cesta', x, 43); g.fillText('cesta', x, 43); g.globalAlpha = 1;
}

function polpo() {
  const q = inCorso && !pausa && !carta ? resto : 1, x = prima.x + (S.x - prima.x) * q, s = prima.s + (S.s - prima.s) * q, px = X(x), py = Y(s);
  // il fiato: l'anello si chiude, e diventa oro quando è il momento giusto
  if (inCorso) {
    const p = Math.min(1, S.attesa / PIENO), ora = S.attesa >= A_TEMPO[0] - 1 && S.attesa <= A_TEMPO[1];
    g.strokeStyle = ora ? C.forse : C.ink2; g.globalAlpha = ora ? 1 : p < 1 ? 0.65 : 0.28; g.lineWidth = ora ? 4.5 : 2.5;
    g.beginPath(); g.arc(px, py, ora ? 27 : 25, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  }
  g.globalAlpha = S.salvo > 0 && S.impigliato === 0 && S.t % 14 < 6 ? 0.5 : 1;
  const tutte = new Path2D(); // le braccia: un bordo scuro e sopra il rosso
  for (const b of braccia) { const n = b.n; tutte.moveTo(X(n[0].x), Y(n[0].s)); for (let j = 1; j < NODI - 1; j++) tutte.quadraticCurveTo(X(n[j].x), Y(n[j].s), X((n[j].x + n[j + 1].x) / 2), Y((n[j].s + n[j + 1].s) / 2)); tutte.lineTo(X(n[NODI - 1].x), Y(n[NODI - 1].s)); }
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = C.acquaScura; g.lineWidth = 9; g.stroke(tutte); g.strokeStyle = C.rosso; g.lineWidth = 5.6; g.stroke(tutte);
  S.carico.forEach((k, i) => { if (voli.some((v) => v.posto === i && v.t < 18 && v.t >= 0)) return; const p = punte(i); copia(D.rifiuti[k], X(p.x), Y(p.s), 0.7); });
  g.save(); g.translate(px, py); g.rotate(Math.PI / 2 - verso);
  const st = meno ? 0 : pulsa * 0.2; g.scale(1 - st, 1 + st * 1.2);
  g.fillStyle = C.rosso; g.strokeStyle = C.acquaScura; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 8); g.bezierCurveTo(-20, -24, 20, -24, 14, 8); g.bezierCurveTo(10, 14, -10, 14, -14, 8); g.fill(); g.stroke();
  // occhialini da nuoto e occhi che guardano dove si va
  g.strokeStyle = C.fondo; g.lineWidth = 2.2; g.fillStyle = C.ink; for (const e of [-6, 6]) { g.beginPath(); g.arc(e, 1, 5, 0, 7); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(-1, 1); g.lineTo(1, 1); g.moveTo(-11, 0); g.lineTo(-14.5, -2); g.moveTo(11, 0); g.lineTo(14.5, -2); g.stroke();
  g.fillStyle = C.fondo; const male = S.salvo > 60 || S.impigliato > 0; for (const e of [-6, 6]) { g.beginPath(); if (male) { g.fillRect(e - 3, 0, 6, 2); } else { g.arc(e, -0.6, 2.2, 0, 7); g.fill(); } }
  g.restore(); g.globalAlpha = 1;
}

// ---------------------------------------------------------------- il tempo: simulazione a passi fissi, disegno a ogni fotogramma

let richiesta = 0;
function tieni(t) { cancelAnimationFrame(richiesta); richiesta = requestAnimationFrame(fotogramma); ultimo = t; }
function fotogramma(ora) {
  const dt = Math.max(0, Math.min(0.1, (ora - ultimo) / 1000)); ultimo = ora;
  if (!window.controcorrenteProva?.ferma) scorre(dt, ora);
  if (palco.dataset.velo !== '1') richiesta = requestAnimationFrame(fotogramma);
}
function scorre(dt, ora) {
  const ferma = pausa || carta;
  if (!ferma) giro += dt;
  if (inCorso && !ferma) {
    const dolce = Math.min(1, 0.35 + (ora - avvio) / 900); // dopo una pausa si riparte piano
    resto += dt * PASSI * RITMO_TEMPO * dolce;
    let n = 0;
    while (resto >= 1 && n < 8 && inCorso && !carta) { passoDiGioco(); resto -= 1; n += 1; }
    if (n === 8 || !inCorso || carta) resto = 0;
    if (giro * 6 % 1 < dt * 6 || S.eventi.length) barra();
  }
  if (!ferma) {
    const k = dt * 60;
    muoviBraccia(S.x, S.s, dt);
    const largo = L / z, w = meta(m, S.s), c = centro(m, S.s), tx = 2 * w + 50 < largo ? c + (S.x - c) * 0.25 : c + (S.x - c) * 0.45;
    cam.x += (tx - cam.x) * Math.min(1, 0.06 * k); cam.s += (S.s + S.vs * 0.16 - cam.s) * Math.min(1, 0.1 * k);
    const f = [0, 0]; for (const p of correnti) { acqua(m, centro(m, p.s) + p.u * meta(m, p.s), p.s, f); p.s += f[1] * dt * 1.5; }
    for (const p of gocce) { p.t += dt * 2.2; p.x += p.vx * dt; p.s += p.vs * dt; p.vx *= 0.94; p.vs *= 0.94; } gocce = gocce.filter((p) => p.t < 1);
    for (const v of voli) v.t += k; voli = voli.filter((v) => v.t < 18);
    for (const t of scritte) t.t += dt / 1.1; scritte = scritte.filter((t) => t.t < 1);
  }
  disegna();
}

// ---------------------------------------------------------------- comandi

let punta = null, coda = null; const tasti = new Set();
const FRECCE = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0] };
const punto = (e) => { const b = tela.getBoundingClientRect(); return { x: (e.clientX - b.left) / z, y: (e.clientY - b.top) / z }; };
const versoPunta = (p) => direzione(p.x - X(S.x), Y(S.s) - p.y);
function versoTasti() { let x = 0, s = 0; for (const k of [...tasti, ...(coda?.tasti || [])]) if (FRECCE[k]) { x += Math.sign(FRECCE[k][0]); s += Math.sign(FRECCE[k][1]); } return direzione(x, s); }

tela.addEventListener('pointerdown', (e) => {
  if (!inCorso || carta || e.button > 0) return;
  e.preventDefault(); tela.focus({ preventScroll: true });
  if (pausa) { metti(false); return; }
  punta = punto(e); coda = { dir: versoPunta(punta) };
  try { tela.setPointerCapture(e.pointerId); } catch { /* niente */ }
});
tela.addEventListener('pointermove', (e) => { if (punta) punta = punto(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) tela.addEventListener(t, () => { punta = null; });
tela.addEventListener('contextmenu', (e) => { if (inCorso) e.preventDefault(); });

document.addEventListener('keydown', (e) => {
  if (!inCorso || carta || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'p' || k === 'Escape') { metti(!pausa); e.preventDefault(); return; }
  if ((k === ' ' || k === 'Enter') && e.target.closest?.('button, a')) return; // lo spazio su un pulsante resta del pulsante
  if (!(k in FRECCE) && k !== ' ') return;
  e.preventDefault();
  if (pausa) { metti(false); return; }
  if (e.repeat) return;
  tasti.add(k);
  coda = { tasti: new Set([...(coda?.tasti || []), k]), da: coda?.da ?? S.t + 3 }; // un attimo per premere due frecce insieme
});
document.addEventListener('keyup', (e) => tasti.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => { tasti.clear(); punta = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden && !pausa) metti(true); });
$('#pausa').addEventListener('click', () => { metti(!pausa); if (!pausa) tela.focus({ preventScroll: true }); });
$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Controcorrente', testo: testoCondivisione(S), punti: S.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));
let attesaMisura;
addEventListener('resize', () => { clearTimeout(attesaMisura); attesaMisura = setTimeout(() => { misura(); disegna(); }, 120); });

// Solo per le prove automatiche (#prova nell'indirizzo)
if (location.hash === '#prova') {
  window.controcorrenteProva = { stato: () => S, fiume: () => m, seme: () => seme, bracciate: () => bracciate, inCorso: () => inCorso, carta: () => carta,
    ferma: false, mosse: (b, fino) => { let i = 0, quando = b[0]; while (S.t >= quando && i < b.length) { i += 2; quando += b[i]; } while (inCorso && !carta && S.t < fino) { if (S.t + 1 === quando) { coda = { dir: b[i + 1] }; i += 2; quando += b[i]; } pausa = false; scorre(1.0001 / PASSI, avvio + 5000); } barra(); return S.t; },
    dentro: () => ({ cam, prima, verso, resto, pausa, b: braccia[0].n[4] }),
    passi: (n, dir) => { for (let i = 0; i < n && inCorso && !carta; i++) { if (dir !== undefined && dir !== null && S.attesa >= PIENO) coda = { dir: typeof dir === 'function' ? dir(S, m) : dir }; scorre(1 / PASSI, avvio + 5000); } barra(); },
    tempo: (n) => { const t = performance.now(); for (let i = 0; i < n; i++) disegna(); return (performance.now() - t) / n; } };
}

leggiColori(); misura(); arreda(); nasceIlPolpo(); cam.s = 900; cam.x = centro(m, 900); disegna();
