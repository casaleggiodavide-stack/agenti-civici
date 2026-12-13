import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { CASI } from '../src/regole.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Università: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Università: gli esempi coprono tutte le situazioni', () => {
  const lette = new Set(caso.esempi.map(([f]) => leggi(caso, f).risposte.caso));
  for (const [id] of CASI) assert.ok(lette.has(id), `nessun esempio per ${id}`);
});

test('sportello di Università: no tax area e tetto calcolati dal motore', async () => {
  const l = leggi(caso, 'quanto pago di tasse universitarie con un isee di 25.000 euro? sono al secondo anno della triennale con 30 crediti, universita statale');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /420\s€/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Università: la città sceglie l\'ente e la scoperta lo nomina', async () => {
  const l = leggi(caso, 'vorrei la borsa di studio dell\'ersu, sono fuori sede a Catania al terzo anno con 70 crediti, isee 12.000 euro');
  assert.equal(l.risposte.ente, 'ERSU Catania');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /ERSU Catania/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Università: nella revoca i crediti sono quelli al 30 novembre', () => {
  const l = leggi(caso, 'adisu mi ha revocato la borsa del primo anno e devo restituire i soldi, ho solo 15 cfu');
  assert.equal(l.risposte.cfu_30nov, 15);
  assert.equal(l.risposte.cfu_totali, undefined);
});
