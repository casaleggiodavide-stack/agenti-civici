// Il Palio del Polpo: la classifica generale. Legge i record che i giochi hanno lasciato nel browser,
// accende le braccia del Polpo, tiene la classifica della compagnia e disegna l'attestato. Niente esce da qui,
// tranne il cartellino che decidi tu di mandare.
import { totale, daBrowser, prossima, edizione, settimana, voto, puntiPer, medaglia, cartellino, linkCompagnia, leggiCartellino, totaleDaVoti, classifica, testoCondivisione, GIOCHI, DISCIPLINE, SOLO_PRIMO_INVIO, statoGiro, filaDelGiro } from '../../comune/ottiadi.js';
import { semeDelGiorno, coriandoli, ultimoGioco, rigaGiro } from '../../comune/premi.js';
import { profilo, cambiaNome, classificaOttiadi } from '../../comune/classifica.js';
import { nome } from '../../comune/nomi.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const it = (n) => n.toLocaleString('it-IT', { useGrouping: 'always' });
const CHIAVE = 'polpo-ottiadi-compagnia', VISTO = 'polpo-ottiadi-visto';
const deposito = (() => { try { localStorage.getItem('x'); return localStorage; } catch { return null; } })();
const leggi = (k, altro) => { try { return JSON.parse(deposito?.getItem(k) || 'null') ?? altro; } catch { return altro; } };
const scrivi = (k, v) => { try { deposito?.setItem(k, JSON.stringify(v)); } catch { /* niente */ } };
const meno = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** La medaglia disegnata: la lettera dice quale, non solo il colore. */
const COLORI = { oro: '#E5B65E', argento: '#C3CAD3', bronzo: '#C98A5B' };
function disegnaMedaglia(id) {
  if (!id) return '';
  return `<svg viewBox="0 0 24 24" width="24" height="24" role="img" aria-label="Medaglia: ${id}"><circle cx="12" cy="12" r="11" fill="${COLORI[id]}"/><text x="12" y="16.5" text-anchor="middle" font-size="13" font-weight="800" font-family="sans-serif" fill="#17202E">${id[0].toUpperCase()}</text></svg>`;
}

let io = totale(daBrowser(deposito).record), mioNome = profilo().nome;

function tuoi() {
  const { record, giornate } = daBrowser(deposito);
  io = totale(record);
  const p = prossima(io, ultimoGioco());
  $('#ot-titolo').textContent = io.titolo;
  const med = ['oro', 'argento', 'bronzo'].filter((m) => io.medaglie[m]).map((m) => `${io.medaglie[m]} di ${m}`).join(', ');
  if (io.giocati) {
    $('#ot-stato').textContent = `${io.completo ? `Giro completo: tutti e ${io.quanti} i giochi.` : `${io.giocati} ${io.giocati === 1 ? 'gioco' : 'giochi'} su ${io.quanti}.`}${med ? ` Medaglie: ${med}.` : ''}`;
  }
  const b = $('#ot-prossima');
  if (p) {
    b.href = `../${p.id}/`;
    b.textContent = !io.giocati ? `Comincia: ${p.nome}` : p.giocato ? `Migliora: ${p.nome} (${p.voto} su 100)` : `Prossima prova: ${p.nome}`;
  } else b.hidden = true;
  $('#ot-attestato').hidden = !io.giocati;
  { const oggi = semeDelGiorno(); $('#ot-giro').innerHTML = rigaGiro(statoGiro(giornate, oggi), filaDelGiro(giornate, oggi), '../'); }
  conta($('#ot-punti'), io.punti);

  io.discipline.forEach((d, k) => {
    const braccio = $(`[data-ob="${k}"]`), parte = d.punti / d.massimo;
    braccio.toggleAttribute('data-iniziato', d.giocati > 0);
    braccio.toggleAttribute('data-vuoto', parte === 0);
    braccio.toggleAttribute('data-finito', d.giocati === d.giochi.length);
    braccio.setAttribute('aria-label', `${d.nome}: ${d.punti} punti su ${d.massimo}`);
    const pieno = braccio.querySelector('.ob-pieno');
    pieno.getBoundingClientRect(); // così il riempimento parte da zero senza aspettare un fotogramma, che nelle schede in secondo piano non arriva
    pieno.style.strokeDasharray = `${Math.round(parte * 100)} 200`;
    const riga = $(`[data-disciplina="${k}"]`);
    riga.querySelector('[data-somma]').textContent = d.punti;
    for (const g of d.giochi) {
      if (!g.giocato) continue;
      const a = riga.querySelector(`[data-gioco="${g.id}"]`), v = a.querySelector('.ot-voto');
      v.textContent = g.voto; v.removeAttribute('data-mai');
      a.querySelector('[data-med]').innerHTML = disegnaMedaglia(g.medaglia);
      const meta = [50, 75, 100].find((x) => g.voto < x);
      a.querySelector('[data-dettaglio]').textContent = `Record ${it(g.punti)}.${meta ? ` ${medaglia(meta).nome} a ${it(puntiPer(g.id, meta))}.` : ' Meglio di così non si può.'}`;
    }
  });

  const oggi = semeDelGiorno(), ed = edizione(oggi), s = settimana(giornate, ed.da), giorno = (g) => { const [, m, d] = g.split('-'); return `${+d}/${+m}`; };
  $('#ot-edizione').innerHTML = `Edizione n. ${ed.numero}, dal ${giorno(ed.da)} al ${giorno(ed.a)}: <b>${s.punti}</b> punti, ${ed.restano === 1 ? 'è l\'ultimo giorno' : `restano ${ed.restano} giorni`}.`;
  $('#ot-settimana').innerHTML = s.prove.map((x, k) => {
    const suoi = GIOCHI.filter((g) => g.braccio === k), g = x.gioco ? GIOCHI.find((y) => y.id === x.gioco) : suoi[(ed.numero + new Date(`${oggi}T12:00:00Z`).getUTCDay()) % suoi.length];
    return `<li ${x.gioco ? 'data-fatta' : ''}><b>${esc(x.nome)}</b><span>${x.gioco ? x.voto : '–'}</span><small>${x.gioco ? `${esc(g.nome)}, ${giorno(x.giorno)}` : 'Ancora da fare'}</small>${x.gioco === g.id && x.giorno === oggi && SOLO_PRIMO_INVIO.has(g.id) ? '<small>Domani una sfida nuova</small>' : `<a href="../${g.id}/">${x.gioco ? 'Migliora' : `Gioca ${esc(g.nome)}`}</a>`}</li>`;
  }).join('');

  // il giro appena completato si festeggia una volta sola
  if (io.completo && !leggi(VISTO, false)) { scrivi(VISTO, true); const r = $('.ot-polpo').getBoundingClientRect(); coriandoli(r.left + r.width / 2, Math.max(80, r.top + r.height / 2), 60); }
}

function conta(el, fine) {
  if (meno || document.hidden || !fine) { el.textContent = it(fine); return; }
  const inizio = performance.now();
  setTimeout(() => { el.textContent = it(fine); }, 1000); // se i fotogrammi sono fermi, il numero giusto arriva lo stesso
  (function passo(ora) {
    const t = Math.min(1, (ora - inizio) / 900);
    el.textContent = it(Math.round(fine * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(passo);
  }(inizio));
}

// ---------------------------------------------------------------- la compagnia

const idNome = (n) => n.join('.');
let ordine = { per: 'punti', verso: -1 }, disciplina = '';
const compagnia = () => leggi(CHIAVE, []).filter((x) => Array.isArray(x?.voti) && nome(x.nome));

function arrivo() {
  const c = leggiCartellino(location.hash);
  if (!c || !nome(c.nome)) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (idNome(c.nome) === idNome(mioNome)) return; // è il tuo stesso cartellino
  const altri = compagnia(), prima = altri.find((x) => idNome(x.nome) === idNome(c.nome)), t = totaleDaVoti(c.voti);
  scrivi(CHIAVE, [...altri.filter((x) => x !== prima), { ...prima, ...c }].slice(-80));
  const chi = prima?.chi ? `${esc(prima.chi)} (${esc(nome(c.nome))})` : esc(nome(c.nome)), d = t.punti - io.punti;
  $('#ot-arrivo').innerHTML = `<p><b>${chi}</b> ${prima ? 'ha aggiornato il suo cartellino' : 'ti sfida al Palio del Polpo'}: ${it(t.punti)} punti, ${t.giocati} ${t.giocati === 1 ? 'gioco' : 'giochi'} su ${t.quanti}.</p>
    <p>${!io.giocati ? 'Tu non hai ancora giocato: comincia da una prova qualsiasi, dura pochi minuti.' : d > 0 ? `Ti mancano ${it(d)} punti per raggiungere il suo totale.` : d < 0 ? `Sei avanti di ${it(-d)} punti.` : 'Siete pari.'} <a href="#compagnia">Vedi la classifica della compagnia</a></p>`;
  $('#ot-arrivo').hidden = false;
}

function mostraCompagnia() {
  $('#ot-nome').textContent = nome(mioNome);
  const altri = compagnia(), el = $('#ot-compagnia');
  if (!altri.length) { el.innerHTML = '<p class="nota">La compagnia è vuota: compaiono qui tutti quelli di cui apri il cartellino.</p>'; return; }
  const punti = (t) => (disciplina === '' ? t.punti : t.discipline[disciplina].punti), giocati = (t) => (disciplina === '' ? t.giocati : t.discipline[disciplina].giocati);
  const righe = classifica([{ mio: true, nome: mioNome, t: io }, ...altri.map((x) => ({ ...x, t: totaleDaVoti(x.voti) }))].map((r) => ({ ...r, punti: punti(r.t), giocati: giocati(r.t), ori: (disciplina === '' ? r.t.giochi : r.t.discipline[disciplina].giochi).filter((g) => g.medaglia === 'oro').length })));
  const valore = (r) => (ordine.per === 'nome' ? (r.chi || nome(r.nome)).toLowerCase() : r[ordine.per]);
  righe.sort((a, b) => { const x = valore(a), y = valore(b); return (x < y ? -1 : x > y ? 1 : 0) * ordine.verso || a.posizione - b.posizione; });
  const testa = (k, t, c = '') => `<th scope="col" class="${c}" ${ordine.per === k ? `aria-sort="${ordine.verso < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-ordina="${k}">${t}</button></th>`;
  el.innerHTML = `<p class="ot-scegli"><label for="ot-quale">Classifica per</label> <select id="ot-quale"><option value="">Tutti i giochi</option>${DISCIPLINE.map((d, k) => `<option value="${k}" ${disciplina === k ? 'selected' : ''}>${esc(d.nome)}</option>`).join('')}</select></p>
    <div class="scorri"><table class="ot-compagnia"><thead><tr>${testa('posizione', 'Posto')}${testa('nome', 'Chi')}${testa('punti', 'Punti', 'n')}${testa('giocati', 'Giochi', 'n')}${testa('ori', 'Ori', 'n ori')}<th><span class="sr-only">Togli</span></th></tr></thead><tbody>
    ${righe.map((r) => `<tr class="${r.mio ? 'mio' : ''}"><td>${r.posizione}°</td><td>${r.mio ? `<b>Tu</b><small>${esc(nome(r.nome))}</small>` : `<input type="text" maxlength="24" data-chi="${idNome(r.nome)}" value="${esc(r.chi || '')}" placeholder="Chi è?" aria-label="Chi è ${esc(nome(r.nome))}? Resta solo in questo browser"><small>${esc(nome(r.nome))}</small>`}</td><td class="n"><b>${it(r.punti)}</b></td><td class="n">${r.giocati}</td><td class="n ori">${r.ori}</td><td class="n">${r.mio ? '' : `<button type="button" class="ot-togli" data-togli="${idNome(r.nome)}" aria-label="Togli ${esc(r.chi || nome(r.nome))}">✕</button>`}</td></tr>`).join('')}
    </tbody></table></div><p class="nota">«Chi è?» lo scrivi e lo vedi solo tu: resta in questo browser.</p>`;
}

$('#ot-compagnia').addEventListener('click', (e) => {
  const o = e.target.closest('[data-ordina]'), t = e.target.closest('[data-togli]');
  if (o) { const per = o.dataset.ordina; ordine = { per, verso: ordine.per === per ? -ordine.verso : (per === 'posizione' || per === 'nome' ? 1 : -1) }; mostraCompagnia(); $(`[data-ordina="${per}"]`).focus(); }
  if (t) { scrivi(CHIAVE, compagnia().filter((x) => idNome(x.nome) !== t.dataset.togli)); mostraCompagnia(); $('#ot-manda').focus(); }
});
$('#ot-compagnia').addEventListener('change', (e) => {
  if (e.target.id === 'ot-quale') { disciplina = e.target.value === '' ? '' : +e.target.value; mostraCompagnia(); $('#ot-quale').focus(); }
  if (e.target.dataset.chi) scrivi(CHIAVE, compagnia().map((x) => (idNome(x.nome) === e.target.dataset.chi ? { ...x, chi: e.target.value.trim().slice(0, 24) } : x)));
});
$('#ot-cambia').addEventListener('click', () => { mioNome = cambiaNome(); mostraCompagnia(); });
$('#ot-manda').addEventListener('click', async () => {
  const url = linkCompagnia(location.href, mioNome, io), b = $('#ot-manda');
  try {
    if (navigator.share) await navigator.share({ title: 'Il Palio del Polpo', text: testoCondivisione(io), url });
    else { await navigator.clipboard.writeText(`${testoCondivisione(io)} ${url}`); b.textContent = 'Cartellino copiato: incollalo dove vuoi'; }
  } catch (e) { if (e?.name !== 'AbortError') window.prompt('Copia il tuo cartellino:', url); }
});

// ---------------------------------------------------------------- l'attestato

async function attestato() {
  try { await document.fonts.load('800 80px "Bricolage Grotesque"'); await document.fonts.load('400 30px "Atkinson Hyperlegible Next"'); } catch { /* caratteri di sistema */ }
  const L = 1080, A = 1350, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = L; c.height = A;
  const blu = '#17202E', rosso = '#FF4A36', crema = '#F2EFE8', grigio = '#8A93A3';
  const titoli = '"Bricolage Grotesque", system-ui, sans-serif', testo = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
  const scrivo = (t, X, Y, px, peso, colore, fam = testo, dove = 'left', largo = 0) => { do { x.font = `${peso} ${px}px ${fam}`; px -= 2; } while (largo && x.measureText(t).width > largo && px > 16); x.fillStyle = colore; x.textAlign = dove; x.fillText(t, X, Y); };
  x.fillStyle = crema; x.fillRect(0, 0, L, A);
  x.fillStyle = blu; x.fillRect(0, 0, L, 660);
  // il Polpo: ogni braccio pieno per quanto vale la sua disciplina
  x.save(); x.translate(L - 300, 330); x.lineCap = 'round';
  io.discipline.forEach((d, k) => {
    x.save(); x.rotate(((k * 45 - 90) * Math.PI) / 180);
    const tratto = new Path2D('M52 0 C86 -34 108 32 142 0');
    x.lineWidth = 30; x.strokeStyle = '#3A4659'; x.stroke(tratto);
    const parte = d.punti / d.massimo;
    if (parte > 0) { x.strokeStyle = rosso; x.setLineDash([parte * 104, 400]); x.stroke(tratto); x.setLineDash([]); }
    x.translate(184, 0); x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fillStyle = d.giocati === d.giochi.length ? rosso : d.giocati ? crema : '#3A4659'; x.fill();
    x.rotate((-(k * 45 - 90) * Math.PI) / 180); x.scale(1.9, 1.9); x.translate(-12, -12);
    x.strokeStyle = d.giocati ? blu : grigio; x.lineWidth = 2.2; x.lineJoin = 'round'; x.stroke(new Path2D($(`[data-ob="${k}"] .ob-ic`).getAttribute('d')));
    x.restore();
  });
  x.fillStyle = rosso; x.beginPath(); x.arc(0, 0, 78, 0, 7); x.fill();
  for (const s of [-28, 28]) { x.beginPath(); x.arc(s, -4, 25, 0, 7); x.fillStyle = crema; x.fill(); x.lineWidth = 6; x.strokeStyle = blu; x.stroke(); x.beginPath(); x.arc(s + 3, -5, 9, 0, 7); x.fillStyle = blu; x.fill(); }
  x.restore();
  scrivo('Il Palio', 64, 130, 76, 800, crema, titoli); scrivo('del Polpo', 64, 206, 76, 800, crema, titoli);
  scrivo(it(io.punti), 60, 440, 170, 800, rosso, titoli, 'left', 440); scrivo(`punti su ${it(io.massimo)}`, 64, 492, 32, 400, crema);
  scrivo(io.completo ? `Giro completo, ${io.quanti} giochi` : `${io.giocati} giochi su ${io.quanti}`, 64, 590, 32, 600, crema);
  scrivo(nome(mioNome), 64, 740, 34, 600, '#5D6270'); scrivo(io.titolo, 64, 806, 62, 800, blu, titoli, 'left', L - 128);
  io.discipline.forEach((d, k) => {
    const X = k % 2 ? 564 : 64, Y = 880 + Math.floor(k / 2) * 88;
    scrivo(d.nome, X, Y, 30, 600, blu); scrivo(`${d.punti} su ${d.massimo}`, X + 452, Y, 28, 400, '#5D6270', testo, 'right');
    x.fillStyle = '#DED6C4'; x.fillRect(X, Y + 16, 452, 12); x.fillStyle = '#C2362B'; x.fillRect(X, Y + 16, 452 * (d.punti / d.massimo), 12);
  });
  const [a, m, g] = semeDelGiorno().split('-');
  scrivo(`Il Polpo civico, ${+g}/${+m}/${a}. Un gioco: non è un titolo di studio.`, 64, A - 48, 26, 400, '#5D6270');
  return c;
}
$('#ot-attestato').addEventListener('click', async () => {
  const c = await attestato();
  c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'palio-del-polpo.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/png');
});

arrivo(); tuoi(); mostraCompagnia();
classificaOttiadi($('#ot-tutti')).then((c) => { $('#tutti').hidden = !c; });
window.addEventListener('hashchange', () => { arrivo(); mostraCompagnia(); });
// si torna qui da un gioco con «indietro»: i punti nuovi ci sono già
window.addEventListener('pageshow', (e) => { if (e.persisted) { tuoi(); mostraCompagnia(); } });
if (location.hash === '#prova') window.ottiadiProva = { attestato, cartellino: () => cartellino(mioNome, io), voto };
