import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { ordineDi } from '../src/regole.js';

test('sportello di L\'avvocato pagato dallo Stato: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: causa civile a Napoli, l\'ordine degli avvocati viene dal motore', async () => {
  const l = leggi(caso, 'non ho i soldi per l\'avvocato, mi hanno fatto causa per lo sfratto e vivo con mia moglie e due figli a Napoli');
  assert.equal(l.risposte.tipo, 'civile');
  assert.equal(l.risposte.conviventi, 3);
  assert.equal(caso.ancora(l.risposte), 'istat=063049');
  const s = await scoperte(caso, { ...l.risposte, reddito_tuo: 9000 }, l.c);
  assert.ok(s.length >= 1 && s.length <= 3);
  const o = ordineDi('063049');
  assert.ok(s.some((x) => x.titolo.includes(o.nome)), JSON.stringify(s));
  assert.ok(s.some((x) => /sotto la soglia di 13\.659,64 euro/.test(x.titolo)), JSON.stringify(s));
  for (const x of s) assert.ok(x.fonte && x.titolo.length < 140);
});

test('sportello: vittima di maltrattamenti, il reddito non conta e non lo legge nemmeno', async () => {
  const l = leggi(caso, 'mio marito mi picchia da anni, ho fatto denuncia per maltrattamenti: guadagno 30.000 euro all\'anno, chi mi paga l\'avvocato?');
  assert.equal(l.risposte.tipo, 'penale_offeso');
  assert.equal(l.risposte.reato, 'maltrattamenti');
  assert.equal(l.risposte.reddito_tuo, undefined);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /il reddito non conta/);
  assert.match(s[0].fonte, /4-ter/);
});

test('sportello: lo stipendio mensile non diventa un reddito annuo inventato', () => {
  const l = leggi(caso, 'prendo 900 euro al mese e mi hanno fatto causa, posso avere il gratuito patrocinio?');
  assert.equal(l.risposte.reddito_tuo, undefined);
});

test('sportello: nel penale la soglia sale con i familiari conviventi (art. 92)', async () => {
  const l = leggi(caso, 'sono imputato, siamo in quattro in famiglia, come funziona il gratuito patrocinio?');
  assert.equal(l.risposte.tipo, 'penale_indagato');
  assert.equal(l.risposte.conviventi, 3);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /16\.758,37 euro/.test(x.titolo)), JSON.stringify(s));
});
