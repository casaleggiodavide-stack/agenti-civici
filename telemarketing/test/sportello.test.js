import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { CANALI } from '../src/regole.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Basta telefonate e pubblicità: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Basta telefonate e pubblicità: gli esempi coprono tutti i canali', () => {
  const letti = new Set(caso.esempi.map(([f]) => leggi(caso, f).risposte.canale));
  for (const [id] of CANALI) assert.ok(letti.has(id), `nessun esempio per ${id}`);
});

test('sportello di Basta telefonate e pubblicità: iscritto da poco, la data in cui le chiamate devono fermarsi la calcola il motore', async () => {
  const l = leggi(caso, 'mi sono iscritto al registro delle opposizioni il 30 novembre ma il call center mi chiama ancora', '2026-12-06');
  assert.equal(l.risposte.iscritto, 'si');
  assert.equal(l.risposte.data_iscrizione, '2026-11-30');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /15 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Basta telefonate e pubblicità: richiesta senza risposta da più di un mese, il motore propone il reclamo', async () => {
  const l = leggi(caso, 'il 20 ottobre ho mandato una pec all\'azienda per sapere dove hanno preso il mio numero e non mi hanno risposto', '2026-12-06');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /reclamo al Garante/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Basta telefonate e pubblicità: chi chiede codici al telefono va verso la truffa', async () => {
  const l = leggi(caso, 'un call center mi ha chiesto il codice arrivato per sms');
  assert.equal(l.risposte.canale, 'chiamata');
  assert.equal(l.risposte.chiede_dati, true);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /truffa/.test(x.titolo)), JSON.stringify(s));
});
