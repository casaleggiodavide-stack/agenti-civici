import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { DOMANDE } from '../src/domande.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

const PER_ID = Object.fromEntries(DOMANDE.map((d) => [d.id, d]));

test('sportello di Segnalazioni urbane: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Segnalazioni urbane: le risposte lette sono valide e visibili nel questionario', () => {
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

test('sportello di Segnalazioni urbane: il Comune passa nell’ancora e il motore dice chi deve intervenire', async () => {
  const l = leggi(caso, "c'e una buca enorme in via Garibaldi a Lecce, due scooter sono gia caduti");
  assert.equal(caso.ancora(l.risposte), 'istat=075035');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /112/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => x.tono === 'si' && /Comune di Lecce/.test(x.titolo)));
});

test('sportello di Segnalazioni urbane: senza Comune la decisiva è il Comune; su una statale scrive all’ANAS', async () => {
  const l = leggi(caso, 'sulla strada statale il cartello stradale della curva e abbattuto');
  const { prossima, domandeDi } = await import('../../sportello/src/motore.js');
  assert.equal(prossima(caso, l.risposte, new Set(), await domandeDi(caso)).tipo, 'comune');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /ANAS/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Segnalazioni urbane: dopo più di un mese senza risposta propone il sollecito', async () => {
  const l = leggi(caso, 'ho gia segnalato il 2 ottobre una macchina abbandonata a Bari ma nessuno ha risposto');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /sollecito/.test(x.titolo)), JSON.stringify(s));
});
