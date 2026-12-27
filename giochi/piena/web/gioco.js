// Allerta: la piena. L'interfaccia: il tempo a passi fissi, i pulsanti delle persone accanto al disegno (si gioca anche senza
// guardarlo), le schede fra una fase e l'altra. Tutto resta nel browser.
import * as R from '../src/regole.js';
import { creaScena } from './scena.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono } from '../../comune/premi.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GIOCO = 'piena';
const palco = $('.palco-piena'), scheda = $('#pi-scheda');
const nomeDi = (id) => R.PERSONE.find((p) => p.id === id).nome;
let modo = 'libera', seme = '', s = null, scena = null, gira = false, ultimo = 0, resto = 0, luceFermata = false, incontrate = [], visti = {};
$('#pi-calma').checked = meno;

// la raccolta: le regole messe in pratica in tutte le partite
const REG = [...new Set([...Object.values(R.IDEE), ...R.PREPARATIVI].map((x) => x.regola))];
const RACCOLTA = { totale: REG.length, cosa: 'regole messe in pratica', valide: REG };
const sfida = preparaApertura({ gioco: GIOCO, catalogo: R.MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });
const inCima = () => window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6 });

// ---------------------------------------------------------------- partita

function nuovaPartita(m = modo) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeNuovo();
  s = R.nuovoStato(R.preparaPartita(seme), $('#pi-calma').checked);
  luceFermata = false; incontrate = []; visti = {};
  $('#apertura').hidden = true; $('#fine').hidden = true; $('.pi-tavolo').hidden = false;
  if (!scena) scena = creaScena($('#pi-scena'), { suPersona: tocca, suPreparativo: prepara, fermo: meno });
  scena.azzera();
  $('#pi-perche').textContent = 'Qui il Polpo spiega il perché di ogni decisione.'; $('#pi-perche').dataset.tono = '';
  disegnaPulsanti(); aggiorna(); inCima();
  mostraScheda(`<p class="pi-occhiello">In tempo di pace</p><h3>Oggi il fiume è basso</h3>
    <p>È il momento giusto per prepararsi. Hai ${Math.round(R.durataPace(s) / R.PASSI)} secondi: il Polpo fa una cosa per volta, e il tempo non basta per tutte.</p>`, 'Comincia');
}

function mostraScheda(html, bottone) {
  gira = false;
  scheda.innerHTML = `<div>${html}<button type="button" class="btn btn-primario" id="pi-via">${bottone}</button></div>`;
  scheda.hidden = false;
  $('#pi-via').addEventListener('click', () => { scheda.hidden = true; parti(); });
  $('#pi-via').focus({ preventScroll: true });
}
function parti() { if (gira || !s || R.finita(s)) return; gira = true; ultimo = performance.now(); resto = 0; requestAnimationFrame(ciclo); }
function pausa() {
  if (!gira || !s || R.finita(s)) return;
  mostraScheda('<p class="pi-occhiello">In pausa</p><h3>L\'acqua aspetta</h3><p>Niente si muove finché non riprendi.</p>', 'Riprendi');
}

function ciclo(ora) {
  if (!gira) return;
  resto += Math.min(0.25, Math.max(0, ora - ultimo) / 1000) * R.PASSI; ultimo = ora;
  while (resto >= 1 && gira) { resto -= 1; unPasso(); }
  if (gira) requestAnimationFrame(ciclo);
}

function unPasso() {
  const fase = s.fase;
  s = R.passo(s);
  s.fatti.forEach(racconta);
  aggiorna();
  if (R.finita(s)) { gira = false; fine(); return; }
  if (fase === 'pace' && s.fase === 'piena') {
    suona('serie');
    mostraScheda(`<p class="pi-occhiello pi-rossa">Allerta rossa</p><h3>Il fiume sale</h3>
      <p>L'acqua arriva prima dove il terreno è più basso. Otto persone, ognuna con la sua idea.</p>
      <ol><li><b>Idea sbagliata?</b> Tocca la persona prima che parta: la fermi.</li><li><b>Idea giusta?</b> Lasciala fare.</li><li><b>Chi è in casa al piano terra</b> e non ha idee: toccalo, e sale di sopra.</li></ol>`, 'Sono pronto');
  }
}

function perche(tono, titolo, testo) { const el = $('#pi-perche'); el.dataset.tono = tono; el.innerHTML = `<b>${esc(titolo)}</b> ${esc(testo)}`; }
function incontra(regola, ok) { const x = incontrate.find((y) => y.regola === regola); if (x) x.ok = x.ok && ok; else incontrate.push({ regola, ok }); }

/** Quello che è appena successo: suoni, spiegazioni, annunci. */
function racconta(f) {
  const regola = f.regola && R.REGOLE[f.regola].testo, chi = f.chi && nomeDi(f.chi);
  if (f.tipo === 'preparato') { const x = R.PREPARATIVI.find((p) => p.id === f.id); suona('si'); perche('si', `${x.nome}: fatto.`, x.effetto); incontra(x.regola, true); }
  if (f.tipo === 'idea') { visti[f.chi] = performance.now(); $('#esito').textContent = `${chi}: ${R.IDEE[f.idea].testo}`; }
  if (f.tipo === 'fermata') { suona('si'); perche('si', `${chi} si ferma.`, regola); incontra(f.regola, true); if (f.idea === 'luce') luceFermata = true; }
  if (f.tipo === 'buona') { suona('si'); perche('si', `Giusto, ${chi}.`, regola); incontra(f.regola, true); }
  if (f.tipo === 'fermataBuona') { suona('no'); perche('no', `${chi} aveva ragione.`, regola); incontra(f.regola, false); }
  if (f.tipo === 'sbaglio') { suona('no'); perche('no', `${chi} l'ha fatto davvero.`, regola); incontra(f.regola, false); }
  if (f.tipo === 'soccorso') {
    suona('no'); scena?.scossa(); annuncioGrande(palco, `Salvagente a ${chi}!`);
    const era = { terra: 'Era al piano terra e l\'acqua è entrata: doveva salire prima.', cantina: 'In cantina l\'acqua arriva per prima.', fuori: 'Era fuori casa, dove l\'acqua arriva prima.' }[f.perche];
    perche('no', `Il Polpo ripesca ${chi}.`, era); if (f.perche === 'terra') incontra('all-sali', false);
    $('#esito').textContent = `Il Polpo ripesca ${chi}. ${era}`;
  }
}

// ---------------------------------------------------------------- i pulsanti

function disegnaPulsanti() {
  $('#pi-prep').innerHTML = R.PREPARATIVI.map((x) => `<button type="button" class="pi-cosa" data-prep="${x.id}"><span aria-hidden="true">${x.icona}</span><span>${esc(x.nome)}<small></small></span></button>`).join('');
  $('#pi-gente').innerHTML = R.PERSONE.map((p, i) => `<button type="button" class="pi-persona" data-chi="${p.id}"><b><i class="pi-pallino" data-n="${i}" aria-hidden="true"></i>${p.nome}</b><span class="pi-dice"></span><i class="pi-tempo" aria-hidden="true"></i></button>`).join('');
}

function situazione(p) {
  const casa = R.PERSONE.find((x) => x.id === p.id).casa, dentro = p.cella[0] === casa[0] && p.cella[1] === casa[1];
  if (p.soccorso) return ['salvagente', 'Col salvagente del Polpo'];
  if (p.idea) return ['idea', `${R.IDEE[p.idea.id].icona} ${R.IDEE[p.idea.id].testo}`];
  if (p.viaggio) return ['via', p.viaggio.liv === 1 ? 'Sta salendo' : p.viaggio.liv === -1 ? 'Scende in cantina' : dentro && p.viaggio.a[0] === casa[0] && p.viaggio.a[1] === casa[1] ? 'Si muove in casa' : 'È per strada'];
  if (p.liv === 1) return ['ok', 'Al piano di sopra'];
  if (R.alSicuro(s, p)) return ['ok', 'Casa in alto, all\'asciutto'];
  if (p.liv < 0) return ['via', 'È in cantina'];
  if (!dentro) return ['via', 'È fuori casa'];
  if (p.fermo > s.t) return ['via', 'Ha da fare un momento'];
  return [R.arrivo(s, p.cella[0], p.cella[1], 0) < 170 * (s.calma ? R.CALMA : 1) ? 'pericolo' : 'terra', 'Al piano terra: fai salire'];
}

const metti = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function aggiorna() {
  const pace = s.fase === 'pace', tot = pace ? R.durataPace(s) : R.durataPiena(s), t = pace ? s.t : s.t - R.durataPace(s);
  $('#pi-prep').hidden = !pace; $('#pi-gente').hidden = pace;
  metti($('#punti'), String(s.punti));
  metti($('#pi-vite'), `${'🛟'.repeat(Math.max(0, s.vite))}${'·'.repeat(R.VITE - Math.max(0, s.vite))}`);
  $('#pi-vite').setAttribute('aria-label', `${s.vite} salvagenti su ${R.VITE}`);
  metti($('#fase'), `${pace ? 'prima della piena' : 'piena'}: ${Math.max(0, Math.ceil((tot - t) / R.PASSI))} s`);
  metti($('#serie'), s.serie >= 2 ? `serie ×${s.serie}` : '');
  $('#pi-acqua i').style.width = `${Math.round(((R.livello(s) - 1) / (R.PICCO - 1)) * 100)}%`;
  if (pace) {
    for (const b of $$('.pi-cosa')) {
      const id = b.dataset.prep, fatto = !!s.prep[id], ora = s.lavoro?.id === id;
      b.dataset.stato = fatto ? 'fatto' : ora ? 'ora' : ''; b.setAttribute('aria-disabled', String(fatto || !!s.lavoro));
      metti($('small', b), fatto ? 'Fatto' : ora ? 'Ci sta lavorando…' : '');
    }
  } else {
    const durata = R.PENSA * (s.calma ? R.CALMA : 1);
    for (const b of $$('.pi-persona')) {
      const p = s.persone.find((x) => x.id === b.dataset.chi), [stato, testo] = situazione(p);
      if (b.dataset.stato !== stato) b.dataset.stato = stato;
      metti($('.pi-dice', b), testo);
      b.setAttribute('aria-disabled', String(!['idea', 'terra', 'pericolo'].includes(stato)));
      $('.pi-tempo', b).style.width = p.idea ? `${Math.max(0, Math.min(100, ((p.idea.agisce - s.t) / durata) * 100))}%` : '0';
    }
  }
  const scritta = (id) => (scena.stretto ? R.IDEE[id].icona : `${R.IDEE[id].icona} ${R.IDEE[id].testo}`);
  scena?.mostra({ ...s, persone: s.persone.map((p) => (p.idea ? { ...p, idea: { ...p.idea, scritta: scritta(p.idea.id) } } : p)) });
}

function prepara(id) {
  if (!gira || s.fase !== 'pace') return;
  try { s = R.comanda(s, { tipo: 'prep', id }); suona('si'); aggiorna(); } catch { /* sta già facendo altro, o è già fatto */ }
}

/** Un tocco su una persona: se ha un'idea la ferma, se è in casa al piano terra la fa salire. */
function tocca(id) {
  if (!gira || s.fase !== 'piena') return;
  const p = s.persone.find((x) => x.id === id);
  // il fumetto è appena comparso: chi stava toccando per farla salire non la ferma per sbaglio
  if (p.idea && performance.now() - (visti[id] || 0) < 300) return;
  if (!p.idea && R.alSicuro(s, p)) return;
  try {
    s = R.comanda(s, { tipo: p.idea ? 'ferma' : 'sicuro', chi: id });
    s.fatti.forEach(racconta);
    if (!p.idea) { suona('si'); incontra('all-sali', true); $('#esito').textContent = `${nomeDi(id)} sale di sopra.`; }
    aggiorna();
  } catch { /* adesso non si può: è per strada o ha da fare */ }
}

// ---------------------------------------------------------------- fine

function fine() {
  const vinta = s.vite > 0, tutti = vinta && s.conta.salvi === R.PERSONE.length;
  $('#t-fine').textContent = !vinta ? 'L\'acqua è stata più svelta' : tutti ? 'Tutti all\'asciutto' : `${s.conta.salvi} su ${R.PERSONE.length} all'asciutto`;
  $('#fine-punti').textContent = s.punti;
  $('#fine-dettaglio').textContent = `punti · idee sbagliate fermate: ${s.conta.fermate} · idee giuste lasciate fare: ${s.conta.buone} · salvagenti usati: ${s.conta.soccorsi} · serie migliore: ${s.migliore}`;
  const da = incontrate.filter((x) => !x.ok), bene = incontrate.filter((x) => x.ok);
  const voce = (x) => { const r = R.REGOLE[x.regola], f = R.FONTI[r.fonte]; return `<li>${esc(r.testo)} <a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a></li>`; };
  $('#pi-da').innerHTML = da.length ? `<h3>Da ricordare</h3><ul>${da.map(voce).join('')}</ul>` : '';
  $('#pi-bene').innerHTML = bene.length ? `<details><summary>Quello che hai fatto bene: ${bene.length} ${bene.length === 1 ? 'regola' : 'regole'}</summary><ul>${bene.map(voce).join('')}</ul></details>` : '';
  $('.pi-tavolo').hidden = true; $('#fine').hidden = false;
  chiudiPartita({ gioco: GIOCO, punti: s.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: R.MEDAGLIE, guadagnate: R.medaglieGuadagnate(s, { luceFermata }), soglie: R.TITOLI,
    el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: bene.map((x) => x.regola) } });
  if (tutti) { const b = palco.getBoundingClientRect(); coriandoli(b.left + b.width / 2, Math.max(120, b.top + 90), 40); }
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  $('#esito').textContent = $('#t-fine').textContent;
  inCima();
  $('#rigioca').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- comandi

$('#pi-prep').addEventListener('click', (e) => { const b = e.target.closest('.pi-cosa'); if (b) prepara(b.dataset.prep); });
$('#pi-gente').addEventListener('click', (e) => { const b = e.target.closest('.pi-persona'); if (b) tocca(b.dataset.chi); });
$('#pi-pausa').addEventListener('click', pausa);
document.addEventListener('keydown', (e) => {
  if (!gira || e.altKey || e.ctrlKey || e.metaKey) return;
  const n = +e.key;
  if (n >= 1 && n <= 8) {
    if (s.fase === 'pace') { if (R.PREPARATIVI[n - 1]) prepara(R.PREPARATIVI[n - 1].id); } else tocca(R.PERSONE[n - 1].id);
    e.preventDefault();
  } else if (e.key.toLowerCase() === 'p') { pausa(); e.preventDefault(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && location.hash !== '#prova') pausa(); });
$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Allerta: la piena', testo: R.testoCondivisione(s), punti: s.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));

if (location.hash === '#prova') window.pienaProva = { stato: () => s, seme: () => seme, gira: () => gira, tocca, prepara, avanza: (n) => { for (let i = 0; i < n && gira; i++) unPasso(); } };
