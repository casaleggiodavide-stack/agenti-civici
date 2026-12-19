import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRATTI, LUNGHEZZA, RIFIUTI, BRACCIA, VITE, PASSI_MAX, ATTESA, PIENO, A_TEMPO, MEDAGLIE, TITOLI, LIVELLI, PUNTI, preparaPartita, nuovoStato, avanza, simula, punteggio,
  forza, puntiConsegna, moltiplicatore, medaglieGuadagnate, testoCondivisione, direzione } from '../src/regole.js';
import { seno, VERSI, SCALA, centro, meta, acqua, sporca, sezioneMacchia } from '../src/fiume.js';
import { caso } from '../../comune/premi.js';
import { FATTI, FONTI, RITORNI } from '../src/fatti.js';

const hypot = Math.hypot;

/** Un nuotatore prudente: guarda mezzo secondo avanti, evita quello che fa male, raccoglie e porta a riva. */
function nuota(seme, { prudente = true } = {}) {
  const m = preparaPartita(seme), S = nuovoStato(m), b = [], rnd = caso(`${seme}-mano`); let ultima = 0, alto = 0, fermo = 0;
  const f = [0, 0];
  while (!S.fine) {
    let dir = -1;
    if (S.s > alto + 5) { alto = S.s; fermo = 0; } else fermo += 1;
    if (S.attesa + 1 >= PIENO) {
      const cose = new Set(); for (let k = -1; k < 4; k++) for (const o of m.blocchi[Math.floor(S.s / 100) + k] || []) cose.add(o);
      const br = m.briglie.find((q) => q.tratto === S.tratto && S.s < q.s + SCALA.lungo && S.s > q.s - 170);
      let mx = centro(m, S.s + 130), ms = S.s + 140, val = 0;
      for (const o of cose) {
        if (o.t === 'rifiuto' && !S.tolti[o.i] && S.braccia + RIFIUTI[o.k].braccia <= BRACCIA && o.s > S.s) { const v = 260 - hypot(o.x - S.x, o.s - S.s); if (v > val) { val = v; mx = o.x; ms = o.s; } }
        if (o.t === 'punto' && S.braccia && o.s > S.s - 20) { const v = 130 + 20 * S.braccia - hypot(o.x - S.x, o.s - S.s); if (v > val) { val = v; mx = o.x; ms = o.s; } }
      }
      if (br) {
        const asse = br.muro + br.lato * SCALA.largo / 2;
        if (S.s < br.s - 30 && Math.abs(S.x - asse) > 22) { mx = asse; ms = br.s - 52; } else if (S.s < br.s + 46) { mx = br.muro + br.lato * 22; ms = br.s + 72; } else { mx = br.muro + br.lato * 52; ms = br.s + 160; }
      }
      let voto = -1e9;
      for (let d = 0; d < 64; d += 2) {
        const [cx, cs] = VERSI[d]; let x = S.x, s = S.s, vx = S.vx + cx * 240, vs = S.vs + cs * 240, pena = 0, vicino = 1e9;
        for (let t = 2; t <= 30; t += 2) {
          acqua(m, x, s, f); vx += (f[0] - vx) * 1.9 / 30; vs += (f[1] - vs) * 1.9 / 30; x += vx / 30; s += vs / 30; vicino = Math.min(vicino, hypot(x - mx, s - ms));
          if (Math.abs(x - centro(m, s)) > meta(m, s) - 12) pena += 12;
          if (prudente) for (const o of cose) {
            if (o.t === 'scoglio' && hypot(x - o.x, s - o.s) < o.r + 15) pena += 25;
            if (o.t === 'muro' && x > o.x0 - 14 && x < o.x1 + 14 && s > o.sa - 14 && s < o.sb + 14) pena += 25;
            if (o.t === 'rete' && !S.tolti[o.i] && Math.abs(s - o.s) < 22 && x > o.x0 - 14 && x < o.x1 + 14) pena += 70;
            if (o.t === 'scarico' && (sporca(m, o, x, s, S.t + t) || sporca(m, o, x, s, S.t + t + 18))) pena += 70;
          }
        }
        const v = -0.6 * hypot(x - mx, s - ms) - vicino - pena; if (v > voto) { voto = v; dir = d; }
      }
      if (fermo > 300 && rnd() < 0.35) dir = Math.floor(rnd() * 64); // incastrato: prova un'altra strada, come farebbe chiunque
    }
    avanza(m, S, dir);
    if (dir >= 0) { b.push(S.t - ultima, dir); ultima = S.t; }
  }
  return { S, b };
}

test('il seno ripetibile vale quanto quello vero', () => {
  for (let a = -30; a < 30; a += 0.01) assert.ok(Math.abs(seno(a) - Math.sin(a)) < 1e-5);
});

test('la simulazione non usa funzioni che cambiano da un browser all\'altro', () => {
  const pulito = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '').replace(/export function direzione[\s\S]*?\n}/, '');
  for (const f of ['fiume.js', 'regole.js']) assert.doesNotMatch(pulito(f), /Math\.(sin|cos|tan|atan|atan2|exp|pow|log|hypot|random)\b|Date|performance/);
});

test('stesso seme, stesso fiume; seme diverso, fiume diverso', () => {
  assert.deepEqual(preparaPartita('uno'), preparaPartita('uno'));
  assert.notDeepEqual(preparaPartita('uno').cose, preparaPartita('due').cose);
});

test('cinque tratti di fila dalla foce alla sorgente, sempre più stretti e veloci', () => {
  assert.equal(TRATTI.length, 5); assert.equal(TRATTI.at(-1).a, LUNGHEZZA);
  TRATTI.slice(1).forEach((t, i) => { assert.equal(t.da, TRATTI[i].a); assert.ok(t.meta < TRATTI[i].meta && t.corrente > TRATTI[i].corrente); });
  assert.equal(LIVELLI.length, 6);
});

test('ogni fiume ha rifiuti, ceste e pesci, e si può sempre passare', () => {
  for (let i = 0; i < 60; i++) {
    const m = preparaPartita(`giro${i}`);
    assert.equal(m.pesci.length, 12); assert.ok(m.braccia >= 80, `braccia ${m.braccia}`);
    for (const t of TRATTI) assert.ok(m.cose.filter((o) => o.t === 'punto' && o.s >= t.da && o.s < t.a).length >= 2);
    for (const o of m.cose) {
      if (o.t === 'rifiuto') assert.ok(Math.abs(o.x - centro(m, o.s)) < meta(m, o.s), 'rifiuto nel fiume');
      if (o.t === 'rete') { const c = centro(m, o.s), w = meta(m, o.s), varco = o.lato > 0 ? o.x0 - (c - w) : c + w - o.x1; assert.ok(varco >= 90, `varco ${varco}`); }
      if (o.t === 'scarico') for (let d = 0; d < o.lungo; d += 20) { const [x, l] = sezioneMacchia(m, o, d), s = o.s - d; const libero = o.lato > 0 ? x - l - (centro(m, s) - meta(m, s)) : centro(m, s) + meta(m, s) - x - l; assert.ok(libero > 40, `accanto alla macchia ${libero}`); }
    }
  }
});

test('nella foce niente reti né scarichi: si impara; le reti cominciano dal secondo tratto', () => {
  for (let i = 0; i < 60; i++) {
    const m = preparaPartita(`foce${i}`), nel = (t, n) => m.cose.filter((o) => o.t === t && o.s >= TRATTI[n].da && o.s < TRATTI[n].a).length;
    assert.equal(nel('rete', 0), 0); assert.equal(nel('scarico', 0), 0); assert.ok(nel('rete', 1) >= 1); assert.ok(nel('rifiuto', 0) >= 14, `rifiuti ${nel('rifiuto', 0)}`);
  }
});

test('la corrente è più forte al centro che lungo le rive e scende verso la foce', () => {
  const m = preparaPartita('riva'), s = 900, c = centro(m, s), w = meta(m, s);
  const al = acqua(m, c, s, [0, 0])[1], riva = acqua(m, c + w * 0.9, s, [0, 0])[1];
  assert.ok(al < riva && riva < 0);
});

test('senza bracciate il fiume ti riporta indietro e non si fanno punti', () => {
  const S = simula([], 'fermo');
  assert.equal(S.punti, 0); assert.equal(S.fine, 'buio'); assert.equal(S.t, PASSI_MAX); assert.ok(S.s < 60);
});

test('la bracciata: conta il fiato, il ritmo e il peso', () => {
  assert.ok(forza(ATTESA, 0, 0) < 0.5 * forza(PIENO, 0, 0));
  assert.ok(forza(A_TEMPO[0] + 2, 1, 0) > forza(A_TEMPO[1] + 5, 0, 0));
  assert.ok(forza(PIENO, 0, 8) < forza(PIENO, 0, 0));
  assert.equal(direzione(0, 1), 16); assert.equal(direzione(1, 0), 0); assert.equal(direzione(-1, 0), 32); assert.equal(direzione(0, -1), 48);
});

test('portarne di più insieme vale di più; la serie moltiplica', () => {
  assert.ok(puntiConsegna(8, 0) > 2 * puntiConsegna(4, 0)); assert.equal(puntiConsegna(8, 0), 80 + 56 + PUNTI.otto);
  assert.deepEqual([0, 12, 30].map(moltiplicatore), [1, 1.5, 2]); assert.ok(Number.isInteger(puntiConsegna(7, 12)));
});

test('punteggio rifà gli stessi punti della partita giocata, e la partita pesa poco', () => {
  for (const seme of ['2026-12-19', 'amico', 'x1']) {
    const { S, b } = nuota(seme);
    assert.equal(punteggio({ b }, seme), S.punti); assert.equal(punteggio({ b }, seme), S.punti);
    assert.ok(JSON.stringify({ b }).length < 10000);
  }
  const peggio = []; for (let i = 0; i < PASSI_MAX / ATTESA; i++) peggio.push(12, 63);
  assert.ok(JSON.stringify({ b: peggio }).length < 10000, 'anche toccando il più in fretta possibile');
});

test('punteggio rifiuta le mosse impossibili', () => {
  const no = (partita, seme = 'a') => assert.throws(() => punteggio(partita, seme));
  no(null); no({}); no({ b: [1] }); no({ b: [1, 64] }); no({ b: [1, -1] }); no({ b: [1, 2.5] }); no({ b: ['1', 3] }); no({ b: [0, 16] });
  no({ b: [30, 16, ATTESA - 1, 16] }); no({ b: [PASSI_MAX, 16, 30, 16] }); no({ b: new Array(6000).fill(16) }); no({ b: [1, 16] }, ''); no({ b: [1, 16] }, 5);
});

test('un nuotatore prudente arriva alla sorgente, uno alla cieca quasi mai: la difficoltà è raggiungibile', () => {
  let bene = 0, male = 0, pb = 0, pm = 0; const N = 24;
  for (let i = 0; i < N; i++) { const a = nuota(`d${i}`).S, z = nuota(`d${i}`, { prudente: false }).S; bene += a.fine === 'sorgente'; male += z.fine === 'sorgente'; pb += a.punti; pm += z.punti; }
  assert.ok(bene >= N * 0.5, `arrivati ${bene}`); assert.ok(male < bene); assert.ok(pb > 1.4 * pm, `${pb} ${pm}`);
});

test('chi comincia passa la foce: bracciate a caso verso l\'alto bastano, e lì non si perdono vite', () => {
  let passa = 0;
  for (let i = 0; i < 40; i++) {
    const m = preparaPartita(`primo${i}`), S = nuovoStato(m), rnd = caso(`primo${i}-mano`); let pronta = PIENO;
    while (!S.fine && !S.tratto) { const d = S.attesa + 1 >= pronta ? Math.floor(rnd() * 33) : -1; if (d >= 0) pronta = 14 + Math.floor(rnd() * 40); avanza(m, S, d); }
    assert.equal(S.vite, VITE); passa += S.tratto > 0;
  }
  assert.ok(passa >= 20, `passano ${passa} su 40`);
});

test('lo scarico toglie una vita e poi lascia il tempo di uscire; a zero vite finisce', () => {
  const m = preparaPartita('tubo'), o = m.cose.find((q) => q.t === 'scarico'), S = nuovoStato(m);
  S.tratto = TRATTI.findIndex((t) => o.s < t.a);
  const dentro = () => { S.x = sezioneMacchia(m, o, 60)[0]; S.s = o.s - 60; S.vx = S.vs = 0; };
  const colpisci = () => { for (let k = 0; k < 900; k++) { dentro(); avanza(m, S); if (S.eventi.some((e) => e.tipo === 'scarico')) return k; } return -1; };
  assert.ok(colpisci() >= 0); assert.equal(S.vite, VITE - 1); assert.ok(colpisci() >= 100, 'non si perdono due vite di seguito');
  colpisci(); assert.equal(S.vite, 0); assert.equal(S.fine, 'vite');
});

test('la rete blocca per tre bracciate e fa cadere metà del carico', () => {
  const m = preparaPartita('maglie'), o = m.cose.find((q) => q.t === 'rete'), S = nuovoStato(m);
  S.tratto = TRATTI.findIndex((t) => o.s < t.a); S.carico = [0, 1, 2, 3]; S.braccia = 4; S.x = (o.x0 + o.x1) / 2; S.s = o.s;
  avanza(m, S); assert.equal(S.impigliato, 3); assert.equal(S.braccia, 2); assert.equal(S.persi.length, 2);
  for (let k = 0; k < 3; k++) { for (let i = 0; i < 20; i++) avanza(m, S); assert.equal(S.impigliato, 3 - k); avanza(m, S, 16); }
  assert.equal(S.impigliato, 0); assert.equal(S.tolti[o.i], 1);
});

test('mai più di otto braccia', () => {
  for (let i = 0; i < 4; i++) { const { b } = nuota(`pieno${i}`), m = preparaPartita(`pieno${i}`), S = nuovoStato(m); let k = 0, quando = b[0]; while (!S.fine) { const d = S.t + 1 === quando ? b[k + 1] : -1; avanza(m, S, d); if (d >= 0) { k += 2; quando += b[k]; } assert.ok(S.braccia >= 0 && S.braccia <= BRACCIA); assert.equal(S.braccia, S.carico.reduce((a, q) => a + RIFIUTI[q].braccia, 0)); } }
});

test('medaglie e titoli', () => {
  const S = nuovoStato(preparaPartita('m')); assert.deepEqual(medaglieGuadagnate(S), ['prima']);
  Object.assign(S, { pieni: 1, ritmoMax: 12, pesciSalvi: 12, fine: 'sorgente', consegnati: 60 });
  assert.deepEqual(new Set(medaglieGuadagnate(S)), new Set(Object.keys(MEDAGLIE)));
  S.reti = 2; assert.ok(medaglieGuadagnate(S).includes('pulita'), 'una rete non sporca l\'acqua');
  S.scarichi = 1; assert.ok(!medaglieGuadagnate(S).includes('pulita')); S.scarichi = 0; S.fine = 'buio'; assert.ok(!medaglieGuadagnate(S).includes('pulita')); S.fine = 'sorgente';
  assert.ok(Object.keys(MEDAGLIE).length >= 6 && Object.keys(MEDAGLIE).length <= 8);
  TITOLI.slice(1).forEach(([p], i) => assert.ok(p > TITOLI[i][0]));
  assert.match(testoCondivisione(S), /sorgente/);
});

test('ogni curiosità ha una fonte ufficiale o scientifica, e i conti dei fiumi tornano', () => {
  assert.equal(FATTI.length, TRATTI.length);
  for (const f of FATTI) { assert.ok(f.fonti.length && f.fonti.every((k) => /^https:\/\//.test(FONTI[k].url))); assert.ok(f.testo.length < 280, f.id); }
  for (const r of Object.values(RITORNI)) if (r.fonte) assert.ok(FONTI[r.fonte]);
  assert.equal(304 + 2669, 2973); assert.equal(Math.round(100 * 2973 / 6876), 43);
  const pagina = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const f of FATTI) assert.ok(pagina.includes(f.titolo));
  assert.match(pagina, /\.\.\/\.\.\/segnalazioni\//); assert.match(pagina, /https:\/\/www\.fiumipuliti\.it\//);
});
