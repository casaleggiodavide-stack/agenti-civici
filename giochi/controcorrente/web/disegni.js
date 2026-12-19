// Controcorrente: i disegni fatti a mano, preparati una volta sola su piccole tele e poi solo copiati.
// Così ogni fotogramma costa poco anche su un telefono medio.

/** Due colori esadecimali mescolati: q = 0 tutto il primo, 1 tutto il secondo. */
export function mescolaColori(a, b, q) {
  const c = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const x = c(a), y = c(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * q)).join(',')})`;
}

/** Una tela pronta di lato w × h (unità del gioco), con l'origine al centro. */
function tela(w, h, k, disegna) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  const g = c.getContext('2d');
  g.scale(k, k); g.translate(w / 2, h / 2); g.lineCap = 'round'; g.lineJoin = 'round';
  disegna(g);
  return { c, w, h };
}

const via = (g, d, riempi, linea, spessore = 2) => { const p = new Path2D(d); if (riempi) { g.fillStyle = riempi; g.fill(p); } if (linea) { g.strokeStyle = linea; g.lineWidth = spessore; g.stroke(p); } };

export function prepara(C, k) {
  const S = { rifiuti: [], riva: {} };
  const alone = (g) => { g.fillStyle = C.acquaScura; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); };
  S.rifiuti[0] = tela(40, 40, k, (g) => { alone(g); g.rotate(0.5); via(g, 'M-3 -14h6v4c0 2 3 3 3 6v14c0 2 -1 3 -3 3h-6c-2 0 -3 -1 -3 -3v-14c0 -3 3 -4 3 -6z', C.ink, null); via(g, 'M-3.4 -14h6.8', null, C.rosso, 3.4); via(g, 'M-6 1h12', null, C.acquaScura, 4); });
  S.rifiuti[1] = tela(40, 40, k, (g) => { alone(g); g.rotate(-0.4); via(g, 'M-7 -9l2 -3h10l2 3v18l-2 3h-10l-2 -3z', C.neutro, C.ink, 2); via(g, 'M-7 4l14 -7', null, C.rosso, 3.5); via(g, 'M-2 -12h4', null, C.ink, 2.5); });
  S.rifiuti[2] = tela(40, 40, k, (g) => { alone(g); via(g, 'M-9 -5c-3 6 -4 11 -2 15c6 4 16 4 22 0c2 -4 1 -9 -2 -15z', C.ink2, C.ink, 1.6); via(g, 'M-6 -5c0 -9 5 -9 5 0M3 -5c0 -9 5 -9 5 0', null, C.ink, 2.4); via(g, 'M-4 2c1 3 1 5 0 8M4 1c1 3 1 6 0 9', null, C.acquaScura, 1.6); });
  S.rifiuti[3] = tela(40, 40, k, (g) => { alone(g); g.rotate(0.3); via(g, 'M-9 -9h18l-3 21h-12z', C.ink, null); via(g, 'M-10.5 -10h21', null, C.rosso, 3.4); via(g, 'M3 -11l4 -6', null, C.forse, 2.6); via(g, 'M-6 0h12', null, C.acquaScura, 2); });
  S.rifiuti[4] = tela(48, 48, k, (g) => { g.fillStyle = C.acquaScura; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill(); g.strokeStyle = C.neutro; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.stroke(); g.strokeStyle = C.ink; g.lineWidth = 2; g.setLineDash([3, 4]); g.beginPath(); g.arc(0, 0, 17, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke(); });
  S.goccia = tela(44, 48, k, (g) => { via(g, 'M0 -18c8 11 13 16 13 23a13 13 0 0 1 -26 0c0 -7 5 -12 13 -23z', C.acquaChiara, C.ink, 2.4); via(g, 'M0 12c-5 -4 -7 -6 -7 -9a3.6 3.6 0 0 1 7 -1.4a3.6 3.6 0 0 1 7 1.4c0 3 -2 5 -7 9z', C.rosso, null); });
  S.pesce = tela(30, 18, k, (g) => { via(g, 'M-12 -5c2 3 2 7 0 10l7 -3c5 4 13 3 18 -2c-5 -5 -13 -6 -18 -2z', C.forse, C.fondo, 1.2); g.fillStyle = C.fondo; g.beginPath(); g.arc(8, -0.6, 1.4, 0, 7); g.fill(); });
  S.tronco = tela(72, 26, k, (g) => { via(g, 'M-30 -8h56c6 0 6 16 0 16h-56c-6 0 -6 -16 0 -16z', C.legno, C.fondo, 2); g.strokeStyle = C.fondo; g.lineWidth = 1.6; g.beginPath(); g.ellipse(26, 0, 4, 7, 0, 0, 7); g.stroke(); via(g, 'M-24 -2h18M-12 3h24M-28 4h8', null, C.fondo, 1.4); via(g, 'M-8 -8l-4 -5', null, C.legno, 4); });
  S.cesta = tela(66, 66, k, (g) => { // il punto di raccolta: una zattera con il cassone aperto
    via(g, 'M-27 18h54M-27 24h54', null, C.legno, 5);
    via(g, 'M-19 -8h38l-4 24h-30z', C.carta, C.si, 3); via(g, 'M-22 -9h44', null, C.si, 4.5);
    via(g, 'M0 -2v10M-4.5 4l4.5 5l4.5 -5', null, C.si, 3);
    via(g, 'M22 -9v-19M22 -28l-13 4.5l13 4.5', C.si, C.si, 2.4);
  });
  S.riva.foce = [tela(44, 40, k, (g) => { for (const [x, h] of [[-12, 20], [-5, 28], [3, 22], [10, 30], [15, 18]]) { via(g, `M${x} 16q${x > 0 ? 3 : -3} -${h / 2} 0 -${h}`, null, C.erba, 2); via(g, `M${x} ${16 - h}v-5`, null, C.legno, 3.6); } }), tela(50, 24, k, (g) => via(g, 'M-20 6q10 -9 20 0t20 0M-12 11q8 -6 16 0', null, C.riga2, 2))];
  S.riva.pianura = [tela(34, 66, k, (g) => { via(g, 'M0 30v-12', null, C.legno, 4); via(g, 'M0 -30c8 10 10 36 0 50c-10 -14 -8 -40 0 -50z', C.erba, C.riga2, 1.6); }), tela(70, 40, k, (g) => { for (let i = -3; i <= 3; i++) via(g, `M${i * 9} 16l${i * 3 + 6} -32`, null, C.riga2, 2); })];
  S.riva.citta = [tela(54, 58, k, (g) => { via(g, 'M-20 26v-40h40v40z', C.carta, C.riga2, 2); via(g, 'M-24 -14l24 -13l24 13z', C.rossoScuro, C.riga2, 2); for (const [x, y] of [[-10, -4], [8, -4], [-10, 10], [8, 10]]) { g.fillStyle = (x + y) % 3 ? C.forse : C.riga2; g.fillRect(x - 3, y - 4, 7, 9); } }), tela(50, 74, k, (g) => { via(g, 'M-16 34v-62h32v62z', C.carta, C.riga2, 2); for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) { g.fillStyle = (r * 3 + q * 2) % 4 ? C.riga2 : C.forse; g.fillRect(-11 + q * 9, -22 + r * 11, 5, 6); } })];
  S.riva.collina = [tela(48, 46, k, (g) => { via(g, 'M0 20v-12', null, C.legno, 4); via(g, 'M-18 4c-6 -10 4 -22 12 -18c4 -8 18 -6 18 4c8 2 8 16 -2 17h-22c-3 0 -5 -1 -6 -3z', C.erba, C.riga2, 1.6); }), tela(80, 36, k, (g) => via(g, 'M-34 14q18 -30 36 -6q12 -18 32 6', null, C.riga2, 2))];
  S.riva.montagna = [tela(38, 62, k, (g) => { via(g, 'M0 28v-8', null, C.legno, 4); via(g, 'M0 -28l9 15h-5l9 15h-5l9 17h-34l9 -17h-5l9 -15h-5z', C.erba, C.riga2, 1.6); }), tela(84, 60, k, (g) => { via(g, 'M-36 24l22 -42l12 18l10 -14l28 38z', C.carta, C.riga2, 2); via(g, 'M-20 -7l6 -11l6 9l-5 4z', C.ink2, null); })];
  return S;
}
