// Polpopoli: le regole del paese. I conti sono quelli di Sindaco (provati là); qui la pianta, i quartieri, il tempo e il salvataggio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as P from '../src/paese.js';
import * as R from '../../sindaco/src/regole.js';

const legge = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
function mosse(s) {
  const base = R.prova(s, ['', '', '']);
  let out = [''];
  s.carte.forEach((c, i) => { const l = [...'cimand'].filter((f) => !base.carte[i].perche[f] || (f === 'd' && c.obbligo)); out = out.flatMap((w) => l.map((f) => w + f)); });
  return out.filter((w) => R.prova(s, w).pronto);
}
// tre giocatori finti: uno che rinvia tutto, uno che paga quel che può con la prima borsa buona, e la scelta del quartiere
const rinvia = (s) => mosse(s).sort((a, b) => b.split('n').length - a.split('n').length)[0];
const paga = (s) => mosse(s).sort((a, b) => a.split('n').length - b.split('n').length || (a.includes('m') ? 1 : 0) - (b.includes('m') ? 1 : 0))[0];
const equo = (paese) => P.ORDINE_QUARTIERI.reduce((a, b) => (paese.cura[b] < paese.cura[a] ? b : a));
const centro = () => 'centro';
function gioca(seme, giocatore, dove, eredita = null) {
  let paese = P.nuovoPaese(seme, eredita);
  while (!P.finito(paese)) {
    const m = giocatore(paese.s);
    paese = P.chiudiSemestre(paese, m, paese.s.carte.map((c, i) => (m[i] !== 'n' && P.serveDove(c.id) ? dove(paese) : ''))).paese;
  }
  return paese;
}
const mediana = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

test('la pianta: quattordici colonne, dieci righe, ogni posto al suo quartiere', () => {
  assert.equal(P.PIANTA.length, P.RIGHE);
  for (const riga of P.PIANTA) { assert.equal(riga.length, P.COLONNE, riga); assert.match(riga, /^[#=~c.TLMPBEXGSN]+$/); }
  for (const q of P.ORDINE_QUARTIERI) {
    assert.equal(P.caselle('L', q).length, 1, `un lotto libero in ${q}`);
    assert.ok(P.caselle('c', q).length >= 4, `case in ${q}`);
  }
  for (const [segno, q] of [['M', 'centro'], ['B', 'centro'], ['E', 'borgo'], ['X', 'borgo'], ['G', 'borgo'], ['S', 'nuove'], ['N', 'nuove']]) {
    const c = P.caselle(segno);
    assert.equal(c.length, 1, segno); assert.equal(P.quartiereDi(...c[0]), q, segno);
  }
  assert.equal(P.caselle('=').length, 1);
  assert.equal(P.quartiereDi(9, 4), null); assert.equal(P.quartiereDi(4, 4), null); assert.equal(P.quartiereDi(-1, 0), null);
});

test('ogni richiesta di Sindaco ha il suo posto nel paese', () => {
  for (const x of [...R.RICHIESTE, ...R.IMPREVISTI]) {
    const l = P.LUOGHI[x.id];
    assert.ok(l, `manca ${x.id}`);
    assert.ok(l.q === null || l.q === 'scelta' || l.q === 'tutti' || P.QUARTIERI[l.q], x.id);
    if (P.QUARTIERI[l.q]) { const c = P.casellaDi(x.id, l.q); assert.ok(c, x.id); if (typeof l.in === 'string') assert.equal(P.quartiereDi(...c), l.q, x.id); }
    if (l.q === 'scelta') for (const q of P.ORDINE_QUARTIERI) assert.equal(P.quartiereDi(...P.casellaDi(x.id, q)), q);
    if (x.obbligo !== undefined || R.IMPREVISTI.includes(x)) assert.notEqual(l.q, 'scelta', `${x.id}: un imprevisto non chiede dove`);
  }
  assert.deepEqual(Object.keys(P.LUOGHI).sort(), [...R.RICHIESTE, ...R.IMPREVISTI].map((x) => x.id).sort());
});

test('un mandato: dieci semestri, i conti sono quelli di Sindaco, il paese si rifà dalle mosse', () => {
  const paese = gioca('pt1', paga, equo);
  assert.equal(paese.mosse.length, P.TURNI); assert.equal(paese.dove.length, P.TURNI); assert.equal(paese.storia.length, P.TURNI);
  assert.equal(paese.s.punti, R.punteggio({ mosse: paese.mosse }, 'pt1'), 'i punti dei conti non cambiano');
  assert.equal(P.punteggio({ mosse: paese.mosse, dove: paese.dove }, 'pt1'), P.totale(paese));
  assert.ok(paese.puntiQ > 0 && P.totale(paese) === paese.s.punti + paese.puntiQ);
  for (const v of Object.values(paese.cura)) assert.ok(v >= 0 && v <= 100);
  assert.throws(() => P.chiudiSemestre(paese, 'nn'), /finito/);
  assert.throws(() => P.nuovoPaese('2026-12-27'), /mandato intero/);
  assert.throws(() => P.nuovoPaese('b-xyz'), /mandato intero/);
  assert.equal(P.nuovoPaese(P.semePaese('k3!x')).p.turni, P.TURNI);
});

test('chi paga una richiesta «dove vuoi» deve dire il quartiere, e solo lui', () => {
  let paese = P.nuovoPaese('pt2'), visto = false;
  while (!P.finito(paese) && !visto) {
    const m = paga(paese.s), i = paese.s.carte.findIndex((c, k) => m[k] !== 'n' && P.serveDove(c.id));
    const dove = paese.s.carte.map((c, k) => (m[k] !== 'n' && P.serveDove(c.id) ? 'borgo' : ''));
    if (i >= 0) {
      visto = true;
      assert.throws(() => P.chiudiSemestre(paese, m, []), /manca il quartiere/);
      assert.throws(() => P.chiudiSemestre(paese, m, dove.map((d, k) => (k === i ? 'luna' : d))), /manca il quartiere/);
      const prima = paese.cura.borgo, id = paese.s.carte[i].id, quanti = paese.s.carte.filter((c, k) => dove[k] === 'borgo').reduce((t, c) => t + P.pesoDi(c.id), 0);
      const fissi = paese.s.carte.filter((c, k) => m[k] !== 'n' && P.LUOGHI[c.id].q === 'borgo').reduce((t, c) => t + P.pesoDi(c.id), 0);
      const tutti = paese.s.carte.filter((c, k) => m[k] !== 'n' && P.LUOGHI[c.id].q === 'tutti').reduce((t, c) => t + P.pesoDi(c.id), 0);
      const dopo = P.chiudiSemestre(paese, m, dove).paese;
      assert.ok(Math.abs(dopo.cura.borgo - (prima + (quanti + fissi) * P.RESA + tutti * P.RESA_TUTTI - P.CALO)) <= 0.5, id);
      assert.ok(dopo.opere.some((o) => o.id === id && o.q === 'borgo'));
    }
    const j = paese.s.carte.findIndex((c, k) => m[k] === 'n' || !P.serveDove(c.id));
    if (j >= 0) assert.throws(() => P.chiudiSemestre(paese, m, dove.map((d, k) => (k === j ? 'centro' : d))), /fuori posto/);
    paese = P.chiudiSemestre(paese, m, dove).paese;
  }
  assert.ok(visto, 'nessuna richiesta con la scelta del quartiere in dieci semestri');
});

test('le strategie pigre non pagano: chi rinvia resta in fondo, chi cura solo il centro prende meno di chi cura tutti', () => {
  const semi = Array.from({ length: 16 }, (_, i) => `pq${i}`);
  const fermo = mediana(semi.map((s) => P.totale(gioca(s, rinvia, equo))));
  assert.ok(fermo < P.TITOLI[1][0], `chi rinvia tutto: ${fermo}`);
  const tutti = semi.map((s) => gioca(s, paga, equo)), soloCentro = semi.map((s) => gioca(s, paga, centro));
  assert.ok(mediana(tutti.map((p) => p.puntiQ)) > mediana(soloCentro.map((p) => p.puntiQ)) + 25, 'i quartieri contano');
  assert.ok(mediana(tutti.map(P.curaMinima)) > mediana(soloCentro.map(P.curaMinima)) + 8);
  assert.ok(mediana(soloCentro.map((p) => p.cura.centro)) > 70, 'il centro da solo si riempie');
  assert.ok(Math.max(...tutti.map(P.totale)) < 1700);
});

test('il tempo: due semestri subito, poi uno al giorno; chi salta un giorno li ritrova', () => {
  assert.equal(P.disponibili('2026-12-27', '2026-12-27', 0), 2);
  assert.equal(P.disponibili('2026-12-27', '2026-12-27', 2), 0);
  assert.equal(P.disponibili('2026-12-27', '2026-12-28', 2), 1);
  assert.equal(P.disponibili('2026-12-27', '2026-12-31', 2), 4, 'i giorni saltati non si perdono');
  assert.equal(P.disponibili('2026-12-27', '2027-02-01', 3), 7);
  assert.equal(P.disponibili('2026-12-27', '2027-02-01', 10), 0);
  assert.equal(P.disponibili('2026-12-27', '2026-12-20', 0), 2, 'un orologio indietro non toglie niente');
  assert.equal(P.disponibili('2026-12-27', '2026-12-27', 4, true), 6);
  assert.equal(P.giorniFra('2026-12-27', '2027-01-03'), 7);
});

test('il salvataggio: semi e mosse, il paese si rifà; il mandato dopo eredita opere e cura', () => {
  let x = P.salvataggioNuovo('pt5', '2026-12-27'), paese = P.daSalvataggio(x).paese;
  while (!P.finito(paese)) {
    const m = paga(paese.s), d = paese.s.carte.map((c, i) => (m[i] !== 'n' && P.serveDove(c.id) ? equo(paese) : ''));
    x = P.conSemestre(x, m, d); paese = P.chiudiSemestre(paese, m, d).paese;
  }
  const rifatto = P.daSalvataggio(JSON.parse(JSON.stringify(x)));
  assert.deepEqual(rifatto.paese.cura, paese.cura); assert.equal(P.totale(rifatto.paese), P.totale(paese)); assert.equal(rifatto.passati.length, 0);
  assert.ok(JSON.stringify(x).length < 600, 'il salvataggio sta in poco spazio');
  assert.deepEqual(P.daCodice(P.codice(x)), x);
  assert.match(P.codice(x), /^[A-Za-z0-9_-]+$/);
  assert.throws(() => P.daCodice('ciao'), /non valido/);
  assert.throws(() => P.daCodice(P.codice({ ...x, mandati: [{ ...x.mandati[0], mosse: ['zz'] }] })));
  const y = P.conMandato(x, 'pt6', '2027-01-06'), secondo = P.daSalvataggio(y);
  assert.equal(secondo.paese.mandato, 2); assert.equal(secondo.paese.p.nome, paese.p.nome, 'stesso paese'); assert.equal(secondo.paese.p.abitanti, paese.p.abitanti); assert.equal(secondo.passati.length, 1); assert.equal(secondo.passati[0].punti, P.totale(paese));
  for (const q of P.ORDINE_QUARTIERI) assert.equal(secondo.paese.cura[q], Math.round(0.6 * paese.cura[q] + 0.4 * P.CURA_INIZIALE));
  assert.equal(secondo.paese.opere.length, paese.opere.filter((o) => o.resta).length, 'le opere restano, i servizi no');
  assert.ok(P.finite(secondo.paese).length === secondo.paese.opere.length);
  assert.throws(() => P.daSalvataggio(P.conMandato(P.salvataggioNuovo('pt5', '2026-12-27'), 'pt6', '2027-01-06')), /non finito/);
  assert.ok(P.medaglieGuadagnate(gioca('pt6', paga, equo, paese)).includes('secondo'));
});

test('titoli crescenti, medaglie raggiungibili, testi senza parte', () => {
  assert.ok(P.TITOLI.every(([n], i) => !i || n > P.TITOLI[i - 1][0]));
  const paese = gioca('pt7', paga, equo);
  assert.ok(P.medaglieGuadagnate(paese).includes('prima'));
  assert.deepEqual(P.medaglieGuadagnate(P.nuovoPaese('pt7')), []);
  const ideale = { ...paese, cura: { centro: 70, borgo: 70, nuove: 70, frazione: 70 }, mandato: 2, opere: Array.from({ length: 8 }, () => ({ resta: true, da: 1, fine: 2 })),
    s: { ...paese.s, dissesto: false, ind: { s: 70, m: 70, f: 70 }, borse: { c: 0, i: 0, a: 60 }, disavanzo: 0, debito: 0 } };
  assert.deepEqual(new Set(P.medaglieGuadagnate(ideale)), new Set(Object.keys(P.MEDAGLIE)));
  assert.match(P.testoCondivisione(paese), /Polpopoli/);
  const testi = legge('../src/paese.js') + (existsSync(new URL('../web/gioco.js', import.meta.url)) ? legge('../web/gioco.js') + legge('../web/scena.js') : '');
  assert.ok(!/claude|anthropic|piovra|\bpartiti\b|destra o|sinistra o|movimento 5|olimpiad/i.test(testi));
});
