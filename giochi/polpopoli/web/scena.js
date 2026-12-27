// Polpopoli: il disegno del paese, con il motore Phaser (vendor/phaser.min.js, licenza MIT: sta nel repository, nessuna chiamata fuori).
// Il motore disegna soltanto: riceve una «vista» (cura dei quartieri, indicatori, cantieri, opere finite) e la mette in scena.
// Niente immagini da scaricare: case, strade, alberi e persone sono disegnati qui e trasformati in figure una volta sola.
import { PIANTA, COLONNE, RIGHE, QUARTIERI, ORDINE_QUARTIERI, quartiereDi, caselle } from '../src/paese.js';

const LARGO = 720, ALTO = 412, TW = 56, TH = 28;
const OX = RIGHE * (TW / 2) + 24, OY = 64;
const C = { prato: 0x1c2738, prato2: 0x212e42, strada: 0x3a465c, acqua: 0x2a5788, crema: 0xf2efe8, rosso: 0xff4a36, ombra: 0x0d131d, grigio: 0x8f97a6, luce: 0xf0c252, verde: 0x3d6f78, scuro: 0x141b28 };
const EMOJI = { M: '🏛️', B: '📚', E: '🏫', S: '🏫', N: '🏊', X: '⚱️', G: '🛝' };
const CARATTERE = 'system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
// le strade su cui cammina la gente di ogni quartiere: [colonna, riga] di partenza e di arrivo
const VIE = { centro: [[5, 2], [8, 2]], borgo: [[0, 2], [3, 2]], nuove: [[5, 6], [8, 6]], frazione: [[10, 2], [13, 2]] };

export const punto = (c, r) => ({ x: OX + (c - r) * (TW / 2), y: OY + (c + r) * (TH / 2) });
/** Dal punto toccato alla casella. */
export function casellaA(x, y) {
  const a = (x - OX) / (TW / 2), b = (y - OY) / (TH / 2);
  return [Math.round((a + b) / 2), Math.round((b - a) / 2)];
}
const celleDi = (q) => { const a = []; for (let r = 0; r < RIGHE; r++) for (let c = 0; c < COLONNE; c++) if (quartiereDi(c, r) === q && !'#=~'.includes(PIANTA[r][c])) a.push([c, r]); return a; };
/** Il centro di ogni quartiere sulla scena. */
export const CENTRI = Object.fromEntries(ORDINE_QUARTIERI.map((q) => { const a = celleDi(q).map(([c, r]) => punto(c, r)); return [q, { x: a.reduce((t, p) => t + p.x, 0) / a.length, y: a.reduce((t, p) => t + p.y, 0) / a.length }]; }));
const livello = (v) => (v < 30 ? 0 : v < 45 ? 1 : v < 60 ? 2 : 3);
const rombo = (cx, cy, a, b) => [{ x: cx, y: cy - b }, { x: cx + a, y: cy }, { x: cx, y: cy + b }, { x: cx - a, y: cy }];

/**
 * Crea la scena dentro `el`. opzioni: { suTocco(quartiere), fermo: niente movimento }.
 * Restituisce { aggiorna(vista), scegli(attivo, scelto), festa(), passa(), distruggi() }.
 */
export function creaScena(el, { suTocco = () => {}, fermo = false } = {}) {
  const Phaser = window.Phaser;
  if (!Phaser) throw new Error('motore non caricato');
  let scena = null, vista = null, scelta = { attivo: false, scelto: null };
  let mobili = [], alone = null, etichette = [], velo = null, coriandoli = null;
  const inCoda = [];
  const quando = (f) => (scena ? f() : inCoda.push(f));

  function figure(s) {
    const g = s.add.graphics();
    const fai = (chiave, w, h, disegna) => { g.clear(); disegna(g); g.generateTexture(chiave, Math.ceil(w), Math.ceil(h)); };
    const tegola = (chiave, colore, extra) => fai(chiave, TW + 2, TH + 2, (k) => {
      k.fillStyle(colore, 1); k.fillPoints(rombo(TW / 2 + 1, TH / 2 + 1, TW / 2, TH / 2), true);
      k.lineStyle(1, C.scuro, 0.55); k.strokePoints(rombo(TW / 2 + 1, TH / 2 + 1, TW / 2, TH / 2), true);
      if (extra) extra(k, TW / 2 + 1, TH / 2 + 1);
    });
    tegola('prato', C.prato); tegola('prato2', C.prato2); tegola('strada', C.strada);
    tegola('acqua', C.acqua, (k, x, y) => { k.lineStyle(1.5, C.crema, 0.35); k.lineBetween(x - 12, y - 2, x - 2, y - 2); k.lineBetween(x + 2, y + 4, x + 13, y + 4); });
    tegola('piazza', 0x4a5368, (k, x, y) => { k.lineStyle(1, C.crema, 0.28); k.strokePoints(rombo(x, y, TW / 4, TH / 4), true); });
    tegola('ponte', C.strada, (k, x, y) => { k.lineStyle(2.5, C.crema, 0.9); k.lineBetween(x - TW / 2 + 6, y - 3, x - 4, y - TH / 2 + 2); k.lineBetween(x + 4, y + TH / 2 - 2, x + TW / 2 - 6, y + 3); });
    tegola('lotto', C.prato, (k, x, y) => { k.lineStyle(1.5, C.crema, 0.5); const p = rombo(x, y, TW / 2 - 8, TH / 2 - 4); for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4]; k.lineBetween(a.x, a.y, a.x + (b.x - a.x) * 0.45, a.y + (b.y - a.y) * 0.45); } });
    // un blocco in assonometria: muro a sinistra più scuro, a destra più chiaro, tetto piatto; finestre accese o spente
    const blocco = (chiave, k, h, muro, tetto, finestre) => {
      const a = (TW / 2) * k, b = (TH / 2) * k, w = 2 * a + 2, alt = h + 2 * b + 2, cx = a + 1, cy = h + b + 1;
      fai(chiave, w, alt, (q) => {
        q.fillStyle(Phaser.Display.Color.ValueToColor(muro).darken(28).color, 1); q.fillPoints([{ x: cx - a, y: cy - h }, { x: cx, y: cy - h + b }, { x: cx, y: cy + b }, { x: cx - a, y: cy }], true);
        q.fillStyle(muro, 1); q.fillPoints([{ x: cx + a, y: cy - h }, { x: cx, y: cy - h + b }, { x: cx, y: cy + b }, { x: cx + a, y: cy }], true);
        q.fillStyle(tetto, 1); q.fillPoints(rombo(cx, cy - h, a, b), true);
        q.lineStyle(1, C.scuro, 0.6); q.strokePoints(rombo(cx, cy - h, a, b), true);
        if (finestre !== null) {
          q.fillStyle(finestre, 1);
          const n = Math.max(1, Math.round(h / 12));
          for (let i = 0; i < n; i++) { const y = cy - h + b + 4 + i * 11; q.fillRect(cx + a * 0.28, y - b * 0.3, 4, 5); q.fillRect(cx + a * 0.62, y - b * 0.62, 4, 5); q.fillRect(cx - a * 0.5, y - b * 0.55, 4, 5); }
        }
      });
      return { ox: 0.5, oy: (h + b + 1) / alt };
    };
    const orig = {};
    orig.casa0 = blocco('casa0', 0.62, 13, C.grigio, 0x7b3a36, C.scuro);
    orig.casa1 = blocco('casa1', 0.62, 13, C.crema, C.rosso, C.scuro);
    orig.casa2 = blocco('casa2', 0.62, 13, C.crema, C.rosso, C.luce);
    orig.grande = blocco('grande', 0.82, 22, C.crema, 0x5c6880, C.scuro);
    orig.grande2 = blocco('grande2', 0.82, 22, C.crema, 0x5c6880, C.luce);
    orig.vasca = blocco('vasca', 0.8, 5, C.crema, C.acqua, null);
    orig.nido = blocco('nido', 0.7, 12, C.luce, C.rosso, C.scuro);
    orig.muretto = blocco('muretto', 0.7, 4, C.grigio, C.prato2, null);
    fai('albero', 20, 26, (k) => { k.fillStyle(C.ombra, 0.5); k.fillEllipse(10, 23, 14, 5); k.fillStyle(0x6b5a4a, 1); k.fillRect(9, 14, 2.5, 9); k.fillStyle(C.verde, 1); k.fillCircle(10, 10, 8); k.fillStyle(0x4f8a94, 1); k.fillCircle(8, 8, 3.5); });
    fai('persona', 8, 14, (k) => { k.fillStyle(C.ombra, 0.5); k.fillEllipse(4, 13, 7, 2.5); k.fillStyle(0xffffff, 1); k.fillRoundedRect(1.5, 5, 5, 7, 2); k.fillCircle(4, 3, 2.6); });
    fai('buca', 16, 9, (k) => { k.fillStyle(C.ombra, 0.9); k.fillEllipse(8, 4.5, 14, 6.5); k.lineStyle(1, C.grigio, 0.5); k.strokeEllipse(8, 4.5, 14, 6.5); });
    fai('bandiera', 10, 18, (k) => { k.lineStyle(1.5, C.crema, 1); k.lineBetween(2, 1, 2, 17); k.fillStyle(C.rosso, 1); k.fillTriangle(3, 2, 10, 5, 3, 8); });
    fai('erbacce', 14, 8, (k) => { k.lineStyle(1.5, 0x55606f, 1); for (const x of [2, 6, 10]) { k.lineBetween(x, 8, x - 1, 2); k.lineBetween(x + 1, 8, x + 3, 3); } });
    fai('gru', 34, 44, (k) => { k.lineStyle(2.5, C.luce, 1); k.lineBetween(10, 43, 10, 4); k.lineBetween(4, 8, 32, 8); k.lineBetween(10, 4, 22, 8); k.lineStyle(1, C.crema, 0.9); k.lineBetween(27, 8, 27, 22); k.fillStyle(C.rosso, 1); k.fillRect(23, 22, 8, 6); });
    fai('transenna', 30, 12, (k) => { for (let i = 0; i < 5; i++) { k.fillStyle(i % 2 ? C.crema : C.rosso, 1); k.fillRect(i * 6, 2, 6, 5); } k.fillStyle(C.grigio, 1); k.fillRect(2, 7, 2, 5); k.fillRect(26, 7, 2, 5); });
    fai('lampione', 8, 24, (k) => { k.lineStyle(1.5, C.grigio, 1); k.lineBetween(4, 23, 4, 5); k.fillStyle(C.luce, 1); k.fillCircle(4, 4, 3); });
    fai('coriandolo', 6, 6, (k) => { k.fillStyle(0xffffff, 1); k.fillRect(0, 0, 6, 6); });
    g.destroy();
    return orig;
  }

  let orig = {};
  // su uno schermo stretto si vede un pezzo di paese più grande, e si trascina di lato per vedere il resto
  const stretto = (el.clientWidth || 720) < 520, VISTA = stretto ? 500 : LARGO, ZOOM = stretto ? 1.12 : 1;
  const gioco = new Phaser.Game({
    type: Phaser.AUTO, parent: el, width: VISTA, height: ALTO, transparent: true, banner: false, audio: { noAudio: true }, disableContextMenu: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
    input: { touch: { capture: false }, mouse: { preventDefaultWheel: false, preventDefaultDown: false } },
    render: { antialias: true }, fps: { target: 60 },
    scene: {
      create() {
        scena = this;
        orig = figure(this);
        // il terreno: una figura per casella, sempre uguale
        PIANTA.forEach((riga, r) => [...riga].forEach((s, c) => {
          const p = punto(c, r);
          const chiave = s === '#' ? 'strada' : s === '=' ? 'ponte' : s === '~' ? 'acqua' : s === 'P' ? 'piazza' : s === 'L' ? 'lotto' : (c + r) % 2 ? 'prato' : 'prato2';
          this.add.image(p.x, p.y, chiave).setDepth(0);
        }));
        alone = this.add.graphics().setDepth(2);
        velo = this.add.rectangle(VISTA / 2, ALTO / 2, VISTA * 2, ALTO * 2, C.crema, 0).setDepth(9000).setScrollFactor(0);
        const cam = this.cameras.main;
        cam.setBounds(0, 0, LARGO, ALTO); cam.setZoom(ZOOM); cam.centerOn(LARGO / 2 - (stretto ? 40 : 0), ALTO / 2);
        if (stretto) this.input.on('pointermove', (ptr) => { if (ptr.isDown) cam.scrollX -= (ptr.x - ptr.prevPosition.x) / cam.zoom; });
        this.input.on('pointerup', (ptr) => {
          if (Math.abs(ptr.upX - ptr.downX) + Math.abs(ptr.upY - ptr.downY) > 12) return; // era uno scorrimento della pagina
          // la casella toccata; se è una strada o un'etichetta, il quartiere più vicino (entro un paio di caselle)
          let q = quartiereDi(...casellaA(ptr.worldX, ptr.worldY));
          if (!q) { const v = ORDINE_QUARTIERI.map((k) => [Math.hypot(CENTRI[k].x - ptr.worldX, (CENTRI[k].y - ptr.worldY) * 1.6), k]).sort((a, b) => a[0] - b[0])[0]; if (v[0] < 110) q = v[1]; }
          if (q) suTocco(q);
        });
        this.game.canvas.style.touchAction = 'pan-y';
        this.game.canvas.setAttribute('aria-hidden', 'true');
        inCoda.splice(0).forEach((f) => f());
      },
    },
  });

  const prof = (c, r, sopra = 0) => 10 + (c + r) * 10 + sopra;
  const metti = (o) => { mobili.push(o); return o; };
  const emoji = (x, y, t, misura = 17) => scena.add.text(x, y, t, { fontFamily: CARATTERE, fontSize: `${misura}px`, resolution: 2 }).setOrigin(0.5, 1);

  function disegna() {
    mobili.forEach((o) => { scena.tweens.killTweensOf(o); o.destroy(); });
    mobili = [];
    if (!vista) return;
    const liv = Object.fromEntries(ORDINE_QUARTIERI.map((q) => [q, livello(vista.cura[q])]));
    const lm = livello(vista.ind.m), lf = livello(vista.ind.f), ls = livello(vista.ind.s);
    PIANTA.forEach((riga, r) => [...riga].forEach((s, c) => {
      const p = punto(c, r), q = quartiereDi(c, r), l = q ? liv[q] : 2;
      const su = (chiave, sopra = 1) => metti(scena.add.image(p.x, p.y, chiave).setOrigin(orig[chiave].ox, orig[chiave].oy).setDepth(prof(c, r, sopra)));
      if (s === 'c') {
        su(l === 0 ? 'casa0' : l === 3 ? 'casa2' : 'casa1');
        if (l === 3 && (c * 7 + r * 3) % 3 === 0) metti(scena.add.image(p.x + 12, p.y - 16, 'bandiera').setOrigin(0.2, 1).setDepth(prof(c, r, 2)));
        if (l === 0) metti(scena.add.image(p.x - 14, p.y + 7, 'erbacce').setDepth(prof(c, r, 2)));
      } else if (s === 'T') {
        metti(scena.add.image(p.x - 7, p.y, 'albero').setOrigin(0.5, 0.9).setDepth(prof(c, r, 1)));
        metti(scena.add.image(p.x + 9, p.y + 3, 'albero').setOrigin(0.5, 0.9).setDepth(prof(c, r, 2)).setScale(0.8));
      } else if ('MBES'.includes(s)) {
        su(ls >= 2 ? 'grande2' : 'grande'); metti(emoji(p.x, p.y - 30, EMOJI[s], 18).setDepth(prof(c, r, 3)));
      } else if (s === 'N') { su('vasca'); metti(emoji(p.x, p.y - 8, EMOJI[s], 17).setDepth(prof(c, r, 3)));
      } else if (s === 'X') { su('muretto'); metti(emoji(p.x, p.y - 6, EMOJI[s], 15).setDepth(prof(c, r, 3)));
      } else if (s === 'G') { metti(emoji(p.x, p.y + 6, EMOJI[s], 20).setDepth(prof(c, r, 3)));
      } else if ((s === '#') && (c * 5 + r * 11) % 4 < 3 - lm && (c + 2 * r) % 2 === 0) {
        metti(scena.add.image(p.x + ((c * 13 + r * 7) % 9) - 4, p.y + ((c * 3 + r * 5) % 5) - 2, 'buca').setDepth(1));
      } else if (s === '#' && lm >= 2 && (c + r) % 3 === 0) metti(scena.add.image(p.x + 16, p.y - 4, 'lampione').setOrigin(0.5, 1).setDepth(prof(c, r, 1)));
    }));
    // cantieri e opere finite: più cose nello stesso posto si impilano
    const pila = {};
    const posto = (o) => { const [c, r] = o.casella; const k = `${c}-${r}`; pila[k] = (pila[k] || 0) + 1; return { c, r, n: pila[k] - 1, p: punto(c, r) }; };
    for (const o of vista.finite) {
      if (!o.casella) continue;
      const { c, r, n, p } = posto(o);
      if (o.nuovo === 'nido' && n === 0) metti(scena.add.image(p.x, p.y, 'nido').setOrigin(orig.nido.ox, orig.nido.oy).setDepth(prof(c, r, 1)));
      if (n < 3) metti(emoji(p.x - 16 + n * 15, p.y - 34 - (n % 2) * 4, o.e, 13).setDepth(prof(c, r, 6)).setAlpha(o.resta ? 1 : 0.85));
    }
    for (const o of vista.cantieri) {
      if (!o.casella) continue;
      const { c, r, n, p } = posto(o);
      metti(scena.add.image(p.x, p.y + 6, 'transenna').setDepth(prof(c, r, 7)));
      const gru = metti(scena.add.image(p.x + 4 + n * 6, p.y + 4, 'gru').setOrigin(0.3, 1).setDepth(prof(c, r, 8)));
      if (!fermo) scena.tweens.add({ targets: gru, angle: { from: -4, to: 4 }, duration: 1500 + n * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      metti(emoji(p.x - 14, p.y - 30 - n * 12, o.e, 15).setDepth(prof(c, r, 9)));
    }
    // la gente: più un quartiere è curato, più persone per strada; in piazza secondo la fiducia
    const tinte = [C.crema, C.rosso, C.luce, 0xbfc6d4];
    ORDINE_QUARTIERI.forEach((q, k) => {
      const [[c0, r0], [c1, r1]] = VIE[q], a = punto(c0, r0), b = punto(c1, r1);
      for (let i = 0; i < [0, 1, 2, 4][liv[q]]; i++) {
        const lato = i % 2 ? 6 : -6, t0 = (i * 0.31 + k * 0.17) % 1;
        const om = metti(scena.add.image(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0 + lato, 'persona').setOrigin(0.5, 1).setTint(tinte[(i + k) % tinte.length]).setDepth(prof(c0, r0, 5)));
        if (!fermo) {
          const versoB = i % 2 === 0, meta = versoB ? b : a, altra = versoB ? a : b;
          scena.tweens.add({ targets: om, x: meta.x, y: meta.y + lato, duration: 5200 * (versoB ? 1 - t0 : t0) + 800, ease: 'Linear',
            onComplete: () => { if (om.active) scena.tweens.add({ targets: om, x: altra.x, y: altra.y + lato, duration: 6000 + i * 700, yoyo: true, repeat: -1, ease: 'Linear' }); } });
        }
      }
    });
    const piazza = caselle('P');
    for (let i = 0; i < [0, 2, 4, 7][lf]; i++) {
      const [c, r] = piazza[i % piazza.length], p = punto(c, r);
      const om = metti(scena.add.image(p.x - 14 + ((i * 11) % 28), p.y - 3 + ((i * 5) % 9), 'persona').setOrigin(0.5, 1).setTint(tinte[i % tinte.length]).setDepth(prof(c, r, 4)));
      if (!fermo) scena.tweens.add({ targets: om, y: om.y - 2.5, duration: 420 + i * 60, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: i * 130 });
    }
    disegnaAlone();
  }

  function disegnaAlone() {
    if (!alone) return;
    alone.clear();
    etichette.forEach((e) => e.destroy()); etichette = [];
    if (!scelta.attivo && !scelta.scelto) return;
    for (const q of ORDINE_QUARTIERI) {
      const suo = q === scelta.scelto;
      const celle = celleDi(q);
      alone.fillStyle(suo ? C.rosso : C.crema, suo ? 0.42 : scelta.attivo ? 0.1 : 0);
      for (const [c, r] of celle) { const p = punto(c, r); alone.fillPoints(rombo(p.x, p.y, TW / 2, TH / 2), true); }
      if (scelta.attivo || suo) {
        const m = CENTRI[q];
        etichette.push(scena.add.text(m.x, m.y - 46, QUARTIERI[q].nome, { fontFamily: 'system-ui, sans-serif', fontSize: '17px', fontStyle: 'bold', color: '#141b28', backgroundColor: suo ? '#ff4a36' : '#f2efe8', padding: { x: 7, y: 3 }, resolution: 2 }).setOrigin(0.5).setDepth(8000));
      }
    }
  }

  return {
    /** vista: { cura: {quartiere: n}, ind: {c,s,m,f}, cantieri: [{ e, casella }], finite: [{ e, casella, resta, nuovo }] } */
    aggiorna(v) { vista = v; quando(disegna); },
    /** Il modo «scegli dove»: tutti i quartieri si accendono, quello scelto di più. */
    scegli(attivo, scelto = null) { scelta = { attivo, scelto }; quando(disegnaAlone); },
    /** Passa un semestre: un velo chiaro che va e viene. */
    passa() { quando(() => { if (fermo) return; velo.setAlpha(0); scena.tweens.add({ targets: velo, alpha: 0.22, duration: 260, yoyo: true, ease: 'Sine.inOut' }); }); },
    festa() {
      quando(() => {
        if (fermo) return;
        const [c, r] = caselle('P')[0], p = punto(c, r);
        if (!coriandoli) coriandoli = scena.add.particles(0, 0, 'coriandolo', { speed: { min: 90, max: 240 }, angle: { min: 225, max: 315 }, lifespan: 1100, gravityY: 320, scale: { start: 1, end: 0.4 }, rotate: { min: 0, max: 360 }, tint: [C.rosso, C.crema, C.luce], emitting: false }).setDepth(8500);
        coriandoli.explode(46, p.x, p.y - 20);
      });
    },
    /** Porta lo sguardo su un quartiere (serve sugli schermi stretti, dove il paese non entra tutto). */
    guarda(q) {
      quando(() => {
        if (!stretto || !VIE[q]) return;
        const [[c0, r0], [c1, r1]] = VIE[q], a = punto(c0, r0), b = punto(c1, r1);
        if (fermo) scena.cameras.main.centerOn((a.x + b.x) / 2, ALTO / 2); else scena.cameras.main.pan((a.x + b.x) / 2, ALTO / 2, 450, 'Sine.easeInOut');
      });
    },
    distruggi() { gioco.destroy(true); scena = null; },
    stretto,
  };
}
