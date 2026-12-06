import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Disdici un abbonamento: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Disdici un abbonamento: dalla data di firma e dalla durata il motore calcola entro quando mandare la disdetta', async () => {
  const l = leggi(caso, 'voglio disdire la palestra, firmato il 10 gennaio per 12 mesi con tacito rinnovo, preavviso di 30 giorni prima');
  assert.equal(l.risposte.data_firma, '2026-01-10');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /11 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => x.tono === 'si' && /^Non ti possono chiedere/.test(x.titolo)));
});

test('sportello di Disdici un abbonamento: firmato online da pochi giorni, il ripensamento viene dal motore', async () => {
  const l = leggi(caso, 'ho firmato online un abbonamento a una app 5 giorni fa');
  assert.equal(l.risposte.canale, 'online');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /ripensamento.*15 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Disdici un abbonamento: «al telefono» è il canale, non il tipo di contratto', () => {
  const l = leggi(caso, 'mi hanno attivato al telefono un contratto del gas che non ho mai chiesto');
  assert.equal(l.risposte.tipo, 'energia');
  assert.equal(l.risposte.canale, 'telefono');
  assert.equal(l.risposte.motivo_energia, 'non_richiesto');
});
