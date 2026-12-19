// Notte di spoglio: il disegno della scheda e dei simboli, in SVG e senza DOM (così si prova anche fuori dal browser).
// Le schede sono finte e si vede: liste con cose di casa, tutte nello stesso inchiostro, e la scritta «scheda finta».
import { QUESITO, sindacoDi } from './regole.js';

export const LARGHEZZA = 300, ALTEZZA = 296;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** I simboli, a linea, dentro un quadrato di 32 centrato nell'origine. */
const FORME = {
  teiera: '<path d="M-9 -3 C-12 12 12 12 9 -3 Z"/><path d="M9 0 C14 0 13 -6 16 -8"/><path d="M-9 -1 C-18 -4 -17 8 -8 6"/><path d="M-7 -3 C-5 -9 5 -9 7 -3"/><circle cx="0" cy="-10" r="1.6"/>',
  bicicletta: '<circle cx="-9" cy="5" r="6"/><circle cx="9" cy="5" r="6"/><path d="M-9 5 L-4 -5 L6 -5 L0 5 Z M0 5 L-5 -8 M-8 -8 H-2 M9 5 L5 -9 H9"/>',
  ombrello: '<path d="M-14 1 C-12 -17 12 -17 14 1 C10 -3 7 -3 4.6 1 C2 -3 -2 -3 -4.6 1 C-7 -3 -10 -3 -14 1 Z"/><path d="M0 -1 V11 C0 16 7 16 7 11"/><path d="M0 -13 V-16"/>',
  sedia: '<path d="M-7 -15 V14 M-7 1 H8 V14 M-7 -13 H-1 C1 -13 1 -5 -1 -5 H-7 M-7 8 H8"/>',
  sveglia: '<circle cx="0" cy="2" r="11"/><path d="M0 -4 V2 L5 5 M-12 -8 L-6 -13 M12 -8 L6 -13 M-7 11 L-10 15 M7 11 L10 15"/>',
  chiave: '<circle cx="-8" cy="0" r="6"/><circle cx="-9" cy="0" r="1.6"/><path d="M-2 0 H15 V6 M9 0 V5"/>',
  innaffiatoio: '<path d="M-7 -4 H6 L8 11 H-9 Z M7 3 L15 -7 M12 -10 L18 -5 M-6 -4 C-6 -15 6 -14 5 -4"/><path d="M-8 1 C-17 -1 -16 9 -9 8"/>',
  scarpa: '<path d="M-13 -8 H-3 C-2 1 8 0 14 5 V10 H-13 Z M-13 6 H13 M0 -3 L3 -6 M4 0 L7 -3"/>',
};
export const simbolo = (id, x = 0, y = 0, scala = 1) => `<g transform="translate(${x} ${y}) scale(${scala})" fill="none" stroke="currentColor" stroke-width="${(1.9 / scala).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">${FORME[id]}</g>`;

/** Dove stanno le cose sulla scheda, secondo il tipo di Comune. */
export function posizioni(tipo) {
  if (tipo === 'R') return { risposte: { si: { x: 14, y: 128, w: 126, h: 70 }, no: { x: 160, y: 128, w: 126, h: 70 } }, liste: [], sindaci: [] };
  if (tipo === 'G') {
    return {
      sindaci: [0, 1].map((s) => ({ x: 3, y: 3 + 126 * s, w: 294, h: 30 })),
      liste: [0, 1, 2, 3].map((i) => { const x = 3 + 147 * (i % 2), y = 33 + 126 * Math.floor(i / 2); return { x, y, w: 147, h: 92, cx: x + 28, cy: y + 46, r: 23, righe: [{ x: x + 56, y: y + 38, w: 86 }, { x: x + 56, y: y + 66, w: 86 }], spazio: { x: x + 98, y: y + 66 } }; }),
    };
  }
  const y0 = (i) => 3 + 84 * i;
  return {
    sindaci: [0, 1, 2].map((i) => ({ x: 68, y: y0(i) + 6, w: 226, h: 27 })),
    liste: [0, 1, 2].map((i) => ({ x: 3, y: y0(i), w: 294, h: 84, cx: 35, cy: y0(i) + 42, r: 25, righe: [{ x: 74, y: y0(i) + 55, w: 214 }, { x: 74, y: y0(i) + 77, w: 214 }], spazio: { x: 190, y: y0(i) + 57 } })),
  };
}

/** La mano dell'elettore: piccoli tremolii sempre uguali per la stessa scheda. */
function mano(j) { let a = (j % 233280) + 7; return (k = 3) => { a = (a * 9301 + 49297) % 233280; return (a / 233280 - 0.5) * 2 * k; }; }

function tratti(x, y, r, t) {
  const f = (n) => n.toFixed(1);
  return [`M${f(x - r + t())} ${f(y - r + t())} Q${f(x + t(5))} ${f(y + t(5))} ${f(x + r + t())} ${f(y + r + t())}`, `M${f(x + r + t())} ${f(y - r + t())} Q${f(x + t(5))} ${f(y + t(5))} ${f(x - r + t())} ${f(y + r + t())}`];
}

function segno(g, P, pacco, t) {
  const [k, i, n] = g.su;
  const L = P.liste[i];
  let x, y, r = 19;
  if (k === 'simbolo') { x = L.cx; y = L.cy; }
  else if (k === 'sindaco') { const s = P.sindaci[i]; x = s.x + s.w * 0.5; y = s.y + s.h / 2; r = 13; }
  else if (k === 'spazio') { ({ x, y } = L.spazio); r = 13; }
  else if (k === 'riga') { const q = L.righe[n || 0]; x = q.x; y = q.y; }
  else if (k === 'risposta') { const q = P.risposte[i]; x = q.x + q.w / 2; y = q.y + q.h / 2; r = 26; }
  else if (k === 'retro') { x = 84; y = 276; r = 10; }
  else if (k === 'confine') { x = P.liste[i].cx; y = P.liste[i].y + P.liste[i].h; }
  const penna = (d, cls = 'matita') => `<path class="${cls}" d="${d}"/>`;
  const due = (a, cls) => a.map((d) => penna(d, cls)).join('');
  switch (g.t) {
    case 'croce': return due(tratti(x, y, r, t));
    case 'tratto': return penna(tratti(x, y, r, t)[1]);
    case 'doppia': return due(tratti(x, y, r, t)) + due(tratti(x + 5, y - 3, r * 0.85, t));
    case 'sborda': { const q = P.risposte[i]; const s = i === 'si' ? 1 : -1; return due(tratti(q.x + q.w / 2 - s * 46, q.y + q.h - 8, 20, t)); }
    case 'grande': return due(tratti(x + 4, y + n * 13, 33, t));
    case 'trasversale': return penna(`M${52 + t()} ${y - 70} Q${170 + t(8)} ${y + t(6)} ${262 + t()} ${y + 70}`);
    case 'lambisce': { const s = P.sindaci[i]; return due([`M${14 + t()} ${s.y + 44} Q${60 + t()} ${s.y + 22} ${128 + t()} ${s.y + 3}`, `M${52 + t()} ${s.y + 3} Q${80 + t()} ${s.y + 16} ${118 + t()} ${s.y + 28}`]); }
    case 'segnetto': return penna(`M${x + r + 4} ${y + (k === 'risposta' ? 30 : 16)} l${8 + t(2)} ${-5 + t(1)}`);
    case 'pallida': return due(tratti(x, y, r * 0.9, t), 'matita pallida');
    case 'cerchio': { const a = `M${x - 24} ${y} C${x - 22} ${y - 20} ${x + 26} ${y - 19} ${x + 25} ${y + 1} C${x + 22} ${y + 18} ${x - 26} ${y + 17} ${x - 23} ${y - 4} C${x - 18} ${y - 19} ${x + 21} ${y - 22} ${x + 28} ${y - 2}`; return penna(a); }
    case 'obliqua': { const q = L.righe[0], z = L.righe[1]; return penna(`M${q.x + 4} ${z.y + 2} Q${q.x + q.w / 2} ${q.y + 8 + t()} ${q.x + q.w - 6} ${q.y - 18}`); }
    case 'cancellata': {
      let d = `M${x - r - 4} ${y - r}`;
      for (let q = 1; q <= 9; q++) d += ` L${(x + (q % 2 ? 1 : -1) * (r + 3) + t()).toFixed(1)} ${(y - r + (2 * r * q) / 9 + t(2)).toFixed(1)}`;
      return due(tratti(x, y, r, t)) + penna(d);
    }
    case 'sgorbio': return penna(`M${x + 70} ${y + 2} l5 -17 l7 13 l7 -14 l4 18 q6 4 12 -3`);
    case 'testo': {
      if (k === 'margine') return `<text class="scritta" x="62" y="232" font-size="19" transform="rotate(-3 62 232)">${esc(g.txt)}</text>`;
      const q = L.righe[n || 0], dim = Math.max(10.5, Math.min(g.txt.length < 3 ? 21 : 17.5, q.w / (g.txt.length * 0.47)));
      return `<text class="scritta" x="${(q.x + (q.w > 100 ? 12 + Math.abs(t(8)) : 1)).toFixed(1)}" y="${q.y - 4}" font-size="${dim.toFixed(1)}" transform="rotate(${t(1.4).toFixed(2)} ${q.x} ${q.y})">${esc(g.txt)}</text>`;
    }
    default: return '';
  }
}

function aCapo(testo, quanti) {
  const righe = ['']; for (const p of testo.split(' ')) { if (`${righe.at(-1)} ${p}`.length > quanti) righe.push(p); else righe[righe.length - 1] = `${righe.at(-1)} ${p}`.trim(); }
  return righe;
}

/** La scheda aperta: stampa, segni a matita e, in fondo, com'è il retro (bollo e firma). */
export function disegnaScheda(pacco, sch) {
  const P = posizioni(pacco.tipo), t = mano(sch.j), v = [];
  if (pacco.tipo === 'R') {
    v.push(`<rect class="filo" x="3" y="3" width="294" height="104"/><text class="stampa piccola" x="150" y="21" text-anchor="middle">REFERENDUM · SCHEDA FINTA</text>`);
    aCapo(QUESITO, 36).forEach((r, i) => v.push(`<text class="stampa" x="150" y="${44 + i * 18}" text-anchor="middle" font-size="14">${esc(r)}</text>`));
    for (const [id, nome] of [['si', 'SÌ'], ['no', 'NO']]) { const q = P.risposte[id]; v.push(`<rect class="filo grosso" x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}"/><text class="stampa forte" x="${q.x + q.w / 2}" y="${q.y + 45}" text-anchor="middle" font-size="30">${nome}</text>`); }
  } else {
    P.liste.forEach((L, i) => {
      v.push(`<rect class="filo" x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}"/><circle class="filo" cx="${L.cx}" cy="${L.cy}" r="${L.r}"/>${simbolo(pacco.liste[i].simbolo, L.cx, L.cy, 1.12)}`);
      L.righe.slice(0, pacco.tipo === 'A' ? 1 : 2).forEach((q) => v.push(`<path class="puntini" d="M${q.x} ${q.y}h${q.w}"/>`));
    });
    P.sindaci.forEach((s, i) => v.push(`<rect class="filo${pacco.tipo === 'G' ? ' tinto' : ''}" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}"/><text class="stampa forte" x="${s.x + 8}" y="${s.y + s.h / 2 + 5}" font-size="14">${esc(`${pacco.sindaci[i].nome} ${pacco.sindaci[i].cognome}`)}</text><text class="stampa piccola" x="${s.x + s.w - 6}" y="${s.y + s.h / 2 + 4}" text-anchor="end">per sindaco</text>`));
  }
  v.push(`<g class="dietro"><rect x="0" y="258" width="300" height="38"/><path class="puntini" d="M0 258H300"/><text class="stampa piccola" x="8" y="281">RETRO</text><text class="stampa piccola" x="112" y="281">bollo</text><text class="stampa piccola" x="180" y="281">firma</text>`);
  v.push(sch.bollo ? '<g class="bollo"><circle cx="156" cy="277" r="14"/><circle cx="156" cy="277" r="10"/><text x="156" y="281" text-anchor="middle" font-size="10">12</text></g>' : '<circle class="vuoto" cx="156" cy="277" r="14"/>');
  v.push(sch.firma ? `<path class="firma" d="M214 280 c6 -16 12 -14 9 0 c8 -10 12 -8 11 1 c7 -8 11 -8 13 -1 c10 -16 16 -12 12 0 c8 -4 14 -4 24 -3"/>` : '<path class="vuoto" d="M212 284 H290"/>');
  v.push('</g>');
  v.push(`<g>${sch.segni.map((g) => segno(g, P, pacco, t)).join('')}</g>`);
  return `<svg viewBox="0 0 ${LARGHEZZA} ${ALTEZZA}" aria-hidden="true" focusable="false">${v.join('')}</svg>`;
}

/** Le righe sotto il nome di una pila: simboli e candidati, come sul manifesto appeso al seggio. */
export function manifesto(pacco, pila) {
  const liste = pila[0] === 'l' ? [+pila[1]] : /^s\d$/.test(pila) ? pacco.liste.map((_, i) => i).filter((i) => sindacoDi(pacco.tipo, i) === +pila[1]) : [];
  return liste.map((i) => ({ simbolo: pacco.liste[i].simbolo, cognomi: pacco.liste[i].candidati.map((c) => c.cognome) }));
}
