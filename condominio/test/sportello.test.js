import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Condominio: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Condominio: i 30 giorni per impugnare vengono dal motore dello strumento', async () => {
  const l = leggi(caso, "voglio impugnare la delibera dell'assemblea del 20 novembre, ho votato contro");
  assert.equal(l.risposte.data_assemblea, '2026-11-20');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /21 dicembre 2026/);
  assert.match(s[0].fonte, /1137/);
});

test('sportello di Condominio: chi era assente conta dal verbale, e la domanda decisiva lo chiede', async () => {
  const l = leggi(caso, 'non sono stata convocata e hanno approvato i lavori');
  assert.equal(l.risposte.voto, 'assente');
  const { prossima, domandeDi } = await import('../../sportello/src/motore.js');
  const p = prossima(caso, l.risposte, new Set(), await domandeDi(caso));
  assert.equal(p.id, 'data_comunicazione');
  assert.equal(p.tipo, 'data');
});
