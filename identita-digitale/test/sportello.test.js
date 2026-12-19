import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di SPID, CIE e PEC: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
  assert.ok(caso.esempi.length >= 8);
});

test('sportello di SPID, CIE e PEC: SPID sospeso, i 30 giorni li calcola il motore', async () => {
  const l = leggi(caso, 'mi hanno clonato lo spid, il gestore l\'ha sospeso il 10 dicembre', '2026-12-19');
  assert.equal(l.risposte.data_sospensione, '2026-12-10');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /9 gennaio 2027/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /lettera/.test(x.titolo)));
});

test('sportello di SPID, CIE e PEC: a 77 anni Poste non chiede il canone', async () => {
  const l = leggi(caso, 'lo spid poste adesso è a pagamento, ho 77 anni, devo pagare?', '2026-12-19');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /gratuito/);
});

test('sportello di SPID, CIE e PEC: «non ho la cie» non vuol dire che ce l\'ha', () => {
  assert.equal(leggi(caso, 'non ho la cie, come entro nei servizi online?').risposte.cie, false);
  assert.equal(leggi(caso, 'ho la cie, come entro nei servizi online?').risposte.cie, true);
});
