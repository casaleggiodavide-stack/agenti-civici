import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { CASI } from '../src/regole.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Problemi con la banca: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Problemi con la banca: gli esempi coprono tutte le situazioni', () => {
  const lette = new Set(caso.esempi.map(([f]) => leggi(caso, f).risposte.caso));
  for (const [id] of CASI) assert.ok(lette.has(id), `nessun esempio per ${id}`);
});

test('sportello di Problemi con la banca: trasferimento in ritardo, la penale la calcola il motore', async () => {
  const l = leggi(caso, 'voglio cambiare banca, ho firmato l\'autorizzazione il 1 novembre ma il trasferimento non è ancora concluso, sul conto c\'erano 5.000 euro');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /penale di almeno 103,77\s€/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Problemi con la banca: la data da cui si applica una modifica sta avanti, e il recesso lo dà il motore', async () => {
  const l = leggi(caso, 'proposta di modifica unilaterale: aumentano il canone del conto dal 20 gennaio, l\'ho ricevuta il 20 novembre');
  assert.equal(l.risposte.data_applicazione, '2027-01-20');
  assert.equal(l.risposte.data_ricevuta, '2026-11-20');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /recedere entro il 19 gennaio 2027/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Problemi con la banca: nella sospensione del mutuo l\'ISEE non diventa l\'importo del mutuo', () => {
  const l = leggi(caso, 'ho perso il lavoro e non riesco a pagare le rate del mutuo della prima casa, isee 18.000 euro');
  assert.equal(l.risposte.isee_mutuo, 18000);
  assert.equal(l.risposte.importo_mutuo, undefined);
});
