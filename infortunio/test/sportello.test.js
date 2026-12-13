import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Infortunio: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
  assert.ok(caso.esempi.length >= 8);
});

test('sportello di Infortunio: caduta in magazzino, la denuncia entro due giorni e la prescrizione dal motore', async () => {
  const l = leggi(caso, 'ieri sono caduto dalla scala in magazzino, sono operaio, 25 giorni di prognosi', '2026-12-13');
  assert.equal(l.risposte.data_evento, '2026-12-12');
  assert.equal(l.risposte.tipo_evento, 'lavoro');
  const s = await scoperte(caso, { ...l.risposte, data_avviso: '2026-12-12' }, l.c);
  assert.ok(s.some((x) => /entro il 14 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
  for (const x of s) assert.ok(x.titolo.length < 160);
});

test('sportello di Infortunio: 4% dall\'INAIL, l\'opposizione entro 60 giorni dalla lettera', async () => {
  const l = leggi(caso, 'infortunio sul lavoro il 10 marzo, l inail mi ha dato il 4 per cento di danno biologico, la lettera mi e arrivata il 25 novembre', '2026-12-13');
  assert.equal(l.risposte.decisione, 'postumi');
  assert.equal(l.risposte.grado, 4);
  assert.equal(l.risposte.data_decisione, '2026-11-25');
  const s = await scoperte(caso, { ...l.risposte, chi: 'dipendente' }, l.c);
  assert.ok(s.some((x) => /24 gennaio 2027/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Infortunio: stipendio e prognosi, la stima dell\'indennità', async () => {
  const l = leggi(caso, 'infortunio in cantiere il 2 dicembre, sono a casa fino al 15 gennaio, prendo 1.800 euro al mese di stipendio', '2026-12-13');
  assert.equal(l.risposte.fine_inabilita, '2027-01-15');
  assert.equal(l.risposte.paga_mensile, 1800);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /^Stima: l'INAIL ti deve circa/);
});

test('sportello di Infortunio: un incidente stradale senza lavoro non viene qui', () => {
  const frase = ' mi hanno tamponato al semaforo, danni al paraurti ';
  assert.ok(!caso.parole.some((p) => frase.includes(p)));
});
