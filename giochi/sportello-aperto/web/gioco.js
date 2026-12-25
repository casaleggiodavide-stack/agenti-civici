// Sportello aperto: il Polpo tiene aperto da solo un ufficio con sei sportelli.
// Tocca (o trascina) la persona sullo sportello giusto, dai il documento che serve dal vassoio, timbra quando è pronta.
// Con la tastiera: frecce per scegliere la persona, da 1 a 6 gli sportelli, A S D i documenti, F niente carte, B l'acqua, P pausa.
// La simulazione va a passi fissi (src/regole.js); qui c'è solo il disegno. Tutto resta nel browser: alla classifica,
// se scegli di entrare, vanno solo le mosse.
import { SPORTELLI, DOCUMENTI, RICHIESTE, TURNI, LIVELLI, PASSI_AL_SECONDO, BRACCIA, BRACCIA_PRATICA, VITE, SEDIE, CALMA, PERSONE, BONUS_TURNO, MEDAGLIE, TITOLI,
  preparaPartita, nuovoStato, passo, azione, impedimento, persona, richiesta, pazienzaMassima, aperti, bracciaLibere, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { NORME } from '../src/pratiche.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { caso, semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s);
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'sportello-aperto';
const palco = $('.palco-sportello'), tavolo = $('.ufficio'), scena = $('#sa-scena'), tela = $('#sa-braccia'), sala = $('#sa-sala'), banco = $('#sa-banco');
const caselle = [...document.querySelectorAll('.sportello')].sort((a, b) => a.dataset.i - b.dataset.i); // nell'ordine degli sportelli, non delle colonne

let modo = 'libera', seme = '', stato = null, mosse = [], inCorso = false, pausa = false, resto = 0, ultimo = 0;
let fuoco = null;                 // che cosa c'è sul banco: { tipo: 'persona', id } oppure { tipo: 'sportello', i }
let bancoOra = '', ultimaSpiega = null, errori = [], trascina = null, lasciato = 0; // trascina: il gesto in corso; lasciato: quando è finito l'ultimo trascinamento
// la raccolta: le richieste a cui hai dato il documento giusto (o nessuno, quando non serve) in tutte le partite
const RACCOLTA = { totale: RICHIESTE.length, cosa: 'richieste risolte', valide: RICHIESTE.map((r) => r.id) };
let risolte = [];
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
inTesta(GIOCO, $('#in-testa'));

// ---------------------------------------------------------------- le persone, disegnate a mano in SVG

const PELLI = [12, 26, 42, 60, 78], VESTI = ['--accento', '--forse', '--si', '--neutro', '--no', '--inchiostro-3'];
const CAPELLI = [
  '<path d="M14 23 C12 8 36 6 35 23 C31 15 21 14 14 23Z"/>',
  '<path d="M13 31 C8 8 41 6 36 31 L33 31 C35 17 27 15 22 17 C18 18 15 22 16 31Z"/>',
  '<circle cx="24" cy="8" r="5"/><path d="M14 22 C13 9 36 9 35 22 C29 15 20 15 14 22Z"/>',
  '<path d="M14 21 C11 15 15 10 18 12 C19 7 25 7 27 11 C31 8 37 13 35 21 C31 16 20 15 14 21Z"/>',
  '<path d="M14 24 C13 20 14 17 16 16 L16 22Z M35 24 C36 20 35 17 33 16 L33 22Z"/>',
];
const ACCESSORI = ['', '<g fill="none"><circle cx="20" cy="24" r="4"/><circle cx="29" cy="24" r="4"/><path d="M24 24h1"/></g>', '<path class="baffi" d="M19 30 q5 -4 11 0 q-5 2 -11 0Z"/>', '<circle class="orecchino" cx="14" cy="29" r="1.6"/><circle class="orecchino" cx="35" cy="29" r="1.6"/>', ''];

function ritratto(id) {
  const r = caso(`volto-${persona(stato, id).aspetto}`), uno = (a) => a[Math.floor(r() * a.length)];
  const pelle = uno(PELLI), veste = uno(VESTI), capelli = uno(CAPELLI), accessorio = uno(CAPELLI.indexOf(capelli) === 1 || CAPELLI.indexOf(capelli) === 2 ? ACCESSORI.filter((a) => !a.includes('baffi')) : ACCESSORI), chiari = r() < 0.35;
  return `<svg class="volto" viewBox="0 0 48 52" aria-hidden="true" style="--pelle:color-mix(in srgb, var(--no) ${pelle}%, var(--foglio));--veste:var(${veste})">
    <path class="veste" d="M6 52 C6 41 15 38 24 38 C33 38 43 41 43 52Z"/><path class="pelle" d="M20 33 h9 v7 q-4.500 4 -9 0Z"/>
    <ellipse class="pelle" cx="24.500" cy="24" rx="10.500" ry="12"/><g class="capelli${chiari ? ' chiari' : ''}">${capelli}</g>
    <circle class="occhio" cx="20.500" cy="24" r="1.500"/><circle class="occhio" cx="28.500" cy="24" r="1.500"/><g class="tratti">${accessorio}</g>
    <path class="bocca b-si" d="M20.500 30 q4 4 8 0"/><path class="bocca b-cosi" d="M21 31 h7"/><path class="bocca b-no" d="M20.500 32.500 q4 -4 8 0"/></svg>`;
}
const umore = (f) => (f > 0.6 ? 'si' : f > 0.3 ? 'cosi' : 'no');
const nomeUmore = { si: 'tranquilla', cosi: 'un po\' stanca', no: 'sta per andarsene' };
const frase = (id) => richiesta(stato, id).frasi[persona(stato, id).frase];

// ---------------------------------------------------------------- partita

function nuovaPartita(m = modo) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  risolte = [];
  stato = nuovoStato(preparaPartita(seme));
  mosse = []; errori = []; fuoco = null; bancoOra = ''; ultimaSpiega = null; resto = 0; pausa = false; trascina = null;
  sala.replaceChildren(); caselle.forEach((c) => { c.dataset.firma = ''; });
  document.querySelectorAll('.timbrone').forEach((x) => x.remove());
  $('#apertura').hidden = true; $('#fine').hidden = true; $('#sa-pausa').hidden = true; tavolo.hidden = false;
  scrivi('Arriva la prima persona: leggi che cosa chiede e toccale lo sportello giusto.', '');
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
  annuncioGrande(palco, LIVELLI[1]);
  inCorso = true; ultimo = performance.now();
  disegna();
  requestAnimationFrame(giro);
}

/** Il ritmo: un secondo di gioco dura di più per chi ha chiesto meno movimento o più tempo. */
const ritmo = () => ($('#sa-calma').checked ? 0.6 : 1) * (meno ? 0.75 : 1);

function giro(ora) {
  if (!inCorso) return;
  const dt = Math.min(0.25, (ora - ultimo) / 1000);
  ultimo = ora;
  if (!pausa) {
    resto += dt * ritmo() * PASSI_AL_SECONDO;
    while (resto >= 1 && inCorso) { resto -= 1; stato = passo(stato); racconta(); }
    if (!inCorso) return;
    disegna();
  }
  requestAnimationFrame(giro);
}

/** Una mossa del giocatore: al massimo una per passo, così la classifica può rifare la partita. */
function fai(...m) {
  if (!inCorso || pausa) return false;
  if (mosse.length && mosse[mosse.length - 1][0] >= stato.t) { stato = passo(stato); racconta(); if (!inCorso) return false; }
  const no = impedimento(stato, m);
  if (no) { rifiuta(no, m); return false; }
  mosse.push([stato.t, ...m]);
  stato = azione(stato, m);
  racconta(); disegna();
  return true;
}

function rifiuta(no, [tipo, a, b]) {
  const testi = {
    occupato: () => `${SPORTELLI[b].breve}: c'è già una persona. Finisci con lei, poi chiama la prossima.`,
    braccia: () => `Braccia tutte impegnate (ne restano ${bracciaLibere(stato)}): timbra una pratica pronta per liberarne tre.`,
    chiuso: () => `Questo sportello non è ancora aperto.`,
    'non-pronta': () => 'Il Polpo ci sta lavorando: il timbro tra poco.',
    bevuto: () => 'Un bicchiere d\'acqua l\'ha già avuto.',
    provato: () => 'Questo l\'hai già provato.',
  };
  if (!testi[no]) return;
  scrivi(testi[no](), 'forse'); suona('no');
  const el = no === 'braccia' ? $('#sa-libere') : tipo === 'm' ? caselle[b] : tipo === 'a' ? null : caselle[a];
  scuoti(el);
}

function scuoti(el) { if (!el) return; el.classList.remove('scossa'); void el.offsetWidth; el.classList.add('scossa'); }
function scrivi(testo, tono) { const e = $('#esito'); e.textContent = testo; e.dataset.tono = tono; }
const centro = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/** Gli eventi della simulazione diventano testo, suono e gesti. */
function racconta() {
  for (const e of stato.eventi) {
    const r = e.id === undefined ? null : richiesta(stato, e.id);
    if (e.tipo === 'arriva') { if (!fuoco) guarda({ tipo: 'persona', id: e.id }); }
    else if (e.tipo === 'allo-sportello') { suona('si'); scrivi(`Giusto: ${SPORTELLI[e.sportello].nome}. Che cosa serve?`, 'si'); guarda({ tipo: 'sportello', i: e.sportello }); }
    else if (e.tipo === 'sportello-sbagliato') {
      suona('no'); scuoti(caselle[e.sportello]); nota(e.id, `${SPORTELLI[e.sportello].breve} non è lo sportello giusto`);
      scrivi(`Non qui: ${SPORTELLI[e.sportello].breve} si occupa di ${SPORTELLI[e.sportello].fa}. Provane un altro.`, 'no');
    } else if (e.tipo === 'documento-giusto') {
      if (r) risolte.push(r.id);
      suona('si'); scrivi(`Sì, serve: ${DOCUMENTI[e.documento].nome.toLowerCase()}. Il Polpo lavora con tre braccia; intanto servi qualcun altro.`, 'si'); prossimoFuoco();
    } else if (e.tipo === 'documento-sbagliato') {
      const niente = e.documento === 'niente';
      nota(e.id, niente ? 'qui un documento ci vuole' : `${DOCUMENTI[e.documento].nome}: non serve`);
      suona('no'); scuoti(banco); bancoOra = '';
      scrivi(niente ? 'Qui un documento ci vuole: non basta la firma. Scegli quale.' : r.serve === 'niente'
        ? `Fermo: «${DOCUMENTI[e.documento].nome}» non si può chiedere. Lo dichiara la persona, o lo sa già un ufficio.` : `«${DOCUMENTI[e.documento].nome}» non serve per questa pratica. Prova con un altro.`, 'no');
    } else if (e.tipo === 'pronta') { suona('serie'); }
    else if (e.tipo === 'acqua') { suona('si'); scrivi('Un bicchiere d\'acqua: la persona si calma. Il braccio torna libero fra tre secondi.', 'si'); }
    else if (e.tipo === 'servita') servita(e, r);
    else if (e.tipo === 'via') {
      suona('no'); nota(e.id, 'se n\'è andata: ha aspettato troppo');
      scrivi(`Una persona se n'è andata: ha aspettato troppo. Ne restano ${Math.max(0, stato.vite)} prima che l'ufficio chiuda.`, 'no');
      if (fuocoPerso()) prossimoFuoco();
    } else if (e.tipo === 'turno') {
      if (e.perfetto) { annuncioGrande(palco, `Turno perfetto! +${BONUS_TURNO}`); coriandoli(...centro(scena), 36); suona('premio'); }
      fuoco = null;
    } else if (e.tipo === 'apre') {
      fuoco = null; bancoOra = '';
      annuncioGrande(palco, LIVELLI[e.turno + 1]); suona('serie');
      scrivi(`Apre un altro sportello: ${SPORTELLI[TURNI[e.turno].sportelli - 1].nome}, per ${SPORTELLI[TURNI[e.turno].sportelli - 1].fa}.`, 'forse');
    } else if (e.tipo === 'fine') { inCorso = false; setTimeout(fine, meno ? 0 : 900); }
  }
  if (fuocoPerso()) prossimoFuoco();
}

function nota(id, che) {
  let x = errori.find((y) => y.id === id);
  if (!x) { x = { id, che: [] }; errori.push(x); }
  if (!x.che.includes(che)) x.che.push(che);
  ultimaSpiega = id;
}

function servita(e, r) {
  const el = caselle[e.sportello], [x, y] = centro(el);
  const t = document.createElement('span');
  t.className = `timbrone${e.voci.sola ? ' oro' : ''}`; t.setAttribute('aria-hidden', 'true');
  t.innerHTML = `${e.voci.sola ? 'Una volta<br>sola' : 'Fatto'}<b>+${e.guadagno}</b>`;
  el.appendChild(t); setTimeout(() => t.remove(), 1200);
  if (e.vita) { annuncioGrande(palco, `${stato.serie} di fila: il Polpo ti ridà una vita!`); coriandoli(x, y, 26); suona('premio'); }
  else if (e.voci.raffica) { annuncioGrande(palco, 'Timbri a raffica! +5'); suona('serie'); }
  else if (e.voci.sola) { coriandoli(x, y, 12); suona('serie'); }
  else suona('si');
  scrivi(`${e.voci.sola ? 'Una volta sola! ' : 'Fatto. '}+${e.guadagno}. ${r.perche}`, 'si');
  if (fuocoPerso()) prossimoFuoco();
}

// ---------------------------------------------------------------- che cosa c'è sul banco

const fuocoPerso = () => !fuoco || (fuoco.tipo === 'persona' ? !stato.sala.some((p) => p.id === fuoco.id) : stato.sportelli[fuoco.i]?.fase !== 'documento');
function guarda(f) { fuoco = f; }
function prossimoFuoco() {
  const i = stato.sportelli.findIndex((x) => x?.fase === 'documento');
  if (i >= 0) return guarda({ tipo: 'sportello', i });
  const p = [...stato.sala].sort((a, b) => a.pazienza - b.pazienza)[0];
  guarda(p ? { tipo: 'persona', id: p.id } : null);
}

/** Toccare uno sportello fa la cosa utile in quel momento: manda la persona, apre il vassoio o timbra. */
function toccaSportello(i) {
  if (!inCorso || pausa || stato.calma > 0) return;
  const x = stato.sportelli[i];
  if (x?.fase === 'timbro') { fai('t', i); return; }
  if (x?.fase === 'documento' && !(fuoco?.tipo === 'persona')) { guarda({ tipo: 'sportello', i }); disegna(); return; }
  if (x?.fase === 'documento') { guarda({ tipo: 'sportello', i }); scrivi('C\'è una persona che aspetta il documento: scegli dal vassoio.', ''); disegna(); return; }
  if (x) { rifiuta('non-pronta', ['t', i]); return; }
  if (i >= aperti(stato)) { rifiuta('chiuso', ['m', 0, i]); return; }
  const id = fuoco?.tipo === 'persona' ? fuoco.id : [...stato.sala].sort((a, b) => a.pazienza - b.pazienza)[0]?.id;
  if (id === undefined) { scrivi('Sala vuota: tira il fiato, arriva qualcuno.', ''); return; }
  if (fuoco?.tipo !== 'persona') { guarda({ tipo: 'persona', id }); disegna(); return; } // prima leggi che cosa chiede
  fai('m', id, i);
}

// ---------------------------------------------------------------- disegno

function disegna() {
  if (!stato) return;
  $('#punti').textContent = stato.punti;
  $('#sa-serviti').textContent = `${stato.serviti}/${PERSONE}`;
  $('#vite').textContent = '♥'.repeat(Math.max(0, stato.vite)) + '♡'.repeat(Math.max(0, VITE - stato.vite));
  $('#vite').setAttribute('aria-label', `${stato.vite} vite su ${VITE}`);
  $('#serie').textContent = stato.serie >= 2 ? `serie ${stato.serie}${stato.serie >= 2 ? ' +5' : ''}` : '';
  $('#fase').textContent = stato.calma > 0 ? 'pausa caffè' : TURNI[stato.turno].nome.toLowerCase();
  const libere = bracciaLibere(stato);
  if ($('#sa-libere').dataset.n !== String(libere)) {
    $('#sa-libere').dataset.n = libere; $('#sa-libere').dataset.poche = libere < BRACCIA_PRATICA ? '1' : '';
    $('#sa-libere').innerHTML = `<b>${libere}</b> ${libere === 1 ? 'braccio libero' : 'braccia libere'}`;
  }
  disegnaSportelli(); disegnaSala(); disegnaBanco(); disegnaBraccia();
}

function disegnaSportelli() {
  const n = aperti(stato), mirabile = fuoco?.tipo === 'persona' && !stato.calma;
  caselle.forEach((el, i) => {
    const x = stato.sportelli[i], s = SPORTELLI[i];
    const firma = `${i < n ? 'si' : stato.turno}|${x ? `${x.id}${x.fase}` : ''}`;
    if (el.dataset.firma !== firma) {
      el.dataset.firma = firma; el.dataset.fase = i >= n ? 'chiuso' : x ? x.fase : 'vuoto';
      const dentro = el.querySelector('.s-dentro');
      dentro.innerHTML = i >= n ? `<span class="s-serranda">${stato.turno + 1 < TURNI.length && TURNI.findIndex((t) => t.sportelli > i) === stato.turno + 1 ? 'apre al prossimo turno' : 'chiuso'}</span>`
        : !x ? '<span class="s-libero">libero</span>'
          : `<span class="s-chi" data-umore="si">${ritratto(x.id)}</span><span class="s-fase">${x.fase === 'documento' ? '❓<small>che serve?</small>' : x.fase === 'lavora' ? '<i class="s-giro"></i><small>ci lavora</small>' : '<span class="s-timbro"></span><small>timbra!</small>'}</span>`;
      el.setAttribute('aria-label', `Sportello ${i + 1}, ${s.nome}: ${i >= n ? 'chiuso' : !x ? 'libero' : x.fase === 'documento' ? `una persona aspetta: «${frase(x.id)}»` : x.fase === 'lavora' ? 'il Polpo ci lavora' : 'pratica pronta, da timbrare'}`);
    }
    el.dataset.mira = mirabile && i < n && !x ? '1' : '';
    el.dataset.fuoco = fuoco?.tipo === 'sportello' && fuoco.i === i ? '1' : '';
    if (!x) return;
    if (x.fase === 'lavora') el.style.setProperty('--fatto', (1 - x.resta / (TURNI[persona(stato, x.id).turno].lavoro * PASSI_AL_SECONDO)).toFixed(3));
    else { const f = Math.max(0, x.pazienza / pazienzaMassima(stato, x.id)); el.querySelector('.s-chi').dataset.umore = umore(f); el.style.setProperty('--pazienza', f.toFixed(3)); }
  });
}

function disegnaSala() {
  const vivi = new Set(stato.sala.map((p) => String(p.id)));
  for (const el of [...sala.children]) if (!vivi.has(el.dataset.id) && el.dataset.id) el.remove();
  stato.sala.forEach((p) => {
    let el = sala.querySelector(`[data-id="${p.id}"]`);
    if (!el) {
      el = document.createElement('button'); el.type = 'button'; el.className = 'in-fila entra'; el.dataset.id = p.id;
      el.innerHTML = `${ritratto(p.id)}<i class="f-pazienza"></i><span class="f-avviso" aria-hidden="true">!</span>`;
      sala.appendChild(el);
    }
    const f = Math.max(0, p.pazienza / pazienzaMassima(stato, p.id)), u = umore(f);
    el.style.setProperty('--pazienza', f.toFixed(3));
    if (el.dataset.umore !== u) { el.dataset.umore = u; el.setAttribute('aria-label', `In fila, ${nomeUmore[u]}: «${frase(p.id)}»`); }
    el.setAttribute('aria-pressed', String(fuoco?.tipo === 'persona' && fuoco.id === p.id));
  });
  sala.dataset.vuota = stato.sala.length ? '' : '1';
}

function disegnaBanco() {
  const calma = stato.calma > 0;
  const chiave = calma ? `calma${stato.turno}` : !fuoco ? 'vuoto' : fuoco.tipo === 'persona' ? `p${fuoco.id}${stato.sala.find((p) => p.id === fuoco.id)?.acqua}` : `s${fuoco.i}-${stato.sportelli[fuoco.i]?.id}-${stato.sportelli[fuoco.i]?.provati.length}`;
  if (calma && $('#sa-conto')) $('#sa-conto').textContent = Math.ceil(stato.calma / PASSI_AL_SECONDO / ritmo());
  if (chiave === bancoOra) return;
  bancoOra = chiave;
  if (calma) {
    const r = ultimaSpiega === null ? null : richiesta(stato, ultimaSpiega);
    const testo = r ? `<p class="b-frase">«${esc(frase(ultimaSpiega))}»</p><p>${esc(r.perche)} ${fonti(r)}</p>`
      : `<p>Un ufficio pubblico non può chiederti certificati: nascita, residenza, famiglia e reddito li dichiari tu con una firma, o li chiede lui a chi li ha. ${linkNorma('dpr445_40')}</p>`;
    banco.innerHTML = `<div class="b-calma"><p class="b-titolo">☕ Un momento di calma</p>${testo}<button type="button" class="btn btn-primario" data-azione="riapri"><span>Riapri subito (<span id="sa-conto">${Math.ceil(stato.calma / PASSI_AL_SECONDO / ritmo())}</span>)</span></button></div>`;
    ultimaSpiega = null; return;
  }
  if (!fuoco) { banco.innerHTML = '<p class="b-vuoto">Sala vuota. Il Polpo sistema le penne.</p>'; return; }
  if (fuoco.tipo === 'persona') {
    const p = stato.sala.find((y) => y.id === fuoco.id);
    banco.innerHTML = `<div class="b-fumetto"><p class="b-frase">«${esc(frase(fuoco.id))}»</p></div>
      <div class="b-riga"><span class="b-aiuto">A quale sportello? Toccalo, o trascina lì la persona.</span>${p?.acqua ? '' : '<button type="button" class="b-acqua" data-azione="acqua">💧 Acqua</button>'}</div>`;
    $('#sa-voce').textContent = `«${frase(fuoco.id)}» A quale sportello?`;
    return;
  }
  const x = stato.sportelli[fuoco.i], v = persona(stato, x.id).vassoio, tasti = ['A', 'S', 'D'];
  banco.innerHTML = `<p class="b-domanda"><b>${esc(SPORTELLI[fuoco.i].breve)}</b> «${esc(frase(x.id))}»</p>
    <div class="vassoio" role="group" aria-label="Che cosa serve?">${v.map((d, k) => `<button type="button" class="foglio" data-doc="${k}" ${x.provati.includes(d) ? 'disabled' : ''}><span class="f-ic" aria-hidden="true">${DOCUMENTI[d].icona}</span><span>${esc(DOCUMENTI[d].nome)}</span><kbd>${tasti[k]}</kbd></button>`).join('')}
    <button type="button" class="foglio niente" data-azione="niente" ${x.provati.includes('niente') ? 'disabled' : ''}><span class="f-ic" aria-hidden="true">✍️</span><span><b>Niente carte</b><small>basta la firma, o lo sa già un ufficio</small></span><kbd>F</kbd></button></div>`;
  $('#sa-voce').textContent = `Che cosa serve? ${v.map((d, k) => `${tasti[k]}: ${DOCUMENTI[d].nome}`).join('. ')}. F: niente carte.`;
}

const linkNorma = (k) => `<a href="${esc(NORME[k].url)}" target="_blank" rel="noopener">${esc(NORME[k].titolo)}</a>`;
const fonti = (r) => `(${r.norme.map(linkNorma).join('; ')})`;

// ---------------------------------------------------------------- le otto braccia

const misure = { l: 0, a: 0, corpo: [0, 0], porte: [], sala: [0, 0] };
function misura() {
  const q = scena.getBoundingClientRect();
  if (!q.width) return;
  misure.l = q.width; misure.a = q.height;
  tela.setAttribute('viewBox', `0 0 ${q.width} ${q.height}`);
  const c = $('#sa-corpo').getBoundingClientRect();
  misure.corpo = [c.left - q.left + c.width / 2, c.top - q.top + c.height * 0.62, c.width / 2];
  misure.porte = caselle.map((el) => { const r = el.getBoundingClientRect(); const sinistra = r.left - q.left < q.width / 2 - 20; return [sinistra ? r.right - q.left + 1 : r.left - q.left - 1, r.top - q.top + r.height / 2, sinistra ? -1 : 1]; });
}
new ResizeObserver(misura).observe(scena);

/** Un braccio dal corpo a un punto, con l'onda di chi lavora. Le punte porgono fogli, mai persone. */
function braccio(x0, y0, x1, y1, onda, punta, cl) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const a = [x0 + dx * 0.35 + nx * onda, y0 + dy * 0.35 + ny * onda], b = [x0 + dx * 0.7 - nx * onda, y0 + dy * 0.7 - ny * onda];
  const p = `M${x0.toFixed(1)} ${y0.toFixed(1)} C${a.map((v) => v.toFixed(1)).join(' ')} ${b.map((v) => v.toFixed(1)).join(' ')} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  return `<path class="br ${cl}" d="${p}"/><path class="ve" d="${p}"/>${punta ? `<text class="pu" x="${x1.toFixed(1)}" y="${(y1 + 5).toFixed(1)}">${punta}</text>` : ''}`;
}

function disegnaBraccia() {
  if (!misure.l) misura();
  const [cx, cy, r] = misure.corpo, t = meno ? 0 : stato.t / 10 + resto / 10, pezzi = [];
  let usate = 0;
  stato.sportelli.forEach((x, i) => {
    if (!x) return;
    const [px, py, verso] = misure.porte[i], quante = x.fase === 'documento' ? 1 : BRACCIA_PRATICA;
    for (let k = 0; k < quante; k++) {
      const su = (k - (quante - 1) / 2) * 20, lavora = x.fase === 'lavora' ? Math.sin(t * 9 + k * 2) * 4 : 0;
      pezzi.push(braccio(cx + verso * r * 0.5, cy + (i >> 1) * 3 - 4 + k * 2, px - verso * (x.fase === 'documento' ? 3 : 11), py + su + lavora, 10 + Math.sin(t * 2 + i + k) * 5, x.fase === 'documento' ? '' : ['✏️', '📄', x.fase === 'timbro' ? '📮' : '📎'][k], 'al-lavoro'));
      usate += 1;
    }
  });
  stato.acqua.forEach((_, k) => { pezzi.push(braccio(cx + (k % 2 ? -10 : 10), cy + r * 0.4, cx + (k % 2 ? -26 : 26), misure.a - 6, 8, '💧', 'al-lavoro')); usate += 1; });
  for (let k = 0; k < BRACCIA - usate; k++) { // le braccia libere stanno a raggiera sotto la testa
    const ang = Math.PI * (0.08 + 0.84 * ((k + 0.5) / Math.max(1, BRACCIA - usate))), l = r * 1.02;
    pezzi.push(braccio(cx + Math.cos(ang) * r * 0.45, cy + r * 0.18, cx + Math.cos(ang) * l, cy + r * 0.3 + Math.sin(ang) * l * 0.95, 6 + Math.sin(t * 1.6 + k) * 4, '', 'libero'));
  }
  tela.innerHTML = pezzi.join('');
  $('#sa-corpo').dataset.umore = bracciaLibere(stato) < BRACCIA_PRATICA ? 'pieno' : 'sereno';
}

// ---------------------------------------------------------------- fine, pausa

function fine() {
  $('#fine-punti').textContent = stato.punti;
  $('#t-fine').textContent = stato.vite > 0 ? 'Si chiude: giornata finita' : 'Ufficio chiuso: troppa gente se n\'è andata';
  $('#fine-dettaglio').textContent = `${stato.serviti} persone aiutate su ${PERSONE} · ${stato.sole} «una volta sola» · serie migliore ${stato.migliore}${stato.turniPerfetti ? ` · turni perfetti ${stato.turniPerfetti}` : ''}`;
  chiudiPartita({ gioco: GIOCO, punti: stato.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE,
    guadagnate: medaglieGuadagnate(stato), soglie: TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: risolte } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { mosse } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  $('#condividi').textContent = 'Sfida un amico';
  $('#fine-errori').innerHTML = errori.length ? errori.map(({ id, che }) => {
    const r = richiesta(stato, id), s = SPORTELLI.find((x) => x.id === r.sportello);
    return `<li><b>«${esc(frase(id))}»</b> ${esc(che.join('; '))}. Andava così: <b>${esc(s.nome)}</b>, ${r.serve === 'niente' ? 'niente carte' : esc(DOCUMENTI[r.serve].nome)}. ${esc(r.perche)} ${fonti(r)}</li>`;
  }).join('') : '<li>Nessun errore: nessuno è tornato a casa a mani vuote.</li>';
  tavolo.hidden = true; $('#fine').hidden = false;
  $('#rigioca').focus({ preventScroll: true });
  $('.barra-gioco').scrollIntoView({ block: 'start' });
}

function mettiPausa(si) {
  if (!inCorso || pausa === si) return;
  pausa = si; $('#sa-pausa').hidden = !si; annullaTrascina();
  if (si) $('#sa-riprendi').focus({ preventScroll: true }); else { ultimo = performance.now(); resto = 0; }
}

// ---------------------------------------------------------------- comandi: tocco, trascinamento, tastiera

caselle.forEach((el, i) => el.addEventListener('click', () => toccaSportello(i)));
banco.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || Date.now() - lasciato < 50) return;
  if (b.dataset.doc !== undefined && fuoco?.tipo === 'sportello') fai('d', fuoco.i, +b.dataset.doc);
  else if (b.dataset.azione === 'niente' && fuoco?.tipo === 'sportello') fai('n', fuoco.i);
  else if (b.dataset.azione === 'acqua' && fuoco?.tipo === 'persona') fai('a', fuoco.id);
  else if (b.dataset.azione === 'riapri') fai('r');
});
sala.addEventListener('click', (e) => { const el = e.target.closest('.in-fila'); if (el && inCorso && !pausa) { guarda({ tipo: 'persona', id: +el.dataset.id }); disegna(); } });

// si trascinano le persone sugli sportelli e i documenti dal vassoio allo sportello che aspetta
palco.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.in-fila, .foglio');
  if (!el || el.disabled || !inCorso || pausa || e.button > 0) return;
  trascina = { el, x: e.clientX, y: e.clientY, id: e.pointerId, ombra: null };
  if (el.classList.contains('in-fila')) { guarda({ tipo: 'persona', id: +el.dataset.id }); disegna(); }
});
addEventListener('pointermove', (e) => {
  const t = trascina; if (!t || e.pointerId !== t.id) return;
  if (!t.ombra) {
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8) return;
    t.ombra = t.el.cloneNode(true); t.ombra.classList.add('ombra'); t.ombra.removeAttribute('data-id'); t.ombra.setAttribute('aria-hidden', 'true');
    t.ombra.style.width = `${t.el.offsetWidth}px`; palco.appendChild(t.ombra); t.el.classList.add('sollevato');
  }
  const q = palco.getBoundingClientRect();
  t.ombra.style.left = `${e.clientX - q.left}px`; t.ombra.style.top = `${e.clientY - q.top}px`;
  const sopra = sotto(e); caselle.forEach((c) => { c.dataset.sopra = c === sopra ? '1' : ''; });
});
function sotto(e) {
  const c = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.sportello');
  return c || null;
}
function annullaTrascina() {
  if (!trascina) return;
  trascina.ombra?.remove(); trascina.el.classList.remove('sollevato'); caselle.forEach((c) => { c.dataset.sopra = ''; });
  if (trascina.ombra) lasciato = Date.now();
  trascina = null;
}
addEventListener('pointerup', (e) => {
  const t = trascina; if (!t || e.pointerId !== t.id) return;
  const c = t.ombra ? sotto(e) : null, i = caselle.indexOf(c), el = t.el;
  annullaTrascina();
  if (i < 0) return;
  if (el.classList.contains('in-fila')) {
    if (i >= aperti(stato)) rifiuta('chiuso', ['m', 0, i]); else fai('m', +el.dataset.id, i);
  } else if (fuoco?.tipo === 'sportello') {
    if (i !== fuoco.i) { scrivi(`Questo vassoio è per ${SPORTELLI[fuoco.i].breve}: porta lì il documento.`, 'forse'); return; }
    if (el.dataset.doc !== undefined) fai('d', i, +el.dataset.doc); else fai('n', i);
  }
});
addEventListener('pointercancel', annullaTrascina);

document.addEventListener('keydown', (e) => {
  if (!inCorso || e.altKey || e.ctrlKey || e.metaKey || e.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { mettiPausa(!pausa); e.preventDefault(); return; }
  if (pausa) return;
  if (k === 'enter' && stato.calma > 0 && !e.target.closest('button, a')) { fai('r'); e.preventDefault(); }
  else if (/^[1-6]$/.test(k)) { toccaSportello(+k - 1); e.preventDefault(); }
  else if ((k === 'arrowright' || k === 'arrowleft') && stato.sala.length) {
    const i = stato.sala.findIndex((p) => fuoco?.tipo === 'persona' && p.id === fuoco.id), n = stato.sala.length;
    guarda({ tipo: 'persona', id: stato.sala[i < 0 ? 0 : (i + (k === 'arrowright' ? 1 : n - 1)) % n].id }); disegna(); e.preventDefault();
  } else if (fuoco?.tipo === 'sportello' && 'asd'.includes(k) && persona(stato, stato.sportelli[fuoco.i].id).vassoio['asd'.indexOf(k)]) { fai('d', fuoco.i, 'asd'.indexOf(k)); e.preventDefault(); }
  else if (fuoco?.tipo === 'sportello' && k === 'f') { fai('n', fuoco.i); e.preventDefault(); }
  else if (fuoco?.tipo === 'persona' && k === 'b') { fai('a', fuoco.id); e.preventDefault(); }
});

document.addEventListener('visibilitychange', () => { if (document.hidden) mettiPausa(true); });
$('#pausa').addEventListener('click', () => mettiPausa(!pausa));
$('#sa-riprendi').addEventListener('click', () => mettiPausa(false));
$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Sportello aperto', testo: testoCondivisione(stato), punti: stato.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));

if (location.hash === '#prova') { // per le prove nel browser: la mossa giusta adesso, e il tempo mandato avanti a mano
  window.sportelloProva = {
    stato: () => stato, seme: () => seme, mosse: () => mosse.map((m) => [...m]), fuoco: () => fuoco, fai,
    avanti(n) { for (let i = 0; i < n && inCorso; i++) { stato = passo(stato); racconta(); } if (stato) disegna(); },
    richieste: RICHIESTE, calma: CALMA, sedie: SEDIE,
  };
}
