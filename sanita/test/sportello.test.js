import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { DOMANDE } from '../src/domande.js';
import { REGIONI } from '../src/regole.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

const PER_ID = Object.fromEntries(DOMANDE.map((d) => [d.id, d]));

test('sportello di Sanità: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Sanità: le risposte lette sono valide e visibili nel questionario', () => {
  for (const [frase] of caso.esempi) {
    const { risposte } = leggi(caso, frase);
    for (const [id, v] of Object.entries(risposte)) {
      const d = PER_ID[id];
      if (!d) continue;
      if (d.tipo === 'scelta' || d.tipo === 'elenco') assert.ok(d.opzioni.some(([o]) => o === v), `${frase}: ${id}=${v}`);
      if (d.visibile) assert.ok(d.visibile(risposte), `${frase}: ${id} non visibile`);
    }
  }
});

test('sportello di Sanità: cartella chiesta da più di 7 giorni, il motore dice che la struttura è in ritardo', async () => {
  const l = leggi(caso, "voglio la copia della cartella clinica del ricovero di marzo, l'ho chiesta con la pec il 20 novembre e non me l'hanno ancora data");
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /7 giorni/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Sanità: il reclamo prende la Regione dal Comune e indica il difensore civico', async () => {
  const l = leggi(caso, 'al pronto soccorso di Bari ho aspettato 9 ore il 2 dicembre, voglio fare reclamo');
  assert.ok(REGIONI.includes(l.risposte.regione));
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /Hai tempo fino al/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /Puglia/.test(x.titolo)), JSON.stringify(s));
  const reg = caso.decisive.find((q) => q.id === 'regione');
  const { readFileSync } = await import('node:fs');
  const comuni = JSON.parse(readFileSync(new URL('../../per-te/dati/comuni.json', import.meta.url), 'utf8'));
  for (const [, , sigla] of comuni.comuni) {
    const r = {}; reg.imposta(r, { regione: comuni.regioni[sigla], sigla }); assert.ok(REGIONI.includes(r.regione), sigla);
  }
});
