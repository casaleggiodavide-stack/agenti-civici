import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { datePensione, scrittoData } from '../src/regole.js';

test('sportello di Quando vado in pensione?: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Quando vado in pensione?: della nascita solo mese e anno, mai il giorno', () => {
  const l = leggi(caso, 'sono nato il 3 marzo 1961 e ho 40 anni di contributi');
  assert.equal(l.risposte.nascita_anno, 1961);
  assert.equal(l.risposte.nascita_mese, '3');
  assert.ok(!JSON.stringify(l).includes('1961-03-03'), 'il giorno di nascita non si legge');
});

test('sportello di Quando vado in pensione?: le date vengono dal motore, con o senza il mese', async () => {
  const l = leggi(caso, 'sono nata a marzo del 1962, lavoro ancora, ho 30 anni di contributi, dipendente privato dal 1988');
  const atteso = datePensione({ ...l.risposte }, '2026-12-06').uscite.find((u) => u.id === 'vecchiaia').decorrenza;
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.titolo.includes(scrittoData(atteso))), JSON.stringify(s));
  // senza mese: un intervallo tra nato a gennaio e nato a dicembre
  const senza = leggi(caso, 'ho 61 anni e 30 anni di contributi');
  const s2 = await scoperte(caso, senza.risposte, senza.c);
  assert.ok(s2.some((x) => /secondo il mese di nascita/.test(x.titolo)), JSON.stringify(s2));
});
