import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Carta d\'identità, passaporto e patente: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: la patente che scade, la scoperta viene dal motore con la data del rinnovo', async () => {
  const l = leggi(caso, 'la mia patente b scade il 20 febbraio, da quando posso rinnovarla?');
  assert.equal(l.risposte.pat_cat, 'ab');
  assert.equal(l.risposte.pat_scadenza, '2027-02-20');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 1 && s.length <= 3, JSON.stringify(s));
  assert.ok(s.some((x) => /20 ottobre 2026/.test(x.testo) || /20 ottobre 2026/.test(x.titolo)), JSON.stringify(s));
  for (const x of s) assert.ok(x.fonte, 'ogni scoperta ha la sua fonte');
});

test('sportello: la carta di carta e il Comune nell\'ancora', async () => {
  const l = leggi(caso, 'abito a Treviso e ho ancora la carta d\'identita cartacea, vale ancora per andare in francia?');
  assert.equal(l.risposte.ci_tipo, 'cartacea');
  assert.equal(l.risposte.viaggio, 'ue');
  assert.equal(porta(caso, l.risposte).href, 'documenti/#istat=026086');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /espatrio|estero|non vale/i.test(`${x.titolo} ${x.testo}`)), JSON.stringify(s));
});

test('sportello: furto del portafoglio, prima la denuncia', async () => {
  const l = leggi(caso, 'mi hanno rubato il portafoglio con carta d\'identita e patente, cosa devo fare?');
  assert.equal(l.risposte.perso, 'tutti');
  assert.equal(l.risposte.viaggio, undefined);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /denuncia/i);
});
