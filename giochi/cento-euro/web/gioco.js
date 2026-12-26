// Cento euro di tasse: il Polpo porge cento monete e tu le versi in otto vasi, uno per braccio.
//   - tieni premuto un vaso: le monete scendono, prima piano e poi più in fretta; puoi scivolare da un vaso all'altro
//   - il tasto sotto il vaso toglie le monete; con la tastiera: numeri da 1 a 8 o frecce e spazio per versare, Canc per togliere
//   - poi metti il sigillo sul vaso di cui sei più sicuro e il Polpo svela la spesa vera, vaso per vaso
// I conti li fa src/regole.js sul numero di monete; la caduta delle monete è solo disegno, a passi fissi.
// Tutto resta nel browser; alla classifica (se scegli di entrare) vanno solo le monete per vaso e il sigillo.
import { MONETE, MANI, SECONDI, MEDAGLIE, TITOLI, META, VIAGGI, BILANCI, viaggioDi, semeViaggio, nomeMano, idMano, preparaPartita, vasiIniziali, restanti, muovi, ordineSvelamento, chiudiMano, nuovoStato, finita,
  monete, migliaia, miliardi, virgola, aTesta, fraseSorpresa, riepilogo, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { classificaFine, inTesta } from '../../comune/classifica.js';
import { archivio, semeDelGiorno, semeNuovo, preparaApertura, chiudiPartita, condividi, annuncioGrande, coriandoli, suona, pulsanteSuono } from '../../comune/premi.js';

const $ = (s) => document.querySelector(s);
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GIOCO = 'cento-euro';
const PASSO = 1 / 120;                       // secondi di simulazione per passo, uguali su ogni schermo
const ESITI = { spaccato: 'Spaccato!', centrato: 'Centrato.', vicino: 'Vicino.', lontano: 'Lontano.' };
const SEGNI = { spaccato: '★', centrato: '✓', vicino: '≈', lontano: '✗' };
const TONI = { spaccato: 'si', centrato: 'si', vicino: 'forse', lontano: 'no' };

const palco = $('.palco-cento'), campo = $('#ce-campo'), tela = $('#ce-tela'), ctx = tela.getContext('2d'), griglia = $('#ce-vasi');
let modo = 'libera', viaggio = 'classica', seme = '', partita = null, stato = nuovoStato(), mosse = [], lontani = [];
// la mano: fase = 'ferma' | 'versa' | 'sigillo' | 'svela' | 'fatto'
let mano = null, fase = 'ferma', vasi = [], mostra = [], sigillo = -1, resta = 0, partito = false, pausa = false, attivo = -1;
let versa = null;                            // { i, verso, da: secondi dalla pressione, prossima, quante }
let svela = null;                            // { passi, k, attesa, dopo }
let celle = [], geo = [], cadute = [], colori = {}, L = 0, H = 0, raggio = 5, capienza = 52, girando = false, ultimo = 0, resto = 0, orologio = 0, contento = 0;

// la raccolta: i bilanci aperti in tutte le partite (l'Italia di oggi, gli altri anni, i Paesi, le voci nel dettaglio)
const RACCOLTA = { totale: BILANCI.length, cosa: 'bilanci aperti, fra anni, Paesi e voci', valide: BILANCI };
const sfida = preparaApertura({ gioco: GIOCO, catalogo: MEDAGLIE, el: $('#premi'), bottone: $('#gioca'), raccolta: RACCOLTA });

/** I viaggi si scelgono dalla seconda partita: la prima è la classica, che insegna il gioco. */
function scegliViaggio() {
  const el = $('#ce-viaggi');
  if (!el || sfida || !(archivio(GIOCO).leggi().partite > 0)) return;
  const oggi = VIAGGI[viaggioDi(semeDelGiorno())].nome;
  el.innerHTML = `<p id="ce-viaggi-t"><b>Che partita vuoi?</b></p><div class="viaggi-chip" role="radiogroup" aria-labelledby="ce-viaggi-t">${Object.entries(VIAGGI).map(([k, v]) => `<button type="button" class="chip-viaggio" role="radio" aria-checked="${k === viaggio}" data-v="${k}">${esc(v.nome)}</button>`).join('')}</div>
    <small><span id="ce-viaggio-cosa">${esc(VIAGGI[viaggio].cosa)}</span>. La sfida del giorno oggi è: ${esc(oggi)}.</small>`;
  el.hidden = false;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.chip-viaggio');
    if (!b) return;
    viaggio = b.dataset.v;
    for (const x of el.querySelectorAll('.chip-viaggio')) x.setAttribute('aria-checked', String(x === b));
    $('#ce-viaggio-cosa').textContent = VIAGGI[viaggio].cosa;
  });
}
scegliViaggio();
inTesta(GIOCO, $('#in-testa'));

// ---------------------------------------------------------------- partita

function nuovaPartita(m = modo, v = viaggio) {
  modo = m;
  seme = modo === 'sfida' && sfida?.seme ? sfida.seme : modo === 'giorno' ? semeDelGiorno() : semeViaggio(v, semeNuovo());
  partita = preparaPartita(seme);
  if (modo === 'libera') viaggio = partita.viaggio; // la sfida e la sfida del giorno hanno il loro viaggio, scritto nel seme
  stato = nuovoStato(); mosse = []; lontani = [];
  $('#apertura').hidden = true; $('#fine').hidden = true; $('.tavolo-cento').hidden = false;
  nuovaMano();
}

function nuovaMano() {
  const k = stato.mano;
  mano = partita.mani[k];
  vasi = vasiIniziali(mano); mostra = [...vasi]; sigillo = -1; partito = false; pausa = false; versa = null; svela = null; cadute = []; attivo = -1;
  resta = SECONDI[k] * (meno ? 1.5 : 1);
  fase = 'versa';
  $('#ce-titolo').textContent = mano.titolo;
  const testa = `${migliaia(aTesta(mano.totale, mano.pop))} € a testa`;
  $('#ce-sotto').innerHTML = mano.tipo === 'dettaglio'
    ? `<span class="lungo">Ora i 100 € sono tutti per questa voce. </span>Italia ${META.anno}: <b>${esc(miliardi(mano.totale))}</b> di euro, ${esc(testa)}.<span class="lungo"> Come si dividono?</span>`
    : `<b>${esc(miliardi(mano.totale))}</b> di euro<span class="lungo"> di spesa pubblica</span>, ${esc(testa)}.<span class="lungo"> Come si dividono ogni 100 €?</span>`;
  $('#ce-legenda').innerHTML = mano.regalo >= 0 ? `Il vaso «${esc(mano.voci[mano.regalo].nome)}» l'ha già riempito il Polpo<span class="lungo">: ti serve da misura</span>.`
    : mano.tacche ? `La riga tratteggiata è l'Italia del ${META.anno}.<span class="lungo"> Cosa cambia ${esc(mano.dove)}?</span>` : mano.tipo === 'anno' ? 'Senza righe di aiuto: ricorda l\'anno che hai appena visto.' : 'Cento euro solo per questa voce, senza righe di aiuto.';
  $('#ce-spiega').hidden = true; $('#ce-comandi').hidden = false;
  creaVasi();
  misura();
  comandi();
  aggiorna();
  di(`${mano.titolo}. Tieni premuto un vaso per versare. Il tempo parte dalla prima moneta.`);
  annuncioGrande(palco, k === 0 && partita.viaggio !== 'classica' ? `${VIAGGI[partita.viaggio].nome}. ${nomeMano(mano, k)}` : nomeMano(mano, k));
  if (k) suona('serie');
  inCima();
  celle[primoLibero()].vaso.focus({ preventScroll: true });
  gira();
}

const primoLibero = () => vasi.findIndex((_, i) => i !== mano.regalo);
const inCima = () => window.scrollTo({ top: $('.barra-gioco').getBoundingClientRect().top + window.scrollY - 6, behavior: 'auto' });
const di = (testo, tono = '') => { const e = $('#esito'); e.textContent = testo; e.dataset.tono = tono; };

function creaVasi() {
  griglia.style.setProperty('--n', mano.voci.length);
  griglia.dataset.n = mano.voci.length;
  griglia.innerHTML = mano.voci.map((v, i) => `<div class="cella" data-i="${i}">
      <button type="button" class="vaso" data-i="${i}"><span class="punta" aria-hidden="true">${esc(v.icona)}</span><span class="bollo" aria-hidden="true" hidden>${BOLLO}</span><span class="ce-verd" aria-hidden="true" hidden></span></button>
      <span class="nome" title="${esc(v.dentro)}">${esc(v.corto)}</span>
      ${mano.tacche ? `<span class="tacca">oggi ${mano.tacche[i]}</span>` : ''}
      <button type="button" class="togli" data-i="${i}"><b>0</b><span aria-hidden="true">−</span></button>
    </div>`).join('');
  celle = [...griglia.children].map((c) => ({ cella: c, vaso: c.querySelector('.vaso'), togli: c.querySelector('.togli'), numero: c.querySelector('.togli b'), bollo: c.querySelector('.bollo'), verdetto: c.querySelector('.ce-verd') }));
  if (mano.regalo >= 0) { const c = celle[mano.regalo]; c.cella.dataset.regalo = '1'; c.togli.disabled = true; c.vaso.setAttribute('aria-disabled', 'true'); }
}

// il sigillo di ceralacca: l'asterisco a otto braccia del Polpo
const BOLLO = `<svg viewBox="-20 -20 40 40"><path class="cera" d="M0 -18 C6 -19 9 -15 13 -13 C18 -10 17 -5 18 0 C19 6 15 9 13 13 C10 18 5 17 0 18 C-6 19 -9 15 -13 13 C-18 10 -17 5 -18 0 C-19 -6 -15 -9 -13 -13 C-10 -18 -5 -17 0 -18 Z"/>${[0, 45, 90, 135].map((a) => `<path class="stella" transform="rotate(${a})" d="M-9 0 H9"/>`).join('')}</svg>`;

// ---------------------------------------------------------------- versare

function unaMoneta(i, verso) {
  const prima = vasi;
  vasi = muovi(mano, vasi, i, verso);
  if (vasi === prima) return false;
  mostra = [...vasi];
  if (!partito) partito = true;
  if (verso > 0) aggiungiCaduta(i, vasi[i] - 1); else togliCaduta(i, vasi[i]);
  tintinna(vasi[i], verso);
  aggiorna();
  return true;
}

function inizia(i, verso) {
  if (pausa) { pausaSiNo(false); return; }
  if (fase === 'sigillo') { if (verso > 0) mettiSigillo(i); else if (i !== mano.regalo) { fase = 'versa'; comandi(); inizia(i, verso); } return; }
  if (fase !== 'versa') return;
  if (i === mano.regalo) { di('Questo vaso l\'ha riempito il Polpo: le altre monete vanno negli altri.', 'forse'); return; }
  attivo = i;
  versa = { i, verso, prossima: 0.28, quante: 0 };
  if (!unaMoneta(i, verso)) { if (verso > 0) di('Monete finite. Togline qualcuna da un vaso, oppure premi «Ho finito».', 'forse'); versa = null; }
  segnaAttivo();
  gira();
}

function smetti() {
  if (!versa) return;
  const { i } = versa;
  versa = null; attivo = -1; segnaAttivo();
  if (fase === 'versa') di(`${mano.voci[i].nome}: ${monete(vasi[i])}. ${restanti(vasi) ? `Ne restano ${restanti(vasi)}.` : 'Monete finite: premi «Ho finito» o sposta qualcosa.'}`);
}

function segnaAttivo() { celle.forEach((c, i) => { c.cella.dataset.attivo = i === attivo ? '1' : ''; }); }

/** Il ritmo: la prima moneta subito, poi una pausa per fermarsi, poi sempre più in fretta. */
function versaAncora(dt) {
  if (!versa) return;
  versa.prossima -= dt;
  while (versa && versa.prossima <= 0) {
    if (!unaMoneta(versa.i, versa.verso)) { if (versa.verso > 0 && restanti(vasi) === 0) suona('serie'); smetti(); return; }
    versa.quante += 1;
    versa.prossima += Math.max(0.045, 0.15 - versa.quante * 0.007);
  }
}

function comandi() {
  const n = restanti(vasi), b = $('#ce-avanti'), salta = $('#ce-salta');
  salta.hidden = fase !== 'sigillo' && fase !== 'svela';
  b.hidden = fase !== 'versa';
  b.disabled = n > 0;
  b.classList.toggle('btn-primario', n === 0);
  b.textContent = n ? `Ancora ${monete(n)}` : 'Ho finito';
  salta.textContent = fase === 'svela' ? 'Salta l\'attesa' : 'Niente sigillo, svela';
  palco.dataset.fase = fase;
}

function aggiorna() {
  const n = fase === 'svela' || fase === 'fatto' ? null : restanti(vasi);
  $('#ce-resto').textContent = n === null ? '' : n;
  $('#ce-resto-et').textContent = n === null ? '' : n === 1 ? 'moneta' : 'monete';
  celle.forEach((c, i) => {
    c.numero.textContent = mostra[i];
    const v = mano.voci[i], regalo = i === mano.regalo;
    c.vaso.setAttribute('aria-label', `${i + 1}. ${v.nome}: ${monete(mostra[i])}. ${v.dentro}.${mano.tacche ? ` Italia ${META.anno}: ${mano.tacche[i]}.` : ''}${regalo ? ' Già riempito dal Polpo.' : fase === 'sigillo' ? ' Premi per mettere qui il sigillo.' : ' Tieni premuto per versare.'}`);
    c.togli.setAttribute('aria-label', `Togli una moneta da ${v.nome}`);
    if (!regalo) c.togli.disabled = (fase !== 'versa' && fase !== 'sigillo') || mostra[i] === 0;
  });
  if (fase === 'versa') comandi();
  barra();
}

function barra() {
  $('#punti').textContent = stato.punti;
  $('#numero').textContent = `${Math.min(stato.mano + (fase === 'svela' || fase === 'fatto' ? 0 : 1), MANI)} / ${MANI}`;
  $('#tempo').textContent = fase === 'versa' ? Math.ceil(Math.max(0, resta)) : '–';
  const serie = svela ? svela.serie : stato.serie;
  $('#serie').textContent = serie >= 2 ? `serie ${serie}${serie >= 3 ? ' · +5' : ''}` : '';
}

// ---------------------------------------------------------------- il sigillo e lo svelamento

function chiediSigillo(scaduto = false) {
  if (fase !== 'versa') return;
  versa = null; attivo = -1; segnaAttivo();
  fase = 'sigillo';
  comandi(); aggiorna();
  const n = restanti(vasi);
  di(`${scaduto ? `Tempo scaduto${n ? `: ${monete(n)} ${n === 1 ? 'resta' : 'restano'} sul vassoio` : ''}. ` : ''}Tocca il vaso di cui sei più sicuro: il sigillo vale tanti punti quante monete ci sono davvero. Se non è centrato, 10 in meno.`, 'forse');
  if (scaduto) suona('no');
}

function mettiSigillo(i) {
  if (fase !== 'sigillo') return;
  if (i >= 0 && i === mano.regalo) { di('Su questo vaso il sigillo non vale: l\'ha riempito il Polpo.', 'forse'); return; }
  sigillo = i;
  if (i >= 0) { celle[i].bollo.hidden = false; suona('si'); }
  mosse.push({ v: [...vasi], s: i });
  const prima = stato;
  stato = chiudiMano(stato, mano, mosse[mosse.length - 1]);
  for (const p of stato.svelati) lontani.push({ ...p, mano });
  fase = 'svela';
  svela = { passi: stato.svelati, k: -1, attesa: 0.5, punti: prima.punti, serie: prima.serie };
  stato = { ...stato, puntiVeri: stato.punti, punti: prima.punti }; // i punti salgono un vaso alla volta
  $('#ce-legenda').textContent = `La riga rossa è dove avevi messo tu${mano.tacche ? `, quella tratteggiata è l'Italia del ${META.anno}` : ''}.`;
  di('Il Polpo controlla i conti, dal vaso più piccolo al più grande. Quello a sorpresa per ultimo.');
  comandi(); aggiorna();
  $('#ce-salta').focus({ preventScroll: true });
  gira();
}

function prossimoVaso() {
  svela.k += 1;
  if (svela.k >= svela.passi.length) return chiudi();
  const p = svela.passi[svela.k];
  attivo = p.i; segnaAttivo();
  if (p.sorpresa || p.i === mano.sorpresa) { celle[p.i].cella.dataset.sorpresa = '1'; di(`E ora il vaso a sorpresa: ${mano.voci[p.i].nome}…`, 'forse'); }
  svela.arriva = 0; svela.mostrato = false;
}

function svelaAncora(dt) {
  if (!svela) return;
  if (svela.attesa > 0) { svela.attesa -= dt; if (svela.attesa <= 0) prossimoVaso(); return; }
  const p = svela.passi[svela.k];
  if (!p) return;
  if (mostra[p.i] !== p.vera) { // il vaso si riempie o si svuota fino al valore vero
    const ritmo = Math.min(0.07, 0.6 / Math.max(1, Math.abs(p.vera - p.messa)));
    svela.arriva += dt;
    if (meno) { mostra[p.i] = p.vera; aggiorna(); return; }
    while (svela && svela.arriva >= ritmo && mostra[p.i] !== p.vera) {
      svela.arriva -= ritmo;
      const verso = Math.sign(p.vera - mostra[p.i]);
      mostra[p.i] += verso;
      if (verso > 0) aggiungiCaduta(p.i, mostra[p.i] - 1); else togliCaduta(p.i, mostra[p.i]);
      tintinna(mostra[p.i], verso);
    }
    aggiorna();
    return;
  }
  if (!svela.mostrato) { svela.mostrato = true; verdetto(p, true); svela.attesa = p.i === mano.sorpresa ? 1.1 : meno ? 0.9 : 0.6; }
}

/** Il verdetto di un vaso: il cartellino, i punti, il suono. */
function verdetto(p, festa) {
  const c = celle[p.i], v = mano.voci[p.i];
  mostra[p.i] = p.vera;
  stato.punti = Math.max(0, stato.punti + p.totale);
  svela.serie = p.serieOra;
  c.cella.dataset.esito = p.esito;
  c.verdetto.hidden = false;
  c.verdetto.innerHTML = `<b>${SEGNI[p.esito]} ${p.totale > 0 ? '+' : ''}${p.totale}</b><i>${p.messa} → ${p.vera}</i>`;
  const extra = [p.serie ? `serie +${p.serie}` : '', p.sorpresa ? `vaso a sorpresa +${p.sorpresa}` : '', p.sigillo > 0 ? `sigillo +${p.sigillo}` : p.sigillo < 0 ? `sigillo ${p.sigillo}` : ''].filter(Boolean).join(', ');
  aggiorna();
  if (!festa) return;
  di(`${ESITI[p.esito]} ${v.nome}: tu ${p.messa}, vere ${p.vera}. ${p.punti ? `+${p.punti}` : 'Nessun punto'}${extra ? `, ${extra}` : ''}.`, TONI[p.esito]);
  const r = c.vaso.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 30;
  if (p.sorpresa) { annuncioGrande(palco, `Vaso a sorpresa! +${p.sorpresa}`); coriandoli(x, y, 34); suona('premio'); contento = 0.6; }
  else if (p.sigillo > 0) { annuncioGrande(palco, `Sigillo intatto! +${p.sigillo}`); coriandoli(x, y, 26); suona('premio'); contento = 0.6; }
  else if (p.esito === 'spaccato') { coriandoli(x, y, 12); suona('serie'); contento = 0.6; }
  else if (p.esito === 'centrato') { suona('si'); contento = 0.4; }
  else if (p.esito === 'lontano') suona('no');
}

function salta() {
  if (fase === 'sigillo') return mettiSigillo(-1);
  if (fase !== 'svela') return;
  const da = svela.mostrato ? svela.k + 1 : Math.max(0, svela.k);
  for (const p of svela.passi.slice(da)) { if (p.i === mano.sorpresa) celle[p.i].cella.dataset.sorpresa = '1'; verdetto(p, false); }
  cadute = [];
  chiudi();
}

function chiudi() {
  const fatti = svela.passi;
  stato = { ...stato, punti: stato.puntiVeri };
  const guadagno = stato.punti - svela.punti, serie = svela.serie;
  attivo = -1; segnaAttivo(); svela = null; fase = 'fatto';
  mostra = [...mano.vere];
  comandi(); aggiorna(); $('#serie').textContent = serie >= 2 ? `serie ${serie}` : '';
  const mossa = mosse[mosse.length - 1], presi = fatti.filter((p) => p.esito === 'spaccato' || p.esito === 'centrato').length;
  $('#ce-verdetto').textContent = `${stato.ultimaGiuste} monete su ${MONETE} al posto giusto, ${guadagno >= 0 ? '+' : ''}${guadagno} punti`;
  $('#ce-fatto').innerHTML = `${presi} ${presi === 1 ? 'vaso centrato' : 'vasi centrati'} su ${fatti.length}. 🎁 <b>Vaso a sorpresa.</b> ${esc(fraseSorpresa(mano))}`;
  const conf = mano.confronto.nome;
  $('#ce-tabella').innerHTML = `<thead><tr><th scope="col">Voce</th><th scope="col" class="n">Tu</th><th scope="col" class="n">Vere</th><th scope="col" class="n">€ a testa</th><th scope="col" class="n">${esc(conf)}, € a testa</th></tr></thead><tbody>${
    riepilogo(mano, mossa).sort((a, b) => b.vera - a.vera).map((r) => { const p = fatti.find((x) => x.i === r.i); return `<tr><th scope="row">${esc(r.icona)} ${esc(r.nome)}</th><td class="n">${r.regalo ? 'Polpo' : r.messa}</td><td class="n"><b>${r.vera}</b> <span class="seg" data-tono="${p ? TONI[p.esito] : ''}">${p ? SEGNI[p.esito] : ''}</span></td><td class="n">${migliaia(r.testa)}</td><td class="n">${migliaia(r.confronto)}</td></tr>`; }).join('')}</tbody>`;
  $('#ce-nota').textContent = `Le ultime due colonne sono euro per abitante in un anno${mano.tipo === 'anno' ? `, ai prezzi di ciascun anno, senza togliere l'inflazione dal ${mano.anno} al ${META.anno}` : ''}. ${mano.provvisorio ? 'I dati di questo Paese sono provvisori. ' : ''}`;
  $('#ce-comandi').hidden = true; $('#ce-spiega').hidden = false;
  $('#ce-prossima').textContent = finita(stato) ? 'Vedi il risultato' : 'Prossima mano';
  di(`${stato.ultimaGiuste} monete su ${MONETE} al posto giusto.`, 'si');
  $('#ce-prossima').focus({ preventScroll: true });
  $('#ce-spiega').scrollIntoView({ block: 'nearest', behavior: meno ? 'auto' : 'smooth' });
}

function avanti() { if (fase === 'fatto') { if (finita(stato)) fine(); else nuovaMano(); } }

function fine() {
  fase = 'ferma';
  $('#fine-punti').textContent = stato.punti;
  $('#fine-dettaglio').textContent = `${stato.giuste} monete su ${MANI * MONETE} al posto giusto · ${stato.centrati} vasi centrati su ${stato.vasi}${stato.spaccati ? ` · ${stato.spaccati} spaccati` : ''} · serie migliore ${stato.migliore}`;
  chiudiPartita({ gioco: GIOCO, punti: stato.punti, delGiorno: modo === 'giorno', sfida: modo === 'sfida' ? sfida : null, catalogo: MEDAGLIE,
    guadagnate: medaglieGuadagnate(stato), soglie: TITOLI, el: $('#fine-premi'), palco, raccolta: { ...RACCOLTA, ids: partita.mani.map(idMano) } });
  classificaFine({ gioco: GIOCO, el: $('#fine-classifica'), seme, delGiorno: modo === 'giorno', partita: { mani: mosse } });
  $('#rigioca').textContent = modo === 'sfida' ? 'Riprova la sfida' : modo === 'giorno' ? 'Riprova la sfida del giorno' : 'Gioca ancora';
  const ordine = Object.keys(VIAGGI), altro = ordine[(ordine.indexOf(partita.viaggio) + 1) % ordine.length];
  $('#altro-viaggio').textContent = `Cambia partita: ${VIAGGI[altro].nome}`; $('#altro-viaggio').dataset.v = altro; $('#altro-viaggio').hidden = modo === 'sfida';
  const peggio = lontani.filter((p) => p.esito === 'vicino' || p.esito === 'lontano').sort((a, b) => Math.abs(b.vera - b.messa) - Math.abs(a.vera - a.messa)).slice(0, 5);
  $('#fine-errori').innerHTML = peggio.length
    ? peggio.map((p) => `<li>${esc(p.mano.voci[p.i].icona)} <b>${esc(p.mano.voci[p.i].nome)}</b> (${esc(p.mano.titolo)}): tu ${p.messa}, vere <b>${p.vera}</b>, cioè ${migliaia(aTesta(p.mano.mln[p.i], p.mano.pop))} € a testa.</li>`).join('')
    : '<li>Nessuno: tutti i vasi centrati, in tutte e tre le mani.</li>';
  $('.tavolo-cento').hidden = true; $('#fine').hidden = false;
  inCima();
  $('#rigioca').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- pausa e suono

function pausaSiNo(si) {
  if (fase !== 'versa' || !partito || pausa === si) return;
  pausa = si; versa = null; attivo = -1; segnaAttivo();
  $('#ce-pausa').hidden = !si;
  di(si ? 'In pausa. Tocca un vaso o premi P per riprendere.' : 'Si riprende.');
  if (!si) gira();
}

let audio = null, ultimoTin = 0;
/** Il tintinnio della moneta: più acuto man mano che il vaso si riempie. Segue il pulsante del suono. */
function tintinna(n, verso) {
  if ($('#suono').getAttribute('aria-pressed') !== 'true') return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    if (t - ultimoTin < 0.03) return;
    ultimoTin = t;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime((verso > 0 ? 900 : 620) + Math.min(60, n) * 16, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.1);
  } catch { /* niente suono */ }
}

// ---------------------------------------------------------------- disegno

function leggiColori() {
  const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d;
  colori = { fondo: v('--fondo', '#F5F1E8'), carta: v('--carta', '#FFFDF8'), ink: v('--inchiostro', '#17202E'), ink3: v('--inchiostro-3', '#5D6270'), riga: v('--riga', '#DED6C4'), rosso: v('--accento', '#C2362B'), si: v('--si', '#16734A') };
}

/** Misura i vasi dal documento: il disegno sta sotto i bottoni veri. */
function misura() {
  if (!mano || $('.tavolo-cento').hidden) return;
  leggiColori();
  const b = campo.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  L = b.width; H = b.height;
  tela.width = Math.round(L * dpr); tela.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const alto = Math.min(...celle.map((c) => c.cella.offsetTop));
  geo = celle.map((c) => {
    const r = c.vaso.getBoundingClientRect(), largo = Math.min(r.width - 10, 92);
    const x = r.left - b.left + (r.width - largo) / 2, y = r.top - b.top + 46, alt = r.bottom - b.top - y - 4;
    return { x, y, w: largo, h: alt, cx: x + largo / 2, punta: r.top - b.top + 18, sotto: c.cella.offsetTop > alto + 10, sinistra: r.left - b.left, destra: r.right - b.left };
  });
  scegliRaggio();
  cadute = [];
  disegna();
}

/** Il raggio delle monete: lo stesso in tutti i vasi, così le altezze si confrontano a occhio. */
function scegliRaggio() {
  const g = geo[0];
  if (!g) return;
  capienza = Math.max(50, ...mostra, ...vasi, ...(mano.tacche || []), Math.max(...mano.vere) + 4);
  const W = g.w - 8, A = g.h - 8;
  let r = 9;
  while (r > 1.5) { const n = Math.floor(W / (2 * r)); if (n && Math.ceil(capienza / n) * r * 1.8 + r * 0.2 <= A) break; r -= 0.1; }
  raggio = r;
}
const perFila = () => Math.max(1, Math.floor((geo[0].w - 8) / (2 * raggio)));
function posto(i, k) { // il posto della moneta k nel vaso i
  const g = geo[i], n = perFila(), fila = Math.floor(k / n), col = k % n, passo = (g.w - 8) / n;
  const scarto = ((k * 37) % 5 - 2) * raggio * 0.05;
  return { x: g.x + 4 + passo * (col + 0.5) + scarto, y: g.y + g.h - 4 - raggio - fila * raggio * 1.8 };
}
const altezza = (i, quante) => { const g = geo[i]; return g.y + g.h - 4 - (quante / perFila()) * raggio * 1.8; };

function aggiungiCaduta(i, k) {
  if (!geo[i]) return;
  if (mostra[i] > capienza) scegliRaggio();
  if (meno) return;
  const a = posto(i, k);
  cadute.push({ i, k, x: geo[i].cx + ((k * 53) % 9 - 4), y: geo[i].punta + 18, vy: 60, vx: 0, a, rimbalzi: 0 });
}
function togliCaduta(i, k) {
  if (meno || !geo[i]) return;
  cadute = cadute.filter((c) => c.i !== i || c.k !== k || c.via);
  const a = posto(i, k);
  cadute.push({ i, k, x: a.x, y: a.y, via: true, vy: -420, vita: 0.4 });
}

/** La fisica: gravità, un rimbalzo o due, poi la moneta si ferma al suo posto. */
function muoviMonete(dt) {
  for (const c of cadute) {
    if (c.via) { c.y += c.vy * dt; c.vy += 500 * dt; c.x += (geo[c.i].cx - c.x) * dt * 5; c.vita -= dt; if (c.vita <= 0) c.ferma = true; continue; }
    c.a = posto(c.i, c.k);
    c.vy += 2600 * dt; c.y += c.vy * dt;
    c.x += (c.a.x - c.x) * Math.min(1, dt * 14);
    if (c.y >= c.a.y) { c.y = c.a.y; c.vy *= -0.32; c.rimbalzi += 1; if (c.rimbalzi > 2 || Math.abs(c.vy) < 60) c.ferma = true; }
  }
  if (cadute.some((c) => c.ferma)) cadute = cadute.filter((c) => !c.ferma);
}

function moneta(x, y, alfa = 1) {
  ctx.globalAlpha = alfa;
  ctx.fillStyle = '#E9B949'; ctx.strokeStyle = '#8F5B00'; ctx.lineWidth = Math.max(0.7, raggio * 0.16);
  ctx.beginPath(); ctx.arc(x, y, raggio - 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (raggio > 4.5) { ctx.beginPath(); ctx.arc(x, y, raggio * 0.5, 0, Math.PI * 2); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

function braccio(i, bx, by) {
  const g = geo[i], su = i === attivo, tx = g.cx, ty = g.punta;
  const verso = Math.sign(tx - bx) || 1, onda = meno ? 0 : Math.sin(orologio * 1.6 + i) * 4;
  ctx.strokeStyle = su ? colori.rosso : colori.ink3; ctx.globalAlpha = su ? 1 : g.sotto ? 0.35 : 0.5; ctx.lineWidth = su ? 8 : 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx + (tx - bx) * 0.12, by);
  if (g.sotto) { // seconda fila: il braccio scende nello spazio fra due vasi
    const gx = verso > 0 ? g.sinistra - 3 : g.destra + 3, primo = geo[0];
    ctx.bezierCurveTo(bx + (gx - bx) * 0.6, by + 8 + onda, gx, primo.punta - 10, gx, primo.y + 20);
    ctx.lineTo(gx, ty - 34);
    ctx.quadraticCurveTo(gx, ty - 16, tx, ty - 12);
  } else ctx.bezierCurveTo(bx + (tx - bx) * 0.45, by + 34 + onda, tx - onda, ty - 46, tx, ty);
  ctx.stroke(); ctx.globalAlpha = 1;
}

function polpo(x, y, s) {
  const salto = contento > 0 && !meno ? -Math.sin((contento / 0.6) * Math.PI) * 8 : 0;
  const g = attivo >= 0 ? geo[attivo] : null, gx = g ? Math.max(-1, Math.min(1, (g.cx - x) / 120)) * 7 : 0, gy = g ? 6 : 0;
  ctx.save(); ctx.translate(x, y + salto); ctx.scale(s, s);
  ctx.fillStyle = colori.rosso;
  ctx.beginPath(); ctx.moveTo(-82, 34); ctx.bezierCurveTo(-104, -96, 104, -96, 82, 34); ctx.bezierCurveTo(64, 64, -64, 64, -82, 34); ctx.fill();
  ctx.strokeStyle = colori.fondo; ctx.fillStyle = colori.fondo; ctx.lineWidth = 7;
  for (const k of [-26, 26]) { ctx.beginPath(); ctx.arc(k, -6, 22, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(k + gx, -6 + gy, 8, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(4, -6); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-14, 26); ctx.quadraticCurveTo(0, 36, 14, 26); ctx.stroke();
  ctx.restore();
}

function vaso(i) {
  const { x, y, w, h } = geo[i], r = Math.min(14, w * 0.2), su = i === attivo;
  ctx.beginPath();
  ctx.moveTo(x - 3, y); ctx.lineTo(x + w + 3, y); ctx.lineTo(x + w + 3, y + 5); ctx.lineTo(x + w, y + 5);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + 5); ctx.lineTo(x - 3, y + 5); ctx.closePath();
  ctx.fillStyle = colori.carta; ctx.fill();
  const voli = new Set(cadute.filter((c) => c.i === i && !c.via).map((c) => c.k));
  for (let k = 0; k < mostra[i]; k++) { if (voli.has(k)) continue; const p = posto(i, k); moneta(p.x, p.y); }
  // la riga dell'Italia di oggi, e quella di dove avevi messo tu
  const riga = (n, colore, tratto) => { const q = altezza(i, n); ctx.strokeStyle = colore; ctx.lineWidth = 2; ctx.setLineDash(tratto); ctx.beginPath(); ctx.moveTo(x + 2, q); ctx.lineTo(x + w - 2, q); ctx.stroke(); ctx.setLineDash([]); };
  if (mano.tacche) riga(mano.tacche[i], colori.ink, [4, 4]);
  if ((fase === 'svela' || fase === 'fatto') && i !== mano.regalo) riga(vasi[i], colori.rosso, []);
  ctx.strokeStyle = su ? colori.rosso : colori.ink; ctx.lineWidth = su ? 3 : 2; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 3, y + 5); ctx.lineTo(x - 3, y); ctx.moveTo(x + w + 3, y); ctx.lineTo(x + w + 3, y + 5); ctx.lineTo(x + w, y + 5);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + 5); ctx.lineTo(x - 3, y + 5);
  ctx.stroke();
}

function disegna() {
  if (!geo.length) return;
  ctx.clearRect(0, 0, L, H);
  const s = L < 560 ? 0.36 : 0.5, bx = L / 2, by = 46 * (s / 0.36) * 0.86;
  for (let i = 0; i < geo.length; i++) if (i !== attivo) braccio(i, bx, by + 8);
  if (attivo >= 0) braccio(attivo, bx, by + 8);
  polpo(bx, by, s);
  for (let i = 0; i < geo.length; i++) vaso(i);
  for (const c of cadute) moneta(c.x, c.y, c.via ? Math.max(0, c.vita / 0.4) : 1);
}

// ---------------------------------------------------------------- il tempo, a passi fissi

function gira() { if (!girando) { girando = true; ultimo = performance.now(); resto = 0; requestAnimationFrame(quadro); } }

function quadro(ora) {
  if (fase === 'ferma' || pausa) { girando = false; return; }
  resto += Math.min(0.1, (ora - ultimo) / 1000);
  ultimo = ora;
  while (resto >= PASSO) { resto -= PASSO; passo(PASSO); }
  disegna();
  if (fase === 'versa') $('#tempo').textContent = Math.ceil(Math.max(0, resta));
  if (fase === 'fatto' && !cadute.length && contento <= 0 && meno) { girando = false; return; }
  requestAnimationFrame(quadro);
}

function passo(dt) {
  orologio += dt;
  if (contento > 0) contento -= dt;
  if (fase === 'versa') {
    versaAncora(dt);
    if (partito) { const prima = resta; resta -= dt; if (prima > 10 && resta <= 10) di('Dieci secondi.', 'no'); if (resta <= 0) chiediSigillo(true); }
  } else if (fase === 'svela') svelaAncora(dt);
  muoviMonete(dt);
}

// ---------------------------------------------------------------- comandi

const quale = (el) => { const b = el?.closest?.('.vaso, .togli'); return b && griglia.contains(b) ? { i: +b.dataset.i, verso: b.classList.contains('togli') ? -1 : 1, b } : null; };
let dito = null;
griglia.addEventListener('pointerdown', (e) => {
  const q = quale(e.target);
  if (!q || e.button > 0 || dito !== null || q.b.disabled) return;
  dito = e.pointerId;
  if (q.verso > 0) e.preventDefault();
  q.b.focus({ preventScroll: true });
  try { griglia.setPointerCapture(e.pointerId); } catch { /* puntatore già finito */ }
  inizia(q.i, q.verso);
});
griglia.addEventListener('pointermove', (e) => { // il dito scivola da un vaso all'altro
  if (e.pointerId !== dito || !versa || versa.verso < 0) return;
  const q = quale(document.elementFromPoint(e.clientX, e.clientY));
  if (q && q.verso > 0 && q.i !== versa.i && q.i !== mano.regalo) inizia(q.i, 1);
});
const alza = (e) => { if (e.pointerId === dito) { dito = null; smetti(); } };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) griglia.addEventListener(t, alza);
griglia.addEventListener('contextmenu', (e) => e.preventDefault());
griglia.addEventListener('click', (e) => { // i lettori di schermo premono senza puntatore: una moneta per volta
  const q = quale(e.target);
  if (q && e.detail === 0 && e.pointerType !== 'touch' && e.pointerType !== 'mouse' && e.pointerType !== 'pen') { inizia(q.i, q.verso); smetti(); }
});

const perRiga = () => { const y = celle[0].cella.offsetTop; return celle.filter((c) => c.cella.offsetTop === y).length; };
let tasto = null;
document.addEventListener('keydown', (e) => {
  if (fase === 'ferma' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'p' || e.key === 'P') { pausaSiNo(!pausa); return; }
  const num = +(/^(?:Digit|Numpad)([1-8])$/.exec(e.code)?.[1] || (/^[1-8]$/.test(e.key) ? e.key : 0)), q = quale(document.activeElement);
  const giochi = fase === 'versa' || fase === 'sigillo';
  if (!giochi) return;
  if (num && num <= celle.length) {
    e.preventDefault();
    const i = num - 1;
    celle[i].vaso.focus({ preventScroll: true });
    if (!e.repeat) { tasto = e.code || e.key; inizia(i, e.shiftKey ? -1 : 1); }
  } else if (q && (e.key === ' ' || e.key === 'Enter')) {
    e.preventDefault();
    if (!e.repeat) { tasto = e.code || e.key; inizia(q.i, q.verso); }
  } else if (q && ['Backspace', 'Delete', '-'].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) { tasto = e.code || e.key; inizia(q.i, -1); }
  } else if (q && e.key.startsWith('Arrow')) {
    e.preventDefault();
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -perRiga(), ArrowDown: perRiga() }[e.key], j = q.i + d;
    if (j >= 0 && j < celle.length) celle[j].vaso.focus({ preventScroll: true });
  }
});
document.addEventListener('keyup', (e) => { if (tasto !== null && (e.code || e.key) === tasto) { tasto = null; if (quale(document.activeElement)) e.preventDefault(); smetti(); } });
window.addEventListener('blur', () => { tasto = null; dito = null; smetti(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pausaSiNo(true); });

$('#ce-avanti').addEventListener('click', () => { if (!restanti(vasi)) chiediSigillo(); });
$('#ce-salta').addEventListener('click', salta);
$('#ce-prossima').addEventListener('click', avanti);
$('#ce-riprendi').addEventListener('click', () => pausaSiNo(false));
$('#gioca').addEventListener('click', () => nuovaPartita(sfida ? 'sfida' : 'libera'));
$('#gioca-giorno').addEventListener('click', () => nuovaPartita('giorno'));
$('#rigioca').addEventListener('click', () => nuovaPartita());
$('#altro-viaggio').addEventListener('click', (e) => nuovaPartita('libera', e.currentTarget.dataset.v));
$('#condividi').addEventListener('click', () => condividi({ titolo: 'Cento euro di tasse', testo: testoCondivisione(stato, partita.viaggio), punti: stato.punti, seme, bottone: $('#condividi') }));
pulsanteSuono($('#suono'));
new ResizeObserver(misura).observe(campo);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', misura);

if (location.hash === '#prova') {
  window.centoProva = { seme: () => seme, stato: () => ({ ...stato }), mano: () => mano, vasi: () => [...vasi], fase: () => fase, mosse: () => mosse, resta: () => resta };
}
