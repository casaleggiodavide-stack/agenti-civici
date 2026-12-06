import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Una cartella: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Una cartella: i termini per contestare e pagare vengono dal motore', async () => {
  const l = leggi(caso, 'avviso di addebito inps ricevuto con pec il 1 dicembre');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /giudice del lavoro: ultimo giorno 11 gennaio 2027/);
  assert.ok(s.some((x) => /pagare l'avviso di addebito: 1° febbraio 2027/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.every((x) => x.fonte), 'ogni termine ha la sua norma');
});

test('sportello di Una cartella: il bollo del 2018 notificato nel 2026 può essere prescritto', async () => {
  const l = leggi(caso, 'cartella per il bollo del 2018 arrivata il 25 novembre, e la prima volta che mi arriva qualcosa');
  assert.equal(l.risposte.atti_prima, 'no');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].tono, 'si');
  assert.match(s[0].titolo, /prescritto \(3 anni\)/);
  assert.ok(s.some((x) => /sospensione legale: 24 gennaio 2027/.test(x.titolo)), JSON.stringify(s));
});
