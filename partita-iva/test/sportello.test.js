import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { calcola } from '../src/regole.js';

test('sportello di Aprire la partita IVA: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: la grafica che apre nel 2027 riceve dal motore il conto e la prima scadenza', async () => {
  const l = leggi(caso, 'voglio aprire la partita iva come grafica nel 2027, gestione separata, prima partita iva, penso di fatturare 25.000 euro', '2026-12-13');
  assert.equal(l.risposte.gruppo, '8');
  assert.equal(l.risposte.previdenza, 'gestione_separata');
  assert.equal(l.risposte.anno_inizio, 2027);
  assert.equal(l.risposte.ricavi, 25000);
  const atteso = calcola(l.risposte, { oggi: '2026-12-13' });
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].titolo, `${atteso.verdetto.titolo}.`);
  assert.match(s[0].titolo, /paghi circa/);
  assert.ok(s.some((x) => /30 giugno 2028/.test(x.titolo)), JSON.stringify(s));
});

test('sportello: lo stipendio non diventa ricavo e il lavoro finito si legge', () => {
  const a = leggi(caso, 'sono dipendente con 32.000 euro di stipendio e vorrei aprire la partita iva, fatturerei 12.000 euro');
  assert.equal(a.risposte.reddito_dip, 32000);
  assert.equal(a.risposte.ricavi, 12000);
  const b = leggi(caso, 'mi sono dimessa e apro la partita iva nel 2027 come traduttrice');
  assert.equal(b.risposte.cessato, true);
  assert.equal(b.risposte.gruppo, '8');
});
