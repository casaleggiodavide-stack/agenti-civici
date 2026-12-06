// «Raccontalo al Polpo»: lo sportello della home. Capisce mentre scrivi (regole scritte, nel browser),
// fa al massimo qualche domanda con i bottoni, mostra le scoperte dei motori degli strumenti e apre lo
// strumento con le risposte già scritte (passaggio in sessionStorage, mai nell'indirizzo).
// Il motore è in ../src/motore.js, i lettori in ../src/capisci.js, gli strumenti in ../src/strumenti.js.

import CASI from '../src/strumenti.js';
import { indiceComuni, LETTORI, norm, iso, oggiDi, piuGiorni, lungo } from '../src/capisci.js';
import { capisci, domandeDi, prossima, restanti, scoperte, porta } from '../src/motore.js';
import { scriviPassaggio } from '../src/comune/passaggio.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dati = JSON.parse($('#sportello-dati')?.textContent || '{}');
const BRACCIO = dati.braccia || {};          // strumento → [indice del braccio, mestiere]
const LETTURE = dati.letture || [];          // [titolo, href, [parole]] per le pagine che non sono strumenti

const form = $('#sportello-form'), t = $('#sportello-testo'), capito = $('#sportello-capito'), invia = $('#sportello-invia');
const filo = $('#sportello-filo');
if (!form || !filo) throw new Error('sportello: manca il markup');

// ---------- l'elenco dei Comuni, al primo tasto ----------
let indice = null, promessa = null;
function caricaComuni() {
  promessa ||= fetch(new URL('../../per-te/dati/comuni.json', import.meta.url)).then((r) => r.json())
    .then((d) => { indice = indiceComuni(d.comuni, d.regioni); return indice; }).catch(() => null);
  return promessa;
}
t.addEventListener('focus', () => { caricaComuni(); for (const k of CASI) { try { k.prepara?.(); } catch { /* niente */ } } }, { once: true });

// ---------- mentre scrivi ----------
let tolti = new Set(), ultimo = '', attesa = null;
const gettone = (g, i = 0, togli = false) => `<span class="sp-gettone" style="--i:${i}"><small>${esc(g.etichetta)}</small><b>${esc(g.valore)}</b>${togli ? `<button type="button" data-togli="${esc(g.etichetta)}" aria-label="Togli ${esc(g.etichetta)}">×</button>` : ''}</span>`;

function leggiOra() {
  const testo = t.value;
  invia.toggleAttribute('data-vuoto', !testo.trim());
  if (!testo.trim()) { tolti = new Set(); capito.innerHTML = ''; ultimo = ''; occhi(false); return; }
  const l = capisci(CASI, testo, { indice, tolti: [...tolti] });
  const firma = l.caso ? l.caso.strumento + JSON.stringify(l.gettoni) : '';
  if (firma === ultimo) return;
  ultimo = firma;
  capito.innerHTML = l.caso ? `<span class="sp-gettone sp-strumento"><small>Strumento</small><b>${esc(l.caso.nome)}</b></span>` + l.gettoni.map((g, i) => gettone(g, i + 1, true)).join('') : '';
  occhi(!!l.caso);
}
t.addEventListener('input', () => {
  t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 220)}px`;
  clearTimeout(attesa); attesa = setTimeout(leggiOra, 90);
  if (!indice) caricaComuni().then(() => { ultimo = ''; leggiOra(); });
});
capito.addEventListener('click', (e) => {
  const b = e.target.closest('[data-togli]');
  if (!b) return;
  tolti.add(b.dataset.togli); ultimo = ''; leggiOra(); t.focus();
});
t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
form.addEventListener('submit', async (e) => { e.preventDefault(); if (!t.value.trim()) { t.focus(); return; } await caricaComuni(); avvia(t.value); });

function occhi(contento) { form.classList.toggle('sp-contento', contento); }

// ---------- la conversazione ----------
const FACCIA = '<span class="sp-faccia" aria-hidden="true"><svg viewBox="0 0 26 14"><circle cx="6" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="20" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 7h4" stroke="currentColor" stroke-width="1.8"/><circle cx="7.4" cy="7" r="2" fill="currentColor"/><circle cx="21.4" cy="7" r="2" fill="currentColor"/></svg></span>';
const ICONE = { si: '<path d="M5 12l5 5L20 7"/>', forse: '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>' };
const icona = (tono) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">${ICONE[tono] || ICONE.info}</svg>`;

function mio(testo) { filo.insertAdjacentHTML('beforeend', `<div class="sp-mio">${esc(testo)}</div>`); }
function polpo(html) {
  const n = document.createElement('div');
  n.className = 'sp-polpo';
  n.innerHTML = `${FACCIA}<div class="sp-nuvola">${html}</div>`;
  filo.append(n);
  n.scrollIntoView({ behavior: calma ? 'auto' : 'smooth', block: 'nearest' });
  return n.querySelector('.sp-nuvola');
}
const pausa = (ms) => new Promise((r) => setTimeout(r, calma ? 0 : ms));

let stato = null;

function apriFilo() {
  filo.hidden = false;
  filo.innerHTML = '<div class="sp-filo-testa"><span>Sportello del Polpo</span><button type="button" class="sp-chiudi" aria-label="Chiudi la conversazione">Chiudi ×</button></div>';
  filo.querySelector('.sp-chiudi').onclick = () => { filo.hidden = true; filo.innerHTML = ''; stato = null; t.focus(); };
}

function avvia(testo) {
  apriFilo();
  mio(testo);
  const tolto = [...tolti];
  t.value = ''; t.style.height = ''; capito.innerHTML = ''; ultimo = ''; tolti = new Set(); invia.setAttribute('data-vuoto', ''); occhi(false);
  const l = capisci(CASI, testo, { indice, tolti: tolto });
  if (!l.caso) return nonCapito(testo);
  inizia(l.caso, l.risposte, l.gettoni, l.c, l.altri, testo);
}

async function inizia(caso, risposte, gettoni, c, altri = [], testo = '') {
  stato = { caso, risposte: { ...risposte }, gettoni: [...gettoni], c, altri, testo, chieste: new Set(), perId: await domandeDi(caso) };
  const b = BRACCIO[caso.strumento];
  if (b && window.polpoMostra) window.polpoMostra(b[0]);
  const n = gettoni.length;
  const testa = `<p class="sp-occhiello">${b ? `${String(b[0] + 1).padStart(2, '0')} · ${esc(b[1])} · ` : ''}${esc(caso.nome)}</p>`
    + `<p class="sp-riassunto">${esc(caso.riassunto(stato.risposte, LETTORI))}</p>`
    + (n ? `<p class="sp-conto">Ho già scritto ${n === 1 ? 'una risposta' : `${n} risposte`}</p><div class="sp-scritte">${gettoni.map((g, i) => gettone(g, i)).join('')}</div>` : '');
  passo(testa);
}

function passo(testa = '') {
  const { caso, risposte, chieste, perId } = stato;
  const q = prossima(caso, risposte, chieste, perId);
  if (!q) return fine(testa);
  const fatte = stato.gettoni.length + chieste.size, tot = fatte + restanti(caso, risposte, chieste);
  const nuv = polpo(`${testa}<p class="sp-domanda">${esc(q.testo)}</p>${q.aiuto ? `<p class="sp-aiuto">${esc(q.aiuto)}</p>` : ''}<div class="sp-risposte"></div><div class="sp-barra" aria-hidden="true"><i style="width:${Math.round((100 * fatte) / Math.max(tot, 1))}%"></i></div>`);
  const box = nuv.querySelector('.sp-risposte');
  const bottone = (et, fare, cl = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = et; if (cl) b.className = cl; b.onclick = fare; box.append(b); return b; };
  const oggi = oggiDi(stato.c.oggi);
  if (q.tipo === 'si_no') { bottone('Sì', () => rispondi(q, 'Sì', true)); bottone('No', () => rispondi(q, 'No', false)); }
  if (q.tipo === 'scelta') for (const [v, et] of q.opzioni) bottone(et, () => rispondi(q, et, v));
  if (q.tipo === 'data') {
    bottone('Oggi', () => rispondi(q, 'Oggi', iso(oggi)));
    bottone('Ieri', () => rispondi(q, 'Ieri', iso(piuGiorni(oggi, -1))));
    const w = document.createElement('label'); w.className = 'sp-campo';
    w.innerHTML = `Un altro giorno <input type="date" max="${iso(piuGiorni(oggi, 400))}">`;
    w.querySelector('input').onchange = (e) => { const v = e.target.value; if (v) rispondi(q, lungo(v), v); };
    box.append(w);
  }
  if (q.tipo === 'numero' || q.tipo === 'euro') {
    const w = document.createElement('form'); w.className = 'sp-campo'; w.noValidate = true;
    w.innerHTML = `<input type="text" inputmode="decimal" aria-label="${esc(q.testo)}" placeholder="${q.tipo === 'euro' ? 'es. 175' : 'es. 3'}"> <button type="submit">Ok</button><span class="sp-errore" role="alert"></span>`;
    w.onsubmit = (e) => { e.preventDefault(); const v = LETTORI.numero(w.querySelector('input').value); if (v === null) { w.querySelector('.sp-errore').textContent = 'Scrivi un numero.'; return; } rispondi(q, q.tipo === 'euro' ? LETTORI.euro(v) : String(v), v); };
    box.append(w);
  }
  if (q.tipo === 'comune') cercaComune(box, q);
  bottone('Non lo so', () => rispondi(q, 'Non lo so', undefined), 'sp-salta');
  box.querySelector('button, input')?.focus({ preventScroll: true });
}

function cercaComune(box, q) {
  const w = document.createElement('div'); w.className = 'sp-comune';
  w.innerHTML = '<input type="text" autocomplete="off" placeholder="Scrivi il Comune" aria-label="Il Comune"><ul></ul>';
  const campo = w.querySelector('input'), lista = w.querySelector('ul');
  campo.oninput = () => {
    const k = norm(campo.value).trim();
    if (k.length < 2 || !indice) { lista.innerHTML = ''; return; }
    const trovati = [];
    for (const [nome, cc] of indice.perNome) { if (nome.startsWith(k)) trovati.push(...cc); if (trovati.length > 30) break; }
    trovati.sort((a, b) => (norm(a.nome).trim() === k ? -1 : 0) - (norm(b.nome).trim() === k ? -1 : 0) || a.nome.length - b.nome.length);
    lista.innerHTML = trovati.slice(0, 6).map((cm, i) => `<li><button type="button" data-i="${i}">${esc(cm.nome)} <small>${esc(cm.sigla)}</small></button></li>`).join('');
    lista.querySelectorAll('button').forEach((b) => { b.onclick = () => { const cm = trovati[+b.dataset.i]; rispondi(q, `${cm.nome} (${cm.sigla})`, cm); }; });
  };
  campo.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); lista.querySelector('button')?.click(); } };
  box.append(w);
}

async function rispondi(q, etichetta, valore) {
  stato.chieste.add(q.id);
  if (valore !== undefined) {
    stato.date = (stato.date || 0) + 1;
    if (q.imposta) q.imposta(stato.risposte, valore);
    else stato.risposte[q.id] = valore;
    if (q.tipo === 'comune') stato.c = { ...stato.c, comuni: [valore] };
  }
  filo.querySelectorAll('.sp-risposte, .sp-barra').forEach((r) => r.remove());
  mio(etichetta);
  await pausa(220);
  passo();
}

async function fine(testa) {
  const { caso, risposte, c, altri } = stato;
  const nuv = polpo(`${testa}<p class="sp-attesa">Controllo con le regole di ${esc(caso.nome)}…</p>`);
  const sc = await scoperte(caso, risposte, c);
  const scritte = stato.gettoni.length + (stato.date || 0);
  const p = porta(caso, risposte);
  nuv.innerHTML = `${testa}${sc.length ? '' : '<p>Ho quello che serve per cominciare.</p>'}`
    + sc.map((x, i) => `<div class="sp-scoperta" data-tono="${esc(x.tono)}" style="--i:${i}">${icona(x.tono)}<div>${x.titolo ? `<b>${esc(x.titolo)}</b> ` : ''}${esc(x.testo || '')}${x.fonte ? `<span class="sp-fonte">${esc(x.fonte)}</span>` : ''}</div></div>`).join('')
    + `<div class="sp-porta"><a class="sp-apri" href="${esc(p.href)}" data-strumento="${esc(caso.strumento)}"><small>${scritte ? `${scritte === 1 ? 'una risposta già scritta' : `${scritte} risposte già scritte`}` : 'apri lo strumento'}</small>Apri ${esc(caso.nome)} →</a>`
    + '<button type="button" class="sp-link" data-altro>Non è questo</button></div>';
  nuv.querySelector('.sp-apri').addEventListener('click', () => { if (p.chiave) scriviPassaggio(p.chiave, risposte); });
  nuv.querySelector('[data-altro]').onclick = () => altro(altri);
  nuv.querySelector('.sp-apri').focus({ preventScroll: true });
}

// ---------- quando non è questo, o non capisco ----------
const GUIDA = [
  ['Mi è arrivato qualcosa da pagare', 'Multa, cartella, bolletta, IMU', [['Una multa', 'faccio-ricorso'], ['Una cartella o un avviso', 'cartelle'], ['Una bolletta troppo alta', 'mi-rimborsano'], ['L\'IMU', 'imu'], ['Le tasse', 'tasse']]],
  ['Ho subito un torto', 'Volo, lavoro, banca, acquisti', [['Un volo, un treno, un bagaglio', 'mi-rimborsano'], ['Al lavoro', 'lavoro'], ['La banca', 'banca'], ['Un acquisto che si è rotto', 'garanzia'], ['Un messaggio sospetto', 'truffe'], ['Un contratto da disdire', 'disdette']]],
  ['Voglio sapere cosa mi spetta', 'Bonus, pensione, disabilità', [['Bonus e aiuti', 'mi-spetta'], ['La pensione', 'pensione'], ['Disabilità e legge 104', 'disabilita'], ['Detrazioni per i lavori in casa', 'lavori-casa']]],
  ['È successa una cosa e non so cosa fare', 'Un lutto, una pratica, la salute', [['È mancata una persona cara', 'eredita'], ['Devo fare una pratica', 'navigatore'], ['Una visita che non arriva', 'liste-attesa'], ['Sanità: i miei diritti', 'sanita'], ['Casa in affitto', 'affitto'], ['Il condominio', 'condominio']]],
  ['Un ufficio non mi risponde', 'Pratiche ferme, documenti negati', [['Una pratica ferma', 'reclami-pa'], ['Voglio vedere un documento', 'chiedo-gli-atti']]],
  ['Voglio capire dove abito', 'Il mio Comune, le strade, il voto', [['La scheda del mio Comune', 'per-te'], ['Una buca, un lampione', 'segnalazioni'], ['Come si vota', 'voto'], ['Chi mi rappresenta', 'eletti'], ['I rischi del territorio', 'rischi'], ['Le scuole', 'scuole']]],
];
const casoDi = (s) => CASI.find((k) => k.strumento === s);

function carte(nuv, voci) {
  const box = nuv.querySelector('.sp-carte');
  for (const [titolo, sotto, fare] of voci) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sp-carta';
    b.innerHTML = `<b>${esc(titolo)}</b>${sotto ? `<span>${esc(sotto)}</span>` : ''}`;
    b.onclick = async () => { box.querySelectorAll('.sp-carta').forEach((x) => { x.disabled = true; }); mio(titolo); await pausa(200); fare(); };
    box.append(b);
  }
  box.querySelector('.sp-carta')?.focus({ preventScroll: true });
}
const vaiA = (s) => { const k = casoDi(s); if (k) { const l = capisci([k], stato?.testo || '', { indice, strumento: s }); inizia(k, l.risposte, l.gettoni, l.c, [], stato?.testo || ''); } };

function guida(primo = true) {
  if (primo) apriFilo();
  carte(polpo(`<p class="sp-occhiello">Da dove partire</p><p class="sp-riassunto">${primo ? 'Nessun problema: dimmi di cosa si tratta.' : 'Scegli da qui:'}</p><div class="sp-carte"></div>`),
    GUIDA.map(([a, b, sotto]) => [a, b, () => carte(polpo('<p>Più precisamente?</p><div class="sp-carte"></div>'), sotto.filter(([, s]) => casoDi(s)).map(([et, s]) => [et, casoDi(s).nome, () => vaiA(s)]))]));
}

function chat(testo) {
  try { sessionStorage.setItem('polpo-domanda', String(testo || '').slice(0, 2000)); } catch { /* niente */ }
  location.href = 'assistente/';
}

function altro(altri) {
  mio('Non è questo');
  const voci = [
    ...altri.map((k) => [k.nome, 'Potrebbe essere questo', () => vaiA(k.strumento)]),
    ['Raccontalo in chat', 'L\'assistente AI del Polpo, con le stesse regole', () => chat(stato?.testo)],
    ['Non so da dove partire', 'Ti faccio io qualche domanda', () => guida(false)],
  ];
  carte(polpo('<p>Allora proviamo così:</p><div class="sp-carte"></div>'), voci);
}

function nonCapito(testo) {
  stato = { testo };
  const x = norm(testo);
  const lettura = LETTURE.find(([, , parole]) => parole.some((p) => x.includes(p)));
  const nuv = polpo(`<p class="sp-riassunto">Non sono sicuro di aver capito.</p><p>${lettura ? `Forse cerchi <a href="${esc(lettura[1])}">${esc(lettura[0])}</a>. Oppure` : 'Dimmelo con altre parole, oppure'} scegli da qui, o <button type="button" class="sp-link" data-chat>raccontalo in chat all'assistente AI</button>.</p><div class="sp-carte"></div>`);
  nuv.querySelector('[data-chat]').onclick = () => chat(testo);
  carte(nuv, GUIDA.map(([a, b, sotto]) => [a, b, () => carte(polpo('<p>Più precisamente?</p><div class="sp-carte"></div>'), sotto.filter(([, s]) => casoDi(s)).map(([et, s]) => [et, casoDi(s).nome, () => vaiA(s)]))]));
}

// ---------- esempi e segnaposto che si scrive da solo ----------
let scrivendo = null;
function scriviPiano(testo) {
  clearInterval(scrivendo); t.value = ''; t.focus();
  if (calma) { t.value = testo; t.dispatchEvent(new Event('input')); return; }
  let i = 0;
  scrivendo = setInterval(() => { t.value = testo.slice(0, ++i); t.dispatchEvent(new Event('input')); if (i >= testo.length) clearInterval(scrivendo); }, 26);
}
document.querySelectorAll('[data-sportello-esempio]').forEach((b) => b.addEventListener('click', () => scriviPiano(b.dataset.sportelloEsempio)));
$('#sportello-guida')?.addEventListener('click', () => guida(true));

const SEGNAPOSTO = (dati.segnaposto || []).filter(Boolean);
if (SEGNAPOSTO.length && !calma) {
  let k = 0, j = 0, giu = false;
  setInterval(() => {
    if (document.activeElement === t || t.value || !filo.hidden) { t.placeholder = 'Scrivi con parole tue, come lo diresti a un amico'; return; }
    const p = SEGNAPOSTO[k];
    j += giu ? -2 : 1;
    if (j > p.length + 26) giu = true;
    if (j <= 0) { giu = false; j = 0; k = (k + 1) % SEGNAPOSTO.length; }
    t.placeholder = p.slice(0, Math.min(j, p.length));
  }, 55);
}
form.classList.add('sp-pronto');
