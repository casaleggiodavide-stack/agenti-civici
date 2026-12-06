import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Affitto: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Affitto: deposito e interessi legali calcolati dal motore dello strumento', async () => {
  const l = leggi(caso, 'Il proprietario non mi vuole ridare il deposito di 1500 euro, ho lasciato la casa il 31 ottobre, il contratto era iniziato il 1 marzo 2020');
  assert.equal(l.risposte.deposito, 1500);
  assert.equal(l.risposte.data_riconsegna, '2026-10-31');
  assert.equal(l.risposte.inizio, '2020-03-01');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 1);
  assert.match(s[0].titolo, /Ti spettano .* interessi legali/);
  assert.ok(s[0].fonte);
});

test('sportello di Affitto: la data in cui vuoi lasciare la casa sta avanti, e la lettera ha una scadenza', async () => {
  const l = leggi(caso, 'sono in affitto con un 4+4 e voglio andarmene il 30 settembre per un trasferimento di lavoro');
  assert.equal(l.risposte.data_uscita, '2027-09-30');
  assert.equal(l.risposte.motivo_recesso, 'gravi');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /entro oggi|Fine del preavviso/.test(x.titolo)), JSON.stringify(s));
});
