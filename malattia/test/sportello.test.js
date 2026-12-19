import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Malattia: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
  assert.ok(caso.esempi.length >= 8);
});

test('sportello di Malattia: dal 3 al 14 dicembre con la paga, la stima dal motore', async () => {
  const l = leggi(caso, 'sono in malattia dal 3 al 14 dicembre, faccio la commessa e prendo 1.500 euro al mese', '2026-12-19');
  assert.equal(l.risposte.data_inizio, '2026-12-03');
  assert.equal(l.risposte.fine_prognosi, '2026-12-14');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /^Stima: circa /);
});

test('sportello di Malattia: la fine della prognosi può cadere nel nuovo anno o restare non detta', () => {
  assert.equal(leggi(caso, 'sono in malattia dal 10 dicembre fino al 28 dicembre, sono operaio', '2026-12-19').risposte.fine_prognosi, '2026-12-28');
  assert.equal(leggi(caso, 'sono in malattia dal 10 dicembre, sono operaio', '2026-12-19').risposte.fine_prognosi, undefined);
});

test('sportello di Malattia: il no dell\'INPS, il termine per il ricorso', async () => {
  const l = leggi(caso, 'l inps non mi ha pagato la malattia, la lettera mi e arrivata il 20 novembre, sono magazziniere', '2026-12-19');
  assert.equal(l.risposte.data_rifiuto, '2026-11-20');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /18 febbraio 2027/);
});

test('sportello di Malattia: un incidente di lavoro o una visita in ospedale non vengono qui', () => {
  for (const f of [' mi sono fatto male in cantiere, l\'inail non risponde ', ' la visita cardiologica me la danno tra cinque mesi ', ' malattia professionale da rumore ']) assert.ok(!caso.parole.some((p) => f.includes(p)), f);
});
