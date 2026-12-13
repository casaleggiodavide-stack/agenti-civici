import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { CASI } from '../src/regole.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, prossima, domandeDi } from '../../sportello/src/motore.js';

test('sportello di I miei dati personali: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di I miei dati personali: gli esempi coprono quasi tutti i casi, i valori sono quelli del questionario', () => {
  const letti = new Set(caso.esempi.map(([f]) => leggi(caso, f).risposte.caso));
  const validi = new Set(CASI.map(([v]) => v));
  for (const c of letti) assert.ok(validi.has(c), c);
  assert.ok(letti.size >= 9, [...letti].join(','));
});

test('sportello di I miei dati personali: richiesta senza risposta da più di un mese, il motore propone il reclamo', async () => {
  const l = leggi(caso, 'il 15 ottobre ho mandato una pec per la cancellazione dei miei dati e non mi hanno risposto', '2026-12-13');
  assert.equal(l.risposte.data_richiesta, '2026-10-15');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /reclamo al Garante/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di I miei dati personali: richiesta di accesso recente, la scadenza del mese la calcola il motore', async () => {
  const l = leggi(caso, 'il 30 novembre ho mandato una pec alla palestra per sapere quali dati hanno su di me', '2026-12-13');
  assert.equal(l.risposte.caso, 'vedere');
  assert.equal(l.risposte.data_richiesta, '2026-11-30');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /30 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di I miei dati personali: foto intime vanno al Garante in 48 ore, telecamera del vicino chiede cosa riprende', async () => {
  const l = leggi(caso, 'ho paura che il mio ex pubblichi foto intime');
  assert.equal(l.risposte.caso, 'diffusi');
  assert.equal(l.risposte.intime, true);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /48 ore/.test(x.titolo)), JSON.stringify(s));
  const t = leggi(caso, 'il vicino ha una telecamera nuova');
  const perId = await domandeDi(caso);
  assert.equal(prossima(caso, t.risposte, new Set(), perId)?.id, 'riprende');
});

test('sportello di I miei dati personali: le telefonate pubblicitarie non diventano una lettera privacy', async () => {
  const l = leggi(caso, 'basta telemarketing, voglio che cancellino i miei dati');
  assert.equal(l.risposte.caso, 'pubblicita');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /telefonate e pubblicità/.test(x.titolo)), JSON.stringify(s));
});
