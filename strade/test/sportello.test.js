import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { INTERVENTI } from '../src/regole.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello delle strade: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello delle strade: i numeri vengono dai dati ISTAT e la pagina si apre sul Comune', async () => {
  const l = leggi(caso, 'le strade di Treviso sono sicure? quanti incidenti ci sono stati');
  assert.equal(porta(caso, l.risposte).href, 'strade/#istat=026086');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /Treviso: 1\.436 incidenti con lesioni nel 2021-2025/.test(x.titolo)), JSON.stringify(s));
});

test('sportello delle strade: per un dosso dice subito dove non si può mettere', async () => {
  const l = leggi(caso, 'vorrei un dosso in via Roma, le macchine corrono troppo');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /strade residenziali/.test(x.testo) && /art\. 179/.test(x.fonte)), JSON.stringify(s));
  for (const [, a] of caso.esempi) if (a.intervento) assert.ok(INTERVENTI[a.intervento]);
});
