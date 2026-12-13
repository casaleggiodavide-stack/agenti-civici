import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Il mio mutuo: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Il mio mutuo: la surroga al tasso indicato porta il risparmio calcolato dalle regole', async () => {
  const l = leggi(caso, 'ho un mutuo a tasso variabile, mi restano 120.000 euro e 18 anni, spread 1,2% e euribor al 2,05%: mi conviene la surroga al 2,9% fisso?');
  assert.equal(l.risposte.tasso_offerto, 2.9);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /risparmi circa/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Il mio mutuo: «ho 45 anni» non sono gli anni del mutuo; la surroga in ritardo dà il termine', async () => {
  const l = leggi(caso, 'ho 45 anni e un mutuo a tasso fisso, voglio fare la surroga');
  assert.equal(l.risposte.anni_residui, undefined);
  const r = leggi(caso, 'ho chiesto la surroga il 1 settembre, sono passati piu di 30 giorni lavorativi e la vecchia banca non manda il conteggio', '2026-12-13');
  const s = await scoperte(caso, { ...r.risposte, capitale_residuo: 100000 }, r.c);
  assert.ok(s.some((x) => /Risarcimento per il ritardo: 2\.000/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Il mio mutuo: Fondo di solidarietà, i requisiti vengono dal motore', async () => {
  const l = leggi(caso, 'fondo gasparrini: ho perso il lavoro, posso sospendere il mutuo della prima casa? rata di 650 euro e isee di 14.000 euro');
  const s = await scoperte(caso, { ...l.risposte, importo_originario: 150000, data_stipula: '2018-05-10', ritardo_90: false, data_evento: '2026-10-01' }, l.c);
  assert.ok(s.some((x) => /sospendere le rate fino a 18 mesi/.test(x.titolo)), JSON.stringify(s));
});
