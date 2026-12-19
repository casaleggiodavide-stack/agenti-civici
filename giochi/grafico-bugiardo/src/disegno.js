// Il grafico bugiardo: il disegno dei grafici, in SVG scritto come testo (niente DOM, così si prova anche senza browser).
// disegna(g, t, L) disegna il grafico g largo L pixel; t va da 0 (il trucco) a 1 (raddrizzato) e ogni valore in mezzo
// è un disegno buono: è così che la storia cambia sotto il dito. I colori sono le variabili CSS del sito.
import { num } from './mazzo.js';

const misto = (a, b, t) => a + (b - a) * t;
const taglia = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const tratto = (t, a, b) => { const x = taglia((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const f1 = (x) => Math.round(x * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Un passo tondo per circa n tacche. */
export function passo(ampiezza, n = 4) {
  const p = ampiezza / n, d = 10 ** Math.floor(Math.log10(p)), r = p / d;
  return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * d;
}
/** Il massimo tondo dell'asse: il primo passo sopra il valore più alto, con un po' d'aria. */
const cima = (max, n = 5) => { const p = passo(max, n); return Math.ceil((max * 1.04) / p) * p; };
const tacca = (v) => (v >= 1e6 ? `${num(v / 1e6, 1)} mln` : num(v, v < 10 ? 2 : 1));

const testo = (x, y, s, { a = 'middle', c = 'gb-t', o = 1, d = 12 } = {}) => (o <= 0.01 ? '' : `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${a}" class="${c}" font-size="${d}"${o < 1 ? ` opacity="${f1(o * 10) / 10}"` : ''}>${esc(s)}</text>`);
const griglia = (x1, x2, y, c = 'gb-g', o = 1) => (o <= 0.01 ? '' : `<line x1="${f1(x1)}" x2="${f1(x2)}" y1="${f1(y)}" y2="${f1(y)}" class="${c}"${o < 1 ? ` opacity="${f1(o * 10) / 10}"` : ''}/>`);

/** Una barra con la punta arrotondata e la base dritta. */
const colonna = (x, y, l, base, cl) => { const h = Math.max(0, base - y), r = Math.min(4, h, l / 2); return h < 0.3 ? '' : `<path class="${cl}" d="M${f1(x)} ${f1(base)}V${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}H${f1(x + l - r)}Q${f1(x + l)} ${f1(y)} ${f1(x + l)} ${f1(y + r)}V${f1(base)}Z"/>`; };

/** Un nome su una o due righe, sotto una colonna larga `slot`. */
function sottoColonna(x, y, nome, slot) {
  const parti = nome.length * 6.4 > slot && /[ -]/.test(nome) ? nome.split(/(?<=-)| /) : [nome];
  return parti.map((p, i) => testo(x, y + i * 13, p, { c: 'gb-n', d: p.length * 5.9 > slot ? 10 : p.length * 6.6 > slot ? 11 : 12 })).join('');
}

const MS = 46, MD = 10, MSU = 16, MGIU = 38;
/** Sul telefono il disegno è più basso, così il grafico intero, titolo e fonte compresi, sta in una schermata. */
const alta = (L) => (L < 420 ? 240 : 300);

// ---------------------------------------------------------------- barre: asse, numeri spariti, scala spezzata, anni rimescolati, totali
function barre(g, t, L) {
  const ALTO = alta(L);
  const base = ALTO - MGIU, h = base - MSU, n = g.voci.length, slot = (L - MS - MD) / n, l = Math.min(44, slot * 0.54);
  const v = g.voci.map((x) => x[1]), max = Math.max(...v);
  let y, tacche = '', sopra = '', strappo = null;
  const etichetta = tratto(t, 0.75, 1);
  if (g.trucco === 'spezzata') {
    const r = g.rottura, alto = cima(max), q = 0.58, yr = (x) => (x <= r.sotto ? base - h * q * (x / r.sotto) : base - h * (q + 0.15) - h * 0.27 * ((x - r.sopra) / (r.cima - r.sopra)));
    const yd = (x) => base - h * (x / alto);
    y = (x) => misto(yr(x), yd(x), t);
    for (let x = 0; x <= r.sotto + 1e-9; x += r.passo) { const o = x === 0 ? 1 : x === r.sotto ? 1 - tratto(t, 0.8, 1) : 1 - tratto(t, 0.35, 0.7); tacche += griglia(MS, L - MD, y(x), x ? 'gb-g' : 'gb-b', o) + testo(MS - 7, y(x) + 4, tacca(x), { a: 'end', o }); }
    for (let x = r.sopra; x <= r.cima + 1e-9; x += r.passo) { const o = 1 - tratto(t, 0.4, 0.8); tacche += griglia(MS, L - MD, y(x), 'gb-g', o) + testo(MS - 7, y(x) + 4, tacca(x), { a: 'end', o }); }
    for (let x = passo(alto); x <= alto + 1e-9; x += passo(alto)) { const o = tratto(t, 0.7, 1); tacche += griglia(MS, L - MD, yd(x), 'gb-g', o) + testo(MS - 7, yd(x) + 4, tacca(x), { a: 'end', o }); }
    const ya = y(r.sotto) - 3, yb = y(r.sopra) + 3, o = 1 - tratto(t, 0.75, 1);
    strappo = (ya + yb) / 2;
    const zig = (x0, yy) => { let d = `M${f1(x0)} ${f1(yy)}`; for (let i = 1; i <= 6; i++) d += `l4 ${i % 2 ? -5 : 5}`; return d; };
    if (o > 0.01) sopra = `<g opacity="${f1(o * 10) / 10}"><path class="gb-strappo" d="${zig(MS - 12, strappo + 4)}"/><path class="gb-strappo" d="${zig(MS - 12, strappo - 3)}"/></g>`;
  } else if (g.trucco === 'assoluti') {
    const a = cima(max), p = Math.max(...g.voci.map((x) => x[3])), b = cima(p), o1 = 1 - tratto(t, 0.1, 0.45), o2 = tratto(t, 0.55, 0.9);
    for (let x = 0; x <= a + 1e-9; x += passo(a)) tacche += griglia(MS, L - MD, base - h * x / a, x ? 'gb-g' : 'gb-b', x ? o1 : 1) + testo(MS - 7, base - h * x / a + 4, tacca(x), { a: 'end', o: o1 });
    for (let x = 0; x <= b + 1e-9; x += passo(b)) tacche += griglia(MS, L - MD, base - h * x / b, x ? 'gb-g' : 'gb-b', x ? o2 : 1) + testo(MS - 7, base - h * x / b + 4, tacca(x), { a: 'end', o: o2 });
    y = (x, i) => base - h * misto(x / a, g.voci[i][3] / b, t);
  } else {
    const falso = g.trucco === 'asse' || g.trucco === 'unita', min = falso ? g.min0 * (1 - t) : 0;
    const alto = falso ? misto(g.min0 + (max - g.min0) * 1.12, cima(max), t) : cima(max), p = passo(alto - min), y0 = (x) => base - h * (x - min) / (alto - min);
    y = y0;
    const o = g.trucco === 'unita' ? tratto(t, 0.05, 0.5) : 1;
    for (let x = Math.ceil(min / p - 1e-9) * p; x <= alto + 1e-9; x += p) tacche += griglia(MS, L - MD, y0(x), Math.abs(x) < 1e-9 ? 'gb-b' : 'gb-g') + testo(MS - 7, y0(x) + 4, tacca(x), { a: 'end', o });
    if (min > 1e-9) { const vic = Math.abs(y0(Math.ceil(min / p - 1e-9) * p) - base) < 13; tacche += griglia(MS, L - MD, base, 'gb-g') + (vic ? '' : testo(MS - 7, base + 4, tacca(Math.round(min * 100) / 100), { a: 'end', o })); }
    if (o < 1) tacche += `<line x1="${MS}" x2="${MS}" y1="${MSU}" y2="${base}" class="gb-g"/>`;
  }
  let s = tacche;
  g.voci.forEach((x, i) => {
    const posto = g.fila ? misto(g.fila.indexOf(i), i, tratto(t, 0.14 * i, 0.58 + 0.14 * i)) : i, cx = MS + slot * (posto + 0.5), yy = y(x[1], i), val = g.trucco === 'assoluti' ? x[3] : x[1];
    s += colonna(cx - l / 2, yy, l, base, g.evidenza.includes(i) ? 'gb-1' : 'gb-0');
    s += testo(cx, yy - 6, num(val, g.trucco === 'assoluti' ? g.testa.cifre : g.cifre), { c: 'gb-v', o: etichetta, d: 13 }) + sottoColonna(cx, base + 17, x[0], slot);
    if (strappo && x[1] > g.rottura.sopra && t < 0.98) s += `<path class="gb-taglio" opacity="${f1((1 - tratto(t, 0.75, 1)) * 10) / 10}" d="M${f1(cx - l / 2 - 3)} ${f1(strappo + 5)}l${f1(l + 6)} -6"/>`;
  });
  s += sopra;
  const meta = { asse: [MS, base - 90, 0, 90], unita: [MS, base, 0, -(h - 20)], spezzata: [MS, 0, 0, 0], assoluti: [L - 34, MSU + 18, -(L - 34 - MS), 0], ordine: [L - MD - slot / 2, MSU + 18, -(slot * (n - 1)), 0] }[g.trucco];
  if (g.trucco === 'spezzata') { const r = g.rottura, y0 = base - h * 0.655; meta[1] = y0; meta[3] = Math.max(60, base - h * (r.sotto / cima(max)) - y0); }
  return { svg: s, alto: ALTO, zone: { y: [0, 0, MS, base + 8], segni: [MS, 0, L - MS, base], x: [MS, base - 8, L - MS, ALTO - base + 8] }, presa: meta };
}

// ---------------------------------------------------------------- linea: gli anni scelti ad arte
function linea(g, t, L) {
  const ALTO = alta(L);
  const base = ALTO - MGIU + 8, h = base - MSU, p = g.punti, a0 = p[0][0], z0 = p.at(-1)[0], a = misto(g.da, a0, t), z = misto(g.a, z0, t), x0 = MS + 6, lg = L - x0 - 22;
  const alto = cima(Math.max(...p.map((x) => x[1]))), px = (y) => x0 + lg * (y - a) / (z - a), py = (v) => base - h * v / alto;
  let s = '';
  for (let x = 0; x <= alto + 1e-9; x += passo(alto)) s += griglia(MS, L - MD, py(x), x ? 'gb-g' : 'gb-b') + testo(MS - 7, py(x) + 4, tacca(x), { a: 'end' });
  const passi = [1, 2, 5, 10, 20].find((q) => (z - a) / q <= Math.max(3, lg / 62)) || 20, viste = [];
  const anno = (y, forte) => { const x = px(y); if (x < x0 - 1 || x > x0 + lg + 1 || viste.some((v) => Math.abs(v - x) < 34)) return; viste.push(x); s += `<line x1="${f1(x)}" x2="${f1(x)}" y1="${base}" y2="${base + 4}" class="gb-g"/>` + testo(x, base + 18, y, { c: forte ? 'gb-n' : 'gb-t' }); };
  if (t < 0.02) { anno(g.da, 1); anno(g.a, 1); } else if (t > 0.98) { anno(a0, 1); anno(z0, 1); }
  for (let y = Math.ceil(a / passi - 1e-6) * passi; y <= z + 1e-6; y += passi) anno(y);
  // la parte che si vedeva prima resta segnata
  if (g.trucco && t > 0.02) s += `<rect class="gb-fascia" x="${f1(px(g.da))}" width="${f1(px(g.a) - px(g.da))}" y="${MSU}" height="${h}"/>` + testo((px(g.da) + px(g.a)) / 2, MSU + 14, 'solo questi', { c: 'gb-n', o: tratto(t, 0.8, 1) * (px(g.a) - px(g.da) > 70 ? 1 : 0) });
  const dentro = p.filter(([y]) => y >= a - 1.5 && y <= z + 1.5), id = `gb-c${g.serie}`;
  s += `<clipPath id="${id}"><rect x="${f1(px(a) - 1)}" y="0" width="${f1(px(z) - px(a) + 2)}" height="${base}"/></clipPath><path clip-path="url(#${id})" class="gb-l1" d="M${dentro.map(([y, v]) => `${f1(px(y))} ${f1(py(v))}`).join('L')}"/>`;
  const ultimo = p.filter(([y]) => y <= z + 0.01).at(-1), primo = p.find(([y]) => y >= a - 0.01), o = tratto(t, 0.8, 1);
  for (const [u, anc, dx] of [[primo, 'start', -4], [ultimo, 'end', 6]]) s += `<circle class="gb-p1" r="5" cx="${f1(px(u[0]))}" cy="${f1(py(u[1]))}"/>` + testo(px(u[0]) + dx, py(u[1]) - 11, num(u[1], g.cifre), { a: anc, c: 'gb-v', o, d: 13 });
  const sin = g.da > a0, fx0 = sin ? x0 + 4 : x0 + lg, fx1 = sin ? x0 + lg * (g.da - a0) / (z0 - a0) : x0 + lg * (g.a - a0) / (z0 - a0);
  return { svg: s, alto: ALTO + 6, zone: { y: [0, 0, MS, base + 8], segni: [MS, 0, L - MS, base], x: [MS, base - 10, L - MS, ALTO + 16 - base] }, presa: g.trucco ? [fx0, base - 26, Math.abs(fx1 - fx0) < 70 ? (sin ? 70 : -70) : fx1 - fx0, 0] : null };
}

// ---------------------------------------------------------------- torta: piatta, in 3D, oltre il 100% (che si apre in barre)
const LETTERE = 'ABCDE';
function torta(g, t, L) {
  const RIGA = L < 420 ? 22 : 27, n = g.voci.length, tot = g.voci.reduce((s, v) => s + v[1], 0), R = Math.min(92, L * 0.27), cx = L / 2, tre = g.trucco === 'torta3d', apre = g.trucco === 'cento';
  const alto = 2 * R + 40 + n * RIGA, cy = R + 18, ky = tre ? misto(0.45, 1, t) : 1, sp = tre ? 30 * (1 - t) : 0;
  // la prima fetta parte in alto; nel 3D la fetta scelta gira fino a stare davanti (in basso)
  let giro = -Math.PI / 2;
  if (tre) { let a = 0; g.voci.forEach((v, i) => { if (i < g.davanti) a += v[1]; if (i === g.davanti) a += v[1] / 2; }); giro = Math.PI / 2 - 2 * Math.PI * a / tot; }
  let a = giro, s = '', bordi = '', sopra = '', nomi = '';
  const fette = g.voci.map((v) => { const x = [a, a + 2 * Math.PI * v[1] / tot]; a = x[1]; return x; });
  const pt = (ang, r, dy = 0) => [cx + r * Math.cos(ang), cy + r * ky * Math.sin(ang) + dy];
  const riga = (i) => 2 * R + 40 + i * RIGA, altaB = (alto - 16) / n, e = apre ? tratto(t, 0, 1) : 0;
  fette.forEach(([a1, a2], i) => {
    const cl = `gb-f${i}`, am = (a1 + a2) / 2, N = 30, spinta = tre && i === g.davanti ? 10 * (1 - t) : 0, ox = spinta * Math.cos(am), oy = spinta * ky * Math.sin(am);
    const pol = [[cx + ox, cy + oy]];
    for (let k = 0; k <= N; k++) { const q = pt(misto(a1, a2, k / N), R); pol.push([q[0] + ox, q[1] + oy]); }
    if (apre && e > 0) { // ogni punto della fetta va al suo posto sul bordo della barra
      const y1 = 12 + i * altaB + 20, y2 = y1 + 16, x1 = 4, x2 = 4 + (L - 60) * g.voci[i][1] / 100, m = N / 2;
      const lato = (j, da, a, ya, yb) => (j <= m ? [misto(da, a, j / m), ya] : [misto(a, da, (j - m - 1) / (m - 1)), yb]);
      // le fette di destra arrivano dal bordo di sinistra, quelle di sinistra dal bordo di destra: così non si attorcigliano
      const arrivo = (k) => (Math.cos(am) >= 0 ? (k === 0 ? [x1, (y1 + y2) / 2] : lato(k - 1, x1, x2, y1, y2)) : (k === 0 ? [x2, (y1 + y2) / 2] : lato(k - 1, x2, x1, y2, y1)));
      pol.forEach((q, k) => { const z = arrivo(k); q[0] = misto(q[0], z[0], e); q[1] = misto(q[1], z[1], e); });
      s += `<rect class="gb-vuota" x="4" y="${f1(y1)}" width="${f1(L - 60)}" height="16" rx="3" opacity="${f1(tratto(t, 0.6, 1) * 10) / 10}"/>`;
    }
    sopra += `<path class="${cl} gb-fetta" d="M${pol.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L')}Z"/>`;
    if (sp > 0.5) { // il bordo della torta, solo dove si vede (metà davanti)
      const davanti = [];
      for (let k = 0; k <= N; k++) { const ang = misto(a1, a2, k / N); if (Math.sin(ang) >= -0.001) davanti.push(pt(ang, R)); }
      if (davanti.length > 1) bordi += `<path class="${cl} gb-bordo" d="M${davanti.map((q) => `${f1(q[0] + ox)} ${f1(q[1] + oy)}`).join('L')}L${davanti.reverse().map((q) => `${f1(q[0] + ox)} ${f1(q[1] + oy + sp)}`).join('L')}Z"/>`;
    }
    const pc = 100 * g.voci[i][1] / tot, dentro = (a2 - a1) * R * 0.66 * (tre ? Math.max(0.55, ky) : 1) > 34, q = pt(am, R * (pc > 12 ? 0.64 : 0.78));
    if (e < 1) sopra += testo(q[0] + ox, q[1] + oy + 5, dentro ? `${LETTERE[i]} ${num(g.voci[i][1], 0)}%` : LETTERE[i], { c: `gb-s${i}`, o: 1 - tratto(t, 0, apre ? 0.3 : 99), d: 13 });
    const ly = misto(riga(i) + 12, 12 + i * altaB + 13, e), lx = misto(cx - Math.min(130, L / 2 - 6), 4, e);
    nomi += `<rect class="gb-f${i} gb-fetta" x="${f1(lx)}" y="${f1(ly - 11)}" width="${14}" height="14" rx="3"/>` + testo(lx + 21, ly, `${LETTERE[i]}  ${g.voci[i][0]}`, { a: 'start', c: 'gb-n', d: 13.5 })
      + testo(misto(cx + Math.min(130, L / 2 - 6), L - 4, e), misto(ly, 12 + i * altaB + 33, e), `${num(g.voci[i][1], 1)}%`, { a: 'end', c: 'gb-v', d: 13.5 });
  });
  const presa = tre ? [cx + Math.min(R + 34, L / 2 - 26), cy + 46, 0, -92] : apre ? [cx - 75, 2 * R + 16, 150, 0] : null;
  return { svg: s + bordi + sopra + nomi, alto, zone: { segni: [0, 0, L, alto] }, presa };
}

// ---------------------------------------------------------------- pittogramma: un'icona gonfiata o tante icone uguali
function pitto(g, t, L) {
  const ALTO = alta(L);
  const base = ALTO - 46, fin = g.trucco ? t : 1, v = g.voci.map((x) => x[1]), max = Math.max(...v), lato = Math.min(base - 14, L * 0.6), ul = Math.min(50, L / 8), per = 3;
  const b = [lato * v[0] / max, lato * v[1] / max], tot = b[0] + b[1], aria = Math.max(8, (L - tot) / 3);
  const cx0 = [aria + b[0] / 2, L - aria - b[1] / 2], cx1 = [L * 0.25, L * 0.75];
  let s = griglia(8, L - 8, base + 4, 'gb-b');
  const emo = (x, y, d, o = 1, clip = '') => `<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(d)}" text-anchor="middle"${o < 1 ? ` opacity="${f1(o * 10) / 10}"` : ''}${clip}>${g.icona}</text>`;
  const cxs = [0, 1].map((i) => misto(cx0[i], cx1[i], tratto(fin, 0, 0.7)));
  g.voci.forEach((x, i) => {
    const cx = cxs[i], grande = misto(b[i], ul, tratto(fin, 0, 0.75)), o = 1 - tratto(fin, 0.6, 0.8);
    if (o > 0.01) s += emo(cx, base - grande * 0.1, grande * 0.86, o);
    const n = x[1] / g.per, interi = Math.ceil(n - 0.1);
    for (let k = 0; k < interi; k++) {
      const op = g.trucco ? tratto(fin, 0.35 + 0.5 * k / interi, 0.5 + 0.5 * k / interi) : 1;
      if (op <= 0.01) continue;
      const X = cx + (k % per - (per - 1) / 2) * (ul + 2), Y = base - 4 - Math.floor(k / per) * (ul + 5), parte = Math.min(1, n - k), id = `gb-u${i}${k}`;
      if (parte < 0.96) s += `<clipPath id="${id}"><rect x="${f1(X - ul / 2)}" y="${f1(Y - ul)}" width="${f1(ul * Math.max(0.12, parte))}" height="${f1(ul * 1.3)}"/></clipPath>`;
      s += emo(X, Y, ul * 0.86, op, parte < 0.96 ? ` clip-path="url(#${id})"` : '');
    }
    s += testo(cx, base + 21, x[0], { c: 'gb-n', d: 13.5 }) + testo(cx, base + 37, num(x[1], g.cifre) + (g.un.length < 12 ? g.un : ''), { c: 'gb-v', d: 13 });
  });
  const ok = g.trucco ? tratto(fin, 0.8, 1) : 1;
  s += testo(L / 2, 14, `Ogni disegno: ${g.perNome}`, { c: 'gb-t', o: ok });
  return { svg: s, alto: ALTO, zone: { segni: [0, 0, L, base], x: [0, base, L, ALTO - base] }, presa: g.trucco ? [Math.min(L - 28, Math.max(28, cx0[0] + b[0] / 2 + 6)), 40, 0, base - 70] : null };
}

// ---------------------------------------------------------------- dieci gruppi e una linea: media o mediana
function decimi(g, t, L) {
  const ALTO = alta(L);
  const base = ALTO - MGIU, h = base - MSU - 10, sx = 52, slot = (L - sx - MD) / 10, l = Math.min(30, slot - 4), alto = cima(Math.max(...g.gruppi)), py = (v) => base - h * v / alto;
  const v = g.trucco ? misto(g.media, g.mediana, t) : g.mediana, giusta = !g.trucco || t > 0.97;
  let s = '';
  for (let x = 0; x <= alto + 1e-9; x += passo(alto)) s += griglia(sx, L - MD, py(x), x ? 'gb-g' : 'gb-b') + testo(sx - 6, py(x) + 4, tacca(x), { a: 'end', d: 11.5 });
  g.gruppi.forEach((x, i) => { s += colonna(sx + slot * i + (slot - l) / 2, py(x), l, base, x > v ? 'gb-1' : 'gb-0'); });
  const sopra = g.gruppi.filter((x) => x > v).length, y = py(v);
  s += `<line class="gb-media" x1="${sx}" x2="${L - MD}" y1="${f1(y)}" y2="${f1(y)}"/>`;
  const et = `${giusta ? 'mediana' : t < 0.03 ? 'media' : '…'}: ${num(Math.round(v), 0)} €`, w = et.length * 7.3 + 14, ly = Math.min(y - 34, base - 96);
  s += `<path class="gb-filo" d="M${sx + 14} ${f1(y)}V${f1(ly + 12)}"/><rect class="gb-cartellino" x="${sx + 4}" y="${f1(ly - 12)}" width="${f1(w)}" height="24" rx="5"/>` + testo(sx + 4 + w / 2, ly + 5, et, { c: 'gb-v', d: 13 });
  s += testo(sx + 4, ly - 20, `${sopra} gruppi su 10 stanno sopra`, { a: 'start', c: 'gb-n', o: g.trucco ? tratto(t, 0.03, 0.2) : 0, d: 13 });
  s += testo(sx + 2, base + 17, '10% più povero', { a: 'start', c: 'gb-n' }) + testo(L - MD, base + 17, '10% più ricco', { a: 'end', c: 'gb-n' });
  return { svg: s, alto: ALTO - 8, zone: { y: [0, 0, sx, base + 6], segni: [sx, 0, L - sx, base], linea: [sx, ly - 16, Math.min(L - sx, w + 14), Math.max(44, y - ly + 22)], x: [sx, base - 14, L - sx, ALTO + 6 - base] }, presa: g.trucco ? [L - 60, MSU + 34, 0, 100] : null };
}

// ---------------------------------------------------------------- due linee: doppio asse, coincidenza spacciata per causa
function coppia(g, t, L) {
  const ALTO = alta(L);
  const testa = g.trucco === 'causa' ? 62 : 44, alto = ALTO + testa - 10, base = alto - MGIU + 8, su = testa + 10, h = base - su, dop = g.trucco === 'doppio', sx = dop ? misto(48, 44, t) : 44, dx = dop ? misto(44, 30, t) : 30;
  const lg = L - sx - dx, N = g.anni.length, a = g.anni[0], z = g.anni.at(-1), px = (y) => sx + lg * (y - a) / (z - a);
  const max = cima(Math.max(...g.indici.flat()) * (dop ? 1 : 1.02)), pi = (v) => base - h * v / max;
  let s = '';
  // l'indice, con la sua scala da zero
  const oi = dop ? tratto(t, 0.5, 0.85) : 1;
  for (let x = 0; x <= max + 1e-9; x += passo(max)) s += griglia(sx, L - dx, pi(x), x ? 'gb-g' : 'gb-b', x ? oi : 1) + testo(sx - 6, pi(x) + 4, tacca(x), { a: 'end', o: oi });
  // le due scale su misura
  const misura = (k) => { const v = g.vere[k], mi = Math.min(...v), ma = Math.max(...v), p = passo(ma - mi, 3), lo = Math.floor(mi / p) * p, hi = Math.ceil(ma / p) * p; return { p, lo, hi, y: (x) => base - 6 - (h - 12) * (x - lo) / (hi - lo) }; };
  const m = dop ? [misura(0), misura(1)] : null;
  if (dop) {
    const o = 1 - tratto(t, 0.2, 0.55);
    m.forEach((q, k) => { for (let x = q.lo; x <= q.hi + 1e-9; x += q.p) s += (k ? '' : griglia(sx, L - dx, q.y(x), 'gb-g', o)) + testo(k ? misto(L - dx + 6, sx + 4, tratto(t, 0, 0.6)) : sx - 6, q.y(x) + 4, tacca(Math.round(x * 100) / 100), { a: k ? 'start' : 'end', o, c: k ? 'gb-t gb-destra' : 'gb-t' }); });
    const xa = misto(L - dx, sx, tratto(t, 0, 0.85));
    s += `<line class="gb-asse2" x1="${f1(xa)}" x2="${f1(xa)}" y1="${su}" y2="${base}" opacity="${f1((1 - tratto(t, 0.7, 1)) * 10) / 10}"/>`;
  }
  const passi = [1, 2, 5, 10].find((q) => (z - a) / q <= lg / 62) || 10, viste = [];
  const anno = (y, c) => { if (viste.some((q) => Math.abs(q - px(y)) < 34)) return; viste.push(px(y)); s += testo(px(y), base + 18, y, { c }); };
  anno(a, 'gb-n'); anno(z, 'gb-n');
  for (let y = Math.ceil(a / passi) * passi; y <= z; y += passi) anno(y, 'gb-t');
  const quante = g.trucco === 'causa' ? 3 : 2, o3 = g.trucco === 'causa' ? t : 1;
  const segno = (k, x, y, c = '') => (k === 1 ? `<rect class="gb-p2${c}" x="${f1(x - 5)}" y="${f1(y - 5)}" width="10" height="10"/>` : k === 2 ? `<path class="gb-p3" d="M${f1(x)} ${f1(y - 7)}l6.5 11.5h-13z"/>` : `<circle class="gb-p1" cx="${f1(x)}" cy="${f1(y)}" r="5"/>`);
  for (const k of [1, 0, 2].slice(0, quante)) {
    if (k === 2 && o3 < 0.01) continue;
    const pts = g.indici[k].map((v, i) => [px(g.anni[i]), dop ? misto(m[k].y(g.vere[k][i]), pi(v), tratto(t, 0.15, 1)) : pi(v)]), fino = k === 2 ? Math.max(2, Math.round(N * o3)) : N, vis = pts.slice(0, fino), u = vis.at(-1);
    s += `<path class="gb-l${k + 1}" d="M${vis.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L')}"/>` + segno(k, u[0], u[1]);
    if (dop) s += testo(L - dx + 8 - (k ? 0 : 0), u[1] + (k ? 4 : 4), num(g.indici[k].at(-1), 0), { a: 'start', c: 'gb-v', o: tratto(t, 0.85, 1), d: 12 });
  }
  g.nomi.slice(0, quante).forEach((nome, k) => {
    const y = 12 + k * 18, o = k === 2 ? tratto(t, 0.02, 0.2) : 1;
    if (o > 0.01) s += `<g opacity="${f1(o * 10) / 10}"><line class="gb-l${k + 1}" x1="6" x2="34" y1="${y}" y2="${y}"/>${segno(k, 20, y)}</g>` + testo(42, y + 4, nome + (dop && t < 0.6 ? (k ? ' (destra)' : ' (sinistra)') : ''), { a: 'start', c: 'gb-n', o, d: 13 });
  });
  const fineT = g.trucco === 'causa' ? pi(g.indici[2].at(-1)) : 0;
  return { svg: s, alto, zone: { y: [0, su - 10, sx, base - su + 18], y2: [L - dx - 8, su - 10, dx + 8, base - su + 18], segni: [sx, 0, L - sx - (dop ? dx + 8 : 0), base], x: [sx, base - 14, L - sx, alto - base + 14] },
    presa: dop ? [L - 26, su + h * 0.5, -(L - 26 - sx), 0] : g.trucco === 'causa' ? [L - 40, base - 8, 0, -Math.max(90, base - 8 - fineT)] : null };
}

const TIPI = { barre, linea, torta, pitto, decimi, coppia };

/**
 * Il grafico come SVG. Restituisce { svg, alto, zone: {id: [x, y, largo, alto]}, presa: [x, y, dx, dy] | null }:
 * la presa è la maniglia da trascinare, con il percorso che porta t da 0 a 1. Per i grafici onesti t fa solo comparire i valori.
 */
export function disegna(g, t, L) {
  const r = TIPI[g.tipo](g, taglia(t), L);
  return { ...r, svg: `<svg viewBox="0 0 ${L} ${Math.ceil(r.alto)}" width="${L}" height="${Math.ceil(r.alto)}" aria-hidden="true" focusable="false">${r.svg}</svg>` };
}

/** Quello che si vede, a parole: per chi usa un lettore di schermo. Descrive il disegno com'è, trucco compreso. */
export function descrivi(g, z) {
  const un = (v, c = g.cifre) => num(v, c) + (Array.isArray(g.un) ? '' : g.un);
  const in_fila = g.fila ? g.fila.map((i) => g.voci[i]) : g.voci;
  if (z === 'titolo') return `Titolo: ${g.titolo}`;
  if (z === 'unita') return `Sottotitolo: ${g.sotto}`;
  if (z === 'fonte') return g.piede;
  if (z === 'y') return `Asse verticale: ${{ asse: `da ${num(g.min0 ?? 0, 1)} in su`, unita: 'senza numeri', spezzata: g.rottura ? `da 0 a ${num(g.rottura.sotto)}, poi salta a ${num(g.rottura.sopra)}` : '', doppio: `scala della prima linea, ${g.nomi?.[0]}` }[g.trucco] || (g.tipo === 'coppia' ? 'indice da zero' : 'numeri da zero in su')}`;
  if (z === 'y2') return `Asse verticale di destra: scala della seconda linea, ${g.nomi[1]}`;
  if (z === 'x') return `Asse orizzontale: ${g.tipo === 'linea' ? `anni dal ${g.da} al ${g.a}` : g.tipo === 'coppia' ? `anni dal ${g.anni[0]} al ${g.anni.at(-1)}` : g.tipo === 'decimi' ? 'dieci gruppi, dal 10% più povero al 10% più ricco' : in_fila.map((v) => v[0]).join(', ')}`;
  if (z === 'linea') return g.trucco ? `Linea con scritto: media ${num(g.media, 0)} euro` : `Linea con scritto: mediana ${num(g.mediana, 0)} euro`;
  if (g.tipo === 'barre') return `Barre: ${in_fila.map((v) => (g.trucco === 'unita' ? v[0] : `${v[0]} ${un(v[1])}`)).join('; ')}`;
  if (g.tipo === 'linea') { const p = g.punti.filter(([y]) => y >= g.da && y <= g.a); return `Linea: ${un(p[0][1])} nel ${p[0][0]}, ${un(p.at(-1)[1])} nel ${p.at(-1)[0]}`; }
  if (g.tipo === 'torta') return `Torta${g.trucco === 'torta3d' ? ` in tre dimensioni, con davanti la fetta ${g.voci[g.davanti][0]}` : ''}: ${g.voci.map((v) => `${v[0]} ${num(v[1])}%`).join('; ')}`;
  if (g.tipo === 'pitto') return g.trucco ? `Due disegni: ${g.voci.map((v) => `${v[0]} ${un(v[1])}`).join('; ')}. L'icona di ${g.voci[0][0]} è più alta e anche più larga` : `Disegni tutti uguali, ognuno vale ${g.perNome}: ${g.voci.map((v) => `${v[0]} ${un(v[1])}`).join('; ')}`;
  if (g.tipo === 'decimi') return `Barre dei dieci gruppi: ${g.gruppi.map((x) => num(x, 0)).join(', ')} euro`;
  return `Due linee: ${g.nomi.slice(0, 2).map((n, k) => `${n} ${g.trucco === 'doppio' ? `da ${num(g.vere[k][0])} a ${num(g.vere[k].at(-1))}` : `da 100 a ${num(g.indici[k].at(-1), 0)}`}`).join('; ')}`;
}
