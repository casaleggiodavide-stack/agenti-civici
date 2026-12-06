import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di È una truffa?: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di È una truffa?: le scoperte dicono cosa fare subito e non dicono mai che un messaggio è sicuro', async () => {
  const frasi = [...caso.esempi.map(([f]) => f), 'ho ricevuto un messaggio da un numero che non conosco', 'mi ha scritto la banca, sembra tutto a posto', 'è sicuro questo sito?'];
  for (const f of frasi) {
    const l = leggi(caso, f);
    const s = await scoperte(caso, l.risposte, l.c);
    assert.ok(s.length > 0, f);
    assert.match(s[0].titolo, /^Cosa fare subito: /, f);
    for (const x of s) {
      assert.notEqual(x.tono, 'si', `${f}: niente riquadri verdi in una possibile truffa`);
      const testo = `${x.titolo} ${x.testo}`.replace(/non vuol dire che sia sicuro/gi, '');
      assert.ok(!/sicur[oa]|nessun pericolo|tranquill|affidabile/i.test(testo.replace(/conto (di )?sicurezza|mettere al sicuro|«al sicuro»|al sicuro/gi, '')), `${f}: ${testo}`);
    }
  }
});

test('sportello di È una truffa?: il testo del messaggio non passa allo strumento, i segnali sì', async () => {
  const l = leggi(caso, 'sms: il tuo pacco è in giacenza, paga 1,99 euro su bit.ly/abc entro 24 ore');
  assert.equal(l.risposte.testo, undefined);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /link accorciato|pacco|piccola somma/i.test(x.titolo)), JSON.stringify(s));
});

test('sportello di È una truffa?: soldi tolti dalla carta, il motore dà il termine della querela', async () => {
  const l = leggi(caso, 'mi hanno tolto 2.000 euro dalla carta ieri dopo una telefonata della finta banca');
  assert.equal(l.risposte.fatto, 'pagato');
  assert.equal(l.risposte.come, 'carta');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'info' && /querela|contestare/.test(x.titolo) && /entro il/.test(x.titolo)), JSON.stringify(s));
  assert.match(s[0].titolo, /chiama subito la banca/);
});
