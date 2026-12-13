import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Bollo, RC e revisione: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Bollo, RC e revisione: il bollo calcolato dal motore, con la tariffa della Regione', async () => {
  const l = leggi(caso, 'bollo auto in lazio per una benzina euro 6 da 150 kw, il bollo scade ad aprile 2027');
  assert.equal(l.risposte.regione, 'lazio');
  assert.equal(l.risposte.mese_bollo, '4');
  assert.equal(l.risposte.anno_bollo, 2027);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /Bollo: 497 €, entro il 31 maggio 2027/, JSON.stringify(s));
});

test('sportello di Bollo, RC e revisione: esenzione 2027 per le auto fino a 80 kW e soldi che non sono la classe Euro', async () => {
  const l = leggi(caso, 'ho una utilitaria a benzina euro 6 da 70 kw in veneto, e la mia unica auto, il bollo scade a febbraio 2027');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /Esenzione 2027/.test(x.titolo)), JSON.stringify(s));
  assert.equal(leggi(caso, 'ho pagato 60 euro 5 anni fa di bollo auto').risposte.euro, undefined);
});

test('sportello di Bollo, RC e revisione: classe CU dopo un sinistro e revisione dalla data dell\'ultima', async () => {
  const l = leggi(caso, 'sono in classe 9 e ho fatto un sinistro con colpa, la revisione l\'ho fatta il 10 marzo 2025');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /Classe CU al rinnovo: 11/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /Revisione entro il 31 marzo 2027/.test(x.titolo)), JSON.stringify(s));
});
