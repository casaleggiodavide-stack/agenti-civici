import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Il 730 senza perdere soldi: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Il 730: spese mediche e scuola calcolate dal motore, con la scadenza per pagare', async () => {
  const l = leggi(caso, 'nel 730 metto le spese mediche di 1.500 euro e la mensa dei miei due figli, 2.400 euro pagati con il bancomat', '2026-12-13');
  assert.equal(l.risposte.sanitarie, 1500);
  assert.equal(l.risposte.scuola, 2400);
  assert.equal(l.risposte.scuola_n, 2);
  const s = await scoperte(caso, { ...l.risposte, anno: '2026' }, l.c);
  assert.equal(s[0].tono, 'si');
  assert.match(s[0].titolo, /Recuperi circa 640,47 euro/);
  assert.ok(s.some((x) => /31 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Il 730: voce nominata senza importo e affitto da studente al mese', async () => {
  const a = leggi(caso, 'posso scaricare il veterinario nel 730?', '2026-12-13');
  assert.deepEqual(a.risposte.voci_citate, ['veterinario']);
  const s = await scoperte(caso, a.risposte, a.c);
  assert.ok(s.some((x) => /Veterinario: detrazione del 19%/.test(x.titolo)), JSON.stringify(s));
  const b = leggi(caso, 'mia figlia fuori sede paga 300 euro al mese di stanza', '2026-12-13');
  assert.equal(b.risposte.affitto_studenti, 3600);
  const c = leggi(caso, 'ho 26 anni, sono in affitto e guadagno 13.000 euro, quanto detraggo?', '2026-12-13');
  assert.equal(c.risposte.affitto_tipo, 'giovani');
  assert.equal(c.risposte.reddito, 13000);
});
