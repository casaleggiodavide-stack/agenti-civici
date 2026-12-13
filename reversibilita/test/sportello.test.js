import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { valutaReversibilita } from '../src/regole.js';

test('sportello della reversibilità: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello della reversibilità: quote, riduzione e decorrenza vengono dal motore', async () => {
  const l = leggi(caso, 'e morto mio marito il 3 novembre, era in pensione e prendeva 1.800 euro lordi di pensione, io guadagno 25.000 euro l\'anno, mi spetta la reversibilita?');
  assert.equal(l.risposte.data_decesso, '2026-11-03');
  assert.equal(l.risposte.pensione_lorda, 1800);
  assert.equal(l.risposte.reddito_superstite, 25000);
  const e = valutaReversibilita(l.risposte, { oggi: '2026-12-06' });
  // 60% di 1.800 = 1.080; reddito oltre 23.862,15: salvaguardia → (23.862,15 + 14.040 − 25.000) / 13
  assert.equal(e.beneficiari[0].ridotto_ciascuno, 992.47);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /992,47/.test(x.titolo) && /ridotta/.test(x.testo)), JSON.stringify(s));
  assert.ok(s.some((x) => /Decorre dal 1° dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello della reversibilità: convivente e sollecito', async () => {
  const c = leggi(caso, 'convivevo con il mio compagno da 20 anni, era in pensione, ho diritto alla reversibilita?');
  const sc = await scoperte(caso, c.risposte, c.c);
  assert.ok(sc.some((x) => /nessuno ha diritto/.test(x.titolo)), JSON.stringify(sc));
  const d = leggi(caso, 'mio marito era in pensione, ho fatto la domanda di reversibilita il 10 luglio e non mi hanno ancora risposto');
  assert.equal(d.risposte.data_domanda, '2026-07-10');
  const sd = await scoperte(caso, d.risposte, d.c);
  assert.ok(sd.some((x) => /scaduto il 29 agosto 2026/.test(x.titolo)), JSON.stringify(sd));
});
