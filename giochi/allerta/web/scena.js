// Allerta: il disegno della casa in sezione, tutto in SVG fatto a mano. Nessuna regola qui: riceve lo stato e lo disegna.
import { PREPARATIVI, FULMINI, NODI, idScenario, scenario, cose, tempo, acqua, crolli, inScossa, piano, rifugio, LAVORO_PACE } from '../src/regole.js';

export const L = 400, H = 542;
const CIMA = [420, 298, 176, 54], ALTO = 122, STRADA = 420;
const COL = { L: [62, 169], S: [169, 231], R: [231, 338] };
/** Il riquadro di un nodo: x, y, larghezza, altezza. */
export function cella(n) {
  if (n === 'bosco') return [0, 250, 62, 170];
  if (n === 'strada') return [338, 290, 62, 130];
  if (n === 'attesa') return [338, 110, 62, 100];
  const [a, b] = COL[n[1]];
  return [a, CIMA[piano(n)], b - a, ALTO];
}
const centro = (n) => { const [x, y, w] = cella(n); return [x + w / 2, y]; };
export const postoCosa = (n) => (n === 'attesa' ? [369, 146] : n === 'strada' ? [369, 330] : n === 'bosco' ? [31, 300] : [centro(n)[0], centro(n)[1] + 37]);

function piede(n, i, quanti) {
  if (n === 'attesa') return [350 + i * 13, 204, 0.62];
  if (n === 'strada') return [350 + i * 7, STRADA, 1];
  if (n === 'bosco') return [24 + i * 8, STRADA, 1];
  const [cx] = centro(n), largo = n[1] === 'S' ? 13 : 24;
  return [cx + (i - (quanti - 1) / 2) * largo, CIMA[piano(n)] + ALTO - 5, 1];
}
/** Dove sta una persona (piedi) e in che scala, con una frazione di passo in più per un movimento fluido. */
export function posto(s, p, extra = 0) {
  const i = s.persone.findIndex((x) => x.id === p.id), q = s.persone.length, [x, y, k] = piede(p.nodo, i, q);
  if (!p.verso) return [x, y, k];
  const [x2, y2, k2] = piede(p.verso, i, q), f = Math.min(1, (p.fatto + extra) / p.costo);
  return [x + (x2 - x) * f, y + (y2 - y) * f, k + (k2 - k) * f];
}
/** Quale nodo c'è sotto un punto del disegno. */
export function nodoSotto(x, y) {
  return NODI.find((n) => { const [a, b, w, h] = cella(n); return x >= a && x < a + w && y >= b && y < b + h; }) || (x > 338 && y < 290 ? 'attesa' : null);
}

const riga = (d, c = 'l') => `<path class="${c}" d="${d}"/>`;
const rett = (x, y, w, h, c = 'p', r = 2) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;

function albero(x, y, k = 1) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><path class="l" d="M0 0 V-34 M0 -18 L9 -28 M0 -14 L-8 -23"/><path class="foglia" d="M-18 -30 C-24 -50 -8 -66 0 -62 C10 -68 25 -50 18 -30 C10 -22 -10 -22 -18 -30 Z"/></g>`;
}

/** La casa vuota, uguale in tutti gli scenari. */
function casa() {
  const m = [];
  // terreno e collina a sinistra
  m.push(`<path class="terra" d="M0 ${STRADA} H62 V${H} H0 Z M338 ${STRADA} H376 V${H} H338 Z"/>`);
  m.push(`<path class="colle" d="M0 236 C22 250 34 330 62 ${STRADA} H0 Z"/>`);
  m.push(albero(13, 292, 0.62), albero(36, 372, 0.72), albero(14, 418, 0.9));
  // area di attesa: un rialzo dietro la strada, con il sentiero che sale
  m.push('<path class="colle" d="M338 226 C352 202 388 200 400 206 V300 C380 290 356 286 338 296 Z"/>');
  m.push(`<path class="sentiero" d="M352 ${STRADA} C352 380 392 360 386 320 C382 290 352 280 360 240 C364 222 372 214 372 206"/>`);
  // la strada, il palo e il fiume
  m.push(`<path class="l" d="M338 ${STRADA} H376"/><path class="l" d="M343 ${STRADA} V318 M336 326 H352"/>`);
  m.push(`<path class="fiume" d="M376 434 q6 -5 12 0 t12 0 V${H} H376 Z"/><path class="l" d="M376 ${STRADA} V${H}"/>`);
  // la casa: stanze, muri, terrazza
  for (const p of [0, 1, 2, 3]) for (const c of ['L', 'S', 'R']) { const [x, y, w, h] = cella(p + c); m.push(rett(x, y, w, h, p === 0 ? 'stanza sotto' : c === 'S' ? 'stanza scala' : 'stanza', 0)); }
  for (const p of [0, 1, 2]) { // scale: dal piano p al piano p+1
    const y = CIMA[p] + ALTO - 4; let d = `M176 ${y}`;
    for (let i = 0; i < 8; i++) d += ` v${-ALTO / 8} h6`;
    m.push(riga(d, 'l sottile'));
  }
  m.push(`<path class="muro" d="M62 54 H338 V${H} H62 Z M62 176 H338 M62 298 H338 M62 420 H338"/>`);
  m.push('<path class="muro" d="M169 54 V112 M169 176 V234 M169 298 V356 M169 420 V478 M231 54 V112 M231 176 V234 M231 298 V356 M231 420 V478"/>');
  m.push('<path class="l" d="M62 54 V42 H338 V54 M78 42 V54 M110 42 V54 M142 42 V54 M258 42 V54 M290 42 V54 M322 42 V54"/>');
  // porte sulla strada e sul retro
  m.push('<path class="vuoto" d="M338 350 V418"/><path class="l" d="M338 352 L352 358 V420"/><path class="vuoto" d="M62 350 V418"/>');
  // arredi
  m.push(rett(68, 150, 46, 12, 'p', 4), riga('M68 138 V171 M114 152 V171 M72 150 q10 -10 18 0'));                    // letto
  m.push(riga('M262 140 H326 M268 140 V171 M320 140 V171'), rett(300, 126, 18, 12, 'p', 1));                             // scrivania
  m.push(riga('M74 262 H120 M80 262 V293 M114 262 V293'), rett(142, 258, 22, 35, 'p', 1), riga('M142 268 H164'));          // tavolo e fornello
  m.push('<g class="libreria">' + rett(308, 206, 24, 87, 'p', 1) + riga('M308 228 H332 M308 250 H332 M308 272 H332 M313 228 V214 M318 228 V212 M324 250 V236 M314 272 V258 M320 272 V256') + '</g>');
  m.push(riga('M238 293 V272 H288 V293 M238 280 H288'));                                                                   // divano
  m.push(`<g class="auto"><path class="p" d="M68 412 V396 L78 394 L86 380 H114 L124 394 L136 397 V412 Z"/><circle class="p" cx="82" cy="412" r="6"/><circle class="p" cx="122" cy="412" r="6"/></g>`);
  m.push(rett(66, 512, 20, 22, 'p', 1), rett(86, 518, 18, 16, 'p', 1), rett(70, 494, 18, 18, 'p', 1));                     // scatoloni
  m.push(rett(306, 498, 28, 36), '<circle class="l" cx="320" cy="518" r="9"/>');                                          // lavatrice
  m.push(riga('M200 54 V176 M200 176 V298 M200 298 V420', 'nulla'));
  // cartello dell'area di attesa
  m.push('<g transform="translate(369 146)" class="cartello"><rect class="p" x="-24" y="-24" width="48" height="36" rx="4"/><path class="l" d="M0 12 V58 M0 -14 V4 M-5 -1 L0 4 L5 -1 M-15 -14 V4 M15 -14 V4"/><circle class="pieno" cx="-11" cy="-5" r="3"/><circle class="pieno" cx="11" cy="-5" r="3"/></g>');
  return m.join('');
}

const VESTITI = { marta: 'var(--accento)', leo: 'var(--forse)', ada: 'var(--neutro)', gino: 'var(--si)' };
/** Le persone: si riconoscono dalla forma e dall'iniziale, non solo dal colore. Piedi in 0,0. */
export function figura(id) {
  const basso = id === 'leo' ? 0.82 : 1;
  const testa = {
    marta: '<path class="capelli" d="M-8 -41 C-9 -54 9 -54 8 -41 C13 -38 13 -30 9 -27 L8 -38 Z"/>',
    leo: '<path class="capelli" d="M-9 -43 C-8 -54 8 -54 9 -43 H15 V-41 H-9 Z"/>',
    ada: '<circle class="capelli" cx="0" cy="-53" r="5"/><path class="capelli" d="M-8 -41 C-10 -53 10 -53 8 -41 C4 -47 -4 -47 -8 -41 Z"/>',
    gino: '<path class="capelli" d="M-12 -46 H12 M-7 -46 V-53 H7 V-46"/><path class="baffi" d="M-5 -36 Q0 -39 5 -36"/>',
  }[id];
  return `<g transform="scale(${basso})"><path class="gambe" d="M-4 -14 V0 M4 -14 V0"/>${id === 'ada' ? '<path class="gambe" d="M13 -18 V0 M13 -18 q4 -5 6 0"/>' : ''}
    <path class="veste" style="fill:${VESTITI[id]}" d="M-10 -13 L-8 -29 Q0 -34 8 -29 L10 -13 Z"/><circle class="viso" cx="0" cy="-40" r="8.5"/>${testa}
    <circle class="pieno" cx="-3" cy="-40" r="1.1"/><circle class="pieno" cx="3" cy="-40" r="1.1"/><text class="iniziale" x="0" y="-16">${id[0].toUpperCase()}</text></g>`;
}
const POLPO = `<g class="polpetto"><path class="braccia" d="M-12 8 q-10 4 -14 -2 M-9 12 q-6 8 -14 6 M-3 13 q-2 8 -8 10 M3 13 q2 8 8 10 M9 12 q6 8 14 6 M12 8 q10 4 14 -2"/>
  <path class="corpo" d="M-15 8 C-20 -20 20 -20 15 8 C10 15 -10 15 -15 8 Z"/><circle class="lente" cx="-5.5" cy="-1" r="4.6"/><circle class="lente" cx="5.5" cy="-1" r="4.6"/><circle class="occhio" cx="-5.5" cy="-1" r="1.7"/><circle class="occhio" cx="5.5" cy="-1" r="1.7"/></g>`;

export function crea(svg) {
  svg.setAttribute('viewBox', `0 0 ${L} ${H}`);
  svg.innerHTML = `<defs><mask id="al-buio"><rect width="${L}" height="${H}" fill="#fff"/><g id="al-luci"></g></mask></defs>
    <rect class="cielo" width="${L}" height="${H}"/><g id="al-cielo"></g><g id="al-casa">${casa()}<g id="al-sole"></g></g>
    <g id="al-dietro"></g><g id="al-scelta"></g><g id="al-cose-svg"></g><g id="al-gente"></g><g id="al-davanti"></g>
    <g id="al-notte"></g><g id="al-fili"></g><g transform="translate(200 33)" id="al-polpo">${POLPO}</g><g id="al-fumetti"></g><g id="al-voli"></g>`;
}

const onda = (x1, x2, y, t) => { let d = `M${x1} ${y}`; const n = Math.max(2, Math.round((x2 - x1) / 18)), w = (x2 - x1) / n; for (let i = 0; i < n; i++) d += ` q${w / 2} ${(i % 2 ? 4 : -4) * Math.cos(t / 4)} ${w} 0`; return d; };
const allagato = (x1, x2, alto, base, t) => `${onda(x1, x2, alto, t)} V${base} H${x1} Z`;
/** Da tempo a posizione orizzontale del fronte (frana o fuoco): arriva ai piedi delle persone quando il Polpo interviene, mai prima. */
function fronteX(h, tappe) {
  const x = [0, 18, 74, 174, 236, 342, 400];
  for (let i = 0; i < tappe.length - 1; i++) if (h < tappe[i + 1]) return x[i] + ((x[i + 1] - x[i]) * (h - tappe[i])) / (tappe[i + 1] - tappe[i]);
  return 400;
}

let chiave = '';
export function azzera() { chiave = ''; }

/** Disegna lo stato. scelta: persona selezionata; meno: movimento ridotto; extra: frazione di passo. */
export function disegna(svg, s, { scelta = null, meno = false, extra = 0, trascina = null } = {}) {
  const $ = (x) => svg.querySelector(`#${x}`), id = idScenario(s), h = s.fase === 'scenario' ? tempo(s) + extra : 0, t = meno ? 0 : s.t + extra;
  svg.dataset.scenario = s.fase === 'pace' ? 'pace' : id;
  // --- cose da toccare (si riscrivono solo quando cambiano)
  const lista = s.fase === 'pace'
    ? PREPARATIVI.map((p) => ({ id: p.id, nodo: p.nodo, icona: p.icona, fatta: s.fatti.includes(p.id), coda: s.coda.includes(p.id), ora: s.lavoro?.id === p.id }))
    : cose(s);
  const nuova = s.fase + id + lista.map((c) => `${c.id}${c.fatta ? 1 : 0}${c.tardi ? 1 : 0}${c.coda ? 1 : 0}${c.ora ? 1 : 0}`).join();
  if (nuova !== chiave) {
    chiave = nuova;
    $('al-cose-svg').innerHTML = lista.map((c) => {
      const [x, y] = postoCosa(c.nodo);
      return `<g class="cosa${c.fatta ? ' fatta' : ''}${c.tardi ? ' tardi' : ''}${c.ora || c.coda ? ' ora' : ''}" data-cosa="${c.id}" transform="translate(${x} ${y})"><circle r="25"/><text y="9">${c.icona}</text>${c.fatta ? '<path class="spunta" d="M8 12 l7 7 l13 -15"/>' : c.tardi ? '<path class="croce" d="M-17 -17 L17 17"/>' : ''}</g>`;
    }).join('');
    $('al-sole').innerHTML = '';
  }
  // --- cielo e pericoli dietro le persone
  const cielo = [], dietro = [], davanti = [];
  if (['alluvione', 'temporale', 'frana'].includes(id) && s.fase === 'scenario') {
    cielo.push('<path class="nube" d="M14 26 C10 8 40 2 48 14 C60 2 92 8 86 26 Z M286 24 C284 8 312 4 320 14 C334 2 372 8 366 26 Z"/>');
    let p = ''; for (let i = 0; i < 26; i++) { const fuori = i % 2 ? 340 + ((i * 23) % 58) : (i * 13) % 58, y = ((i * 71 + t * 16) % 400); p += `M${fuori} ${y} l-4 14`; }
    cielo.push(`<path class="pioggia" d="${p}"/>`);
  }
  if (id === 'caldo' && s.fase === 'scenario') {
    cielo.push('<g class="sole"><circle cx="30" cy="34" r="17"/><path d="M30 8 V2 M56 34 H62 M48 16 L53 11 M48 52 L53 57 M12 16 L7 11 M12 52 L7 57 M30 60 V66"/></g>');
    if (!s.fatte.persiane3) dietro.push('<path class="raggio" d="M62 72 V116 L150 172 H84 Z"/>');
    if (!s.fatte.persiane2) dietro.push('<path class="raggio" d="M338 194 V238 L316 294 H246 Z"/>');
    dietro.push(`<path class="${s.fatte.persiane3 ? 'persiana' : 'vetro'}" d="M62 72 V116"/><path class="${s.fatte.persiane2 ? 'persiana' : 'vetro'}" d="M338 194 V238"/>`);
  }
  if (id === 'alluvione' || id === 'temporale') {
    const a0 = acqua(s, 0), a1 = acqua(s, 1);
    if (a0 > 0) davanti.push(`<path class="acqua" d="${allagato(62, 338, H - ALTO * a0, H, t)}"/>`);
    if (id === 'alluvione' && s.fase === 'scenario') {
      const y = STRADA - 9 - Math.min(1, h / 20) * 5 - ALTO * a1;
      davanti.push(`<path class="acqua" d="${allagato(338, 400, y, H, t + 3)}"/><path class="acqua" d="${allagato(24, 62, y, STRADA, t + 5)}"/>`);
    }
    if (a1 > 0) davanti.push(`<path class="acqua" d="${allagato(62, 338, STRADA - ALTO * a1, STRADA, t)}"/>`);
  }
  if (id === 'temporale' && s.fase === 'scenario') {
    const f = FULMINI.find((x) => h >= x - 1 && h < x + 5), v = FULMINI.find((x) => h >= x - 14 && h < x - 1);
    if (f) davanti.push('<path class="fulmine" d="M34 22 l-9 70 h14 l-12 80 h13 l-18 84"/><path class="fulmine" d="M372 22 l-9 60 h14 l-14 92 h13 l-28 146"/>');
    else if (v) cielo.push('<text class="tuono" x="30" y="60">brr</text><text class="tuono" x="364" y="60">brr</text>');
  }
  if (id === 'frana' && s.fase === 'scenario') {
    const x = fronteX(h, [0, 35, 150, 195, 220, 240, 262]), d = 24 + h * 0.2;
    davanti.push(`<path class="frana" d="M0 ${230 - h * 0.35} C${x * 0.3} ${250 - h * 0.2} ${x * 0.6} ${STRADA - 120} ${x} ${STRADA} V${STRADA + d} H0 Z"/>`);
    for (let i = 0; i < 6; i++) { const k = (i + 1) / 7, bx = x * k, by = STRADA - (1 - k) * 150 - 6; davanti.push(`<path class="sasso" transform="translate(${bx} ${by}) rotate(${t * 9 + i * 40})" d="M-7 4 L-5 -6 L4 -7 L8 1 L2 7 Z"/>`); }
  }
  if (id === 'incendio' && s.fase === 'scenario') {
    const x = fronteX(h, [0, 25, 175, 225, 250, 275, 298]);
    davanti.push(`<path class="brace" d="M0 ${STRADA} H${x} L${Math.max(0, x - 40)} 250 H0 Z"/>`);
    for (let i = 0; i * 24 < x + 10; i++) { const fx = i * 24 + 4, hh = 34 + ((i * 17) % 22) + (meno ? 0 : 6 * Math.sin(t / 2 + i * 2)); davanti.push(`<path class="fiamma" d="M${fx - 12} ${STRADA} C${fx - 16} ${STRADA - hh * 0.5} ${fx - 2} ${STRADA - hh * 0.6} ${fx + 2} ${STRADA - hh} C${fx + 6} ${STRADA - hh * 0.6} ${fx + 16} ${STRADA - hh * 0.4} ${fx + 12} ${STRADA} Z"/>`); }
    let f = ''; for (let i = 0; i < 4; i++) { const y = 226 - i * 46, dx = ((t * 3 + i * 40) % 60); f += `M${6 + dx * 0.6} ${y} q14 -12 26 0 t26 0 `; }
    cielo.push(`<path class="fumo" d="${f}"/>`);
    cielo.push('<path class="vento" d="M76 22 H128 M120 15 L128 22 L120 29"/><text class="dida" x="72" y="14">vento</text>');
  }
  // --- scossa: la casa trema, cadono calcinacci
  let tremore = 0;
  if (inScossa(s)) {
    const forza = Math.min(1, h / 45) * 4.5; tremore = meno ? 0 : Math.sin(t * 2.4) * forza;
    for (const n of NODI.filter((k) => piano(k) >= 1)) for (const q of crolli(s, n)) {
      const [x, y, w] = cella(n), d = h - q;
      if (d > -11 && d < 0) davanti.push(`<path class="crepa" d="M${x + w / 2 - 12} ${y} l6 9 l5 -4 l6 10 l5 -6"/>`);
      if (d >= -4 && d < 9) for (let i = 0; i < 4; i++) davanti.push(`<path class="sasso" transform="translate(${x + w / 2 - 18 + i * 12} ${Math.min(y + ALTO - 8, y + 8 + (d + 4) * (12 + i * 2))}) rotate(${i * 50 + t * 12})" d="M-5 3 L-4 -5 L4 -4 L5 3 L0 6 Z"/>`);
    }
  }
  $('al-casa').setAttribute('transform', `translate(${tremore.toFixed(1)} 0)`);
  $('al-cose-svg').setAttribute('transform', `translate(${tremore.toFixed(1)} 0)`);
  $('al-cielo').innerHTML = cielo.join(''); $('al-dietro').innerHTML = dietro.join(''); $('al-davanti').innerHTML = davanti.join('');

  // --- persone, fumetti, soccorsi
  const fumetti = [], fili = [], luci = [];
  const gente = s.fase === 'scenario' ? s.persone : [];
  $('al-gente').innerHTML = gente.map((p) => {
    let [x, y, k] = posto(s, p, extra);
    if (p.polpo) { // il Polpo porge il salvagente e la persona sale fino al rifugio
      const f = 1 - (p.polpo - extra) / 28, fine = posto(s, { ...p, nodo: rifugio(s), verso: null }), g = Math.max(0, Math.min(1, f));
      x += (fine[0] - x) * g; y += (fine[1] - y) * g - Math.sin(g * Math.PI) * 60; k += (fine[2] - k) * g;
      fili.push(`<path class="filo" d="M212 40 Q${(212 + x) / 2 + 30} ${(40 + y) / 2} ${x} ${y - 22}"/><g transform="translate(${x} ${y - 12}) scale(${k})"><ellipse class="salvagente" rx="18" ry="8"/><path class="strisce" d="M-18 0 h8 M10 0 h8 M0 4 v5"/></g>`);
    }
    const stato = [];
    if (id === 'caldo' && s.fase === 'scenario') stato.push(`<g transform="translate(16 -46)"><rect class="termo" x="-3" y="0" width="7" height="34" rx="3"/><rect class="mercurio" x="-1.5" y="${32 - p.caldo * 0.3}" width="4" height="${p.caldo * 0.3 + 1}" rx="2"/>${p.caldo > 70 ? '<text class="allarme" x="0" y="-4">!</text>' : ''}</g>`);
    if (p.riparo) stato.push('<path class="riparo" d="M-19 -30 Q0 -62 19 -30"/>');
    const su = p.riparo ? 'translate(0 2) scale(1 .78)' : p.verso && !meno ? `rotate(${(4 * Math.sin(t * 1.6)).toFixed(1)})` : '';
    if (id === 'blackout') luci.push(`<circle cx="${x}" cy="${y - 26}" r="${s.fatte.torcia ? 62 : 34}" fill="#000"/>`);
    if (p.compito?.tipo === 'idea') fumetti.push(fumetto(s, p, x, y - 50 * k));
    return `<g class="persona${scelta === p.id ? ' scelta' : ''}${p.compito?.tipo === 'idea' ? ' pensa' : ''}" data-persona="${p.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})">${scelta === p.id ? '<ellipse class="anello" cx="0" cy="-1" rx="17" ry="5"/><path class="freccia" d="M-6 -66 L0 -58 L6 -66 Z"/>' : ''}<g transform="${su}">${figura(p.id)}</g>${stato.join('')}</g>`;
  }).join('');
  // evita che due fumetti si coprano
  fumetti.sort((a, b) => a.y - b.y); for (let i = 1; i < fumetti.length; i++) for (let j = 0; j < i; j++) if (Math.abs(fumetti[i].y - fumetti[j].y) < 28 && fumetti[i].x < fumetti[j].x + fumetti[j].w && fumetti[j].x < fumetti[i].x + fumetti[i].w) fumetti[i].y = fumetti[j].y + 28;
  $('al-fumetti').innerHTML = fumetti.map((f) => `<g class="fumetto" data-ferma="${f.id}" transform="translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})"><rect width="${f.w}" height="26" rx="13"/><path class="codino" d="M${f.punta - 5} 25 L${f.punta} 33 L${f.punta + 5} 25"/><text x="11" y="18">${f.icona}&#160;&#160;${f.testo}</text></g>`).join('');
  // --- tempo di pace: il braccio del Polpo arriva dove serve
  if (s.lavoro) {
    const [x, y] = postoCosa(PREPARATIVI.find((p) => p.id === s.lavoro.id).nodo), f = Math.min(1, (s.lavoro.fatto + extra) / LAVORO_PACE), c = 2 * Math.PI * 25;
    fili.push(`<path class="tentacolo" d="M208 42 C${208 + (x - 208) * 0.2} ${y * 0.6} ${x + 34} ${y - 50} ${x + 18} ${y - 18}"/><circle class="giro" cx="${x}" cy="${y}" r="25" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 ${x} ${y})"/>`);
  }
  if (trascina) fili.push(`<path class="traccia" d="M${trascina[0]} ${trascina[1]} L${trascina[2]} ${trascina[3]}"/><circle class="meta" cx="${trascina[2]}" cy="${trascina[3]}" r="12"/>`);
  $('al-fili').innerHTML = fili.join('');
  // --- buio
  const lampo = id === 'blackout' && s.fase === 'scenario' && !meno && [90, 170, 240].some((x) => h >= x && h < x + 5);
  $('al-luci').innerHTML = luci.join('');
  $('al-notte').innerHTML = id === 'blackout' && s.fase === 'scenario' && !lampo ? `<rect class="notte${s.fatte.torcia ? ' torcia' : ''}" width="${L}" height="${H}" mask="url(#al-buio)"/>` : '';
}

function fumetto(s, p, x, y) {
  const i = scenario(s).idee.find((k) => k.id === p.compito.id), w = Math.round(44 + i.testo.length * 7.5), fx = Math.max(3, Math.min(L - w - 3, x - w / 2));
  return { id: p.id, x: fx, y: Math.max(2, y - 36), w, punta: Math.max(14, Math.min(w - 14, x - fx)), icona: i.icona, testo: i.testo.replace(/&/g, '&amp;').replace(/</g, '&lt;') };
}
