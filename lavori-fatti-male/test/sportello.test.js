import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, prossima, domandeDi } from '../../sportello/src/motore.js';

const OGGI = '2026-12-19';

test('sportello di Lavori fatti male: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Lavori fatti male: con l\'artigiano gli 8 giorni vengono dal motore', async () => {
  const l = leggi(caso, 'l\'idraulico ha fatto male il lavoro, il tubo perde, me ne sono accorto 3 giorni fa', OGGI);
  assert.equal(l.risposte.data_scoperta, '2026-12-16');
  const s = await scoperte(caso, { ...l.risposte, data_consegna: '2026-12-01' }, l.c);
  assert.match(s[0].titolo, /entro il 24 dicembre 2026/);
  assert.match(s[0].fonte, /2226/);
});

test('sportello di Lavori fatti male: le decisive chiedono prima chi ha lavorato, poi le date', async () => {
  const perId = await domandeDi(caso);
  const l = leggi(caso, 'i lavori fatti male in casa mia', OGGI);
  assert.equal(l.risposte.caso, 'vizi');
  const chieste = new Set();
  assert.equal(prossima(caso, l.risposte, chieste, perId).id, 'esecutore');
  chieste.add('esecutore');
  assert.equal(prossima(caso, l.risposte, chieste, perId).id, 'data_scoperta');
  const vuota = leggi(caso, 'ho un problema con la ditta', OGGI);
  const p = prossima(caso, vuota.risposte, new Set(), perId);
  assert.equal(p.id, 'caso');
  assert.ok(p.opzioni.length <= 7);
});

test('sportello di Lavori fatti male: i valori delle scelte esistono nel questionario', async () => {
  const perId = await domandeDi(caso);
  for (const q of caso.decisive) for (const [v] of q.scelte || []) assert.ok(perId[q.id].opzioni.some(([o]) => o === v), `${q.id}: ${v}`);
  for (const [frase] of caso.esempi) {
    for (const [k, v] of Object.entries(leggi(caso, frase, OGGI).risposte)) {
      assert.ok(perId[k], `${k} non è una domanda`);
      if (perId[k].opzioni) assert.ok(perId[k].opzioni.some(([o]) => o === v), `${frase}: ${k}=${v}`);
    }
  }
});
