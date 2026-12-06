import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Red flag sugli appalti: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Red flag sugli appalti: il Comune passa con il passaggio, non nell\'indirizzo', () => {
  const l = leggi(caso, 'il comune di Lecce affida tutto senza gara?');
  assert.deepEqual(porta(caso, l.risposte), { href: 'appalti/', chiave: 'appalti-v1', risposte: l.risposte });
  assert.equal(l.risposte.comune, 'Lecce');
  assert.equal(l.risposte.sigla, 'LE');
});

test('sportello di Red flag sugli appalti: le scoperte dicono le soglie e le fonti dello strumento', async () => {
  const l = leggi(caso, 'affidamenti diretti appena sotto la soglia a Palermo');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /140\.000 euro/);
  assert.match(s[0].fonte, /36\/2023, art\. 50/);
  assert.match(s[1].titolo, /non è un illecito/);
});
