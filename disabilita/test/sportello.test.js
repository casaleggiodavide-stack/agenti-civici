import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Disabilità: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Disabilità: i 6 mesi per il ricorso contro il verbale vengono dal motore', async () => {
  const l = leggi(caso, 'mi hanno riconosciuto l\'invalidita civile al 75%, il verbale mi e arrivato il 1 ottobre');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /ricorso contro il verbale: 1° aprile 2027/);
  assert.match(s[0].fonte, /269\/2003/);
});

test('sportello di Disabilità: il familiare dipendente con la 104 grave ha i permessi', async () => {
  const l = leggi(caso, 'mia madre di 82 anni ha la 104 con gravita, vive con me, io lavoro come dipendente');
  const s = await scoperte(caso, { ...l.risposte, ricoverato: false }, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /Permessi per assistere un familiare/.test(x.titolo)), JSON.stringify(s));
});
