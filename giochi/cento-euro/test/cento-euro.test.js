import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/regole.js';
import { caso } from '../../comune/premi.js';

const somma = (a) => a.reduce((x, y) => x + y, 0);
const tutte = () => [...[1, 2, 6, 7].map(R.manoOggi), ...R.ANNI.map(R.manoAnno), ...R.PAESI.map((p) => R.manoPaese(p.id)), ...R.DETTAGLI.map((d) => R.manoDettaglio(d.id))];

/** Gioca una partita: versa(mano, rnd) dà le monete per vaso (senza toccare quello del Polpo), sigilla sceglie il vaso. */
function gioca(seme, versa, sigilla = () => -1) {
  const p = R.preparaPartita(seme);
  let s = R.nuovoStato();
  const mani = p.mani.map((m) => { const v = versa(m); const mossa = { v, s: sigilla(m, v) }; s = R.chiudiMano(s, m, mossa); return mossa; });
  return { p, s, mani };
}
const perfetta = (m) => [...m.vere];
const vuota = (m) => R.vasiIniziali(m);
const piuGrande = (m) => m.vere.reduce((b, v, i) => (i !== m.regalo && (b < 0 || v > m.vere[b]) ? i : b), -1);

test('i dati: fonte, licenza, date, anni, 26 Paesi e 8 voci', () => {
  assert.match(R.META.fonte.url, /^https:\/\/ec\.europa\.eu\/eurostat\//);
  assert.match(R.META.licenza.titolo, /CC BY 4\.0/);
  assert.match(R.META.letto, /^20\d\d-\d\d-\d\d$/);
  assert.match(R.META.aggiornato_eurostat, /^20\d\d-\d\d-\d\d$/);
  assert.equal(R.VOCI.length, 8);
  assert.equal(R.PAESI.length, 26);
  assert.ok(R.ANNI.length >= 20 && !R.ANNI.includes(R.META.anno));
  assert.equal(R.DETTAGLI.length, 5);
});

test('le voci sommano al totale: per l\'Italia esatte, per gli altri entro lo 0,5%', () => {
  for (const [a, r] of Object.entries(R.ITALIA)) assert.ok(Math.abs(somma(r.mln) - r.totale) < 1, `Italia ${a}`);
  for (const p of [...R.PAESI, R.UE]) assert.ok(Math.abs(somma(p.mln) - p.totale) / p.totale < 0.005, p.nome || 'UE');
  for (const d of R.DETTAGLI) {
    const madre = R.ITALIA[R.META.anno].mln[R.VOCI.findIndex((v) => v.id === d.id)];
    assert.ok(Math.abs(somma(d.mln) - madre) < 1, `dentro ${d.id}`);
  }
});

test('coerenza con lo strumento tasse/: stessi numeri per l\'Italia', () => {
  const c = JSON.parse(readFileSync(new URL('../../../tasse/dati/stato.json', import.meta.url), 'utf8')).cofog;
  const m = c.paesi.italia.milioni, r = R.ITALIA[c.anno];
  assert.ok(r, 'anno di tasse/ assente dal gioco');
  const attese = [m.protezione, m.sanita, m.istruzione, m.interessi, m.difesa, m.ordine, m.trasporti + m.economia, m.servizi + m.ambiente + m.casa + m.cultura];
  attese.forEach((x, i) => assert.ok(Math.abs(x - r.mln[i]) < 1, `${R.VOCI[i].nome}: tasse ${x}, gioco ${r.mln[i]}`));
});

test('le monete sono intere, sommano a cento e nessuna voce resta a zero', () => {
  for (const m of tutte()) {
    assert.equal(somma(m.vere), 100, m.titolo);
    assert.ok(m.vere.every((v) => Number.isInteger(v) && v >= 1), m.titolo);
    const tot = somma(m.mln);
    m.vere.forEach((v, i) => assert.ok(Math.abs(v - (100 * m.mln[i]) / tot) < 1, `${m.titolo}, ${m.voci[i].nome}`));
  }
  assert.deepEqual(R.inMonete([1, 1, 1]), [34, 33, 33]);
});

test('il vaso a sorpresa segue la regola scritta e non è mai quello del Polpo', () => {
  for (const m of tutte()) {
    const a = m.mln.map((x) => (100 * x) / somma(m.mln)), b = m.confronto.mln.map((x) => (100 * x) / somma(m.confronto.mln));
    assert.notEqual(m.sorpresa, m.regalo);
    const d = a.map((x, i) => (i === m.regalo ? -1 : Math.abs(x - b[i])));
    assert.ok(d[m.sorpresa] >= Math.max(...d) - 1e-6, m.titolo);
    assert.match(R.fraseSorpresa(m), /€ su 100/);
  }
});

test('la partita dipende solo dal seme, e i semi danno partite diverse', () => {
  assert.deepEqual(R.preparaPartita('2026-12-19'), R.preparaPartita('2026-12-19'));
  const viste = new Set(), terze = new Set();
  for (let k = 0; k < 400; k++) {
    const { mani } = R.preparaPartita(`seme-${k}`);
    assert.deepEqual(mani.map((m) => m.tipo).slice(0, 2), ['oggi', 'anno']);
    assert.ok(['paese', 'dettaglio'].includes(mani[2].tipo));
    terze.add(mani[2].titolo); viste.add(mani.map((m) => `${m.titolo}${m.regalo}`).join());
  }
  assert.ok(viste.size > 300, `solo ${viste.size} partite diverse su 400`);
  assert.equal(terze.size, 31, 'qualche terza mano non esce mai');
});

test('versare e togliere: mai oltre cento, mai sotto zero, il vaso del Polpo non si tocca', () => {
  const m = R.manoOggi(1);
  let v = R.vasiIniziali(m);
  assert.equal(R.restanti(v), 100 - m.vere[1]);
  assert.equal(R.muovi(m, v, 1, 1), v);
  assert.equal(R.muovi(m, v, 1, -1), v);
  assert.equal(R.muovi(m, v, 0, -1), v);
  for (let k = 0; k < 200; k++) v = R.muovi(m, v, 0, 1);
  assert.equal(R.restanti(v), 0);
  assert.equal(v[0], 100 - m.vere[1]);
  assert.equal(R.muovi(m, v, 0, -1)[0], v[0] - 1);
});

test('i viaggi: il prefisso del seme decide la partita, la sfida del giorno li fa girare', () => {
  assert.equal(R.viaggioDi('x7k2p'), 'classica');
  assert.equal(R.viaggioDi('seme-3'), 'classica', 'un prefisso lungo non è un viaggio');
  for (const [k, v] of Object.entries(R.VIAGGI)) assert.equal(R.viaggioDi(R.semeViaggio(k, 'x7k2p')), k, v.nome);
  const tipi = { europa: 'paese', tempo: 'anno', voci: 'dettaglio' };
  for (const [k, tipo] of Object.entries(tipi)) {
    const titoli = new Set();
    for (let i = 0; i < 60; i++) {
      const p = R.preparaPartita(R.semeViaggio(k, `s${i}`));
      assert.equal(p.viaggio, k);
      assert.deepEqual(p.mani.map((m) => m.tipo), [tipo, tipo, tipo]);
      assert.equal(new Set(p.mani.map((m) => m.titolo)).size, 3, 'tre mani diverse');
      assert.ok(p.mani.every((m) => m.regalo === -1), 'il vaso regalato è solo nella classica');
      if (k === 'tempo') assert.ok(p.mani[0].anno < p.mani[1].anno && p.mani[1].anno < p.mani[2].anno, 'dal più lontano al più vicino');
      p.mani.forEach((m) => titoli.add(m.titolo));
    }
    assert.ok(titoli.size >= (k === 'voci' ? 5 : 20), `${k}: solo ${titoli.size} mani diverse`);
  }
  // quattro giorni di fila, quattro viaggi diversi
  const giorni = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29'].map(R.viaggioDi);
  assert.equal(new Set(giorni).size, 4);
  assert.equal(R.preparaPartita('2026-12-26').viaggio, giorni[0]);
  // la tolleranza larga è solo dell'Italia oggi; la raccolta ha un id per ogni bilancio
  assert.equal(R.tolleranzaDi(R.manoOggi(1), 0), 0);
  assert.equal(R.tolleranzaDi(R.manoPaese('FR'), 0), 1);
  assert.equal(R.BILANCI.length, 1 + R.ANNI.length + R.PAESI.length + R.DETTAGLI.length);
  assert.equal(new Set(R.BILANCI).size, R.BILANCI.length);
  for (const k of Object.keys(R.VIAGGI)) for (const m of R.preparaPartita(R.semeViaggio(k, 'q')).mani) assert.ok(R.BILANCI.includes(R.idMano(m)), R.idMano(m));
  assert.match(R.nomeMano(R.manoPaese('FR'), 1), /^Mano 2: Francia$/);
  // i punti si rifanno dalle mosse anche nei viaggi
  for (const k of Object.keys(R.VIAGGI)) {
    const seme = R.semeViaggio(k, 'verifica'), p = R.preparaPartita(seme);
    const mani = p.mani.map((m) => ({ v: [...m.vere], s: -1 }));
    assert.ok(R.punteggio({ mani }, seme) > 0);
  }
});

test('le strategie pigre non pagano: né dividere in parti uguali né copiare le righe di aiuto arriva al terzo titolo', () => {
  const liberi = (m) => m.vere.map((_, i) => i).filter((i) => i !== m.regalo);
  const uguale = (m) => { const l = liberi(m), resto = 100 - (m.regalo >= 0 ? m.vere[m.regalo] : 0), v = m.vere.map((x, i) => (i === m.regalo ? x : Math.floor(resto / l.length))); let r = resto - l.reduce((t, i) => t + v[i], 0); for (const i of l) if (r-- > 0) v[i] += 1; return { v, s: -1 }; };
  const copia = (m) => (m.tacche ? { v: [...m.tacche], s: -1 } : uguale(m));
  const perfetto = (m) => ({ v: [...m.vere], s: -1 });
  const mediana = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  for (const k of Object.keys(R.VIAGGI)) {
    const punti = (robot) => mediana(Array.from({ length: 80 }, (_, i) => { const seme = R.semeViaggio(k, `p${i}`); return R.punteggio({ mani: R.preparaPartita(seme).mani.map(robot) }, seme); }));
    assert.ok(punti(uguale) < R.TITOLI[2][0], `${k}: parti uguali ${punti(uguale)}`);
    assert.ok(punti(copia) < R.TITOLI[2][0], `${k}: copiare le righe ${punti(copia)}`);
    assert.ok(punti(perfetto) > R.TITOLI[R.TITOLI.length - 1][0], `${k}: il massimo ${punti(perfetto)}`);
  }
});

test('gli esiti: preciso, centrato, vicino, lontano; le tolleranze si stringono', () => {
  assert.equal(R.esitoVaso(42, 42, 0), 'spaccato');
  assert.equal(R.esitoVaso(42, 38, 0), 'centrato');
  assert.equal(R.esitoVaso(42, 38, 1), 'vicino');
  assert.equal(R.esitoVaso(42, 20, 0), 'lontano');
  assert.equal(R.esitoVaso(3, 4, 2), 'centrato');
  assert.equal(R.esitoVaso(3, 0, 0), 'lontano', 'un vaso vuoto non prende punti');
  assert.ok(R.puntiVaso('spaccato', 5) > R.puntiVaso('spaccato', 8));
  assert.ok(R.puntiVaso('spaccato', 8) > R.puntiVaso('centrato', 8) && R.puntiVaso('centrato', 8) > R.puntiVaso('vicino', 8));
});

test('il sigillo vale le monete vere se il vaso è centrato, altrimenti toglie dieci punti', () => {
  const m = R.manoOggi(1), v = [...m.vere];
  const punti = (mossa) => R.chiudiMano({ ...R.nuovoStato(), punti: 500 }, m, mossa).punti;
  assert.equal(punti({ v, s: 0 }) - punti({ v, s: -1 }), m.vere[0]);
  const storto = [...v]; storto[0] -= 30; storto[7] += 30;
  assert.equal(punti({ v: storto, s: 0 }) - punti({ v: storto, s: -1 }), -R.SIGILLO_PERSO);
});

test('svelamento: dal più piccolo al più grande, la sorpresa per ultima, senza il vaso del Polpo', () => {
  for (const m of tutte()) {
    const o = R.ordineSvelamento(m);
    assert.equal(o.length, m.vere.length - (m.regalo >= 0 ? 1 : 0));
    assert.equal(o.at(-1), m.sorpresa);
    const resto = o.slice(0, -1).map((i) => m.vere[i]);
    assert.deepEqual(resto, [...resto].sort((a, b) => a - b));
  }
});

test('partita perfetta: tutte le medaglie e il titolo più alto; partita vuota: zero', () => {
  const { s, mani } = gioca('perfetta', perfetta, piuGrande);
  assert.equal(s.giuste, 300);
  assert.equal(s.centrati, s.vasi);
  assert.equal(R.punteggio({ mani }, 'perfetta'), s.punti);
  assert.deepEqual(new Set(R.medaglieGuadagnate(s)), new Set(Object.keys(R.MEDAGLIE)));
  assert.ok(s.punti >= R.TITOLI.at(-1)[0]);
  const z = gioca('perfetta', vuota);
  assert.equal(z.s.punti, 0);
  assert.equal(R.punteggio({ mani: z.mani }, 'perfetta'), 0);
  assert.deepEqual(R.medaglieGuadagnate(z.s), ['prima']);
});

test('punteggio rifà gli stessi punti su duecento partite a caso', () => {
  for (let k = 0; k < 200; k++) {
    const rnd = caso(`mosse-${k}`), seme = `p-${k}`;
    const g = gioca(seme, (m) => { let v = R.vasiIniziali(m); for (let n = 0; n < 130; n++) v = R.muovi(m, v, Math.floor(rnd() * v.length), rnd() < 0.9 ? 1 : -1); return v; },
      (m) => { const i = Math.floor(rnd() * m.vere.length); return i === m.regalo ? -1 : i; });
    assert.equal(R.punteggio({ mani: g.mani }, seme), g.s.punti);
    assert.ok(JSON.stringify({ mani: g.mani }).length < 400);
  }
});

test('punteggio rifiuta le mosse impossibili', () => {
  const { mani } = gioca('no', perfetta), p = R.preparaPartita('no');
  const con = (f) => { const x = structuredClone(mani); f(x); return () => R.punteggio({ mani: x }, 'no'); };
  assert.throws(() => R.punteggio(null, 'no'));
  assert.throws(() => R.punteggio({ mani }, ''));
  assert.throws(con((x) => x.pop()), /tre mani/);
  assert.throws(con((x) => x.push(x[0])), /tre mani/);
  assert.throws(con((x) => { x[1].v[0] += 1; }), /più di cento/);
  assert.throws(con((x) => { x[1].v[0] = -1; }), /non valide/);
  assert.throws(con((x) => { x[1].v[0] = 1.5; }), /non valide/);
  assert.throws(con((x) => { x[1].v.pop(); }), /numero di vasi/);
  assert.throws(con((x) => { x[0].v[p.mani[0].regalo] -= 1; }), /del Polpo/);
  assert.throws(con((x) => { x[0].s = p.mani[0].regalo; }), /sigillo/);
  assert.throws(con((x) => { x[2].s = 8; }), /sigillo/);
  assert.throws(con((x) => { delete x[2].s; }), /sigillo/);
});

test('la difficoltà è giusta: copiare l\'Italia di oggi non basta, ma il titolo più alto si raggiunge', () => {
  const punti = [];
  for (let k = 0; k < 200; k++) {
    const g = gioca(`copia-${k}`, (m) => {
      if (m.tacche) return [...m.tacche];
      const liberi = m.vere.map((_, i) => i).filter((i) => i !== m.regalo), q = R.inMonete(liberi.map(() => 1), R.restanti(R.vasiIniziali(m)));
      const v = R.vasiIniziali(m); liberi.forEach((i, j) => { v[i] = q[j]; }); return v;
    });
    punti.push(g.s.punti);
  }
  punti.sort((a, b) => a - b);
  assert.ok(punti[100] < R.TITOLI[2][0], `chi copia fa ${punti[100]}`);
  for (let i = 1; i < R.TITOLI.length; i++) assert.ok(R.TITOLI[i][0] > R.TITOLI[i - 1][0]);
});

test('numeri e frasi all\'italiana, senza giudizi', () => {
  assert.equal(R.migliaia(18813.4), '18.813');
  assert.equal(R.miliardi(1109154), '1.109 miliardi');
  assert.equal(R.miliardi(39094), '39,1 miliardi');
  assert.equal(R.monete(1), '1 moneta');
  const testi = ['../src/regole.js', '../web/gioco.js', '../index.html'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join(' ');
  assert.ok(!/troppo|spreco|sprech|spendiamo poco|piovra|partito politico/i.test(testi));
  assert.ok(testi.includes('../../tasse/'));
});
