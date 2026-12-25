// Il grafico bugiardo: tocca il punto dove il disegno mente, poi raddrizza il grafico trascinando la maniglia
// e guarda la storia cambiare. Dita, mouse e tastiera (Tab e Invio sulle parti del grafico, O per «È onesto»,
// frecce o Invio sulla maniglia). Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo i tocchi e il tempo.
import { TRUCCHI, GRAFICI, VITE, TENTATIVI, SECONDI, LAMPO, LIVELLI, MEDAGLIE, TITOLI, preparaPartita, tocca, zone, nuovoStato, segna, finita, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { disegna, descrivi } from '../src/disegno.js';
import { elencoSerie } from '../src/mazzo.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono, striscia } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GIOCO = 'grafico-bugiardo';

const palco = $('.palco-gb'), foglio = $('#gb-foglio'), tela = $('#gb-tela'), strato = $('#gb-strato'), maniglia = $('#gb-maniglia'), polpo = $('.domanda-gb .logo-polpo');
const FUORI = { titolo: $('#gb-titolo'), unita: $('#gb-sotto'), fonte: $('#gb-piede') }; // le parti del grafico scritte in HTML
// fase: 'ferma' | 'caccia' (cerca il trucco) | 'raddrizza' (trascina) | 'spiega'
let modo = 'libera', seme = '', partita = null, stato = nuovoStato(), k = 0, g = null, fase = 'ferma', t = 0, resa = null;
let tocchi = [], mosse = [], errori = [], storia = [], speso = 0, inizio = 0, durata = 0, giro = 0, anima = 0, scatto = 0, presaDa = null;
// la raccolta: i trucchi smascherati in tutte le partite
const RACCOLTA = { totale: Object.keys(TRUCCHI).length, cosa: 'trucchi smascherati', valide: Object.keys(TRUCCHI) };
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
inTesta(GIOCO, $('#in-testa'));

function nuovaPartita(m = modo) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  partita = preparaPartita(seme);
  stato = nuovoStato(); k = 0; mosse = []; storia = []; errori = [];
  $('#apertura').hidden = true; $('#fine').hidden = true; $('.tavolo-gb').hidden = false;
  mostra();
}

function aggiornaBarra() {
  $('#punti').textContent = stato.punti;
  $('#numero').textContent = `${Math.min(k + 1, GRAFICI)} / ${GRAFICI}`;
  $('#vite').textContent = '♥'.repeat(Math.max(0, stato.vite)) + '♡'.repeat(Math.max(0, VITE - stato.vite));
  $('#vite').setAttribute('aria-label', `${stato.vite} vite su ${VITE}`);
  $('#serie').textContent = stato.serie >= 2 ? `serie ${stato.serie} · +5` : '';
  $('#fase').textContent = `livello ${g?.livello || 1}`;
}

// ---------------------------------------------------------------- disegno

/** Ridisegna il grafico allo stato t e rimette a posto la maniglia. */
function ridisegna() {
  if (!g) return;
  const L = Math.max(230, Math.floor(tela.clientWidth));
  resa = disegna(g, t, L);
  tela.style.height = `${Math.ceil(resa.alto)}px`;
  $('#gb-svg').innerHTML = resa.svg;
  if (fase === 'raddrizza') mettiManiglia();
}

/** I pulsanti trasparenti sopra le parti del disegno: si toccano, si raggiungono con Tab, si leggono. */
function mettiZone() {
  strato.textContent = '';
  for (const z of zone(g)) {
    const f = FUORI[z];
    if (f) { f.disabled = fase !== 'caccia'; f.dataset.visto = ''; f.setAttribute('aria-label', descrivi(g, z)); continue; }
    const [x, y, l, h] = resa.zone[z], b = document.createElement('button');
    b.type = 'button'; b.className = 'gb-zona'; b.dataset.zona = z;
    b.style.cssText = `left:${x}px;top:${y}px;width:${l}px;height:${h}px`;
    b.setAttribute('aria-label', descrivi(g, z));
    b.addEventListener('click', () => provaZona(z));
    strato.append(b);
  }
}
const elemento = (z) => FUORI[z] || strato.querySelector(`[data-zona="${z}"]`);

function mostra() {
  cancelAnimationFrame(anima);
  if (finita(stato)) return fine();
  g = partita.grafici[k]; t = 0; tocchi = []; speso = 0; presaDa = null; fase = 'caccia';
  aggiornaBarra();
  if (k === 0 || partita.grafici[k - 1].livello !== g.livello) { annuncioGrande(palco, LIVELLI[g.livello]); if (k) suona('serie'); }
  for (const x of foglio.querySelectorAll('.gb-cerchio, .gb-timbro')) x.remove();
  foglio.dataset.stato = '';
  maniglia.hidden = true; strato.hidden = false;
  FUORI.titolo.textContent = g.titolo; FUORI.unita.textContent = g.sotto; FUORI.fonte.textContent = g.piede;
  ridisegna(); mettiZone();
  if (!meno) { foglio.classList.remove('entra'); void foglio.offsetWidth; foglio.classList.add('entra'); }
  parla(k === 0 ? 'Dov\'è il trucco? Toccalo. Se è tutto in regola, di\' che è onesto.' : 'Dov\'è il trucco? O è onesto?');
  $('#gb-onesto').hidden = false; $('#gb-onesto').disabled = false; $('#gb-gesto').hidden = true; $('#gb-spiega').hidden = true; $('#gb-tempo').hidden = false; $('#gb-aiuto').hidden = k > 0;
  $('#esito').textContent = ''; $('#esito').dataset.tono = '';
  segnaTentativi();
  durata = SECONDI[g.livello - 1] * 1000 * (meno ? 1.5 : 1);
  inizio = performance.now();
  cancelAnimationFrame(giro); giro = requestAnimationFrame(scorri);
  const su = $('.barra-gioco').getBoundingClientRect().top;
  if (k === 0 || su < 0 || su > innerHeight * 0.2) window.scrollTo({ top: su + scrollY - 6, behavior: 'instant' });
  FUORI.titolo.focus({ preventScroll: true });
}

function parla(testo, tono = '') { const p = $('#gb-domanda'); p.textContent = testo; p.dataset.tono = tono; }
function segnaTentativi() {
  const a = tocchi.filter((z, i) => z !== 'onesto' && z !== '-' && tocca(g, z, tocchi.slice(0, i)).esito === 'sbagliato').length;
  $('#tentativi').textContent = '●'.repeat(Math.max(0, TENTATIVI - a)) + '○'.repeat(Math.min(TENTATIVI, a));
  $('#tentativi').setAttribute('aria-label', `${TENTATIVI - a} tocchi rimasti su ${TENTATIVI}`);
}

const passato = () => speso + (inizio ? performance.now() - inizio : 0);
function scorri() {
  if (fase !== 'caccia' || !inizio) return;
  const p = Math.min(1, passato() / durata);
  $('#gb-tempo i').style.transform = `scaleX(${1 - p})`;
  if (p >= 1) return provaZona('-');
  giro = requestAnimationFrame(scorri);
}

// ---------------------------------------------------------------- caccia al trucco

function provaZona(z) {
  if (fase !== 'caccia' || tocchi.includes(z)) return;
  const r = tocca(g, z, tocchi);
  tocchi.push(z);
  segnaTentativi();
  if (r.esito === 'quasi' || r.esito === 'sbagliato') {
    const e = elemento(z);
    e.dataset.visto = r.esito === 'quasi' ? 'quasi' : 'ok'; e.setAttribute('aria-disabled', 'true');
    parla(r.testo, r.esito === 'quasi' ? 'forse' : 'no');
    $('#esito').textContent = r.esito === 'quasi' ? 'Non è lì, ma non perdi niente: continua a cercare.' : `Qui non c'è trucco. Ti resta ${TENTATIVI - 1} tocco.`;
    $('#esito').dataset.tono = r.esito === 'quasi' ? 'forse' : 'no';
    suona(r.esito === 'quasi' ? 'tic' : 'no'); muovi('triste');
    return;
  }
  // la risposta è arrivata
  const rimasto = z === '-' ? 0 : Math.round(Math.max(0, 1 - passato() / durata) * 100) / 100; // arrotondato: la classifica rifà gli stessi conti
  cancelAnimationFrame(giro); inizio = 0;
  const ok = r.esito === 'giusto', prima = stato;
  mosse.push([[...tocchi], rimasto]);
  stato = segna(stato, g, ok, tocchi.length, rimasto);
  if (!ok) errori.push(g);
  storia.push(z === '-' ? null : ok ? (tocchi.length === 1 ? true : 'quasi') : false); // verde al primo tocco, giallo al secondo
  for (const f of Object.values(FUORI)) f.disabled = true;
  strato.hidden = true; $('#gb-onesto').hidden = true; $('#gb-tempo').hidden = true; $('#gb-aiuto').hidden = true;
  muovi(ok ? 'contento' : 'triste');
  festeggia(prima, ok, rimasto);
  aggiornaBarra();
  const punti = stato.punti - prima.punti, tr = TRUCCHI[g.trucco];
  $('#esito').dataset.tono = ok ? 'si' : 'no';
  $('#esito').textContent = ok ? `${r.testo} +${punti} punti.` : `${r.testo} Perdi una vita.`;
  $('#gb-verdetto').textContent = ok ? (tr ? `${tr.nome}: raddrizzato! +${punti}` : `Onesto davvero! +${punti}`) : tr ? `Il trucco era: ${tr.nome.toLowerCase()}` : 'Era un grafico onesto';
  $('#gb-verdetto').dataset.tono = ok ? 'si' : 'no';
  if (!tr) { fase = 'spiega'; animaFino(1, 500, () => svela(ok)); return; }
  cerchia(tr.zone[0]);
  if (ok) { fase = 'raddrizza'; preparaGesto(tr); } else { fase = 'spiega'; parla(`${r.testo} Guarda: il Polpo raddrizza il grafico.`, 'no'); setTimeout(() => { if (fase === 'spiega') animaFino(1, 1500, () => svela(false)); }, meno ? 0 : 900); }
}

function muovi(come) { polpo.classList.remove('contento', 'triste'); void polpo.getBoundingClientRect(); polpo.classList.add(come); }

/** Un cerchio di matita intorno al punto del trucco. */
function cerchia(z) {
  const f = foglio.getBoundingClientRect(), r = FUORI[z] ? FUORI[z].getBoundingClientRect() : (() => { const [x, y, l, h] = resa.zone[z], b = tela.getBoundingClientRect(); return { left: b.left + x, top: b.top + y, width: l, height: h }; })();
  const c = document.createElement('div'); c.className = 'gb-cerchio'; c.setAttribute('aria-hidden', 'true');
  const a = 8, x = Math.max(2, r.left - f.left - a), y = Math.max(2, r.top - f.top - a), l = Math.min(f.width - x - 4, r.width + 2 * a), h = r.height + 2 * a;
  c.style.cssText = `left:${x}px;top:${y}px;width:${l}px;height:${h}px`;
  c.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path pathLength="100" d="M12 22C30 -2 82 0 95 34C104 72 72 100 42 97C8 94 -6 56 8 28C14 16 30 6 50 5"/></svg>';
  foglio.append(c);
}

// ---------------------------------------------------------------- il gesto che raddrizza

function preparaGesto(tr) {
  parla(`Trovato! ${tr.gesto}.`, 'si');
  $('#gb-gesto').hidden = false; $('#gb-gesto-testo').textContent = tr.gesto;
  const [, , dx, dy] = resa.presa;
  maniglia.hidden = false;
  maniglia.dataset.verso = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'destra' : 'sinistra') : dy > 0 ? 'giu' : 'su';
  $('#gb-maniglia span').textContent = { destra: '→', sinistra: '←', giu: '↓', su: '↑' }[maniglia.dataset.verso];
  maniglia.setAttribute('aria-label', `${tr.gesto}. Trascina, oppure usa le frecce o Invio.`);
  scatto = 0;
  percorso = resa.presa;
  mettiManiglia();
  maniglia.focus({ preventScroll: true });
  const b = maniglia.getBoundingClientRect();
  if (b.bottom > innerHeight - 10 || b.top < 10) maniglia.scrollIntoView({ block: 'center', behavior: meno ? 'instant' : 'smooth' });
}

let percorso = [0, 0, 1, 0]; // fissato quando compare la maniglia, così non scappa mentre il grafico cambia
function mettiManiglia() {
  const [x, y, dx, dy] = percorso, L = tela.clientWidth, dentro = (v) => Math.min(L - 24, Math.max(24, v));
  maniglia.style.transform = `translate(${dentro(x + dx * t) - 26}px, ${y + dy * t - 26}px)`;
  maniglia.setAttribute('aria-valuenow', Math.round(t * 100));
  const b = $('#gb-binario');
  b.innerHTML = `<line x1="${dentro(x)}" y1="${y}" x2="${dentro(x + dx)}" y2="${y + dy}"/><circle cx="${dentro(x + dx)}" cy="${y + dy}" r="15"/>`;
}

function porta(v) {
  t = Math.min(1, Math.max(0, v));
  foglio.querySelector('.gb-cerchio')?.remove(); // il cerchio ha fatto il suo lavoro
  const q = Math.floor(t * 5);
  if (q !== scatto) { scatto = q; suona('tic'); }
  ridisegna();
  if (t >= 0.97) raddrizzato();
}

function raddrizzato() {
  if (fase !== 'raddrizza') return;
  fase = 'spiega'; presaDa = null; t = 1;
  ridisegna();
  maniglia.hidden = true; $('#gb-binario').innerHTML = ''; $('#gb-gesto').hidden = true;
  svela(true);
}

/** Porta t verso un valore in `ms` millisecondi (subito, con il movimento ridotto). */
function animaFino(v, ms, poi) {
  cancelAnimationFrame(anima);
  if (meno) { t = v; ridisegna(); poi?.(); return; }
  const da = t, t0 = performance.now();
  const giroA = (ora) => {
    const p = Math.min(1, (ora - t0) / ms), e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    t = da + (v - da) * e; ridisegna();
    if (p < 1) anima = requestAnimationFrame(giroA); else poi?.();
  };
  anima = requestAnimationFrame(giroA);
}

/** La storia è cambiata: titolo vero, timbro, spiegazione, fonte. */
function svela(ok) {
  const tr = TRUCCHI[g.trucco];
  foglio.dataset.stato = tr ? 'dritto' : 'onesto';
  for (const x of foglio.querySelectorAll('.gb-cerchio')) x.remove();
  FUORI.titolo.innerHTML = tr ? `<s>${esc(g.titolo)}</s> <span class="gb-vero">${esc(g.vero)}</span>` : esc(g.titolo);
  FUORI.unita.textContent = g.sottoVero;
  const timbro = document.createElement('span'); timbro.className = 'gb-timbro'; timbro.setAttribute('aria-hidden', 'true'); timbro.textContent = tr ? 'RADDRIZZATO' : 'ONESTO';
  foglio.append(timbro);
  if (ok && tr) { const b = tela.getBoundingClientRect(); coriandoli(b.left + b.width / 2, b.top + 60, 22); suona('si'); }
  parla(tr ? 'Stessi numeri, un\'altra storia.' : 'Qui il disegno dice la verità.', ok ? 'si' : '');
  $('#gb-dati').textContent = g.spiega;
  $('#gb-regola').innerHTML = tr ? `<b>Da ricordare.</b> ${esc(tr.regola)}${tr.fonte ? ` <a href="${esc(tr.fonte.url)}" target="_blank" rel="noopener">La regola (${esc(tr.fonte.titolo)})</a>` : ''}` : '<b>Da ricordare.</b> Un titolo forte non è per forza un titolo falso: conta se il disegno regge.';
  const link = [g.fonte, g.fonte2, g.fonte3].filter(Boolean).map((f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.ente)}, ${esc(f.codice)}</a>`).join('; ');
  $('#gb-fonte').innerHTML = `Dati: ${link}.`;
  $('#gb-primadopo').hidden = !tr; $('#gb-primadopo').textContent = 'Rivedi il trucco';
  $('#gb-spiega').hidden = false;
  $('#gb-avanti').textContent = finita(stato) ? 'Vedi il risultato' : 'Prossimo grafico';
  $('#gb-avanti').focus({ preventScroll: true });
  $('#esito').textContent += ` ${tr ? `Titolo corretto: ${g.vero}.` : ''}`;
  const b = $('#gb-avanti').getBoundingClientRect();
  if (b.bottom > innerHeight) $('#gb-spiega').scrollIntoView({ block: 'end', behavior: meno ? 'instant' : 'smooth' });
}

/** Avanti e indietro fra il disegno bugiardo e quello dritto. */
function primaDopo() {
  const indietro = t > 0.5;
  $('#gb-primadopo').textContent = indietro ? 'Raddrizza di nuovo' : 'Rivedi il trucco';
  foglio.dataset.stato = indietro ? '' : 'dritto';
  animaFino(indietro ? 0 : 1, 900);
}

function festeggia(prima, ok, rimasto) {
  if (!ok) { suona('no'); return; }
  if (stato.viteRese > prima.viteRese) { annuncioGrande(palco, `${stato.serie} di fila: il Polpo ti ridà una vita!`); suona('premio'); return; }
  if (stato.serie === 3) { annuncioGrande(palco, 'Serie da 3: +5 a grafico'); suona('serie'); return; }
  if (rimasto >= LAMPO && tocchi.length === 1) { annuncioGrande(palco, 'Occhio svelto! +10'); suona('serie'); return; }
  if (!g.trucco) annuncioGrande(palco, 'Onesto!');
  suona('si');
}

function fine() {
  fase = 'ferma'; g = null;
  $('#fine-punti').textContent = stato.punti;
  $('#fine-dettaglio').textContent = `${stato.giusti} grafici giusti su ${stato.indice} · ${stato.primi} al primo tocco · serie migliore ${stato.migliore} · ${stato.trucchi.length} trucchi diversi scoperti`;
  chiudiPartita({ gioco: GIOCO, punti: stato.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE, guadagnate: medaglieGuadagnate(stato), soglie: TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: stato.trucchi } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { mosse } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  $('#fine-errori').innerHTML = errori.length
    ? errori.map((x) => `<li>«${esc(x.titolo)}»: <b>${esc(x.trucco ? TRUCCHI[x.trucco].nome.toLowerCase() : 'era onesto')}</b>. ${esc(x.trucco ? TRUCCHI[x.trucco].regola : '')}</li>`).join('')
    : '<li>Nessun errore: i grafici ti temono.</li>';
  $('.tavolo-gb').hidden = true; $('#fine').hidden = false;
  $('#rigioca').focus();
}

// ---------------------------------------------------------------- comandi

for (const [z, e] of Object.entries(FUORI)) e.addEventListener('click', () => provaZona(z));
$('#gb-onesto').addEventListener('click', () => provaZona('onesto'));
$('#gb-avanti').addEventListener('click', () => { k += 1; mostra(); });
$('#gb-primadopo').addEventListener('click', primaDopo);
$('#gb-faitu').addEventListener('click', () => { if (fase === 'raddrizza') animaFino(1, 1200, raddrizzato); });

maniglia.addEventListener('pointerdown', (e) => { if (fase !== 'raddrizza') return; cancelAnimationFrame(anima); presaDa = { x: e.clientX, y: e.clientY, t }; maniglia.setPointerCapture(e.pointerId); maniglia.classList.add('presa'); e.preventDefault(); });
maniglia.addEventListener('pointermove', (e) => {
  if (!presaDa || fase !== 'raddrizza') return;
  const [, , dx, dy] = percorso, d = dx * dx + dy * dy;
  porta(presaDa.t + ((e.clientX - presaDa.x) * dx + (e.clientY - presaDa.y) * dy) / d);
});
for (const ev of ['pointerup', 'pointercancel']) maniglia.addEventListener(ev, () => { presaDa = null; maniglia.classList.remove('presa'); if (fase === 'raddrizza' && t > 0.82) animaFino(1, 250, raddrizzato); });
maniglia.addEventListener('keydown', (e) => {
  if (fase !== 'raddrizza') return;
  const avanti = { destra: 'ArrowRight', sinistra: 'ArrowLeft', giu: 'ArrowDown', su: 'ArrowUp' }[maniglia.dataset.verso], indietro = { destra: 'ArrowLeft', sinistra: 'ArrowRight', giu: 'ArrowUp', su: 'ArrowDown' }[maniglia.dataset.verso];
  if (e.key === avanti) porta(t + 0.1); else if (e.key === indietro) porta(t - 0.1); else if (e.key === 'Enter' || e.key === ' ') animaFino(1, 1200, raddrizzato); else return;
  e.preventDefault(); e.stopPropagation();
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || !$('#gb-pausa').hidden) return;
  if (fase === 'caccia' && (e.key === 'o' || e.key === 'O')) { provaZona('onesto'); e.preventDefault(); }
});

// in pausa quando la scheda non si vede: il tempo si ferma e il grafico si copre
function pausa() {
  if (fase !== 'caccia' || !inizio) return;
  speso = passato(); inizio = 0; cancelAnimationFrame(giro);
  $('#gb-pausa').hidden = false;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });
$('#gb-riprendi').addEventListener('click', () => { $('#gb-pausa').hidden = true; inizio = performance.now(); giro = requestAnimationFrame(scorri); FUORI.titolo.focus({ preventScroll: true }); });

let largo = 0;
new ResizeObserver(() => { const l = tela.clientWidth; if (!g || !l || l === largo) return; largo = l; ridisegna(); if (fase === 'caccia') { const visti = [...tocchi]; mettiZone(); for (const z of visti) { const e = elemento(z); if (e) { e.dataset.visto = 'ok'; e.setAttribute('aria-disabled', 'true'); } } } else if (fase === 'raddrizza') { percorso = disegna(g, 0, l).presa; mettiManiglia(); } }).observe(tela);

$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Il grafico bugiardo', testo: `${testoCondivisione(stato)}\n${striscia(storia)}\n`, punti: stato.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));

// ---------------------------------------------------------------- «I dati del gioco»: le tabelle sotto, dagli stessi dati del gioco
const cella = (mostrato, valore = mostrato) => `<td data-v="${esc(valore)}">${mostrato}</td>`;
$('#t-trucchi tbody').innerHTML = Object.values(TRUCCHI).map((x) => `<tr>${cella(`${x.icona} ${esc(x.nome)}`, x.nome)}${cella(esc(x.regola))}${cella(`${esc(x.gesto)}.`)}${x.fonte ? cella(`<a href="${esc(x.fonte.url)}" target="_blank" rel="noopener">${esc(x.fonte.titolo)}</a>`, x.fonte.titolo) : cella('Si vede dai numeri, nel gioco')}</tr>`).join('');
$('#t-serie tbody').innerHTML = elencoSerie().map((x) => `<tr>${cella(esc(x.nome))}${cella(esc(x.genere))}${cella(esc(x.misura))}${cella(esc(x.anni) + (x.rotture.length ? ` <small>(cambi di metodo: ${x.rotture.join(', ')})</small>` : ''), x.anni)}${cella(esc(x.valori))}${cella(`<a href="${esc(x.fonte.url)}" target="_blank" rel="noopener">${esc(x.fonte.ente)}, ${esc(x.fonte.codice)}</a>`, `${x.fonte.ente} ${x.fonte.codice}`)}</tr>`).join('');

if (location.hash === '#prova') window.bugiardoProva = { seme: () => seme, stato: () => ({ ...stato }), grafico: () => g, fase: () => fase, mosse: () => mosse, t: () => t, vai: (s) => { partita = preparaPartita(s); seme = s; stato = nuovoStato(); k = 0; mosse = []; errori = []; $('#apertura').hidden = true; $('#fine').hidden = true; $('.tavolo-gb').hidden = false; mostra(); }, grafici: () => partita.grafici, salta: (n) => { k = n; $('#gb-pausa').hidden = true; mostra(); } };
