// Polpopoli: l'interfaccia. Il paese si vede nella scena (scena.js, con il motore); le decisioni si prendono qui sotto, con pulsanti veri:
// così si gioca anche senza vedere il disegno. Tutto resta nel browser: il salvataggio sono i semi e le mosse.
import * as P from '../src/paese.js';
import { PER_ID, REGOLE, TIPI, BORSE, TURNI, RATA, ANNI_MUTUO, prova, indicatori, previsione, soldi, testo, fasciaDi, annoDi, costoRinviata, attesa, migliaia } from '../../sindaco/src/regole.js';
import { semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, suona, pulsanteSuono } from '../../comune/premi.js';
import { creaScena } from './scena.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GIOCO = 'polpopoli', CHIAVE = 'polpo-polpopoli';
const ICONE = { c: '💶', i: '🏗️', m: '🏦', a: '🐖', n: '⏳', d: '🩹' };
const TASTI = { c: 'Corrente', i: 'Opere', m: 'Mutuo', a: 'Avanzo', n: 'Non ora', d: 'Disavanzo' };
const INDICATORI = { c: 'Conti', s: 'Servizi', m: 'Manutenzione', f: 'Fiducia' };
const ORDINALI = ['1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°'];
const senzaAttesa = /subito/.test(location.hash); // per la classe o per provare: tutti i semestri di fila
const palco = $('.palco-paese');

let salv = null, paese = null, passati = [], scelte = [], dove = [], attiva = -1, scena = null;
const memoria = () => { try { return window.localStorage; } catch { return null; } };
const leggi = () => { try { const x = JSON.parse(memoria()?.getItem(CHIAVE) || 'null'); if (x) P.daSalvataggio(x); return x; } catch { return null; } };
// Accanto al salvataggio, due righe per le altre pagine del sito («il paese ti aspetta»): il nome, da quando, quanti semestri giocati.
const scrivi = () => {
  try {
    memoria()?.setItem(CHIAVE, JSON.stringify(salv));
    const m = salv.mandati[salv.mandati.length - 1];
    memoria()?.setItem(`${CHIAVE}-stato`, JSON.stringify({ nome: P.daSalvataggio(salv).paese.p.nome, inizio: m.inizio, giocati: m.mosse.length, turni: TURNI, subito: P.SUBITO }));
  } catch { /* niente */ }
};
const mandato = () => salv.mandati[salv.mandati.length - 1];
const eu = (x) => soldi(x, paese.p.abitanti);
const parola = (v) => (v < 30 ? 'trascurato' : v < 45 ? 'così così' : v < 60 ? 'curato' : 'in gran forma');
const tonoDi = (v) => (v < 30 ? 'no' : v < 45 ? 'forse' : 'si');
const quanti = () => P.disponibili(mandato().inizio, semeDelGiorno(), paese.s.turno, senzaAttesa);

preparaApertura({ gioco: GIOCO, catalogo: P.MEDAGLIE, el: $('#premi'), bottone: null });

// ---------------------------------------------------------------- apertura

function apertura() {
  salv = leggi();
  const b = $('#gioca'), stato = $('#pp-stato');
  if (!salv) { b.textContent = 'Fonda il paese'; stato.textContent = ''; $('#pp-ricomincia').hidden = true; return; }
  ({ paese, passati } = P.daSalvataggio(salv));
  b.textContent = `Torna a ${paese.p.nome}`;
  const n = P.finito(paese) ? 0 : quanti();
  stato.textContent = P.finito(paese) ? `Il ${paese.mandato}° mandato è finito: guarda come hai lasciato il paese.`
    : n ? `${paese.mandato > 1 ? `${paese.mandato}° mandato, ` : ''}${ORDINALI[paese.s.turno]} semestre: ${n === 1 ? 'ti aspetta una decisione' : `ti aspettano ${n} semestri`}.`
      : `Per oggi hai già deciso. Domani si apre il ${ORDINALI[paese.s.turno]} semestre.`;
  $('#pp-ricomincia').hidden = false;
}

function entra() {
  if (!salv) { salv = P.salvataggioNuovo(P.semePaese(semeNuovo()), semeDelGiorno()); scrivi(); ({ paese, passati } = P.daSalvataggio(salv)); }
  $('#apertura').hidden = true; $('#fine').hidden = true; $('.tavolo-paese').hidden = false;
  if (!scena) { scena = creaScena($('#pp-scena'), { suTocco: toccaQuartiere, fermo: meno }); $('#pp-trascina').hidden = !scena.stretto; }
  $('#pp-nome').textContent = paese.p.nome;
  $('#pp-sotto').textContent = `${migliaia(paese.p.abitanti)} abitanti, tutti inventati${paese.mandato > 1 ? ` · ${paese.mandato}° mandato` : ''}`;
  notizie([{ tono: 'neutro', e: '🎗️', testo: paese.s.turno ? `Bentornato a ${paese.p.nome}.` : 'Primo giorno da sindaco. Per ogni richiesta scegli con quali soldi pagarla, oppure «Non ora». Per alcune scegli anche il quartiere.' }]);
  semestre();
  window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6 });
}

// ---------------------------------------------------------------- il semestre

function vista() {
  const voce = (o) => ({ e: PER_ID[o.id].e, casella: P.casellaDi(o.id, o.q), resta: o.resta, nuovo: P.LUOGHI[o.id]?.nuovo || null });
  return { cura: paese.cura, ind: indicatori(paese.s), cantieri: P.cantieri(paese).map(voce),
    finite: P.finite(paese).filter((o) => o.resta || paese.s.turno - o.fine < 2).map(voce) };
}

function semestre() {
  if (P.finito(paese)) { fine(false); return; }
  scelte = paese.s.carte.map(() => ''); dove = paese.s.carte.map(() => ''); attiva = -1;
  scena.aggiorna(vista()); scena.scegli(false);
  const n = quanti();
  $('#pp-carte').hidden = !n; $('.chiudi-riga').hidden = !n; $('#pp-domani').hidden = !!n;
  if (n) disegnaCarte(); else domani();
  aggiorna();
}

function domani() {
  const lavori = P.cantieri(paese);
  $('#pp-domani').innerHTML = `<h3>Per oggi è tutto</h3>
    <p>Domani si apre il <b>${ORDINALI[paese.s.turno]} semestre</b>${paese.s.turno % 2 === 0 ? `, il primo dell'anno ${annoDi(paese.s.turno)}` : ''}. Se salti un giorno non perdi niente: i semestri ti aspettano.</p>
    ${lavori.length ? `<p>Cantieri aperti: ${lavori.map((o) => `<span aria-hidden="true">${PER_ID[o.id].e}</span> ${esc(PER_ID[o.id].t)} (${esc(P.QUARTIERI[o.q].nome)})`).join('; ')}.</p>` : ''}
    <p><a class="btn" href="../promemoria.ics" download>Ricordamelo ogni sera</a> <a class="btn" href="../">Intanto, le prove di oggi</a></p>`;
}

function luogo(c) {
  const l = P.LUOGHI[c.id];
  if (!l || l.q === null) return '';
  if (l.q === 'scelta') return '📍 Scegli tu dove';
  if (l.q === 'tutti') return '📍 Tutto il paese';
  return `📍 ${P.QUARTIERI[l.q].nome}`;
}

function effetti(x) {
  const v = indicatori(paese.s);
  const e = ['m', 's', 'f'].filter((k) => x[k] > 0).map((k) => `<span class="eff${v[k] < P.EQUILIBRIO ? ' eff-serve' : ''}"><span aria-hidden="true">▲</span> ${INDICATORI[k]}${v[k] < P.EQUILIBRIO ? ', è debole' : ''}</span>`);
  if (x.risparmio) e.push(`<span class="eff">risparmi ${esc(eu(x.risparmio))} l'anno</span>`);
  if (x.gestione) e.push(`<span class="eff eff-no">poi costa ${esc(eu(x.gestione))} l'anno</span>`);
  return e.join('');
}

function disegnaCarte() {
  $('#pp-carte').innerHTML = paese.s.carte.map((c, i) => {
    const x = PER_ID[c.id], etichetta = c.obbligo ? 'Obbligo' : c.volta ? 'È tornata' : { peggiora: 'Peggiora se rinvii', perde: 'Scade ora', passa: 'Solo ora' }[x.rinvio] || '';
    const tasti = ['c', 'i', 'm', 'a', 'n', 'd'].map((f) => `<button type="button" class="tasto" data-f="${f}" aria-pressed="false"><span aria-hidden="true">${ICONE[f]}</span><span>${TASTI[f]}</span></button>`).join('');
    const quartieri = P.serveDove(c.id) ? `<div class="r-dove" data-dove hidden><p>In quale quartiere? <small>Puoi toccarlo anche sulla mappa.</small></p><div role="group" aria-label="In quale quartiere?">${P.ORDINE_QUARTIERI.map((q) => `<button type="button" class="chip-q" data-q="${q}" aria-pressed="false">${esc(P.QUARTIERI[q].nome)} <b data-cura="${q}"></b></button>`).join('')}</div></div>` : '';
    return `<article class="richiesta" data-i="${i}" aria-labelledby="pp-t${i}">
      <div class="r-testa"><span class="r-emoji" aria-hidden="true">${x.e}</span><div><h3 id="pp-t${i}">${esc(x.t)}</h3>
        <p class="r-tipo"><span class="r-chip">${esc(TIPI[x.tipo].nome)}</span>${etichetta ? `<span class="r-chip r-forte">${etichetta}</span>` : ''}${luogo(c) ? `<span class="r-chip r-luogo">${esc(luogo(c))}</span>` : ''}</p></div></div>
      <p class="r-costo"><b data-costo></b> <small data-nota></small></p>
      <p class="r-testo">${esc(x.x)}</p>
      <p class="r-effetti">${effetti(x)}</p>
      <div class="r-tasti" role="group" aria-label="Con quali soldi paghi?">${tasti}</div>
      ${quartieri}
      <p class="r-regola" data-regola aria-live="polite" hidden></p>
    </article>`;
  }).join('');
}

const pagata = (i) => scelte[i] && scelte[i] !== 'n';
const manca = (i) => pagata(i) && P.serveDove(paese.s.carte[i].id) && !dove[i];

function aggiorna() {
  const pr = prova(paese.s, scelte), q = pr.stato, v = indicatori(q);
  paese.s.carte.forEach((c, i) => {
    const el = $(`.richiesta[data-i="${i}"]`);
    if (!el) return;
    const x = PER_ID[c.id], k = pr.carte[i];
    $('[data-costo]', el).textContent = x.tipo === 'ric' ? `${eu(c.costo)} l'anno` : eu(k.netto);
    $('[data-nota]', el).textContent = k.sconto ? `più ${eu(k.sconto)} di contributo vincolato` : c.prima && c.prima < c.costo ? `prima erano ${eu(c.prima)}` : '';
    $$('.tasto', el).forEach((b) => {
      const f = b.dataset.f;
      b.hidden = f === 'd' ? !k.scoperto : f === 'n' ? c.obbligo : false;
      b.setAttribute('aria-pressed', String(scelte[i] === f));
      b.classList.toggle('chiuso', !!k.perche[f]);
    });
    const d = $('[data-dove]', el);
    if (d) {
      d.hidden = !pagata(i);
      $$('.chip-q', d).forEach((b) => { b.setAttribute('aria-pressed', String(dove[i] === b.dataset.q)); $('b', b).textContent = Math.round(paese.cura[b.dataset.q]); });
    }
    el.dataset.scelta = scelte[i];
  });
  for (const f of ['c', 'i', 'a']) $(`#pp-b-${f}`).textContent = eu(q.borse[f]);
  $('#pp-b-m').textContent = q.rate ? `rate ${eu(q.rate)}` : 'nessuno';
  const prev = previsione(q);
  $('#pp-prev').innerHTML = `Margine previsto l'anno prossimo: <b>${esc(eu(prev))}</b>${prev < 0 ? ' · non è in pareggio' : prev < 5 ? ' · sei al limite' : ''}`;
  $('#pp-ind').innerHTML = Object.entries(INDICATORI).map(([k, n]) => `<li data-tono="${fasciaDi(v[k])[2]}"><span>${n}</span><b>${v[k]}</b><i style="width:${v[k]}%"></i></li>`).join('');
  $('#pp-quartieri').innerHTML = P.ORDINE_QUARTIERI.map((k) => `<li data-tono="${tonoDi(paese.cura[k])}"><span>${esc(P.QUARTIERI[k].nome)}</span><b>${Math.round(paese.cura[k])}</b><small>${parola(paese.cura[k])}</small><i style="width:${paese.cura[k]}%"></i></li>`).join('');
  $('#pp-racconto').textContent = `${paese.p.nome}, ${ORDINALI[Math.min(paese.s.turno, TURNI - 1)]} semestre. ${P.ORDINE_QUARTIERI.map((k) => `${P.QUARTIERI[k].nome}: ${parola(paese.cura[k])}`).join('; ')}. ${P.cantieri(paese).length} cantieri aperti.`;
  const mancano = scelte.filter((s) => !s).length, senzaDove = paese.s.carte.findIndex((_, i) => manca(i)), b = $('#pp-chiudi');
  const pronto = pr.pronto && senzaDove < 0;
  b.setAttribute('aria-disabled', String(!pronto));
  b.textContent = pronto ? (paese.s.turno === TURNI - 1 ? 'Chiudi il mandato' : 'Chiudi il semestre') : mancano ? (mancano === 1 ? 'Manca una scelta' : `Mancano ${mancano} scelte`) : 'Manca il quartiere';
  $('#punti').textContent = P.totale(paese);
  $('#numero').textContent = `${Math.min(paese.s.turno + 1, TURNI)} / ${TURNI}`;
  $('#fase').textContent = `anno ${annoDi(Math.min(paese.s.turno, TURNI - 1))}`;
  attiva = senzaDove;
  scena?.scegli(senzaDove >= 0, attiva >= 0 ? null : dove.find(Boolean) || null);
}

function notizie(lista) {
  const segno = { si: '+', no: '−', neutro: '·' };
  $('#pp-notizie').innerHTML = lista.map((n) => `<li data-tono="${n.tono}"><span class="n-segno" aria-hidden="true">${segno[n.tono] || '·'}</span><span><span aria-hidden="true">${n.e}</span> ${esc(testo(n.testo, paese.p.abitanti))}${n.regola ? ` <small>${esc(REGOLE[n.regola][2])}</small>` : ''}</span></li>`).join('');
}

function scegli(i, f) {
  const c = paese.s.carte[i], x = PER_ID[c.id], el = $(`.richiesta[data-i="${i}"]`), reg = $('[data-regola]', el);
  reg.hidden = true;
  if (scelte[i] === f) { scelte[i] = ''; dove[i] = ''; aggiorna(); return; }
  const o = prova(paese.s, scelte).carte[i].perche[f];
  if (o) {
    const r = REGOLE[o.regola];
    reg.innerHTML = `<b>Non si può.</b> ${esc(o.testo)}${r ? ` <a href="${esc(r[3])}" target="_blank" rel="noopener">${esc(r[2])}</a>.` : ''}`;
    reg.dataset.tono = 'no'; reg.hidden = false; suona('no');
    $('#esito').textContent = `${x.t}: non si può. ${o.testo}`;
    return;
  }
  scelte[i] = f;
  if (f === 'n') dove[i] = '';
  else if (P.QUARTIERI[P.LUOGHI[c.id]?.q]) scena.guarda(P.LUOGHI[c.id].q);
  const pr = prova(paese.s, scelte);
  paese.s.carte.forEach((_, k) => { if (k !== i && scelte[k] && pr.carte[k].perche[scelte[k]]) { scelte[k] = ''; dove[k] = ''; } });
  const k = pr.carte[i];
  reg.textContent = f === 'n' ? (x.rinvio === 'peggiora' ? `Torna fra un anno, a circa ${eu(costoRinviata(c))}.` : x.rinvio === 'perde' ? 'Il contributo va ad altri Comuni.' : x.rinvio === 'torna' && !c.volta ? 'Può tornare una volta.' : 'Non torna più.')
    : f === 'd' ? 'Quello che manca lo pagano i prossimi anni.'
      : f === 'm' ? `Rata: ${eu(k.netto * RATA)} l'anno per ${ANNI_MUTUO} anni.`
        : x.tipo === 'inv' ? (attesa(paese.s, c.id) > 1 ? 'Il cantiere dura più di un semestre.' : 'Lavoro finito dal prossimo semestre.') : x.tipo === 'ric' ? `Il margine dell'anno prossimo scende a ${eu(previsione(pr.stato))}.` : '';
  reg.dataset.tono = f === 'n' || f === 'd' ? 'forse' : ''; reg.hidden = !reg.textContent;
  suona(f === 'n' || f === 'd' ? 'no' : 'si');
  $('#esito').textContent = `${x.t}: ${f === 'n' ? 'rinviata' : `pagata (${(BORSE[f] || 'disavanzo').toLowerCase()})`}.${manca(i) ? ' Ora scegli il quartiere.' : ''}`;
  aggiorna();
}

function mettiDove(i, q) {
  if (i < 0 || !pagata(i) || !P.serveDove(paese.s.carte[i].id)) return;
  dove[i] = dove[i] === q ? '' : q;
  if (dove[i]) scena.guarda(q);
  suona('si');
  $('#esito').textContent = dove[i] ? `${PER_ID[paese.s.carte[i].id].t}: ${P.QUARTIERI[q].nome}.` : 'Quartiere tolto.';
  aggiorna();
  scena.scegli(attiva >= 0, dove[i] || null);
}

/** Un tocco sulla mappa: vale per la richiesta che aspetta il quartiere. */
function toccaQuartiere(q) {
  if (attiva >= 0) mettiDove(attiva, q);
  else $('#esito').textContent = `${P.QUARTIERI[q].nome}: ${parola(paese.cura[q])}, cura ${Math.round(paese.cura[q])}.`;
}

function chiudi() {
  const pr = prova(paese.s, scelte);
  if (!pr.pronto || paese.s.carte.some((_, i) => manca(i))) {
    const i = scelte.findIndex((s) => !s), j = paese.s.carte.findIndex((_, k) => manca(k));
    $('#esito').textContent = i >= 0 ? 'Prima decidi per tutte le richieste.' : 'Scegli il quartiere.';
    $(`.richiesta[data-i="${i >= 0 ? i : j}"]`)?.scrollIntoView({ block: 'center', behavior: meno ? 'auto' : 'smooth' });
    return;
  }
  const mossa = scelte.join(''), posti = dove.map((d, i) => (pagata(i) ? d : '')), turno = paese.s.turno;
  const r = P.chiudiSemestre(paese, mossa, posti);
  salv = P.conSemestre(salv, mossa, posti); scrivi();
  paese = r.paese;
  scena.passa();
  if (r.premio) scena.festa();
  suona(r.notizie.some((n) => n.tono === 'no') ? 'no' : r.premio ? 'serie' : 'si');
  if (P.finito(paese)) { fine(true); return; }
  const ordine = { no: 0, si: 1, neutro: 2 };
  notizie([{ tono: 'neutro', e: '🗞️', testo: `${ORDINALI[turno]} semestre: +${r.guadagno} punti per i conti, +${r.guadagnoQ} per i quartieri.` }, ...[...r.notizie].sort((a, b) => ordine[a.tono] - ordine[b.tono])]);
  semestre();
  $('#pp-scena').scrollIntoView({ block: 'start', behavior: meno ? 'auto' : 'smooth' });
  $('#esito').textContent = `Semestre chiuso. ${quanti() ? 'Ce n\'è un altro da giocare.' : 'Per oggi è tutto.'}`;
}

// ---------------------------------------------------------------- fine del mandato

function fine(adesso) {
  const v = indicatori(paese.s);
  scena?.aggiorna(vista()); scena?.scegli(false);
  $('#t-fine').textContent = paese.s.dissesto ? 'Il Comune è in dissesto' : `${paese.p.nome}, fine del ${paese.mandato}° mandato`;
  $('#fine-punti').textContent = P.totale(paese);
  $('#fine-dettaglio').textContent = `punti: ${paese.s.punti} per i conti e ${paese.puntiQ} per i quartieri`;
  $('#pp-fine-q').innerHTML = P.ORDINE_QUARTIERI.map((k) => `<li data-tono="${tonoDi(paese.cura[k])}"><span>${esc(P.QUARTIERI[k].nome)}</span><b>${Math.round(paese.cura[k])}</b><small>${parola(paese.cura[k])}</small></li>`).join('')
    + Object.entries(INDICATORI).map(([k, n]) => `<li data-tono="${fasciaDi(v[k])[2]}"><span>${n}</span><b>${v[k]}</b></li>`).join('');
  $('#pp-fine-passati').textContent = passati.length ? `Mandati prima di questo: ${passati.map((m) => `${m.mandato}° ${m.punti} punti`).join(', ')}.` : '';
  $('.tavolo-paese').hidden = true; $('#fine').hidden = false;
  if (adesso) {
    chiudiPartita({ gioco: GIOCO, punti: P.totale(paese), delGiorno: false, sfida: null, catalogo: P.MEDAGLIE, guadagnate: P.medaglieGuadagnate(paese), soglie: P.TITOLI, el: $('#fine-premi'), palco });
    if (!paese.s.dissesto) scena?.festa();
  } else $('#fine-premi').innerHTML = '';
  $('#nuovo-mandato').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- comandi

$('#gioca').addEventListener('click', entra);
$('#pp-carte').addEventListener('click', (e) => {
  const r = e.target.closest('.richiesta');
  if (!r) return;
  const t = e.target.closest('.tasto'), q = e.target.closest('.chip-q');
  if (t) scegli(+r.dataset.i, t.dataset.f);
  else if (q) mettiDove(+r.dataset.i, q.dataset.q);
});
$('#pp-chiudi').addEventListener('click', chiudi);
$('#nuovo-mandato').addEventListener('click', () => {
  salv = P.conMandato(salv, P.semePaese(semeNuovo()), semeDelGiorno()); scrivi();
  ({ paese, passati } = P.daSalvataggio(salv));
  entra();
});
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Polpopoli', testo: P.testoCondivisione(paese), punti: P.totale(paese), seme: '', bottone: $('#condividi') }));
$('#pp-ricomincia').addEventListener('click', () => {
  if (!window.confirm('Ricominciare da capo? Il paese di adesso si perde.')) return;
  try { memoria()?.removeItem(CHIAVE); memoria()?.removeItem(`${CHIAVE}-stato`); } catch { /* niente */ }
  salv = null; paese = null; apertura();
});
$('#pp-codice-mostra').addEventListener('click', () => {
  const x = leggi(), a = $('#pp-codice');
  a.value = x ? P.codice(x) : ''; a.hidden = false; $('#pp-codice-usa').hidden = false;
  $('#pp-codice-nota').textContent = x ? 'Copia questo codice e incollalo sull\'altro dispositivo. Oppure incolla qui un codice e premi «Usa questo codice».' : 'Incolla qui il codice del tuo paese e premi «Usa questo codice».';
  a.focus(); a.select();
});
$('#pp-codice-usa').addEventListener('click', () => {
  try {
    const x = P.daCodice($('#pp-codice').value);
    if (leggi() && !window.confirm('Sostituire il paese che hai su questo dispositivo?')) return;
    salv = x; scrivi(); apertura();
    $('#pp-codice-nota').textContent = 'Fatto: il paese è su questo dispositivo.';
  } catch { $('#pp-codice-nota').textContent = 'Questo codice non è valido: controlla di averlo copiato tutto.'; }
});
pulsanteSuono($('#suono'));
apertura();

if (/prova/.test(location.hash)) window.polpopoliProva = { paese: () => paese, salv: () => salv, scelte: () => [...scelte], dove: () => [...dove], quanti };
