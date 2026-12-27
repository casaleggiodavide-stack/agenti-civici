// Allerta: la piena. Il disegno, con il motore Phaser (lo stesso file di Polpopoli: ../polpopoli/vendor/phaser.min.js).
// Il motore disegna soltanto lo stato che gli arriva da gioco.js. L'acqua è una superficie che sale: copre una casella quando
// il suo livello ne raggiunge la quota, come nelle regole. Nessuna immagine da scaricare.
import { PIANTA, QUOTE, COLONNE, RIGHE, PREPARATIVI, PERSONE, livello, quotaDi, segno } from '../src/regole.js';

const LARGO = 640, ALTO = 404, TW = 56, TH = 28;
const OX = RIGHE * (TW / 2) + 26, OY = 100;
const C = { prato: 0x24364a, prato2: 0x2a3e54, strada: 0x46536a, argine: 0x4d4a45, letto: 0x16283f, acqua: 0x3f86c6, schiuma: 0xbfe0f5, crema: 0xf2efe8, rosso: 0xff4a36, scuro: 0x101724, grigio: 0x8f97a6, luce: 0xf0c252, verde: 0x3d6f78 };
const CARATTERE = 'system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const TINTE = [0xf2efe8, 0xff8f7f, 0xf0c252, 0x9fd3c7, 0xc9b6e4, 0xf7b7a3, 0xa9c7ee, 0xd8e08a];
/** Quanto si alza il disegno per una quota: piena fin dove arriva l'acqua, più dolce sopra, così le colline non nascondono le case. */
const alza = (q) => (q <= 5.4 ? q * 4.4 : 23.8 + (q - 5.4) * 1.4);
const base = (c, r) => ({ x: OX + (c - r) * (TW / 2), y: OY + (c + r) * (TH / 2) });
const rombo = (x, y, a, b) => [{ x, y: y - b }, { x: x + a, y }, { x, y: y + b }, { x: x - a, y }];
const CASE = { c: [0.62, 24], g: [0.68, 24], P: [0.78, 44], M: [0.78, 28] };

/** Crea la scena dentro `el`. suPersona(id) e suPreparativo(id): i tocchi. fermo: niente pioggia né oscillazioni. */
export function creaScena(el, { suPersona = () => {}, suPreparativo = () => {}, fermo = false } = {}) {
  const Phaser = window.Phaser;
  if (!Phaser) throw new Error('motore non caricato');
  const stretto = (el.clientWidth || 640) < 480;
  let scena = null, stato = null, livelloFatto = -1, prepFatti = '', sotto = [], sopra = [], genti = {}, segni = {}, auto = [], pioggia = null, buio = null;
  const inCoda = [];

  function edificio(g, x, y, s) {
    const [k, h] = CASE[s], a = (TW / 2) * k, b = (TH / 2) * k, muro = s === 'M' ? 0xd9d3c4 : C.crema, tetto = s === 'P' || s === 'M' ? 0x5c6880 : C.rosso;
    g.fillStyle(0xa9a294, 1); g.fillPoints([{ x: x - a, y: y - h }, { x, y: y - h + b }, { x, y: y + b }, { x: x - a, y }], true);
    g.fillStyle(muro, 1); g.fillPoints([{ x: x + a, y: y - h }, { x, y: y - h + b }, { x, y: y + b }, { x: x + a, y }], true);
    g.fillStyle(tetto, 1); g.fillPoints(rombo(x, y - h, a, b), true);
    g.lineStyle(1, C.scuro, 0.6); g.strokePoints(rombo(x, y - h, a, b), true);
    for (let i = 0; i < Math.floor(h / 12); i++) { g.fillStyle(i ? C.scuro : C.luce, 1); const yy = y - h + b + 4 + i * 11; g.fillRect(x + a * 0.25, yy - b * 0.3, 4, 5); g.fillRect(x + a * 0.6, yy - b * 0.62, 4, 5); g.fillRect(x - a * 0.5, yy - b * 0.5, 4, 5); }
    if (s === 'g') { g.fillStyle(C.grigio, 1); g.fillPoints([{ x: x - a * 0.85, y: y - 7 + b * 0.15 }, { x: x - a * 0.35, y: y - 7 + b * 0.65 }, { x: x - a * 0.35, y: y + b * 0.65 }, { x: x - a * 0.85, y: y + b * 0.15 }], true); }
  }

  function terreno(s) {
    for (let d = 0; d < COLONNE + RIGHE - 1; d++) {
      const g = s.add.graphics().setDepth(d * 10);
      sotto[d] = s.add.graphics().setDepth(d * 10 + 1);
      const e = s.add.graphics().setDepth(d * 10 + 2);
      sopra[d] = s.add.graphics().setDepth(d * 10 + 3);
      for (let r = 0; r < RIGHE; r++) {
        const c = d - r;
        if (c < 0 || c >= COLONNE) continue;
        const x = segno(c, r), b = base(c, r), h = alza(+QUOTE[r][c]), y = b.y - h;
        const colore = x === '~' || x === '=' ? C.letto : x === 'a' ? C.argine : '#up'.includes(x) ? C.strada : (c + r) % 2 ? C.prato : C.prato2;
        const yy = x === '=' ? b.y : y; // il ponte sta sopra il letto del fiume
        g.fillStyle(C.scuro, 1); g.fillPoints([{ x: b.x - TW / 2, y: yy }, { x: b.x, y: yy + TH / 2 }, { x: b.x + TW / 2, y: yy }, { x: b.x + TW / 2, y: b.y + 16 }, { x: b.x, y: b.y + 16 + TH / 2 }, { x: b.x - TW / 2, y: b.y + 16 }], true);
        g.fillStyle(colore, 1); g.fillPoints(rombo(b.x, yy, TW / 2, TH / 2), true);
        g.lineStyle(1, C.scuro, 0.4); g.strokePoints(rombo(b.x, yy, TW / 2, TH / 2), true);
        if (x === '=') { e.fillStyle(C.strada, 1); e.fillPoints(rombo(b.x, y, TW / 2, TH / 2), true); e.lineStyle(2, C.crema, 0.9); e.lineBetween(b.x - TW / 2, y, b.x, y + TH / 2); e.lineBetween(b.x, y - TH / 2, b.x + TW / 2, y); }
        if (x === 'u') { e.fillStyle(C.scuro, 0.9); e.fillEllipse(b.x, y, 30, 12); }
        if (CASE[x]) edificio(e, b.x, y, x);
        if (x === 'T') for (const [dx, dy, k] of [[-8, 0, 1], [9, 3, 0.8]]) { e.fillStyle(0x6b5a4a, 1); e.fillRect(b.x + dx - 1, y + dy - 9, 2.5, 9); e.fillStyle(C.verde, 1); e.fillCircle(b.x + dx, y + dy - 14 * k, 8 * k); }
        if (x === 'p') auto.push({ o: s.add.text(b.x, y + 6, '🚗', { fontFamily: CARATTERE, fontSize: '19px', resolution: 2 }).setOrigin(0.5, 0.8).setDepth(d * 10 + 4), c, r, y: y + 6 });
        if (x === 'M' || x === 'A') s.add.text(b.x, y - (x === 'M' ? 32 : 0), x === 'M' ? '🏛️' : '📍', { fontFamily: CARATTERE, fontSize: '17px', resolution: 2 }).setOrigin(0.5, 1).setDepth(d * 10 + 4);
      }
    }
  }

  function acqua() {
    const l = livello(stato), chiave = JSON.stringify(stato.prep.tombino || 0);
    if (Math.abs(l - livelloFatto) < 0.012 && chiave === prepFatti) return;
    livelloFatto = l; prepFatti = chiave;
    const y0 = alza(l);
    for (let d = 0; d < sotto.length; d++) {
      sotto[d].clear(); sopra[d].clear();
      for (let r = 0; r < RIGHE; r++) {
        const c = d - r;
        if (c < 0 || c >= COLONNE) continue;
        const x = segno(c, r), fiume = x === '~' || x === '=';
        if (!fiume && l < quotaDi(stato, c, r, 0)) continue;
        const b = base(c, r), y = b.y - Math.max(y0, fiume ? 0 : alza(+QUOTE[r][c]) + 1.5), g = x === '=' && l > 4 ? sopra[d] : sotto[d];
        g.fillStyle(C.acqua, fiume ? 0.95 : 0.8); g.fillPoints(rombo(b.x, y, TW / 2, TH / 2), true);
        g.lineStyle(1.4, C.schiuma, 0.5); const o = ((c * 7 + r * 5) % 9) - 4; g.lineBetween(b.x - 13 + o, y - 2, b.x - 3 + o, y - 2); g.lineBetween(b.x + o, y + 4, b.x + 11 + o, y + 4);
        if (CASE[x]) { // la parte bassa dei muri è sott'acqua
          const [k] = CASE[x], a = (TW / 2) * k, bb = (TH / 2) * k, yt = b.y - alza(+QUOTE[r][c]), e = Math.max(3, y0 - alza(+QUOTE[r][c]) + 3);
          sopra[d].fillStyle(C.acqua, 0.85); sopra[d].fillPoints([{ x: b.x - a, y: yt - e }, { x: b.x, y: yt + bb - e }, { x: b.x + a, y: yt - e }, { x: b.x + a, y: yt }, { x: b.x, y: yt + bb }, { x: b.x - a, y: yt }], true);
          sopra[d].lineStyle(1.4, C.schiuma, 0.8); sopra[d].lineBetween(b.x - a, yt - e, b.x, yt + bb - e); sopra[d].lineBetween(b.x, yt + bb - e, b.x + a, yt - e);
        }
      }
    }
  }

  /** Dove si disegna una persona: a piedi va prima di lato e poi in avanti; al piano alto sta sul tetto, in cantina sotto la casa. */
  function dove(p) {
    let c = p.cella[0], r = p.cella[1], liv = p.liv;
    if (p.viaggio) {
      const v = p.viaggio, f = Math.min(1, Math.max(0, (stato.t - v.partenza) / Math.max(1, v.arrivo - v.partenza)));
      const dc = v.a[0] - v.da[0], dr = v.a[1] - v.da[1], tot = Math.abs(dc) + Math.abs(dr);
      if (tot) { const q = f * tot; c = v.da[0] + Math.sign(dc) * Math.min(Math.abs(dc), q); r = v.da[1] + Math.sign(dr) * Math.max(0, q - Math.abs(dc)); } else liv = p.liv + (v.liv - p.liv) * f;
    }
    const b = base(c, r), s = segno(Math.round(c), Math.round(r)), h = alza(+QUOTE[Math.round(r)][Math.round(c)]);
    const alto = CASE[s] ? CASE[s][1] : 0;
    return { x: b.x + (CASE[s] ? 6 : 0), y: b.y - h + (CASE[s] ? 13 : 4) - Math.max(0, liv) * (alto + 9) + Math.min(0, liv) * -6, giu: liv < 0 };
  }

  function gente() {
    stato.persone.forEach((p, i) => {
      let g = genti[p.id];
      if (!g) {
        const corpo = scena.add.graphics();
        corpo.fillStyle(C.scuro, 0.45); corpo.fillEllipse(0, 0, 15, 5);
        corpo.fillStyle(TINTE[i], 1); corpo.fillRoundedRect(-5.5, -17, 11, 16, 4); corpo.fillCircle(0, -21, 5.5);
        corpo.lineStyle(1.2, C.scuro, 0.9); corpo.strokeRoundedRect(-5.5, -17, 11, 16, 4); corpo.strokeCircle(0, -21, 5.5);
        const nome = scena.add.text(0, 2, PERSONE[i].nome, { fontFamily: 'system-ui, sans-serif', fontSize: stretto ? '17px' : '13px', fontStyle: 'bold', color: '#f2efe8', stroke: '#101724', strokeThickness: 4, resolution: 2 }).setOrigin(0.5, 0);
        const nuvola = scena.add.text(0, -30, '', { fontFamily: CARATTERE, fontSize: stretto ? '30px' : '15px', fontStyle: 'bold', color: '#101724', backgroundColor: '#f2efe8', padding: { x: 7, y: 4 }, resolution: 2 }).setOrigin(0.5, 1).setVisible(false);
        const salva = scena.add.text(0, -4, '🛟', { fontFamily: CARATTERE, fontSize: '30px', resolution: 2 }).setOrigin(0.5, 0.5).setVisible(false);
        g = genti[p.id] = { box: scena.add.container(0, 0, [corpo, salva, nome, nuvola]).setDepth(5000 + i), nuvola, salva, corpo, idea: '' };
      }
      const q = dove(p);
      let y = q.y;
      if (p.soccorso) { y = Math.min(y, base(...p.cella).y - alza(livello(stato))) + (fermo ? 0 : Math.sin(stato.t / 5 + i) * 2); }
      g.box.setPosition(q.x, y); g.box.setAlpha(q.giu && !p.idea ? 0.55 : 1); g.box.setDepth(p.idea ? 6000 + i : 5000 + i);
      g.salva.setVisible(p.soccorso);
      const testo = p.idea ? p.idea.scritta : '';
      if (testo !== g.idea) { g.idea = testo; g.nuvola.setText(testo); g.nuvola.setVisible(!!testo); if (testo && !fermo) { g.nuvola.setScale(0.4); scena.tweens.add({ targets: g.nuvola, scale: 1, duration: 180, ease: 'Back.out' }); } }
      if (testo) { const l = g.nuvola.width / 2; g.nuvola.x = Math.max(l + 4 - q.x, Math.min(LARGO - l - 4 - q.x, 0)); }
    });
  }

  function preparativi() {
    for (const x of PREPARATIVI) {
      const vista = stato.fase === 'pace';
      if (!segni[x.id]) { const b = base(...x.in); segni[x.id] = scena.add.text(b.x, b.y - alza(+QUOTE[x.in[1]][x.in[0]]) - 26, x.icona, { fontFamily: CARATTERE, fontSize: stretto ? '30px' : '22px', backgroundColor: '#f0c252', padding: { x: 6, y: 4 }, resolution: 2 }).setOrigin(0.5, 1).setDepth(7000); }
      segni[x.id].setVisible(vista && !stato.prep[x.id]).setAlpha(stato.lavoro && stato.lavoro.id !== x.id ? 0.4 : 1);
    }
  }

  function disegna() {
    if (!scena || !stato) return;
    acqua(); preparativi(); gente();
    for (const a of auto) { const su = livello(stato) >= quotaDi(stato, a.c, a.r, 0); a.o.y = a.y - (su ? Math.max(0, alza(livello(stato)) - alza(+QUOTE[a.r][a.c])) : 0) + (su && !fermo ? Math.sin(stato.t / 6 + a.c) * 1.5 : 0); a.o.angle = su ? (fermo ? 8 : Math.sin(stato.t / 9 + a.c) * 9) : 0; }
    const piove = stato.fase === 'piena';
    buio.setAlpha(piove ? 0.16 : 0);
    if (pioggia && pioggia.emitting !== piove) { if (piove) pioggia.start(); else pioggia.stop(); }
  }

  const gioco = new Phaser.Game({
    type: Phaser.AUTO, parent: el, width: LARGO, height: ALTO, transparent: true, banner: false, audio: { noAudio: true }, disableContextMenu: false,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
    input: { touch: { capture: false }, mouse: { preventDefaultWheel: false, preventDefaultDown: false } }, render: { antialias: true },
    scene: {
      create() {
        scena = this;
        terreno(this);
        buio = this.add.rectangle(LARGO / 2, ALTO / 2, LARGO, ALTO, 0x050a14, 1).setAlpha(0).setDepth(4000);
        if (!fermo) {
          const g = this.add.graphics(); g.lineStyle(1.5, C.schiuma, 0.8); g.lineBetween(3, 0, 0, 12); g.generateTexture('goccia', 4, 13); g.destroy();
          pioggia = this.add.particles(0, 0, 'goccia', { x: { min: 0, max: LARGO + 60 }, y: -12, speedY: { min: 480, max: 620 }, speedX: -90, lifespan: 900, quantity: 2, frequency: 26, alpha: 0.35, emitting: false }).setDepth(4500);
        }
        this.input.on('pointerup', (ptr) => {
          if (!stato || Math.abs(ptr.upX - ptr.downX) + Math.abs(ptr.upY - ptr.downY) > 16) return;
          const vicino = (lista, raggio) => lista.map(([x, y, id]) => [Math.hypot(x - ptr.worldX, y - ptr.worldY), id]).sort((a, b) => a[0] - b[0]).find(([d]) => d < raggio)?.[1];
          if (stato.fase === 'pace') { const id = vicino(PREPARATIVI.filter((x) => !stato.prep[x.id]).map((x) => [segni[x.id].x, segni[x.id].y - 16, x.id]), 44); if (id) suPreparativo(id); return; }
          // prima i fumetti (tutto il riquadro), poi le persone
          for (const p of stato.persone) { if (p.idea && genti[p.id].nuvola.getBounds().contains(ptr.worldX, ptr.worldY)) { suPersona(p.id); return; } }
          const id = vicino(stato.persone.filter((p) => !p.soccorso).map((p) => [genti[p.id].box.x, genti[p.id].box.y - 12, p.id]), stretto ? 46 : 32);
          if (id) suPersona(id);
        });
        this.game.canvas.style.touchAction = 'pan-y'; this.game.canvas.setAttribute('aria-hidden', 'true');
        inCoda.splice(0).forEach((f) => f());
      },
    },
  });

  return {
    /** s: lo stato delle regole; ogni idea porta in più `scritta`, il testo del fumetto. */
    mostra(s) { stato = s; if (scena) disegna(); else inCoda.push(disegna); },
    /** Uno scossone quando qualcuno va ripescato. */
    scossa() { if (scena && !fermo) scena.cameras.main.shake(180, 0.006); },
    azzera() { livelloFatto = -1; },
    stretto, distruggi() { gioco.destroy(true); scena = null; },
  };
}
