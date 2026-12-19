import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  AGGIORNATO, TERMINI, PASSI, FILO, TIMBRO, VICINO, STORTO, MOLLETTE, ONDATE, MEDAGLIE, TITOLI, PUNTI_TIMBRO, ATTESA_MINIMA, SERIE_MOLLETTA, posto, giorniDa, leggiGiorni, vento,
  preparaPartita, nuovoStato, avanza, appendi, appendibile, salta, saltabile, giudica, termine, moltiplicatore, medaglieGuadagnate, testoCondivisione, punteggio,
} from '../src/regole.js';

/** Gioca una partita: mira(termine, n) dà il punto del filo, o null per lasciar cadere; dopo `ritardo` passi dall'arrivo. */
function gioca(seme, mira = (t) => Math.round(posto(t.g)), { ritardo = 60, calma = false, salti = false } = {}) {
  const ondate = preparaPartita(seme), mosse = [];
  let s = nuovoStato({ calma }), n = 0;
  const saltate = new Set();
  while (!s.finita) {
    s = avanza(s, ondate);
    for (const lato of [0, 1]) {
      const b = s.buste[lato];
      if (!b || s.finita || saltate.has(b) || s.passo - b.nata < ritardo * (1 + lato) || !appendibile(s, lato)) continue;
      const u = mira(termine(b.id), n++);
      if (u === null) { saltate.add(b); continue; }
      mosse.push([s.passo, lato, u]);
      s = appendi(s, lato, u);
    }
    if (salti && s.gruppo >= 0 && saltabile(s)) { mosse.push([s.passo, 2]); s = salta(s); }
  }
  return { s, partita: { calma: calma ? 1 : 0, mosse } };
}
const SEMI = ['2026-12-19', 'abc', 'x1', 'prova-7'];

test('il mazzo: almeno 60 termini, ognuno con norma, link ufficiale e spiegazione', () => {
  const base = TERMINI.filter((t) => t.tipo === 'base');
  assert.ok(base.length >= 60, `solo ${base.length}`);
  assert.equal(new Set(TERMINI.map((t) => t.id)).size, TERMINI.length);
  for (const t of TERMINI) {
    assert.ok(t.busta && t.da && t.quanto && t.perche && t.norma && t.e, `${t.id}: campi mancanti`);
    assert.match(t.url, /^https:\/\/(www\.normattiva\.it|publications\.europa\.eu|www\.inps\.it)\//, t.id);
    assert.ok(t.g >= 1 && t.g <= 3653, `${t.id}: ${t.g} giorni fuori dal filo`);
    assert.ok(t.busta.length <= 66 && t.da.length <= 48, `${t.id}: testo troppo lungo per la busta`);
    if (t.strumento) assert.ok(existsSync(new URL(`../../../${t.strumento}/index.html`, import.meta.url)), `${t.id}: manca ${t.strumento}`);
  }
  assert.match(AGGIORNATO, /^2026-\d\d-\d\d$/);
});

test('quello che c\'è scritto e il posto sul filo dicono la stessa cosa', () => {
  const per = { giorno: 1, giorni: 1, mese: 30.4375, mesi: 30.4375, anno: 365.25, anni: 365.25 };
  for (const t of TERMINI) {
    const m = t.quanto.match(/^(\d+) (giorno|giorni|mese|mesi|anno|anni)$/);
    if (m) assert.ok(Math.abs(m[1] * per[m[2]] - t.g) <= 1, `${t.id}: ${t.quanto} e ${t.g}`);
    else assert.ok(['ripensamento_muto', 'carta_rimborso', 'cyberbullismo'].includes(t.id), `${t.id}: ${t.quanto}`);
  }
});

test('le varianti fanno i conti giusti: agosto e giorni già passati', () => {
  const giorno = 864e5;
  for (const t of TERMINI.filter((x) => x.tipo !== 'base')) {
    const b = termine(t.base);
    assert.equal(b?.tipo, 'base', t.id);
    if (t.tipo === 'conto') { assert.ok(Math.abs(b.g - t.passati - t.g) <= 2, t.id); continue; }
    if (t.g === b.g) { assert.match(t.perche, /agosto si conta/i, t.id); continue; }
    // la sospensione rifatta giorno per giorno
    const dal = t.da.includes('10 agosto') ? Date.UTC(2026, 7, 10) : Date.UTC(2026, 6, 20);
    let d = dal, n = b.g;
    while (n > 0) { d += giorno; if (new Date(d).getUTCMonth() !== 7) n -= 1; }
    assert.equal(Math.round((d - dal) / giorno), t.g, t.id);
  }
});

test('niente nomi di assistenti, partiti o marchi nei testi del gioco', () => {
  const tutto = ['../src/regole.js', '../src/termini.js', '../web/gioco.js', '../index.html'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/claude|anthropic|movimento 5|alberiperilfuturo|piovra/i.test(tutto));
  assert.ok(!/border-left/i.test(readFileSync(new URL('../index.html', import.meta.url), 'utf8').split('<section class="gioco"')[0].split('</head>')[1] || ''));
});

test('il filo: da 1 giorno a 10 anni, sempre crescente, e si torna indietro', () => {
  assert.equal(posto(1), 0); assert.equal(posto(3652), FILO); assert.equal(posto(99999), FILO);
  for (let g = 2; g < 3600; g += 7) assert.ok(posto(g) >= posto(g - 1) && posto(g * 1.1) > posto(g));
  for (const g of [1, 2, 5, 14, 30, 60, 90, 180, 365, 1826]) assert.ok(Math.abs(giorniDa(posto(g)) - g) <= Math.max(1, g * 0.01));
  assert.equal(leggiGiorni(1), '1 giorno'); assert.equal(leggiGiorni(60), '60 giorni'); assert.equal(leggiGiorni(365), '1 anno'); assert.equal(leggiGiorni(1826), '5 anni'); assert.equal(leggiGiorni(913), '2 anni e mezzo');
});

test('il giudizio: 30 invece di 60 è un errore, 14 e 15 no', () => {
  assert.equal(giudica(posto(60), 60).esito, 'timbro');
  assert.equal(giudica(posto(15), 14).esito, 'timbro');
  assert.equal(giudica(posto(30), 60).esito, 'errore');
  assert.equal(giudica(posto(10), 5).esito, 'errore');
  assert.equal(giudica(posto(90), 60).esito, 'storta');
  assert.equal(giudica(posto(20), 15).esito, 'buona');
  assert.ok(TIMBRO < VICINO && VICINO < STORTO);
  let prima = 99;
  for (let d = 0; d <= 90; d += 5) { const { base } = giudica(posto(60) + d, 60); assert.ok(base <= prima); prima = base; }
});

test('ogni coppia di gemelli si distingue sul filo', () => {
  const g = TERMINI.filter((t) => t.gemello);
  assert.ok(g.length / 2 >= ONDATE[2].gruppi * 2, 'troppo poche coppie');
  for (const t of g) { assert.equal(termine(t.gemello).gemello, t.id); assert.equal(giudica(posto(t.g), termine(t.gemello).g).esito, 'errore', `${t.id}: troppo vicino al gemello`); }
});

test('la partita dipende solo dal seme', () => {
  assert.deepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-19'));
  assert.notDeepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-20'));
});

test('le ondate: numero di buste, niente doppioni, oro, gemelli insieme, coppie distinguibili', () => {
  for (let k = 0; k < 200; k++) {
    const p = preparaPartita(`s${k}`);
    assert.equal(p.length, ONDATE.length);
    p.forEach((o, i) => {
      assert.equal(o.length, ONDATE[i].gruppi);
      for (const g of o) assert.equal(g.length, ONDATE[i].coppie ? 2 : 1);
      assert.equal(o.flat().filter((b) => b.oro).length, 1);
      assert.ok(!o[0].some((b) => b.oro), 'oro alla prima busta');
    });
    const base = p.flat(2).filter((b) => termine(b.id).tipo === 'base').map((b) => b.id);
    assert.equal(new Set(base).size, base.length, `seme s${k}: busta ripetuta`);
    for (const [a, b] of p[2]) assert.equal(termine(a.id).gemello, b.id);
    for (const [a, b] of [...p[1], ...p[4]]) assert.notEqual(termine(a.id).quanto, termine(b.id).quanto);
    assert.ok(p[0].flat().every((b) => termine(b.id).livello === 1));
    assert.ok(p[3].flat().every((b) => termine(b.id).tipo !== 'base'));
  }
});

test('la partita perfetta: tutti timbri, cinque bucati, tutte le medaglie di bravura', () => {
  for (const seme of SEMI) {
    const { s } = gioca(seme);
    assert.equal(s.timbri, s.viste); assert.equal(s.viste, 38); assert.equal(s.bucati, 5); assert.equal(s.mollette, MOLLETTE);
    assert.ok(s.punti >= TITOLI.at(-1)[0], `${s.punti} punti`);
    const m = medaglieGuadagnate(s);
    for (const id of Object.keys(MEDAGLIE).filter((x) => x !== 'rimedio')) assert.ok(m.includes(id), id);
  }
});

test('la partita pessima: senza toccare niente cadono cinque buste e finisce', () => {
  const { s } = gioca('abc', () => null);
  assert.equal(s.cadute, MOLLETTE); assert.equal(s.mollette, 0); assert.equal(s.punti, 0); assert.ok(s.finita);
  assert.deepEqual(medaglieGuadagnate(s), ['prima']);
});

test('una busta sbagliata torna nell\'ondata dopo, vale doppio, e può ridare fiducia', () => {
  let n = 0;
  const sbaglia = (t) => (n++ === 1 ? (posto(t.g) > 500 ? 0 : 1000) : Math.round(posto(t.g)));
  const { s } = gioca('abc', sbaglia);
  assert.equal(s.errori, 1); assert.equal(s.rimediate, 1); assert.equal(s.viste, 39); assert.equal(s.bucati, 4);
});

test('mollette: la serie ne restituisce una, mai più di cinque', () => {
  let n = 0;
  const { s } = gioca('x1', (t) => (n++ === 0 ? (posto(t.g) > 500 ? 0 : 1000) : Math.round(posto(t.g))));
  assert.equal(s.mollette, MOLLETTE);
  assert.equal(moltiplicatore(4), 1); assert.equal(moltiplicatore(5), 2); assert.equal(moltiplicatore(10), 3);
  assert.ok(SERIE_MOLLETTA > 1 && PUNTI_TIMBRO > 0);
});

test('punteggio rifà gli stessi punti, anche con i salti e con la partita calma', () => {
  for (const seme of SEMI) {
    const giri = [gioca(seme), gioca(seme, undefined, { salti: true }), gioca(seme, undefined, { calma: true }),
      gioca(seme, (t, n) => (n % 4 === 3 ? Math.min(1000, Math.round(posto(t.g)) + 40 + (n % 3) * 30) : Math.round(posto(t.g)) + (n % 2 ? 12 : 0) > 1000 ? 1000 : Math.round(posto(t.g))), { ritardo: 33, salti: true }),
      gioca(seme, (t, n) => (n % 5 === 0 ? null : Math.round(posto(t.g))))];
    for (const { s, partita } of giri) {
      assert.equal(punteggio(partita, seme), s.punti);
      assert.ok(JSON.stringify(partita).length < 10_000);
    }
  }
});

test('punteggio rifiuta le mosse impossibili', () => {
  const { partita } = gioca('abc'), m = partita.mosse, no = (mosse, re) => assert.throws(() => punteggio({ calma: 0, mosse }, 'abc'), re);
  no([[1, 0, 500]], /nessuna busta/);                                             // prima che arrivi
  no([m[0], m[0]], /nessuna busta/);                                              // due volte la stessa
  no([[m[0][0], m[0][1], 1200]], /punto del filo/);
  no([[m[0][0], m[0][1], 500.5]], /punto del filo/);
  no([[m[0][0], 3, 500]], /busta non valida/);
  no([m[1], m[0]], /tempo/);
  no([[m[0][0], 2]], /niente da saltare/);
  no([[10 ** 9, 0, 1]], /tempo/);
  no([...m, [m.at(-1)[0] + 5000, 0, 1]], /finita/);
  no(Array(200).fill([1, 0, 1]), /troppe/);
  no([null], /mossa/);
  assert.throws(() => punteggio(null, 'abc')); assert.throws(() => punteggio({ mosse: [] }, '')); assert.throws(() => punteggio({}, 'abc'));
  let altro; try { altro = punteggio(partita, 'un-altro-seme'); } catch { altro = -1; }
  assert.notEqual(altro, punteggio(partita, 'abc'));
});

test('non si può appendere nell\'istante in cui la busta arriva', () => {
  const ondate = preparaPartita('abc');
  let s = nuovoStato();
  while (!s.buste[0]) s = avanza(s, ondate);
  assert.equal(appendibile(s, 0), false); assert.throws(() => appendi(s, 0, 500));
  for (let i = 0; i < ATTESA_MINIMA; i++) s = avanza(s, ondate);
  assert.equal(appendibile(s, 0), true);
});

test('una partita dura fra due minuti e quattro e mezzo, e il vento non c\'è nella partita calma', () => {
  const { s } = gioca('abc', undefined, { ritardo: 130 });
  const sec = s.passo / PASSI;
  assert.ok(sec > 120 && sec < 270, `${Math.round(sec)} secondi`);
  assert.equal(vento(4, 100, true), 0); assert.notEqual(vento(4, 100), 0); assert.equal(vento(0, 100), 0);
});

test('il testo da condividere dice i punti', () => {
  const { s } = gioca('abc');
  assert.match(testoCondivisione(s), new RegExp(`${s.punti} punti`));
});
