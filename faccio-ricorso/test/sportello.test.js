import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Faccio ricorso?: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Faccio ricorso?: «arrivata ieri una multa del 2 agosto» separa notifica e violazione, e le scadenze vengono dal motore', async () => {
  const l = leggi(caso, 'Mi è arrivata ieri una multa per autovelox a Bari del 2 agosto, 175 euro');
  assert.equal(l.risposte.data_notifica, '2026-12-05');
  assert.equal(l.risposte.data_violazione, '2026-08-02');
  const s = await scoperte(caso, { ...l.risposte, modo: 'posta' }, l.c);
  assert.ok(s.some((x) => /90 giorni/.test(x.titolo)));
  assert.ok(s.some((x) => /entro il/.test(x.titolo)));
});
