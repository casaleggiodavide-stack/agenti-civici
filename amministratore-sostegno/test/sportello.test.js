import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { tribunaleDi } from '../src/regole.js';

test('sportello di Amministratore di sostegno: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: dalla frase al giudice tutelare del Comune, calcolato dal motore', async () => {
  const l = leggi(caso, 'mia madre ha l\'alzheimer, non capisce piu e vive a Lecce: la banca non mi fa ritirare la sua pensione');
  assert.equal(l.risposte.chi, 'figlio');
  assert.equal(l.risposte.capisce, 'no');
  assert.equal(l.risposte.istat, '075035');
  assert.equal(caso.ancora(l.risposte), 'istat=075035');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 1 && s.length <= 3, JSON.stringify(s));
  const t = tribunaleDi('075035');
  if (t) assert.ok(s.some((x) => x.titolo.includes(t.nome)), 'il tribunale nelle scoperte');
  assert.ok(s.some((x) => /Serve l'amministratore di sostegno/.test(x.titolo)));
  for (const x of s) assert.ok(x.fonte && x.titolo.length < 120);
});

test('sportello: un vicino non può presentare il ricorso, lo dice subito', async () => {
  const l = leggi(caso, 'la mia vicina di casa e molto anziana e si fa raggirare da tutti');
  assert.equal(l.risposte.chi, 'altro');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /non lo puoi presentare tu/);
});

test('sportello: la designazione anticipata va dal notaio', async () => {
  const l = leggi(caso, 'vorrei fare la designazione anticipata del mio amministratore di sostegno');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s.length, 1);
  assert.match(s[0].titolo, /notaio/);
});
