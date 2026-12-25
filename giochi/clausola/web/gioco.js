// Scritto in piccolo: il contratto è tutto sul tavolo, ma si legge solo sotto la lente. Muovi la lente (mouse, dito
// o frecce), cerchia in rosso le clausole che non valgono e firma prima che lo faccia la penna da sola.
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le clausole cerchiate e i tempi.
import { CLAUSOLE, CONTRATTI, LIVELLI, QUANTI, QUADRANTE, ERRORE, TIPI, MEDAGLIE, TITOLI, preparaPartita, nuovoStato, penna, cerchia, firma, esiti, rimaste, finita,
  medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { NORME } from '../src/clausole.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono, striscia } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s);
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'clausola';
const ZOOM = 2.1;

const palco = $('.palco-cl'), zona = $('#cl-zona'), foglio = $('#cl-foglio'), lente = $('#cl-lente'), copia = $('#cl-copia'), polpo = $('.testata-cl .logo-polpo');
let modo = 'libera', seme = '', partita = null, stato = nuovoStato(), mosse = [], sfuggite = [], storia = [], prese = [];
// la raccolta: le clausole scorrette cerchiate in tutte le partite (il numero è il posto della clausola nell'elenco)
const RACCOLTA = { totale: CLAUSOLE.filter((x) => x.esito).length, cosa: 'clausole scorrette trovate', valide: CLAUSOLE.map((x, i) => (x.esito ? i : -1)).filter((i) => i >= 0) };
let gioca = false, pausa = false, passato = 0, durata = 1, ultimoGiro = 0, giro = 0, sotto = 0, avviso = false;
let cx = 0, cy = 0; // il punto del foglio al centro della lente
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
inTesta(GIOCO, $('#in-testa'));

const contratto = () => partita.contratti[stato.contratto];
const tempo = () => Math.min(QUADRANTE * 2, Math.max(1, stato.ultimo, Math.floor((passato / durata) * QUADRANTE)));

function nuovaPartita(m = modo) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  partita = preparaPartita(seme);
  stato = nuovoStato(); mosse = []; sfuggite = []; storia = []; prese = [];
  $('#apertura').hidden = true; $('#fine').hidden = true;
  apriContratto();
}

function apriContratto() {
  const c = contratto(), T = CONTRATTI[c.tipo], L = LIVELLI[c.livello];
  mosse.push([]);
  $('#cl-resoconto').hidden = true; $('#cl-tavolo').hidden = false; $('#cl-pausa').hidden = true;
  $('#cl-nome').textContent = T.titolo;
  $('#cl-come').innerHTML = `Firmi <b>${esc(T.dove)}</b>, come <b>${esc(T.chi)}</b>.${T.nota ? ` ${esc(T.nota)}` : ''}`;
  const righe = c.clausole.map((i, pos) => { const x = CLAUSOLE[i], p = pos === c.postilla;
    return `<div class="cl${p ? ' postilla' : ''}" data-pos="${pos}"><b>${p ? '✱' : `${pos + 1}.`} ${esc(x.titolo)}.</b> ${esc(x.testo)}</div>`; });
  const corpo = `<div class="f-testa"><b>${esc(T.titolo)}</b><span>${esc(T.ditta)} · nome inventato</span></div>
    <div class="f-colonne">${righe.filter((_, p) => p !== c.postilla).join('')}</div>${c.postilla >= 0 ? righe[c.postilla] : ''}
    <div class="f-piede"><span>Luogo e data</span><span>Firma</span></div>`;
  foglio.innerHTML = corpo; copia.innerHTML = corpo;
  passato = 0; durata = L.secondi * 1000 * (meno ? 1.5 : 1); avviso = false; pausa = false; gioca = true; sotto = 0;
  $('#esito').textContent = ''; $('#esito').dataset.tono = '';
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
  misura(); vaiA(0, false); barra(); muoviPenna();
  annuncioGrande(palco, L.nome);
  if (c.livello) suona('serie');
  zona.focus({ preventScroll: true });
  ultimoGiro = performance.now(); cancelAnimationFrame(giro); giro = requestAnimationFrame(scorri);
}

function scorri(ora) {
  if (!gioca) return;
  if (!pausa) passato += Math.min(250, ora - ultimoGiro);
  ultimoGiro = ora;
  muoviPenna();
  if (penna(stato, tempo()) >= QUADRANTE) return chiudi(true);
  giro = requestAnimationFrame(scorri);
}

function muoviPenna() {
  const p = Math.min(1, penna(stato, tempo()) / QUADRANTE);
  $('#cl-penna').style.left = `${p * 100}%`;
  $('#cl-fatta').style.width = `${p * 100}%`;
  const s = Math.ceil((1 - p) * LIVELLI[contratto().livello].secondi * (meno ? 1.5 : 1));
  if ($('#tempo').textContent !== String(s)) $('#tempo').textContent = s;
  $('.strada').dataset.fretta = p > 0.75 ? '1' : '';
  if (p > 0.75 && !avviso) { avviso = true; $('#cl-voce').textContent = `Attento: mancano ${s} secondi alla firma.`; }
}

function barra(mostrato = stato.contratto) {
  $('#punti').textContent = stato.punti;
  $('#numero').textContent = `${Math.min(mostrato + 1, QUANTI)} / ${QUANTI}`;
  $('#serie').textContent = stato.serie >= 2 ? `serie ${stato.serie} · +5` : '';
  if (finita(stato)) return;
  const c = contratto(), r = rimaste(stato, partita);
  $('#cl-conta').textContent = LIVELLI[c.livello].mostra ? `Trappole trovate: ${c.trappole - r} su ${c.trappole}` : `Trappole trovate: ${c.trappole - r} su ?`;
}

// ---------------------------------------------------------------- la lente

let caselle = [], LF = 0, AF = 0, LL = 0, AL = 0;
function misura() {
  LF = foglio.offsetWidth; AF = foglio.offsetHeight;
  copia.style.width = `${LF}px`;
  LL = Math.min(zona.clientWidth - 20, LF > 400 ? 330 : 280); AL = LF > 400 ? 156 : 148;
  lente.style.width = `${LL}px`; lente.style.height = `${AL}px`;
  const o = foglio.getBoundingClientRect();
  caselle = [...foglio.querySelectorAll('.cl')].map((el) => { const r = el.getBoundingClientRect(); return { pos: +el.dataset.pos, x: r.left - o.left, y: r.top - o.top, l: r.width, a: r.height }; });
}

function posa(x, y) {
  cx = Math.max(4, Math.min(LF - 4, x)); cy = Math.max(4, Math.min(AF - 4, y));
  // la lente non esce dal tavolo: ai bordi si ferma lei, e continua a scorrere il testo
  const sx = Math.max(3, Math.min(zona.clientWidth - LL - 3, foglio.offsetLeft + cx - LL / 2));
  const su = Math.max(3, Math.min(zona.clientHeight - AL - 28, foglio.offsetTop + cy - AL / 2));
  lente.style.transform = `translate(${sx}px, ${su}px)`;
  copia.style.transform = `translate(${LL / 2 - cx * ZOOM}px, ${AL / 2 - cy * ZOOM}px) scale(${ZOOM})`;
  // la clausola sotto il centro (o la più vicina) è quella che si cerchia
  let vicina = null, d = Infinity;
  for (const c of caselle) {
    const dx = Math.max(c.x - cx, 0, cx - c.x - c.l), dy = Math.max(c.y - cy, 0, cy - c.y - c.a), k = dx * dx + dy * dy;
    if (k < d) { d = k; vicina = c.pos; }
  }
  if (vicina !== null) { sotto = vicina; copia.querySelectorAll('.cl').forEach((el) => el.classList.toggle('mira', +el.dataset.pos === sotto)); }
}

/** Con la tastiera: la lente va su una clausola, e chi usa un lettore di schermo la sente leggere. */
function vaiA(pos, voce = true) {
  const n = caselle.length, c = caselle.find((x) => x.pos === (pos + n) % n);
  if (!c) return;
  posa(Math.min(c.x + c.l / 2, c.x + LL / ZOOM / 2 - 4), c.y + c.a / 2);
  if (!voce) return;
  const x = CLAUSOLE[contratto().clausole[c.pos]];
  $('#cl-voce').textContent = `${c.pos === contratto().postilla ? 'Postilla con l\'asterisco' : `Clausola ${c.pos + 1}`}${stato.cerchiate.includes(c.pos) ? ', già cerchiata' : ''}. ${x.titolo}. ${x.testo}`;
}

const puntoFoglio = (e) => { const r = foglio.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let tocco = null;
zona.addEventListener('pointermove', (e) => {
  if (!gioca || pausa) return;
  if (e.pointerType === 'mouse') { posa(...puntoFoglio(e)); return; }
  if (!tocco || tocco.id !== e.pointerId) return;
  const dx = e.clientX - tocco.x, dy = e.clientY - tocco.y;
  if (Math.hypot(dx, dy) > 8) tocco.mosso = true;
  if (tocco.mosso) posa(tocco.cx + dx * 1.15, tocco.cy + dy * 1.15); // il dito trascina la lente senza coprirla
});
zona.addEventListener('pointerdown', (e) => {
  if (!gioca || pausa) return;
  if (e.pointerType === 'mouse') { if (e.button === 0) { posa(...puntoFoglio(e)); cerchiaQui(sotto); } return; }
  tocco = { id: e.pointerId, x: e.clientX, y: e.clientY, cx, cy, mosso: false };
  try { zona.setPointerCapture(e.pointerId); } catch { /* il dito si è già alzato */ }
});
zona.addEventListener('pointerup', (e) => {
  if (!tocco || tocco.id !== e.pointerId) return;
  const t = tocco; tocco = null;
  if (t.mosso || !gioca || pausa) return;
  const r = lente.getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) cerchiaQui(sotto); // tocco sulla lente: cerchia
  else posa(...puntoFoglio(e)); // tocco fuori: la lente arriva lì
});
zona.addEventListener('pointercancel', () => { tocco = null; });
addEventListener('resize', () => { if (gioca) { misura(); posa(cx, cy); } });

// ---------------------------------------------------------------- cerchiare e firmare

/** Un cerchio a mano libera, un po' storto, grande come la clausola. */
function ovale(el) {
  const w = el.offsetWidth + 6, h = el.offsetHeight + 5, X = (k) => (k * w).toFixed(1), Y = (k) => (k * h).toFixed(1);
  return `<svg class="ovale" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path pathLength="1" d="M${X(0.1)} ${Y(0.14)} C${X(0.35)} ${Y(-0.08)} ${X(0.97)} ${Y(-0.06)} ${X(0.99)} ${Y(0.46)} C${X(1.01)} ${Y(1)} ${X(0.6)} ${Y(1.04)} ${X(0.34)} ${Y(1)} C${X(-0.02)} ${Y(0.97)} ${X(-0.03)} ${Y(0.36)} ${X(0.16)} ${Y(0.08)} C${X(0.26)} ${Y(-0.04)} ${X(0.4)} ${Y(-0.02)} ${X(0.52)} ${Y(0.03)}"/></svg>`;
}

function cerchiaQui(pos) {
  if (!gioca || pausa) return;
  if (stato.cerchiate.includes(pos)) { $('#esito').textContent = 'Questa l\'hai già cerchiata.'; $('#esito').dataset.tono = ''; return; }
  const t = tempo();
  if (penna(stato, t) >= QUADRANTE) return;
  const prima = stato, c = contratto(), x = CLAUSOLE[c.clausole[pos]];
  let ok; [stato, ok] = cerchia(stato, partita, pos, t);
  mosse[mosse.length - 1].push([pos, t]);
  for (const f of [foglio, copia]) {
    const el = f.querySelector(`.cl[data-pos="${pos}"]`);
    el.classList.add(ok ? 'presa' : 'falsa');
    el.insertAdjacentHTML('beforeend', ok ? `${ovale(el)}<span class="timbro">${TIPI[x.esito].timbro}</span>` : '<span class="timbro regolare">REGOLARE</span>');
  }
  polpo.classList.remove('contento', 'triste'); void polpo.getBoundingClientRect(); polpo.classList.add(ok ? 'contento' : 'triste');
  const E = $('#esito');
  if (ok) {
    const g = stato.punti - prima.punti;
    E.textContent = `+${g} · ${TIPI[x.esito].nome}: ${x.perche}`; E.dataset.tono = 'si';
    const r = lente.getBoundingClientRect();
    if (stato.macchie > prima.macchie) { annuncioGrande(palco, `${stato.serie} di fila: il Polpo macchia il pennino, la penna torna indietro!`); coriandoli(r.left + r.width / 2, r.top, 28); suona('premio'); }
    else if (pos === c.postilla) { annuncioGrande(palco, `✱ Era nella postilla! Vale doppio: +${g}`); coriandoli(r.left + r.width / 2, r.top, 28); suona('premio'); }
    else { if (stato.serie === 3) annuncioGrande(palco, 'Serie da 3: +5 a clausola'); suona(stato.serie >= 3 ? 'serie' : 'si'); }
  } else {
    E.textContent = `Questa è regolare: ${x.perche}`; E.dataset.tono = 'no';
    annuncioGrande(palco, `Regolare! La penna salta avanti di ${Math.round((ERRORE / QUADRANTE) * LIVELLI[c.livello].secondi)} secondi`);
    suona('no');
    if (!meno) { palco.classList.remove('scossa'); void palco.offsetWidth; palco.classList.add('scossa'); }
  }
  barra(); muoviPenna();
  if (penna(stato, tempo()) >= QUADRANTE) chiudi(true);
  else if (LIVELLI[c.livello].mostra && rimaste(stato, partita) === 0) { gioca = false; cancelAnimationFrame(giro); const p = partita; setTimeout(() => { if (p === partita) chiudi(false, t); }, meno ? 1200 : 900); }
}

function chiudi(scaduto, quando = tempo()) {
  gioca = false; cancelAnimationFrame(giro); tocco = null;
  const c = contratto(), T = CONTRATTI[c.tipo];
  let r; [stato, r] = firma(stato, partita, quando);
  mosse[mosse.length - 1].push(['f', quando]);
  for (const x of r.esiti) { if (x.esito === 'sfuggita') sfuggite.push(x.i); else if (x.esito === 'presa') prese.push(x.i); }
  storia.push(r.pulito ? true : r.sfuggite ? false : 'quasi'); // un quadratino per contratto, da condividere
  barra(c.livello);
  $('#cl-tavolo').hidden = true; $('#cl-resoconto').hidden = false;
  $('#r-titolo').textContent = r.pulito ? 'Contratto pulito!' : scaduto ? 'Firmato. Ha deciso la penna.' : r.sfuggite ? 'Firmato, ma qualcosa ti è sfuggito' : 'Firmato, con qualche cerchio di troppo';
  $('#r-titolo').dataset.tono = r.pulito ? 'si' : r.sfuggite ? 'no' : 'forse';
  $('#r-conto').textContent = `${T.titolo}: ${r.prese} ${r.prese === 1 ? 'trappola presa' : 'trappole prese'} su ${c.trappole}${r.falsi ? `, ${r.falsi} ${r.falsi === 1 ? 'clausola regolare cerchiata' : 'clausole regolari cerchiate'}` : ''}.${r.bonus ? ` Bonus +${r.bonus}.` : ''}`;
  const peso = { sfuggita: 0, falso: 1, presa: 2 };
  $('#r-lista').innerHTML = r.esiti.filter((x) => x.esito !== 'regolare').sort((a, b) => peso[a.esito] - peso[b.esito]).map((x) => scheda(x.i, x.esito)).join('');
  const reg = r.esiti.filter((x) => x.esito === 'regolare');
  $('#r-regolari').hidden = !reg.length;
  $('#r-regolari summary').textContent = `Le altre ${reg.length} clausole erano regolari`;
  $('#r-regolari ul').innerHTML = reg.map((x) => { const y = CLAUSOLE[x.i]; return `<li><b>${esc(y.titolo)}.</b> ${esc(y.testo)} <small>${esc(y.perche)} ${fonti(y)}</small></li>`; }).join('');
  $('#esito').textContent = '';
  $('#cl-avanti').textContent = finita(stato) ? 'Vedi il risultato' : 'Prossimo contratto';
  if (r.pulito) { const b = palco.getBoundingClientRect(); annuncioGrande(palco, `Contratto pulito! +${r.bonus}`); coriandoli(b.left + b.width / 2, Math.max(80, b.top + 90), 34); suona('premio'); } else suona(r.sfuggite ? 'no' : 'si');
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
  $('#cl-avanti').focus({ preventScroll: true });
}

const fonti = (x) => x.norme.map((n) => `<a href="${esc(NORME[n].url)}" target="_blank" rel="noopener">${esc(NORME[n].nome)}</a>`).join(', ');
const SEGNI = { presa: ['✓', 'Presa'], sfuggita: ['✗', 'Sfuggita'], falso: ['!', 'Era regolare'] };
function scheda(i, esito) {
  const x = CLAUSOLE[i], [segno, parola] = SEGNI[esito];
  return `<li data-esito="${esito}"><span class="segno" aria-hidden="true">${segno}</span><div><p class="r-et"><b>${parola}</b>${x.esito ? ` · <span>${esc(TIPI[x.esito].nome)}</span>` : ''}</p>
    <p class="r-testo">«${esc(x.testo)}»</p><p>${esc(x.perche)}</p>${x.fare ? `<p><b>Cosa fare:</b> ${esc(x.fare)}</p>` : ''}<p class="fonte">Fonte: ${fonti(x)}</p></div></li>`;
}

function avanti() { if ($('#cl-resoconto').hidden) return; if (finita(stato)) fine(); else apriContratto(); }

function fine() {
  $('#cl-resoconto').hidden = true;
  $('#numero').textContent = `${QUANTI} / ${QUANTI}`;
  $('#fine-punti').textContent = stato.punti;
  $('#fine-dettaglio').textContent = `${stato.prese} trappole prese su ${stato.prese + stato.sfuggite} · ${stato.puliti} ${stato.puliti === 1 ? 'contratto pulito' : 'contratti puliti'} su ${QUANTI} · ${stato.falsi} ${stato.falsi === 1 ? 'falso allarme' : 'falsi allarmi'} · serie migliore ${stato.migliore}`;
  chiudiPartita({ gioco: GIOCO, punti: stato.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE,
    guadagnate: medaglieGuadagnate(stato), soglie: TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: prese } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { mosse } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  $('#fine-errori').innerHTML = sfuggite.length
    ? sfuggite.map((i) => { const x = CLAUSOLE[i]; return `<li><b>${esc(x.titolo)}</b>: «${esc(x.testo)}» <b>${esc(TIPI[x.esito].nome)}.</b> ${esc(x.perche)} <small>${fonti(x)}</small></li>`; }).join('')
    : '<li>Niente: non ti è sfuggita nemmeno una riga.</li>';
  $('#fine').hidden = false;
  $('#rigioca').focus();
}

// ---------------------------------------------------------------- pausa e comandi

function metti(inPausa) {
  if (!gioca || pausa === inPausa) return;
  pausa = inPausa; $('#cl-pausa').hidden = !inPausa; $('#cl-scrivania').style.visibility = inPausa ? 'hidden' : '';
  if (inPausa) $('#cl-riprendi').focus({ preventScroll: true }); else { ultimoGiro = performance.now(); zona.focus({ preventScroll: true }); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) metti(true); });
$('#cl-riprendi').addEventListener('click', () => metti(false));
$('#cl-cerchia').addEventListener('click', () => cerchiaQui(sotto));
$('#cl-firma').addEventListener('click', () => { if (gioca && !pausa) chiudi(false); });
$('#cl-avanti').addEventListener('click', avanti);
document.addEventListener('keydown', (e) => {
  if (!gioca || e.altKey || e.ctrlKey || e.metaKey) return;
  const suBottone = ['BUTTON', 'A', 'SUMMARY'].includes(document.activeElement?.tagName);
  if (e.key.toLowerCase() === 'p') { metti(!pausa); e.preventDefault(); return; }
  if (pausa) return;
  if (e.key === 'ArrowDown') vaiA(sotto + 1);
  else if (e.key === 'ArrowUp') vaiA(sotto - 1);
  else if (e.key === 'ArrowRight') posa(cx + 22, cy);
  else if (e.key === 'ArrowLeft') posa(cx - 22, cy);
  else if ((e.key === 'Enter' || e.key === ' ') && !suBottone) { if (!e.repeat) cerchiaQui(sotto); }
  else if (e.key.toLowerCase() === 'f') { if (!e.repeat) chiudi(false); }
  else return;
  e.preventDefault();
});
$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Scritto in piccolo', testo: `${testoCondivisione(stato)}\n${striscia(storia)}\n`, punti: stato.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));

if (location.hash === '#prova') {
  window.clProva = { seme: () => seme, stato: () => ({ ...stato }), mosse: () => structuredClone(mosse), esiti: () => esiti(stato, partita).map((x) => ({ pos: x.pos, trappola: !!CLAUSOLE[x.i].esito })),
    contratto, cerchia: cerchiaQui, firma: () => chiudi(false), avanti, passa: (ms) => { passato += ms; }, vaiA };
}
