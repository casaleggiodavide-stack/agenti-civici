// Gioca con il Polpo: quello che i giochi hanno in comune per essere divertenti e far tornare a giocare.
//   - partite ripetibili: la sfida del giorno (uguale per tutti) e la sfida a un amico (stessa partita, stesso seme)
//   - titoli secondo i punti, record personale, medaglie da sbloccare
//   - piccole sorprese: coriandoli, suoni brevi (spegnibili), annunci
// Niente server e niente dati personali: record e medaglie restano nel browser; il link di sfida contiene
// solo i punti da battere e il seme della partita.
import { voto, totale, daBrowser, medaglia, prossima, GIOCHI, SOLO_PRIMO_INVIO, statoGiro, filaDelGiro } from './ottiadi.js';

/** Generatore pseudocasuale ripetibile (mulberry32) a partire da una parola. */
export function caso(seme) {
  let h = 1779033703 ^ String(seme).length;
  for (const c of String(seme)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Il seme della sfida del giorno: la data italiana, uguale per tutti. */
export function semeDelGiorno(d = new Date()) {
  return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); // AAAA-MM-GG
}

/** Legge la sfida dall'indirizzo: #sfida=120&seme=xyz. Restituisce null se non c'è. */
export function leggiSfida(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const punti = Number(p.get('sfida'));
  const seme = (p.get('seme') || '').replace(/[^\w-]/g, '').slice(0, 24);
  if (!Number.isFinite(punti) || punti <= 0 || punti > 100000) return null;
  return { punti: Math.round(punti), seme: seme || null };
}

/** Il link per sfidare un amico sulla stessa partita. */
export function linkSfida(base, punti, seme) {
  const u = String(base).split('#')[0];
  return `${u}#sfida=${Math.round(punti)}${seme ? `&seme=${encodeURIComponent(seme)}` : ''}`;
}

/** Un seme nuovo per una partita libera. */
export const semeNuovo = () => Math.random().toString(36).slice(2, 10);

/** Il titolo secondo i punti: soglie crescenti [[punti, titolo], ...]. */
export function titolo(punti, soglie) {
  let t = soglie[0][1];
  for (const [min, nome] of soglie) if (punti >= min) t = nome;
  return t;
}

/** Il titolo dopo quello raggiunto: { nome, mancano }, o null se è già l'ultimo. */
export function prossimoTitolo(punti, soglie) {
  const dopo = soglie.find(([min]) => min > punti);
  return dopo ? { nome: dopo[1], mancano: dopo[0] - punti } : null;
}

// ---------------------------------------------------------------- record e medaglie (solo nel browser)

function memoria() {
  try { const k = '__polpo__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; } catch { return null; }
}

/** Il giorno prima di AAAA-MM-GG. */
export function giornoPrima(giorno) {
  const d = new Date(`${giorno}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function archivio(gioco, deposito = memoria()) {
  const chiave = `polpo-gioco-${gioco}`;
  const leggi = () => {
    let x = {};
    try { x = JSON.parse(deposito?.getItem(chiave) || '{}') || {}; } catch { x = {}; }
    if (!x.record) { // il record delle prime versioni del gioco
      try { const v = +(deposito?.getItem(`polpo-${gioco}-record`) || 0); if (v > 0) { x.record = v; x.partite = x.partite || 1; } } catch { /* niente */ }
    }
    return x;
  };
  const scrivi = (x) => { try { deposito?.setItem(chiave, JSON.stringify(x)); } catch { /* niente */ } };
  return {
    leggi,
    /** Registra una partita: record, giorni di fila, migliore della sfida del giorno. */
    partita(punti, oggi = semeDelGiorno(), delGiorno = false) {
      const x = leggi();
      const prima = x.record || 0, partite = (x.partite || 0) + 1;
      const fila = x.ultimo === oggi ? (x.fila || 1) : x.ultimo === giornoPrima(oggi) ? (x.fila || 1) + 1 : 1;
      const giorno = delGiorno ? { data: oggi, record: Math.max(x.giorno?.data === oggi ? x.giorno.record : 0, punti) } : x.giorno;
      // per l'edizione della settimana (ottiadi.js): le sfide del giorno delle ultime tre settimane, con le stesse regole della classifica
      const giorni = { ...(x.giorni || {}) };
      if (delGiorno) giorni[oggi] = oggi in giorni ? (SOLO_PRIMO_INVIO.has(gioco) ? giorni[oggi] : Math.max(giorni[oggi], punti)) : punti;
      for (const g of Object.keys(giorni).sort().slice(0, -21)) delete giorni[g];
      scrivi({ ...x, record: Math.max(prima, punti), partite, ultimo: oggi, fila, giorno, ...(Object.keys(giorni).length ? { giorni } : {}) });
      return { record: Math.max(prima, punti), prima, nuovoRecord: punti > prima && prima > 0, partite, fila, migliorOggi: giorno?.data === oggi ? giorno.record : null };
    },
    /** Aggiunge alla raccolta le cose imparate in questa partita: quante sono nuove e quante sono in tutto. */
    raccogli(ids) {
      const x = leggi(), gia = new Set(x.raccolta || []);
      const nuove = [...new Set((ids || []).map(String))].filter((i) => !gia.has(i));
      if (nuove.length) scrivi({ ...x, raccolta: [...gia, ...nuove] });
      return { nuove: nuove.length, prese: gia.size + nuove.length };
    },
    /** Sblocca le medaglie guadagnate: restituisce solo quelle nuove. */
    medaglie(guadagnate) {
      const x = leggi();
      const gia = new Set(x.medaglie || []);
      const nuove = guadagnate.filter((m) => !gia.has(m));
      if (nuove.length) scrivi({ ...x, medaglie: [...gia, ...nuove] });
      return nuove;
    },
  };
}

// ---------------------------------------------------------------- sorprese

/** Coriandoli nei tre colori del sito, da un punto dello schermo (rispetta il movimento ridotto). */
export function coriandoli(x, y, quanti = 28) {
  if (typeof document === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const strato = document.createElement('div');
  strato.className = 'coriandoli';
  strato.setAttribute('aria-hidden', 'true');
  const colori = ['#FF4A36', '#F2EFE8', '#62D29C', '#F0C252'];
  for (let i = 0; i < quanti; i++) {
    const c = document.createElement('i');
    const ang = Math.random() * Math.PI * 2, forza = 60 + Math.random() * 140;
    c.style.cssText = `left:${x}px;top:${y}px;background:${colori[i % colori.length]};--dx:${Math.cos(ang) * forza}px;--dy:${Math.sin(ang) * forza - 60}px;--r:${Math.random() * 720 - 360}deg`;
    strato.appendChild(c);
  }
  document.body.appendChild(strato);
  setTimeout(() => strato.remove(), 1300);
}

let audio = null, muto = (() => { try { return localStorage.getItem('polpo-suono') === 'no'; } catch { return false; } })();

/** Suoni brevi fatti al volo (niente file): «si», «no», «serie», «premio». */
export function suona(tipo) {
  if (muto || typeof window === 'undefined') return;
  // sul telefono l'errore e il premio si sentono anche nelle dita (dove il browser lo permette)
  try { const v = { no: 45, premio: [25, 40, 25, 40, 60], serie: 20 }[tipo]; if (v && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(v); } catch { /* niente vibrazione */ }
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const note = { si: [660, 880], no: [220, 170], serie: [523, 659, 784], premio: [523, 659, 784, 1047] }[tipo] || [440];
    note.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.07;
      o.type = tipo === 'no' ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.18);
    });
  } catch { /* niente suono */ }
}

/** Il pulsante per accendere e spegnere il suono. */
export function pulsanteSuono(b) {
  const scrivi = () => { b.textContent = muto ? '🔇 Suono' : '🔊 Suono'; b.setAttribute('aria-pressed', muto ? 'false' : 'true'); };
  b.addEventListener('click', () => { muto = !muto; try { localStorage.setItem('polpo-suono', muto ? 'no' : 'si'); } catch { /* niente */ } scrivi(); if (!muto) suona('si'); });
  scrivi();
}

/** Un annuncio grande e breve al centro del gioco («Serie da 10!»). */
export function annuncioGrande(contenitore, testo) {
  if (typeof document === 'undefined') return;
  const a = document.createElement('div');
  a.className = 'annuncio-grande';
  a.textContent = testo;
  a.setAttribute('aria-hidden', 'true');
  contenitore.appendChild(a);
  setTimeout(() => a.remove(), 1400);
}

/** Il riquadro finale con titolo, record, medaglie nuove e sfida. */
export function riquadroFine({ titoloOttenuto, record, nuovoRecord, medaglieNuove, catalogo, sfida, punti, mancano, fila = 1, migliorOggi = null, prossimo = null }) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const righe = [`<p class="titolo-polpo">${esc(titoloOttenuto)}</p>`];
  if (prossimo) righe.push(`<p class="vicino">Ancora <b>${prossimo.mancano.toLocaleString('it-IT')}</b> ${prossimo.mancano === 1 ? 'punto' : 'punti'} per il titolo «${esc(prossimo.nome)}».</p>`);
  if (sfida) righe.push(punti > sfida.punti ? `<p class="sfida-esito si">Sfida vinta: hai superato ${sfida.punti} punti!</p>` : `<p class="sfida-esito no">Sfida persa: ne servivano ${sfida.punti}. Riprova la stessa partita.</p>`);
  if (nuovoRecord) righe.push('<p class="sfida-esito si">Nuovo record personale!</p>');
  else if (mancano > 0) righe.push(`<p class="vicino">Ti mancavano ${mancano} punti per il tuo record (${record}).</p>`);
  if (migliorOggi !== null) righe.push(`<p class="vicino">Sfida del giorno: il tuo migliore di oggi è ${migliorOggi}. Domani ce n'è una nuova.</p>`);
  if (fila > 1) righe.push(`<p class="vicino">🔥 ${fila} giorni di fila: torna domani per allungare la serie.</p>`);
  if (medaglieNuove.length) righe.push(`<p class="medaglie-nuove"><b>Medaglie nuove:</b> ${medaglieNuove.map((m) => `<span class="medaglia">${esc(catalogo[m].icona)} ${esc(catalogo[m].nome)}</span>`).join(' ')}</p>`);
  return righe.join('');
}

/** L'elenco di tutte le medaglie, con quelle già prese accese. */
export function elencoMedaglie(catalogo, prese) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return Object.entries(catalogo).map(([id, m]) => `<li class="${prese.includes(id) ? 'presa' : ''}" title="${esc(m.come)}"><span>${esc(m.icona)}</span> ${esc(m.nome)}<small>${esc(m.come)}</small></li>`).join('');
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * La schermata d'apertura: la sfida ricevuta, il record, i giorni di fila, le medaglie.
 * Restituisce la sfida letta dall'indirizzo (o null).
 */
export function preparaApertura({ gioco, catalogo, el, bottone, raccolta = null }) {
  const sfida = leggiSfida(typeof location === 'undefined' ? '' : location.hash);
  const x = archivio(gioco).leggi();
  const prese = x.medaglie || [], oggi = semeDelGiorno();
  const righe = [];
  if (sfida && el) { // in cima, prima delle regole: è la prima cosa che vede chi apre il link
    const banner = document.createElement('p');
    banner.className = 'banner-sfida';
    banner.innerHTML = `Ti hanno sfidato: fai più di <b>${sfida.punti}</b> punti${sfida.seme ? ', con la stessa partita di chi ti ha sfidato' : ''}.`;
    (el.closest('.velo-box') || el.parentElement).prepend(banner);
    if (bottone) bottone.textContent = 'Accetta la sfida';
  }
  const info = [];
  if (x.record) info.push(`Il tuo record: <b>${x.record}</b>`);
  if (x.giorno?.data === oggi) info.push(`oggi nella sfida del giorno: <b>${x.giorno.record}</b>`);
  if (x.fila > 1 && (x.ultimo === oggi || x.ultimo === giornoPrima(oggi))) info.push(`🔥 ${x.fila} giorni di fila`);
  if (info.length) righe.push(`<p class="vicino">${info.join(' · ')}</p>`);
  if (x.partite) righe.push(setteGiorni(x, oggi));
  if (raccolta && (x.raccolta || []).length) righe.push(rigaRaccolta({ prese: contaRaccolta(x, raccolta), totale: raccolta.totale, cosa: raccolta.cosa }));
  righe.push(`<details class="medaglie"><summary>Medaglie: ${prese.filter((m) => catalogo[m]).length} su ${Object.keys(catalogo).length}</summary><ul>${elencoMedaglie(catalogo, prese)}</ul></details>`);
  const cosa = daBrowser(memoria()), t = totale(cosa.record), giro = statoGiro(cosa.giornate, oggi);
  const p = !sfida && GIOCHI.some((g) => g.id === gioco) ? passaggio(gioco, t, giro) : null;
  const qui = giro.prove.find((g) => g.id === gioco);
  const scatola = el ? (el.closest('.velo-box') || el.parentElement) : null, scelta = bottone?.closest('.scelta-partita') || bottone;
  if (!sfida && qui && !qui.fatta && el && scelta) { // oggi questo gioco è una delle tre prove: la sfida del giorno passa davanti
    const invito = document.createElement('p');
    invito.className = 'invito-giro';
    invito.innerHTML = `<b>Oggi è una delle tre prove del Palio.</b> Vale la sfida del giorno, la stessa partita per tutti${giro.fatte ? `: ne hai già ${giro.fatte === 1 ? 'fatta una' : `fatte ${giro.fatte}`}` : ''}.`;
    scelta.before(invito);
    const g = document.getElementById('gioca-giorno');
    if (g && bottone) { g.classList.add('btn-primario'); bottone.classList.remove('btn-primario'); g.textContent = 'Gioca la prova di oggi'; bottone.textContent = 'Partita libera'; scelta.prepend(g); }
  }
  // chi ha già giocato trova subito i pulsanti: le regole restano a un tocco
  const regole = scatola?.querySelector(':scope > ol');
  if (regole && (x.partite || 0) >= 2 && !scatola.querySelector('.regole-ripasso')) {
    const d = document.createElement('details');
    d.className = 'regole-ripasso';
    d.innerHTML = '<summary>Come si gioca</summary>';
    regole.before(d); d.append(regole);
  }
  if (p) righe.push(`<p class="vicino">Palio del Polpo: ${t.giocati} ${t.giocati === 1 ? 'gioco' : 'giochi'} su ${t.quanti}. Non ti va questo? <a href="${p.href}">${esc(p.testo)}</a></p>`);
  if (el) el.innerHTML = righe.join('');
  mostraPassaggio(gioco, t, giro);
  return sfida;
}

/**
 * La raccolta in una riga con la sua barra. cosa: come si chiamano le cose raccolte («messaggi riconosciuti»);
 * valide: gli id che esistono oggi nel gioco (quelli tolti dal gioco non si contano più).
 */
export function rigaRaccolta({ prese, totale, cosa, nuove = 0 }) {
  const n = Math.min(prese, totale), parte = totale ? Math.round((n / totale) * 100) : 0;
  const coda = n >= totale ? ' Raccolta completa!' : nuove ? ` <b>+${nuove}</b> con questa partita.` : '';
  return `<div class="raccolta${n >= totale ? ' piena' : ''}"><p><b>La tua raccolta:</b> ${n} su ${totale} ${esc(cosa)}.${coda}</p><div class="raccolta-barra" role="img" aria-label="${parte} per cento"><i style="width:${parte}%"></i></div></div>`;
}
const contaRaccolta = (x, raccolta) => { const valide = raccolta.valide ? new Set(raccolta.valide.map(String)) : null; return (x.raccolta || []).filter((i) => !valide || valide.has(i)).length; };

const GIORNI_BREVI = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
/** La sfida del giorno negli ultimi sette giorni: un pallino pieno per ogni giorno giocato, oggi per ultimo. */
export function setteGiorni(x, oggi) {
  const fatti = new Set([...Object.keys(x.giorni || {}), ...(x.giorno?.data ? [x.giorno.data] : [])]);
  const giorni = [];
  for (let d = oggi, k = 0; k < 7; k++, d = giornoPrima(d)) giorni.unshift(d);
  const quanti = giorni.filter((d) => fatti.has(d)).length;
  const pallini = giorni.map((d) => `<i class="${fatti.has(d) ? 'fatto' : ''}${d === oggi ? ' oggi' : ''}">${GIORNI_BREVI[new Date(`${d}T12:00:00Z`).getUTCDay()]}</i>`).join('');
  return `<p class="sette-giorni" role="img" aria-label="Sfida del giorno negli ultimi sette giorni: ${quanti} su 7${fatti.has(oggi) ? '' : ', oggi non ancora'}">${pallini}<span>${fatti.has(oggi) ? 'oggi fatta' : 'oggi ti aspetta'}</span></p>`;
}

/** Le prove di oggi in una riga: le tre prove, quelle fatte, la serie. prefisso: il percorso verso giochi/. */
export function rigaGiro(giro, fila, prefisso = '../', appenaChiuso = false) {
  const prove = giro.prove.map((g) => `<a class="${g.fatta ? 'fatta' : ''}" href="${prefisso}${g.id}/">${g.fatta ? '✓' : '○'} ${esc(g.nome)}</a>`).join('');
  const serie = fila > 1 ? ` · 🔥 ${fila}${fila >= 21 ? '+' : ''} giorni di fila` : '';
  const testa = giro.completo ? `${appenaChiuso ? 'Le tre prove di oggi: fatte!' : 'Le tre prove di oggi: fatte'}${serie}. Domani ce ne sono altre tre.` : `Le prove di oggi: ${giro.fatte} su ${giro.quante}${serie}`;
  return `<div class="giro-oggi${giro.completo ? ' chiuso' : ''}"><b>${testa}</b><span class="giro-prove">${prove}</span></div>`;
}

const ULTIMO = 'polpo-ottiadi-ultimo';
/** Il gioco appena fatto: la pagina del Palio riparte da lì. */
export function ultimoGioco() { try { return memoria()?.getItem(ULTIMO) || null; } catch { return null; } }

/** Dove porta «Prossimo gioco» da questo gioco: testo e indirizzo. */
export function passaggio(gioco, t, giro = null) {
  const delGiro = giro && !giro.completo ? giro.prove.find((g) => !g.fatta && g.id !== gioco) : null;
  if (delGiro) return { testo: `Prova di oggi: ${delGiro.nome}`, href: `../${delGiro.id}/` };
  const p = prossima(t, gioco);
  if (p) return { testo: `${p.giocato ? 'Migliora' : 'Prossimo gioco'}: ${p.nome}`, href: `../${p.id}/` };
  return { testo: 'Hai finito: la classifica generale', href: '../palio/' };
}

/** Il pulsante per passare al gioco successivo, accanto a «Gioca ancora»; in apertura, il modo di saltare questo. */
function mostraPassaggio(gioco, t, giro = null) {
  if (typeof document === 'undefined' || !GIOCHI.some((g) => g.id === gioco)) return;
  const { testo, href } = passaggio(gioco, t, giro);
  let b = document.getElementById('prossimo-gioco');
  if (!b) {
    const vicino = document.getElementById('condividi');
    if (!vicino) return;
    b = document.createElement('a');
    b.id = 'prossimo-gioco'; b.className = 'btn';
    vicino.before(b);
  }
  b.href = href; b.textContent = `${testo} →`;
}

const migliaia = (n) => n.toLocaleString('it-IT', { useGrouping: 'always' });

/** La riga del Palio a fine partita: quanto vale la prova e quanto fa il totale. */
export function rigaOttiadi(gioco, punti, prima, adesso) {
  if (!GIOCHI.some((g) => g.id === gioco)) return '';
  const v = voto(gioco, punti), guadagnati = adesso.punti - prima.punti, m = medaglia(v);
  const gara = adesso.completo && !prima.completo ? `<b>Giro completo!</b> Hai provato tutti e ${adesso.quanti} i giochi: ` : '';
  return `<p class="riga-ottiadi">Palio del Polpo: questa partita vale <b>${v}</b> su 100${m ? ` (${m.nome.toLowerCase()})` : ''}. ${gara}${gara ? 'il' : 'Il'} tuo totale è <b>${migliaia(adesso.punti)}</b> su ${migliaia(adesso.massimo)}${guadagnati > 0 ? `, <b>+${guadagnati}</b> con questa` : ''}. <a href="../palio/">Vedi la classifica generale</a></p>`;
}

/**
 * Chiude la partita: registra punti e medaglie, scrive il riquadro finale, festeggia record e medaglie.
 * Restituisce { record, nuovoRecord, medaglieNuove }.
 */
export function chiudiPartita({ gioco, punti, delGiorno, sfida, catalogo, guadagnate, soglie, el, palco, raccolta = null }) {
  const oggi = semeDelGiorno();
  const a = archivio(gioco), cosaPrima = daBrowser(memoria()), prima = totale(cosaPrima.record), giroPrima = statoGiro(cosaPrima.giornate, oggi);
  const r = a.partita(punti, oggi, delGiorno);
  const cosa = daBrowser(memoria()), giro = statoGiro(cosa.giornate, oggi), giroChiuso = giro.completo && !giroPrima.completo;
  const nelPalio = GIOCHI.some((g) => g.id === gioco);
  const medaglieNuove = a.medaglie(guadagnate.filter((m) => catalogo[m]));
  // la raccolta: quello che hai imparato in tutte le partite, non solo in questa
  let rigaR = '', raccoltaPiena = false;
  if (raccolta) {
    const primaR = contaRaccolta(a.leggi(), raccolta), { nuove } = a.raccogli(raccolta.ids), prese = contaRaccolta(a.leggi(), raccolta);
    rigaR = rigaRaccolta({ prese, totale: raccolta.totale, cosa: raccolta.cosa, nuove });
    raccoltaPiena = prese >= raccolta.totale && primaR < raccolta.totale;
  }
  if (el) el.innerHTML = riquadroFine({ titoloOttenuto: titolo(punti, soglie), record: r.prima, nuovoRecord: r.nuovoRecord, medaglieNuove, catalogo, sfida, punti,
    mancano: r.prima - punti, fila: r.fila, migliorOggi: delGiorno ? r.migliorOggi : null, prossimo: prossimoTitolo(punti, soglie) })
    + rigaR + rigaOttiadi(gioco, punti, prima, totale(cosa.record))
    + (nelPalio && (giro.fatte || delGiorno) ? rigaGiro(giro, filaDelGiro(cosa.giornate, oggi), '../', giroChiuso) : '');
  try { memoria()?.setItem(ULTIMO, gioco); } catch { /* niente */ }
  mostraPassaggio(gioco, totale(cosa.record), giro);
  const vinta = sfida && punti > sfida.punti;
  if (r.nuovoRecord || medaglieNuove.length || vinta || giroChiuso || raccoltaPiena) {
    suona('premio');
    if (palco) { const b = palco.getBoundingClientRect(); coriandoli(b.left + b.width / 2, Math.max(80, b.top + 120), 46); }
  }
  return { ...r, medaglieNuove, giro, giroChiuso };
}

/** La partita in quadratini, da condividere senza svelare le risposte: verde giusto, giallo a metà («quasi»), rosso sbagliato, bianco saltato. */
export const striscia = (esiti, massimo = 30) => (esiti || []).slice(0, massimo).map((e) => (e === true ? '🟩' : e === 'quasi' ? '🟨' : e === false ? '🟥' : '⬜')).join('');

/** Condividi il risultato con il link di sfida (stessa partita, punti da battere). */
export async function condividi({ titolo: t, testo, punti, seme, bottone }) {
  const url = linkSfida(location.href, punti, seme);
  try {
    if (navigator.share) await navigator.share({ title: t, text: testo, url });
    else { await navigator.clipboard.writeText(`${testo} ${url}`); if (bottone) bottone.textContent = 'Link copiato'; }
  } catch { /* condivisione annullata */ }
}
