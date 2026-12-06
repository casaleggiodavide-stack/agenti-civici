import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Chi raccoglie i rifiuti?: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Chi raccoglie i rifiuti?: la porta apre lo strumento sul Comune e la scoperta dice il gestore', async () => {
  const l = leggi(caso, 'chi raccoglie i rifiuti a Treviso?');
  assert.equal(porta(caso, l.risposte).href, 'raccolta/#istat=026086');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s[0].tono === 'si' && /^A Treviso raccoglie i rifiuti /.test(s[0].titolo), JSON.stringify(s));
});

test('sportello di Chi raccoglie i rifiuti?: per gli ingombranti ricorda il ritiro a casa; senza Comune chiede il Comune', async () => {
  const l = leggi(caso, 'devo buttare un vecchio materasso, come funziona il ritiro degli ingombranti a Bari');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /ingombranti/.test(x.titolo) && /TQRIF/.test(x.fonte)), JSON.stringify(s));
  const senza = leggi(caso, 'numero verde per la raccolta rifiuti');
  assert.deepEqual(await scoperte(caso, senza.risposte, senza.c), []);
  assert.equal(caso.decisive[0].tipo, 'comune');
});
