// Entro quando?: appendi le buste al filo del tempo prima che cadano.
//   - dito o mouse: la molletta segue il puntatore lungo il filo, e la busta si appende dove lasci;
//   - con due buste, tocca quella da cui vuoi partire;
//   - tastiera: frecce per spostare la molletta (con Maiusc salta alla tacca dopo), su e giù o 1 e 2 per scegliere la busta,
//     spazio per appendere, P per la pausa.
// La simulazione sta in ../src/regole.js e va a passi fissi: qui si disegna e si raccolgono le mosse.
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le mosse.
import { TERMINI, PASSI, FILO, ONDATE, LIVELLI, MOLLETTE, MEDAGLIE, TITOLI, posto, giorniDa, leggiGiorni, inMesi, vento, preparaPartita, nuovoStato, avanza,
  appendi, appendibile, salta, saltabile, resta, termine, moltiplicatore, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono, striscia } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s);
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'scadenze';
const TACCHE = [[1, '1 giorno', '1 g'], [3, '3 giorni', '3 g'], [7, '7 giorni', '7 g'], [14, '14 giorni', '14 g'], [30, '30 giorni', '30 g'], [60, '60 giorni', '60 g'],
  [91, '3 mesi', '3 m'], [183, '6 mesi', '6 m'], [365, '1 anno', '1 anno'], [731, '2 anni', '2 anni'], [1826, '5 anni', '5 anni'], [3652, '10 anni', '10 anni']];

const palco = $('.palco-scad'), campo = $('#campo'), corda = $('#corda'), segni = $('#segni'), steso = $('#steso'), molletta = $('#molletta');
const buste = [$('#busta-0'), $('#busta-1')], bracci = [$('#braccio-0'), $('#braccio-1')], legami = [$('#legame-0'), $('#legame-1')], polpo = $('#polpo-filo');
let W = 0, H = 0, margine = 24, quota = 76;
let modo = 'libera', seme = '', ondate = [], s = nuovoStato(), mosse = [], sbagli = [], storia = [], appese = [];
// la raccolta: le scadenze appese al posto giusto in tutte le partite
const RACCOLTA = { totale: TERMINI.length, cosa: 'scadenze messe al posto giusto', valide: TERMINI.map((t) => t.id) };
let corsa = false, pausa = false, ultimo = 0, resto = 0, attiva = 0, x = 0, verso = 0, tenuto = 0, presa = null, quandoEsito = 0, umore = null, detto = 0;
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
inTesta(GIOCO, $('#in-testa'));

// ---------------------------------------------------------------- misure e filo

const lungo = () => W - margine * 2;
const ventoOra = () => vento(s.ondata, s.passo + resto, s.calma);
const xDi = (u) => margine + (u / FILO) * lungo();                       // dentro il gruppo del filo, senza vento
const uDi = (px) => Math.max(0, Math.min(FILO, Math.round(((px - margine) / lungo()) * FILO - ventoOra())));
const yFilo = (u) => quota + Math.sin((u / FILO) * Math.PI) * 9;         // il filo fa un po' di pancia

function misura() {
  W = campo.clientWidth;
  H = Math.round(Math.min(Math.max(innerHeight - 170, 400), 560));
  campo.style.height = `${H}px`;
  margine = W < 560 ? 26 : Math.round(W * 0.07);
  quota = 84;
  $('#tela-filo').setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!x || x > W) x = W / 2;
  let d = '';
  for (let u = -240; u <= FILO + 240; u += 20) d += `${d ? 'L' : 'M'}${xDi(u).toFixed(1)} ${yFilo(Math.max(0, Math.min(FILO, u))).toFixed(1)}`;
  const stretto = W < 700;
  corda.innerHTML = `<path class="f-filo" d="${d}"/>${TACCHE.map(([g, largo, corto], i) => {
    const u = posto(g), cx = xDi(u), cy = yFilo(u), su = i % 2 ? 32 : 17; // due file alternate, così non si accavallano
    return `<path class="f-tacca" d="M${cx} ${cy - su + 5}V${cy + 5}"/><text class="f-testo" x="${Math.min(cx, W - 26)}" y="${cy - su}" text-anchor="middle">${stretto ? corto : largo}</text>`;
  }).join('')}`;
  for (const b of buste) b.dataset.stretta = W < 560 ? '1' : '';
}

/** La busta piccola che resta appesa al filo. */
function stendi(u, t, esito, oro) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const cx = xDi(u), cy = yFilo(u), giro = esito === 'storta' ? 24 : ((u * 7) % 11) - 5;
  g.setAttribute('transform', `translate(${cx} ${cy}) rotate(${giro})`);
  g.innerHTML = `<rect class="f-mini${oro ? ' oro' : ''}" x="-15" y="3" width="30" height="23" rx="3"/><path class="f-mini-piega" d="M-15 5L0 15L15 5"/><text x="0" y="23" text-anchor="middle" font-size="13">${esc(t.e)}</text>
    <path class="f-pinza" d="M-3 -8V7M3 -8V7"/>`;
  steso.appendChild(g);
  while (steso.children.length > 12) steso.firstChild.remove();
}

/** Il segno del punto giusto, con il termine scritto; e, se serve, dove avevi messo la molletta. */
function segna(t, u) {
  const giusto = posto(t.g), cx = xDi(giusto), cy = yFilo(giusto), l = t.quanto.length * 7.6 + 18;
  const tx = Math.max(l / 2 + 4, Math.min(W - l / 2 - 4, cx));
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = `${u === null ? '' : `<path class="f-sbaglio" d="M${xDi(u) - 6} ${yFilo(u) - 6}l12 12m0 -12l-12 12"/>`}
    <circle class="f-giusto" cx="${cx}" cy="${cy}" r="9"/><path class="f-giusto" d="M${cx} ${cy + 9}V${cy + 16}"/>
    <rect class="f-cartello" x="${tx - l / 2}" y="${cy + 16}" width="${l}" height="24" rx="12"/><text class="f-cartello-testo" x="${tx}" y="${cy + 33}" text-anchor="middle">${esc(t.quanto)}</text>`;
  segni.appendChild(g);
}

// ---------------------------------------------------------------- partita

function nuovaPartita(m = modo) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  ondate = preparaPartita(seme);
  s = nuovoStato({ calma: meno });
  mosse = []; sbagli = []; storia = []; appese = []; resto = 0; attiva = 0; x = 0; presa = null; verso = 0; umore = null; quandoEsito = 0;
  steso.innerHTML = ''; segni.innerHTML = '';
  for (const b of buste) b.hidden = true;
  $('#apertura').hidden = true; $('#fine').hidden = true; $('#gioco-filo').hidden = false; $('#velo-pausa').hidden = true;
  misura(); aggiornaBarra();
  scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + scrollY - 6, behavior: 'auto' });
  campo.focus({ preventScroll: true });
  corsa = true; pausa = false; ultimo = performance.now();
  grande(ONDATE[0].nome);
  annuncia(`${LIVELLI[0]}. ${maiuscola(ONDATE[0].testo)}.`);
  requestAnimationFrame(giro);
}

/** Un annuncio per volta: il nuovo prende il posto di quello che c'è. */
function grande(testo) { palco.querySelectorAll('.annuncio-grande').forEach((a) => a.remove()); annuncioGrande(palco, testo); }
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function annuncia(testo, tono = '') { const e = $('#esito'); e.textContent = testo; e.dataset.tono = tono; }

function aggiornaBarra() {
  $('#punti').textContent = s.punti;
  $('#numero').textContent = `${s.ondata + 1} / ${ONDATE.length}`;
  $('#vite').textContent = '◆'.repeat(Math.max(0, s.mollette)) + '◇'.repeat(Math.max(0, MOLLETTE - s.mollette));
  $('#vite').setAttribute('aria-label', `${Math.max(0, s.mollette)} mollette su ${MOLLETTE}`);
  const m = moltiplicatore(s.serie);
  $('#serie').textContent = s.serie >= 2 ? `serie ${s.serie}${m > 1 ? ` · ×${m}` : ''}` : '';
}

function mostraBusta(lato) {
  const b = s.buste[lato], el = buste[lato];
  if (!b) { el.hidden = true; return; }
  const t = termine(b.id), u = /ann/.test(t.quanto) ? 'anni' : /mes/.test(t.quanto) ? 'mesi' : 'giorni';
  el.className = `busta${b.oro ? ' oro' : ''}${b.ritorno ? ' ritorno' : ''}`;
  el.innerHTML = `<span class="b-testa"><span class="b-icona">${esc(t.e)}</span>${b.oro ? '<span class="b-segno">✦ d\'oro ×3</span>' : b.ritorno ? '<span class="b-segno">↩ di ritorno ×2</span>' : ''}</span>
    <b class="b-titolo">${esc(t.busta)}</b><span class="b-da">${esc(t.da)}</span>${ONDATE[s.ondata].aiuto ? `<span class="b-aiuto">si conta in ${u}</span>` : ''}<span class="b-tempo" aria-hidden="true"><i></i></span>`;
  el.hidden = false;
}

function arrivo() {
  segni.innerHTML = '';
  [0, 1].forEach(mostraBusta);
  const in2 = s.buste[0] && s.buste[1];
  attiva = in2 ? (s.buste[0].durata <= s.buste[1].durata ? 0 : 1) : s.buste[0] ? 0 : 1;
  const dire = (lato) => { const t = termine(s.buste[lato].id); return `${t.busta}, ${t.da}${s.buste[lato].oro ? ' (busta d\'oro)' : ''}`; };
  annuncia(in2 ? `Due buste. ${dire(0)}. ${dire(1)}.` : `${dire(attiva)}.`);
  $('#aiuto-filo').hidden = s.viste > 2;
}

const VERDETTI = { timbro: 'Timbro!', buona: 'Quasi al centro', storta: 'Storta', errore: 'No', caduta: 'Caduta' };

function esito(e) {
  const t = termine(e.busta.id), el = buste[e.lato], bene = e.esito === 'timbro' || e.esito === 'buona';
  quandoEsito = s.passo;
  if (bene) appese.push(e.busta.id);
  storia.push(bene ? true : e.esito === 'storta' ? 'quasi' : e.esito === 'caduta' ? null : false); // un quadratino per busta
  umore = { bene: e.esito !== 'errore' && e.esito !== 'caduta', passo: s.passo };
  if (e.esito === 'timbro' || e.esito === 'buona' || e.esito === 'storta') stendi(e.u, t, e.esito, e.busta.oro);
  if (e.esito !== 'timbro') segna(t, e.esito === 'errore' ? e.u : null);
  if (!bene) sbagli.push({ t, esito: e.esito, messo: e.esito === 'caduta' ? null : leggiGiorni(giorniDa(e.u)) });
  el.className = `busta esito-${bene ? 'si' : e.esito === 'storta' ? 'forse' : 'no'}`;
  el.innerHTML = `<span class="b-verdetto">${VERDETTI[e.esito]}${e.punti ? ` +${e.punti}` : ''}</span><b class="b-quanto">${esc(t.quanto)}</b><span class="b-da">${esc(t.da)}</span><span class="b-perche">${esc(t.perche)}</span>`;
  annuncia(`${VERDETTI[e.esito]}${e.punti ? ` +${e.punti}.` : '.'} ${t.busta}: ${t.quanto}, ${t.da}. ${t.norma}.`, bene ? 'si' : e.esito === 'storta' ? 'forse' : 'no');
  aggiornaBarra();
  if (s.buste[1 - e.lato]) attiva = 1 - e.lato;
  // la sorpresa
  const r = campo.getBoundingClientRect(), px = r.left + (e.u === undefined ? W / 2 : xDi(e.u)), py = r.top + quota;
  if (!umore.bene) { suona('no'); if (!meno) { campo.classList.remove('scossa'); void campo.offsetWidth; campo.classList.add('scossa'); } }
  else if (bene && e.busta.oro) { grande(e.resa ? 'Busta d\'oro: una molletta in più!' : 'Busta d\'oro: punti ×3!'); coriandoli(px, py, 30); suona('premio'); }
  else if (bene && e.resa) { grande(`${s.serie} di fila: torna una molletta!`); coriandoli(px, py, 22); suona('premio'); }
  else if (bene && (s.serie === 5 || s.serie === 10)) { grande(`Serie da ${s.serie}: punti ×${moltiplicatore(s.serie)}`); coriandoli(px, py, 20); suona('serie'); }
  else if (e.esito === 'timbro') { coriandoli(px, py, 8); suona('serie'); } else suona(bene ? 'si' : 'no');
}

function evento() {
  const e = s.evento;
  if (!e) return;
  if (e.tipo === 'arrivo') arrivo();
  else if (e.tipo === 'esito') esito(e);
  else if (e.tipo === 'ondata') {
    for (const b of buste) b.hidden = true;
    steso.innerHTML = ''; segni.innerHTML = '';
    const o = ONDATE[s.ondata], torna = s.ritorni.length;
    grande(e.pulito ? `Bucato perfetto! +30. ${o.nome}` : o.nome);
    annuncia(`${LIVELLI[s.ondata]}. ${maiuscola(o.testo)}.${torna ? ` ${torna === 1 ? 'Una busta sbagliata torna' : 'Due buste sbagliate tornano'} in fondo: vale doppio.` : ''}`);
    suona(e.pulito ? 'premio' : 'serie');
    aggiornaBarra();
  }
  if (s.finita) { corsa = false; setTimeout(fine, e.tipo === 'esito' ? 1900 : 300); }
}

function passoAvanti() { s = avanza(s, ondate); evento(); }

function giro(ora) {
  if (!corsa) { disegna(); return; }
  const dt = Math.min(0.1, (ora - ultimo) / 1000);
  ultimo = ora;
  if (!pausa) {
    if (verso) { tenuto += dt; x += verso * (0.16 + Math.min(0.7, tenuto * 0.9)) * W * dt; limita(); dilloPiano(); }
    resto += dt * PASSI;
    while (resto >= 1 && corsa) { resto -= 1; passoAvanti(); }
  }
  disegna();
  requestAnimationFrame(giro);
}

const limita = () => { x = Math.max(margine - 12, Math.min(W - margine + 12, x)); };
/** Con la tastiera, quando ti fermi, si sente dove sta la molletta. */
function dilloPiano() { clearTimeout(detto); detto = setTimeout(() => { if (corsa && !pausa) $('#dove').textContent = leggiGiorni(giorniDa(uDi(x))); }, 260); }

// ---------------------------------------------------------------- disegno

function disegna() {
  const dx = (ventoOra() / FILO) * lungo(), tr = `translate(${dx.toFixed(1)} 0)`;
  $('#mosso').setAttribute('transform', tr);
  const largo = W < 560 ? Math.min(290, W - 28) : 310, meta = W < 700 ? (W - 22) / 2 : Math.min(330, (W - 60) / 2);
  const due = !buste[0].hidden && !buste[1].hidden;
  const pp = { x: W / 2, y: H - 46 };
  [0, 1].forEach((lato) => {
    const el = buste[lato], b = s.buste[lato];
    if (el.hidden) { bracci[lato].setAttribute('d', ''); legami[lato].setAttribute('d', ''); return; }
    const w = due ? meta : largo, cx = due ? W / 2 + (lato ? 1 : -1) * (meta / 2 + (W < 700 ? 4 : 10)) : W / 2;
    const alto = el.offsetHeight, su = quota + 44, giu = Math.max(su, H - alto - 12);
    const q = b ? resta(b, s.passo + resto) : null;
    if (b) el.dataset.y = String(su + (giu - su) * (1 - q));
    const y = Math.min(b ? giu : Math.max(su, giu - 20), Number(el.dataset.y || su));
    const trema = b && q < 0.22 && !meno ? Math.sin((s.passo + resto) * 1.6) * 2 : 0;
    el.style.width = `${w}px`;
    el.style.transform = `translate(${(cx - w / 2 + trema).toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.dataset.attiva = b && lato === attiva ? '1' : '';
    if (!b) { bracci[lato].setAttribute('d', ''); legami[lato].setAttribute('d', ''); return; }
    el.querySelector('.b-tempo i').style.width = `${(q * 100).toFixed(1)}%`;
    el.dataset.fretta = q < 0.22 ? '1' : '';
    const by = y + alto - 6, onda = meno ? 0 : Math.sin((s.passo + resto) / 9 + lato * 2) * 9, lx = lato || !due ? 1 : -1;
    bracci[lato].setAttribute('d', `M${pp.x + lx * 14} ${pp.y + 8}C${pp.x + lx * 70 + onda} ${pp.y + 26} ${cx + lx * 34 - onda} ${Math.max(by + 34, pp.y - 30)} ${cx} ${by}`);
    bracci[lato].dataset.attiva = lato === attiva ? '1' : '';
    const py = yFilo(Math.max(0, Math.min(FILO, uDi(x))));
    legami[lato].setAttribute('d', lato === attiva ? `M${x.toFixed(1)} ${py + 8}L${cx} ${y + 4}` : '');
  });
  // la molletta, con il punto del filo che stai indicando
  const viva = !!(s.buste[0] || s.buste[1]);
  molletta.style.display = viva ? '' : 'none';
  if (viva) {
    const g = giorniDa(uDi(x)), py = yFilo(uDi(x)), testo = leggiGiorni(g), mesi = W < 420 ? '' : inMesi(g);
    const l = (testo.length + (mesi ? mesi.length + 3 : 0)) * 8 + 20;
    const bx = Math.max(l / 2 + 4 - x, Math.min(W - l / 2 - 4 - x, 0)), by = -py + 4;
    molletta.setAttribute('transform', `translate(${x.toFixed(1)} ${py.toFixed(1)})`);
    $('#fumetto').setAttribute('transform', `translate(${bx} ${by})`);
    $('#fumetto rect').setAttribute('x', -l / 2); $('#fumetto rect').setAttribute('width', l);
    const scritta = mesi ? `${testo} · ${mesi}` : testo;
    if ($('#fumetto text').textContent !== scritta) $('#fumetto text').textContent = scritta;
  }
  const triste = umore && !umore.bene && s.passo - umore.passo < 24, salto = umore?.bene && s.passo - umore.passo < 14 && !meno ? -Math.sin(((s.passo + resto - umore.passo) / 14) * Math.PI) * 14 : 0;
  polpo.setAttribute('transform', `translate(${pp.x} ${pp.y + salto}) scale(.5) rotate(${triste && !meno ? Math.sin((s.passo + resto) * 0.9) * 7 : 0})`);
  polpo.dataset.triste = triste ? '1' : '';
  const gx = viva ? Math.max(-7, Math.min(7, (x - pp.x) / 40)) : 0;
  $('#occhi').setAttribute('transform', `translate(${gx.toFixed(1)} ${viva ? -5 : 0})`);
}

// ---------------------------------------------------------------- fine

function fine() {
  $('#fine-punti').textContent = s.punti;
  const bene = s.timbri + s.buone;
  $('#t-fine').textContent = s.mollette > 0 ? 'Tutto steso!' : 'Mollette finite';
  $('#fine-dettaglio').textContent = `${bene} appese bene su ${s.viste} · ${s.timbri} ${s.timbri === 1 ? 'centro esatto' : 'centri esatti'} · serie migliore ${s.migliore}${s.rimediate ? ` · ${s.rimediate} rimediate` : ''}`;
  chiudiPartita({ gioco: GIOCO, punti: s.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE,
    guadagnate: medaglieGuadagnate(s), soglie: TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: appese } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { calma: s.calma ? 1 : 0, mosse } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  const unici = [...new Map(sbagli.map((b) => [b.t.id, b])).values()];
  $('#fine-errori').innerHTML = unici.length ? unici.map(({ t, messo }) => `<li>${esc(t.e)} <b>${esc(t.busta)}</b>, ${esc(t.da)}: <b>${esc(t.quanto)}</b>${messo ? ` (tu: ${esc(messo)})` : ' (caduta)'}. ${esc(t.perche)} <a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.norma)}</a>${t.strumento ? ` · <a href="../../${esc(t.strumento)}/">lo strumento</a>` : ''}</li>`).join('')
    : '<li>Nessuna busta fuori posto: il calendario potresti prestarcelo.</li>';
  $('#gioco-filo').hidden = true; $('#fine').hidden = false;
  $('#rigioca').focus();
}

// ---------------------------------------------------------------- comandi

function premi() {
  if (!corsa || pausa) return;
  if (appendibile(s, attiva)) {
    const u = uDi(x);
    mosse.push([s.passo, attiva, u]);
    s = appendi(s, attiva, u);
    evento();
  } else if (saltabile(s) && s.gruppo >= 0 && s.passo - quandoEsito > 14) {
    mosse.push([s.passo, 2]);
    s = salta(s);
  }
}
function scegli(lato) { if (s.buste[lato] && lato !== attiva) { attiva = lato; annuncia(`${termine(s.buste[lato].id).busta}, ${termine(s.buste[lato].id).da}.`); } }
function metti(p) { if (!corsa) return; pausa = p; verso = 0; presa = null; $('#velo-pausa').hidden = !p; if (p) $('#riprendi').focus(); else { ultimo = performance.now(); campo.focus({ preventScroll: true }); } }

const dove = (e) => { const b = campo.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
campo.addEventListener('pointerdown', (e) => {
  if (!corsa || pausa || e.target.closest('button') || e.button > 0) return;
  const p = dove(e), el = e.target.closest('.busta'), lato = el ? buste.indexOf(el) : -1;
  if (lato >= 0) scegli(lato);
  presa = { id: e.pointerId, x: p.x, y: p.y, suBusta: lato >= 0 && !!s.buste[lato], mossa: false };
  if (!presa.suBusta) { x = p.x; limita(); }
  try { campo.setPointerCapture(e.pointerId); } catch { /* puntatore già rilasciato */ }
  campo.focus({ preventScroll: true });
  e.preventDefault();
});
campo.addEventListener('pointermove', (e) => {
  if (!corsa || pausa || (presa && presa.id !== e.pointerId)) return;
  const p = dove(e);
  if (presa && Math.hypot(p.x - presa.x, p.y - presa.y) > 10) presa.mossa = true;
  if (presa?.suBusta && !presa.mossa) return;
  x = p.x; limita();
});
campo.addEventListener('pointerup', (e) => {
  if (!presa || presa.id !== e.pointerId) return;
  const p = dove(e), q = presa;
  presa = null;
  if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) return; // trascinata fuori: ci hai ripensato
  if (q.suBusta && !q.mossa) return;                                 // un tocco sulla busta la sceglie soltanto
  premi();
});
campo.addEventListener('pointercancel', () => { presa = null; });

document.addEventListener('keydown', (e) => {
  if (!corsa || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { metti(!pausa); e.preventDefault(); return; }
  if (pausa || e.target.closest?.('button, a, summary')) return;
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (d && e.shiftKey) {
    const u = uDi(x), tacche = TACCHE.map(([g]) => posto(g));
    const meta = d > 0 ? tacche.find((t) => t > u + 4) : tacche.findLast((t) => t < u - 4);
    if (meta !== undefined) x = xDi(meta + ventoOra());
    limita(); dilloPiano(); e.preventDefault();
  } else if (d) { if (!e.repeat) { verso = d; tenuto = 0; x += d * 2; limita(); dilloPiano(); } e.preventDefault(); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { scegli(1 - attiva); e.preventDefault(); }
  else if (e.key === '1' || e.key === '2') { scegli(+e.key - 1); e.preventDefault(); }
  else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) premi(); e.preventDefault(); }
});
document.addEventListener('keyup', (e) => { if ((e.key === 'ArrowRight' && verso > 0) || (e.key === 'ArrowLeft' && verso < 0)) verso = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden && corsa && !pausa) metti(true); });
addEventListener('blur', () => { verso = 0; });
$('#pausa').addEventListener('click', () => metti(!pausa));
$('#riprendi').addEventListener('click', () => metti(false));
$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Entro quando?', testo: `${testoCondivisione(s)}\n${striscia(storia, 40)}\n`, punti: s.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));
let attesaMisura;
addEventListener('resize', () => { clearTimeout(attesaMisura); attesaMisura = setTimeout(() => { if (!$('#gioco-filo').hidden) { const u = uDi(x); steso.innerHTML = ''; segni.innerHTML = ''; misura(); x = xDi(u); disegna(); } }, 120); });

// Solo per le prove automatiche (#prova nell'indirizzo)
if (location.hash === '#prova') {
  window.scadProva = { stato: () => s, seme: () => seme, mosse: () => ({ calma: s.calma ? 1 : 0, mosse }), attiva: () => attiva, x: () => x, u: () => uDi(x), n: TERMINI.length,
    avanti: (n) => { for (let i = 0; i < n && corsa; i++) passoAvanti(); disegna(); },
    metaX: (lato) => { const b = s.buste[lato]; return b ? xDi(posto(termine(b.id).g) + ventoOra()) : null; } };
}
