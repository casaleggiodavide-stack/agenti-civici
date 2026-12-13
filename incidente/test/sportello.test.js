import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Incidente stradale e assicurazione: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
  assert.ok(caso.esempi.length >= 8);
});

test('sportello di Incidente: tamponamento con CAI firmato, la procedura e i tre giorni dal motore', async () => {
  const l = leggi(caso, 'ieri mi hanno tamponato al semaforo, abbiamo firmato la constatazione amichevole, solo danni al paraurti', '2026-12-13');
  assert.equal(l.risposte.data_incidente, '2026-12-12');
  const s = await scoperte(caso, { ...l.risposte, due_veicoli: true }, l.c);
  assert.match(s[0].titolo, /Risarcimento diretto/);
  assert.ok(s.some((x) => /entro il 15 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
  for (const x of s) assert.ok(x.titolo.length < 140);
});

test('sportello di Incidente: richiesta senza risposta, il termine dei 90 giorni lo calcola il motore', async () => {
  const l = leggi(caso, 'ho avuto un incidente il 3 settembre, colpo di frusta, la raccomandata con la richiesta e arrivata il 10 settembre e l assicurazione non mi ha risposto', '2026-12-13');
  const s = await scoperte(caso, { ...l.risposte, altro_veicolo: 'assicurato', due_veicoli: true }, l.c);
  assert.ok(s.some((x) => /finito il 9 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Incidente: veicolo scappato con solo danni alle cose, il Fondo non copre', async () => {
  const l = leggi(caso, 'una macchina mi ha urtato la portiera parcheggiata ed e scappata, solo danni', '2026-12-13');
  assert.equal(l.risposte.altro_veicolo, 'non_identificato');
  assert.equal(l.risposte.danni, 'cose');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].tono, 'forse');
  assert.match(s[0].titolo, /non copre/);
});

test('sportello di Incidente: «ho investito» in titoli non porta qui', () => {
  assert.ok(!caso.parole.some((p) => ' ho investito 10.000 euro in titoli '.includes(p)));
});
