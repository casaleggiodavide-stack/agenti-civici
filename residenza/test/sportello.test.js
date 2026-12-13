import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Cambio di residenza: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Cambio di residenza: «da Bologna a Roma il 2 dicembre» dà i due Comuni nell\'ancora e la scadenza dei 20 giorni dal motore', async () => {
  const l = leggi(caso, 'ho traslocato il 2 dicembre da Bologna a Roma, chi devo avvisare?');
  assert.equal(l.risposte.istat, '058091');
  assert.equal(l.risposte.da, '037006');
  assert.equal(l.risposte.data_trasloco, '2026-12-02');
  assert.equal(porta(caso, l.risposte).href, 'residenza/#istat=058091&da=037006');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /22 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /TARI/.test(x.titolo) && /2 marzo 2027/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Cambio di residenza: un trasloco annunciato a gennaio è nel futuro; la dichiarazione già fatta porta al silenzio-assenso', async () => {
  const l = leggi(caso, 'il 15 gennaio trasloco da Milano a Lecce');
  assert.equal(l.risposte.data_trasloco, '2027-01-15');
  const d = leggi(caso, 'ho traslocato il 10 novembre e ho fatto il cambio di residenza online su anpr il 20 novembre, i vigili non sono ancora passati');
  assert.equal(d.risposte.data_trasloco, '2026-11-10');
  assert.equal(d.risposte.data_dichiarazione, '2026-11-20');
  const s = await scoperte(caso, d.risposte, d.c);
  assert.ok(s.some((x) => /4 gennaio 2027/.test(x.titolo)), JSON.stringify(s));
});
