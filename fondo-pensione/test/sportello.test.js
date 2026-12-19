import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import CASI from '../../sportello/src/strumenti.js';
import { capisci, scoperte } from '../../sportello/src/motore.js';
import { controllaStrumento, leggi, INDICE } from '../../sportello/test/aiuto.js';

const OGGI = '2026-12-19';

test('sportello del TFR: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello del TFR: assunto il 3 novembre 2026, la scoperta dà il termine dei 60 giorni', async () => {
  const l = leggi(caso, 'mi hanno assunto il 3 novembre, e il mio primo lavoro: entro quando devo scegliere dove va il tfr?', OGGI);
  assert.equal(l.risposte.data_assunzione, '2026-11-03');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /2 gennaio 2027/.test(x.titolo)), JSON.stringify(s));
});

test('sportello del TFR: 45 giorni dal reclamo passati, si può scrivere alla COVIP', async () => {
  const l = leggi(caso, 'ho mandato un reclamo al fondo pensione il 5 ottobre e non mi rispondono, posso scrivere alla covip?', OGGI);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /COVIP/.test(x.titolo)), JSON.stringify(s));
});

test('sportello del TFR: non ruba le frasi degli altri strumenti e tiene le sue', () => {
  const tutti = CASI.some((k) => k.strumento === caso.strumento) ? CASI : [...CASI, caso];
  const conflitti = [];
  for (const k of tutti) {
    for (const [frase] of k.esempi) {
      const s = capisci(tutti, frase, { indice: INDICE, oggi: OGGI }).caso?.strumento;
      if (s !== k.strumento && (k.strumento === caso.strumento || s === caso.strumento)) conflitti.push(`${k.strumento} <- ${frase} => ${s}`);
    }
  }
  assert.deepEqual(conflitti, []);
});
