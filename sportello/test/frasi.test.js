// Le frasi di prova di tutti gli strumenti (il campo esempi di ogni src/sportello.js) passano dallo
// sportello intero: lo strumento scelto deve essere quello giusto almeno 9 volte su 10.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import CASI from '../src/strumenti.js';
import { capisci } from '../src/motore.js';
import { INDICE, OGGI } from './aiuto.js';

const frasi = CASI.flatMap((caso) => caso.esempi.map(([frase]) => [caso.strumento, frase]));

test('ogni strumento dello sportello ha almeno 6 frasi di prova', () => {
  for (const caso of CASI) assert.ok(caso.esempi.length >= 6, caso.strumento);
});

test('lo sportello sceglie lo strumento giusto almeno 9 volte su 10', () => {
  const sbagliate = [];
  for (const [atteso, frase] of frasi) {
    const l = capisci(CASI, frase, { indice: INDICE, oggi: OGGI });
    if (l.caso?.strumento !== atteso) sbagliate.push(`${atteso} ← «${frase}» (scelto: ${l.caso?.strumento || 'nessuno'})`);
  }
  const giuste = frasi.length - sbagliate.length;
  if (sbagliate.length) console.log(`Frasi instradate male (${sbagliate.length} su ${frasi.length}):\n` + sbagliate.join('\n'));
  assert.ok(giuste / frasi.length >= 0.9, `${giuste} su ${frasi.length}`);
});

test('nessuna frase rompe lo sportello, anche strana', () => {
  for (const f of ['', ' ', '???', 'a', 'ciao', '1234567890', 'via via via', '<script>alert(1)</script>', 'é'.repeat(3000)]) {
    assert.doesNotThrow(() => capisci(CASI, f, { indice: INDICE, oggi: OGGI }));
  }
});
