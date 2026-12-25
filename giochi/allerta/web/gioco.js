// Allerta: cosa fai adesso? L'interfaccia: tempo a passi fissi, dito, mouse e tastiera, schede fra un'emergenza e l'altra.
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le mosse.
import * as G from '../src/regole.js';
import { crea, disegna, azzera, posto, postoCosa, nodoSotto } from './scena.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono, striscia } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s);
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'allerta', TASTI = 'qwertyuiop';
const nomeDi = (id) => G.PERSONE.find((p) => p.id === id).nome;

const palco = $('.palco-allerta'), svg = $('#al-svg'), scheda = $('#al-scheda');
let modo = 'libera', seme = '', s = null, fasi = [[]], scelta = null, gira = false, pausa = false, ultimo = 0, resto = 0, trascina = null, aiuti = 0;
$('#piano').checked = meno;
crea(svg);
// la raccolta: le regole di protezione civile messe in pratica in tutte le partite
const RACCOLTA = { totale: Object.keys(G.REGOLE).length, cosa: 'regole di protezione civile messe in pratica', valide: Object.keys(G.REGOLE) };
const sfida = preparaApertura({ gioco: GIOCO, catalogo: G.MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
inTesta(GIOCO, $('#in-testa'));

// ---------------------------------------------------------------- partita

function nuovaPartita(m = modo) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  s = G.nuovoStato(G.preparaPartita(seme), $('#piano').checked);
  fasi = [[]]; scelta = null; aiuti = 0; azzera();
  $('#apertura').hidden = true; $('#fine').hidden = true; $('.al-tavolo').hidden = false;
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
  mostraPace();
}

function mostraScheda(html, bottone, poi) {
  gira = false;
  scheda.innerHTML = `${html}<button type="button" class="btn btn-primario" id="al-via">${bottone}</button>`;
  scheda.hidden = false; scheda.scrollTop = 0;
  $('#al-via').addEventListener('click', () => { scheda.hidden = true; poi(); });
  $('#al-via').focus({ preventScroll: true });
  aggiorna();
}
function parti() { pausa = false; ultimo = performance.now(); resto = 0; if (!gira) { gira = true; requestAnimationFrame(ciclo); } svg.focus({ preventScroll: true }); }

function mostraPace() {
  const r = s.partita.turni.map((t) => G.SCENARI[t.id]);
  mostraScheda(`<p class="al-occhiello">In tempo di pace</p><h3>Prepara la casa</h3>
    <p>Oggi non succede niente: è il momento giusto. Questa casa corre quattro rischi, e arriveranno tutti:</p>
    <ul class="al-rischi">${r.map((x) => `<li><span aria-hidden="true">${x.icona}</span> ${esc(x.nome)}</li>`).join('')}</ul>
    <p>Tocca le cose da sistemare. Il Polpo ne fa una per volta e il tempo non basta per tutte: <b>scegli quelle che servono contro questi rischi</b>.</p>`, 'Comincia', parti);
}

const COLORI = { rossa: 'allerta rossa', arancione: 'allerta arancione', nessuna: 'nessuna allerta', alta: 'pericolosità alta', caldo: 'caldo: rischio elevato' };
function mostraEmergenza() {
  s = G.avanti(s); fasi.push([]); scelta = null; azzera();
  const S = G.scenario(s);
  mostraScheda(`<p class="al-occhiello">${esc(G.LIVELLI[s.turno])}</p><h3><span aria-hidden="true">${S.icona}</span> ${esc(S.nome)}</h3>
    <p class="al-colore" data-colore="${S.allerta.colore}"><b>${esc(COLORI[S.allerta.colore])}</b> ${esc(S.allerta.da)}.</p>
    <p>${esc(S.testo)}</p><p><b>${esc(S.consiglio)}</b></p>
    ${s.turno === 0 ? '<ol class="al-come"><li><b>Fumetto?</b> Se l\'idea è sbagliata tocca la persona: si ferma. Se è buona, lasciala fare.</li><li><b>Trascina</b> una persona nella stanza sicura (o tocca lei, poi la stanza).</li><li><b>Tocca un oggetto</b>: ci va chi è più vicino. Ma non tutti vanno toccati.</li></ol>' : ''}`,
  'Via!', () => { annuncioGrande(palco, `${S.icona} ${S.nome}`); parti(); });
}

/** Il segno segue la regola, non l'errore: ✓ da fare, ! attenzione (il testo dice già «non» o «evita»). */
const riga = (id) => `<li class="${G.REGOLE[id].verso}"><b>${G.REGOLE[id].verso === 'si' ? 'Da fare' : 'Attenzione'}</b> ${voce(id)}</li>`;
const voce = (id) => { const r = G.REGOLE[id], f = G.FONTI[r.fonte]; return `${esc(r.testo)} <a href="${esc(f.url)}" target="_blank" rel="noopener">Fonte</a>`; };
function mostraRiassunto() {
  const c = s.riassunti.at(-1), S = G.SCENARI[c.id], tutti = c.salvi === c.persone;
  const err = c.errori.slice(0, 5), man = c.mancate.slice(0, 3), giuste = c.giuste.slice(0, 3);
  if (tutti && !c.soccorsi) { suona('premio'); const b = palco.getBoundingClientRect(); coriandoli(b.left + b.width / 2, Math.max(80, b.top + 140), 30); } else suona(c.salvi ? 'serie' : 'no');
  mostraScheda(`<p class="al-occhiello">${S.icona} ${esc(S.nome)}: com'è andata</p>
    <h3>${tutti ? 'Tutti al sicuro!' : `${c.salvi} al sicuro su ${c.persone}`}</h3>
    <p>${c.punti > 0 ? '+' : c.punti < 0 ? '−' : ''}${Math.abs(c.punti)} punti${c.soccorsi ? ` · il Polpo è intervenuto ${c.soccorsi === 1 ? 'una volta' : `${c.soccorsi} volte`}` : ''}${c.bonus ? ` · ${c.bonus} di premio finale` : ''}</p>
    ${err.length ? `<p class="al-et2">Da ricordare</p><ul class="al-regole">${err.map(riga).join('')}</ul>` : ''}
    ${man.length ? `<p class="al-et2">Mancava ancora</p><ul class="al-regole">${man.map(riga).join('')}</ul>` : ''}
    ${!err.length && !man.length ? `<p class="al-et2">Hai fatto bene a ricordare</p><ul class="al-regole">${giuste.map(riga).join('')}</ul>` : ''}`,
  G.finita(s) ? 'Vedi il risultato' : 'Avanti', () => (G.finita(s) ? fine() : mostraEmergenza()));
}

// ---------------------------------------------------------------- il tempo

function ciclo(ora) {
  if (!gira || pausa) return;
  resto += Math.min(250, ora - ultimo); ultimo = ora;
  const ms = 1000 / G.PASSI;
  while (resto >= ms && gira) { resto -= ms; unPasso(); }
  if (!gira) return;
  disegna(svg, s, { scelta, meno, extra: resto / ms, trascina: filo() });
  requestAnimationFrame(ciclo);
}
function unPasso() {
  const fase = s.fase;
  s = G.passo(s);
  s.eventi.forEach(evento);
  if (scelta && !s.persone.some((p) => p.id === scelta && !p.polpo)) scelta = null;
  aggiorna();
  if (s.fase !== fase) {
    gira = false; scelta = null; trascina = null;
    if (fase === 'pace') { suona('serie'); setTimeout(mostraEmergenza, 500); } else setTimeout(mostraRiassunto, meno ? 200 : 700);
  }
}

const TONO = { si: 'si', no: 'no', forse: 'forse' };
function di(testo, tono) { const e = $('#esito'); e.textContent = testo; e.dataset.tono = TONO[tono] || ''; }
function vola(nodo, testo, tono) {
  const [x, y] = postoCosa(nodo), t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('x', x); t.setAttribute('y', y + 30); t.setAttribute('class', `volo ${tono}`); t.textContent = testo;
  svg.querySelector('#al-voli').appendChild(t); setTimeout(() => t.remove(), 1100);
}
function evento(e) {
  const p = e.p ? nomeDi(e.p) : '', segno = e.punti > 0 ? `+${e.punti}` : e.punti < 0 ? `−${-e.punti}` : '', r = e.regola ? G.REGOLE[e.regola].testo : '';
  if (segno && e.nodo) vola(e.nodo, segno, e.tono);
  if (e.tipo === 'idea') { di(`${p}: «${e.testo}» Buona idea o da fermare?`, 'forse'); return; }
  if (e.tipo === 'soccorso') { suona('no'); di(`${e.testo}. Il Polpo lancia il salvagente a ${p}. ${r}`, 'no'); return; }
  if (e.tipo === 'fine-scossa') { suona('serie'); annuncioGrande(palco, 'La scossa è finita'); di('La scossa è finita. Prima di uscire: cosa si chiude? Poi tutti all\'area di attesa.', 'forse'); return; }
  if (e.tipo === 'fine-turno') return;
  if (e.tono === 'no') { suona('no'); di(`${e.testo}. ${r}`, 'no'); return; }
  if (e.tono === 'forse') { di(e.testo, 'forse'); return; }
  suona(s.serie && s.serie % 5 === 0 ? 'serie' : 'si');
  if (s.serie && s.serie % 5 === 0 && e.tipo !== 'pronto') annuncioGrande(palco, `${s.serie} giuste di fila!`);
  di(e.tipo === 'ferma' ? `${p} si ferma. ${r}` : e.tipo === 'pronto' ? `Fatto. ${e.testo}` : `${e.testo}: ${segno}.`, 'si');
}

// ---------------------------------------------------------------- comandi

function fai(cmd, altrimenti) {
  if (!gira || pausa) return false;
  const x = G.comanda(s, cmd);
  if (!x) { if (altrimenti) di(altrimenti, 'forse'); return false; }
  fasi.at(-1).push([s.t, ...cmd]); s = x; s.eventi.forEach(evento); s = { ...s, eventi: [] };
  aggiorna(); return true;
}
function toccaPersona(id) {
  const p = s.persone.find((x) => x.id === id); if (!p || p.polpo) return;
  if (p.compito?.tipo === 'idea') { fai(['f', id]); if (scelta === id) scelta = null; aggiorna(); return; }
  scelta = scelta === id ? null : id;
  if (scelta && aiuti < 3) { aiuti += 1; di(`${nomeDi(id)} ti ascolta: tocca la stanza dove deve andare.`, ''); }
  aggiorna();
}
function toccaCosa(id) {
  if (s.fase === 'pace') { if (fai(['r', id])) di(`Il Polpo ci pensa: ${G.PREPARATIVI.find((p) => p.id === id).nome.toLowerCase()}.`, ''); else di('Il Polpo ha già due cose in lista: un attimo.', 'forse'); return; }
  const c = G.cose(s).find((x) => x.id === id), chi = scelta; if (!c || c.fatta) return;
  scelta = null;
  const leo = c.adulti && chi === 'leo';
  if (!fai(['o', id, chi && !leo ? chi : '-'], 'Nessuno è libero in questo momento.')) { aggiorna(); return; }
  if (leo) di('Leo è piccolo: ci va un adulto.', 'forse');
  else { const p = s.persone.find((x) => x.compito?.cosa === id && x.compito.tipo === 'ordine'); if (p) di(`${nomeDi(p.id)}: ${c.nome.toLowerCase()}…`, ''); }
}
function toccaStanza(n, chi = scelta) {
  if (s.fase !== 'scenario' || !n) return;
  scelta = null;
  if (chi) { if (fai(['p', chi, n])) di(`${nomeDi(chi)} va: ${G.NOMI[n]}.`, ''); } else if (n === 'attesa') fai(['p', '-', n], 'Nessuno è libero in questo momento.');
  else di('Tocca prima una persona, poi la stanza. Oppure trascinala.', '');
  aggiorna();
}

const punto = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
function personaSotto(x, y) {
  let m = null, best = 31;
  for (const p of s.persone) { if (p.polpo) continue; const [px, py, k] = posto(s, p), d = Math.hypot(px - x, (py - 24 * k - y) * 0.85); if (d < best) { best = d; m = p.id; } }
  return [m, best];
}
function cosaSotto(x, y) {
  const l = s.fase === 'pace' ? G.PREPARATIVI : G.cose(s); let m = null, best = 32;
  for (const c of l) { const [cx, cy] = postoCosa(c.nodo), d = Math.hypot(cx - x, cy - y); if (d < best) { best = d; m = c.id; } }
  return [m, best];
}
const filo = () => { if (!trascina?.vivo) return null; const p = s.persone.find((x) => x.id === trascina.p); if (!p) return null; const [x, y] = posto(s, p); return [x, y - 24, trascina.x, trascina.y]; };
svg.addEventListener('pointerdown', (e) => {
  if (!gira || pausa) return;
  e.preventDefault(); svg.focus({ preventScroll: true });
  const [x, y] = punto(e), f = e.target.closest?.('[data-ferma]');
  if (f) { fai(['f', f.dataset.ferma]); return; }
  const [p, dp] = s.fase === 'scenario' ? personaSotto(x, y) : [null, 99], [c, dc] = cosaSotto(x, y);
  trascina = { x0: x, y0: y, x, y, p: p && (dp <= dc || !c) ? p : null, c: c && (dc < dp || !p) ? c : null, vivo: false };
  try { svg.setPointerCapture(e.pointerId); } catch { /* dito già alzato */ }
});
svg.addEventListener('pointermove', (e) => {
  if (!trascina) return;
  [trascina.x, trascina.y] = punto(e);
  if (trascina.p && Math.hypot(trascina.x - trascina.x0, trascina.y - trascina.y0) > 16) trascina.vivo = true;
});
svg.addEventListener('pointerup', () => {
  const t = trascina; trascina = null;
  if (!t || !gira || pausa) return;
  if (t.vivo) return toccaStanza(nodoSotto(t.x, t.y), t.p);
  if (t.p && !(scelta && scelta !== t.p && t.c)) return toccaPersona(t.p);
  if (t.c) return toccaCosa(t.c);
  toccaStanza(nodoSotto(t.x, t.y));
});
svg.addEventListener('pointercancel', () => { trascina = null; });

document.addEventListener('keydown', (e) => {
  if (!s || $('.al-tavolo').hidden || e.altKey || e.ctrlKey || e.metaKey || !scheda.hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'p') { cambiaPausa(); e.preventDefault(); return; }
  if (!gira || pausa) return;
  const i = TASTI.indexOf(k);
  if (k.length === 1 && i >= 0) { const l = s.fase === 'pace' ? G.PREPARATIVI : elenco(); if (l[i]) (l[i].stanza ? toccaStanza(l[i].stanza) : toccaCosa(l[i].id)); e.preventDefault(); return; }
  if (s.fase !== 'scenario') return;
  if (/^[1-4]$/.test(k)) { const p = s.persone[+k - 1]; if (p) toccaPersona(p.id); e.preventDefault(); return; }
  if (k === ' ' && document.activeElement?.tagName !== 'BUTTON') { const p = s.persone.find((x) => x.compito?.tipo === 'idea'); if (p) toccaPersona(p.id); e.preventDefault(); return; }
  if (k === 'escape') { scelta = null; aggiorna(); return; }
  const d = { arrowleft: '<', arrowright: '>', arrowup: '^', arrowdown: 'v' }[k];
  if (d) {
    e.preventDefault();
    const p = s.persone.find((x) => x.id === scelta); if (!p) { di('Scegli prima una persona con i tasti da 1 a 4.', ''); return; }
    const n = G.accanto(p.meta || p.nodo, d); if (n) { const chi = scelta; if (fai(['p', chi, n])) di(`${nomeDi(chi)}: ${G.NOMI[n]}.`, ''); scelta = chi; aggiorna(); }
  }
});

function cambiaPausa(forza) {
  if (!gira && !pausa) return;
  pausa = forza ?? !pausa;
  if (pausa) mostraPausa(); else { scheda.hidden = true; ultimo = performance.now(); requestAnimationFrame(ciclo); }
}
function mostraPausa() {
  scheda.innerHTML = '<p class="al-occhiello">Pausa</p><h3>Tutto fermo</h3><p>Nella realtà non si può. Qui sì.</p><button type="button" class="btn btn-primario" id="al-via">Riprendi</button>';
  scheda.hidden = false;
  $('#al-via').addEventListener('click', () => { scheda.hidden = true; pausa = false; ultimo = performance.now(); requestAnimationFrame(ciclo); svg.focus({ preventScroll: true }); });
  $('#al-via').focus({ preventScroll: true });
}
$('#al-pausa').addEventListener('click', () => { if (gira && !pausa) cambiaPausa(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && gira && !pausa && location.hash !== '#prova') cambiaPausa(true); });

// ---------------------------------------------------------------- pannello a lato

/** Le cose dello scenario più l'area di attesa, nell'ordine dei tasti. */
const elenco = () => [...G.cose(s), { id: 'area', stanza: 'attesa', icona: '📍', nome: 'Area di attesa', nodo: 'attesa' }];
let firma = '';
function aggiorna() {
  if (!s) return;
  const secondi = Math.max(0, Math.ceil((G.durata(s) - s.t) / G.PASSI));
  $('#punti').textContent = s.punti;
  $('#tempo').textContent = ['pace', 'scenario'].includes(s.fase) ? secondi : 0;
  const v = Math.max(0, s.vite);
  if ($('#vite').dataset.v !== String(v)) { $('#vite').dataset.v = v; $('#vite').textContent = '♥'.repeat(v) + '♡'.repeat(G.VITE - v); $('#vite').setAttribute('aria-label', `${v} salvagenti su ${G.VITE}`); }
  $('#serie').textContent = s.serie >= 2 ? `serie ${s.serie}${s.serie >= 2 ? ' · +5' : ''}` : '';
  $('#fase').textContent = s.fase === 'pace' ? 'in tempo di pace' : `emergenza ${s.turno + 1} di ${G.TURNI}`;
  const l = s.fase === 'pace' ? G.PREPARATIVI.map((p) => ({ ...p, fatta: s.fatti.includes(p.id), ora: s.lavoro?.id === p.id, coda: s.coda.includes(p.id) })) : s.fase === 'scenario' ? elenco() : [];
  const nuova = JSON.stringify([seme, s.fase, s.turno, scelta, l.map((c) => [c.id, c.fatta, c.tardi, c.ora, c.coda]), s.persone.map((p) => [p.id, p.nodo, p.compito?.id, !!p.polpo, p.riparo, !!p.meta, G.idScenario(s) === 'caldo' && p.caldo > 70])]);
  if (nuova === firma) return; firma = nuova;
  if (s.fase === 'pace') {
    $('#al-capo').innerHTML = `<b>In tempo di pace</b> I rischi di questa casa: ${s.partita.turni.map((t) => `<span class="al-rischio">${G.SCENARI[t.id].icona}&nbsp; ${esc(G.SCENARI[t.id].nome)}</span>`).join(' ')}`;
  } else if (G.scenario(s)) { const S = G.scenario(s); $('#al-capo').innerHTML = `<b>${S.icona}&nbsp; ${esc(S.nome)}</b> <span class="al-colore" data-colore="${S.allerta.colore}">${esc(COLORI[S.allerta.colore])}</span>`; }
  const tiene = document.activeElement?.dataset?.k;
  $('#al-persone').innerHTML = s.fase === 'scenario' ? s.persone.map((p, i) => {
    const idea = p.compito?.tipo === 'idea' && G.scenario(s).idee.find((x) => x.id === p.compito.id);
    const st = p.polpo ? 'con il Polpo' : idea ? `«${idea.testo}»` : p.riparo ? 'al riparo' : G.idScenario(s) === 'caldo' && p.caldo > 70 ? 'ha troppo caldo!' : G.NOMI[p.nodo].split(',')[0];
    return `<button type="button" class="al-chip${idea ? ' idea' : ''}" data-k="p-${p.id}" data-p="${p.id}" aria-pressed="${scelta === p.id}" ${p.polpo ? 'disabled' : ''}><kbd>${i + 1}</kbd><b>${esc(nomeDi(p.id))}</b><small>${esc(st)}</small></button>`;
  }).join('') : '';
  $('#al-cose').innerHTML = l.map((c, i) => `<button type="button" class="al-cosa${c.fatta ? ' fatta' : ''}${c.tardi ? ' tardi' : ''}" data-k="c-${c.id}" ${c.stanza ? `data-n="${c.stanza}"` : `data-c="${c.id}"`} ${c.fatta || c.ora || c.coda ? 'aria-disabled="true"' : ''}><kbd>${TASTI[i].toUpperCase()}</kbd><span aria-hidden="true">${c.icona}</span> ${esc(c.nome)}${c.fatta ? ' ✓' : c.ora ? ' …' : c.coda ? ' (in lista)' : c.tardi ? ' (c\'è acqua)' : ''}</button>`).join('');
  if (tiene) document.querySelector(`[data-k="${tiene}"]`)?.focus({ preventScroll: true });
  if (!gira) disegna(svg, s, { scelta, meno });
}
$('#al-persone').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b && gira && !pausa) toccaPersona(b.dataset.p); });
$('#al-cose').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !gira || pausa || b.getAttribute('aria-disabled')) return; if (b.dataset.n) toccaStanza(b.dataset.n); else toccaCosa(b.dataset.c); });

// ---------------------------------------------------------------- fine

function fine() {
  const salvi = s.riassunti.reduce((n, c) => n + c.salvi, 0), tot = s.riassunti.reduce((n, c) => n + c.persone, 0);
  $('#fine-punti').textContent = s.punti;
  $('#fine-dettaglio').textContent = `${s.vite <= 0 ? 'Salvagenti finiti · ' : ''}${salvi} persone al sicuro su ${tot} · ${s.fermate} idee fermate in tempo · serie migliore ${s.migliore}`;
  chiudiPartita({ gioco: GIOCO, punti: s.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: G.MEDAGLIE, guadagnate: G.medaglieGuadagnate(s), soglie: G.TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: s.riassunti.flatMap((c) => c.giuste) } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { calma: s.calma, fasi } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  const err = [...new Set(s.riassunti.flatMap((c) => [...c.errori, ...c.mancate]))];
  $('#fine-errori').innerHTML = err.length ? err.map((x) => `<li><b>${esc(G.RISCHI[G.REGOLE[x].rischio])}, ${G.REGOLE[x].verso === 'si' ? 'da fare' : 'attenzione'}</b>: ${voce(x)}</li>`).join('') : '<li>Niente: in questa casa si dorme tranquilli.</li>';
  $('.al-tavolo').hidden = true; $('#fine').hidden = false; $('#esito').textContent = '';
  $('#rigioca').focus({ preventScroll: true });
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
}

$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Allerta: cosa fai adesso?', testo: `${G.testoCondivisione(s)}\n${striscia(s.riassunti.map((c) => (c.salvi >= c.persone ? true : c.salvi > 0 ? 'quasi' : false)))}\n`, punti: s.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));

if (location.hash === '#prova') { // per le prove nel browser: avanza anche se la scheda è nascosta
  window.allertaProva = { G, stato: () => s, seme: () => seme, partita: () => ({ calma: s.calma, fasi }), gioca: (x) => { nuovaPartita('libera'); seme = x; s = G.nuovoStato(G.preparaPartita(x), $('#piano').checked); fasi = [[]]; mostraPace(); },
    vai: (id, n) => { for (let i = 0; ; i++) { const k = G.preparaPartita(`v${i}`).turni.findIndex((x) => x.id === id); if (k < 0) continue; seme = `v${i}`; s = G.nuovoStato(G.preparaPartita(seme)); s.fase = 'attesa'; s.turno = k - 1; s.vite = 5; $('#apertura').hidden = true; $('.al-tavolo').hidden = false; mostraEmergenza(); scheda.hidden = true; gira = true; pausa = true; for (let j = 0; j < n; j++) { s = G.passo(s); s.eventi.forEach(evento); } aggiorna(); disegna(svg, s, { scelta, meno }); return [seme, s.t, s.punti, s.vite]; } },
    ferma: () => { pausa = true; }, fai, passi: (n) => { for (let i = 0; i < n && gira; i++) unPasso(); disegna(svg, s, { scelta, meno }); return [s.fase, s.t, s.punti, s.vite]; } };
}
