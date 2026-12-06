import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import caso from '../src/sportello.js';
import { DOMANDE } from '../src/situazione.js';
import { valuta } from '../src/motore.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Mi spetta: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Mi spetta: web/app.js legge il passaggio con la stessa chiave, e le risposte sono valori validi delle domande', () => {
  const app = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
  assert.ok(app.includes(`const CHIAVE = '${caso.chiave}'`), 'la chiave di sportello.js deve essere quella di web/app.js');
  assert.ok(/prendiPassaggio\(CHIAVE\)/.test(app));
  const perId = Object.fromEntries(DOMANDE.map((d) => [d.id, d]));
  for (const [frase] of caso.esempi) {
    for (const [k, v] of Object.entries(leggi(caso, frase).risposte)) {
      const d = perId[k];
      assert.ok(d, `${frase}: ${k} non è una domanda di Mi spetta`);
      if (d.tipo === 'scelta' || d.tipo === 'elenco') assert.ok(d.opzioni.some(([o]) => o === v), `${frase}: ${k}=${v}`);
      if (d.tipo === 'figli') assert.ok(Array.isArray(v) && v.every((f) => /^(\d{4}-\d{2})?$/.test(f.nascita)), `${frase}: figli`);
    }
  }
});

test('sportello di Mi spetta: le età dei figli diventano mese e anno di nascita, «uno» e «una» non sono età', () => {
  assert.deepEqual(leggi(caso, 'due figli di 3 e 7 anni').risposte.figli, [{ nascita: '2023-06' }, { nascita: '2019-06' }]);
  assert.deepEqual(leggi(caso, 'ho due figli, uno di 16 anni e una di 20').risposte.figli, [{ nascita: '2010-06' }, { nascita: '2006-06' }]);
  assert.deepEqual(leggi(caso, 'un bambino di 8 mesi').risposte.figli, [{ nascita: '2026-04' }]);
  assert.deepEqual(leggi(caso, 'ho tre figli, il più piccolo ha 2 anni').risposte.figli.map((f) => f.nascita), ['', '', '']);
});

test('sportello di Mi spetta: le scoperte sono le prime prestazioni del motore, con il loro importo', async () => {
  const frase = 'ho 78 anni, vivo da sola in una casa di proprietà, pensione minima, isee 8.200 euro, cittadina italiana';
  const l = leggi(caso, frase);
  const v = valuta({ ...l.risposte }, { oggi: l.c.oggi });
  const primo = v.risultati.find((x) => x.esito === 'spetta' || x.esito === 'probabile');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(primo, 'il motore trova almeno una prestazione');
  assert.ok(s[0].titolo.startsWith(primo.nome), JSON.stringify(s));
  assert.equal(s[0].fonte, primo.fonti[0].titolo);
});
