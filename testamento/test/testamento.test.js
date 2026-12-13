// Fare testamento: legittima, quota disponibile, successione senza testamento, esempio in euro,
// scopo e limiti, coppie, forme, documento, fonti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaTestamento, testo, legittima, senzaTestamento, esempioInEuro, massimo, famiglia, FONTI, VERIFICATO, COPPIA, SCOPI } from '../src/regole.js';
import { traccia, perIlNotaio, promemoria, documento, AVVERTENZE } from '../src/documento.js';
import { DOMANDE, SEZIONI, situazione } from '../src/domande.js';
import DATI from '../src/dati/fonti.js';

const q = (righe, chi) => righe.find((r) => r.chi === chi);
const quote = (r) => Object.fromEntries(r.righe.map((x) => [x.chi, x.totale]));

test('legittima con il coniuge: un figlio 1/3 + 1/3, più figli 1/4 + 1/2 (artt. 542)', () => {
  const a = legittima({ coppia: 'coniuge', figli: 1 });
  assert.deepEqual(quote(a), { coniuge: '1/3', figli: '1/3' });
  assert.equal(a.disponibile, '1/3');
  const b = legittima({ coppia: 'coniuge', figli: 3 });
  assert.deepEqual(quote(b), { coniuge: '1/4', figli: '1/2' });
  assert.equal(q(b.righe, 'figli').ciascuno, '1/6');
  assert.equal(b.disponibile, '1/4');
  assert.equal(b.disponibile_parole, 'un quarto');
});

test('legittima senza coniuge: un figlio 1/2, più figli 2/3 (art. 537); ascendenti 1/3 (art. 538)', () => {
  assert.equal(legittima({ coppia: 'nessuno', figli: 1 }).disponibile, '1/2');
  assert.equal(legittima({ coppia: 'nessuno', figli: 2 }).disponibile, '1/3');
  const g = legittima({ coppia: 'nessuno', figli: 0, genitori: 2 });
  assert.deepEqual(quote(g), { genitori: '1/3' });
  assert.equal(g.disponibile, '2/3');
  const n = legittima({ coppia: 'nessuno', figli: 0, genitori: 0, nonni: true });
  assert.deepEqual(quote(n), { nonni: '1/3' });
});

test('legittima coniuge senza figli: da solo 1/2 (art. 540), con genitori 1/2 + 1/4 (art. 544)', () => {
  assert.equal(legittima({ coppia: 'coniuge', figli: 0, genitori: 0 }).disponibile, '1/2');
  const c = legittima({ coppia: 'unione_civile', figli: 0, genitori: 1 });
  assert.deepEqual(quote(c), { coniuge: '1/2', genitori: '1/4' });
  assert.equal(c.disponibile, '1/4');
  assert.match(q(c.righe, 'coniuge').nome, /unione civile/);
});

test('fratelli, convivente, divorziato e addebito: nessuna legittima', () => {
  const a = legittima({ coppia: 'nessuno', figli: 0, genitori: 0, fratelli: 3 });
  assert.equal(a.righe.length, 0);
  assert.equal(a.disponibile, 'tutto');
  for (const coppia of ['convivente', 'divorziato', 'addebito']) assert.equal(legittima({ coppia, figli: 0, genitori: 0 }).disponibile, 'tutto', coppia);
  // il separato senza addebito resta legittimario (art. 548)
  assert.equal(legittima({ coppia: 'separato', figli: 0, genitori: 0 }).disponibile, '1/2');
});

test('senza testamento: coniuge e figli (art. 581), solo figli (art. 566), solo coniuge (art. 583)', () => {
  assert.deepEqual(quote(senzaTestamento({ coppia: 'coniuge', figli: 1 })), { coniuge: '1/2', figli: '1/2' });
  const b = senzaTestamento({ coppia: 'coniuge', figli: 2 });
  assert.deepEqual(quote(b), { coniuge: '1/3', figli: '2/3' });
  assert.equal(q(b.righe, 'figli').ciascuno, '1/3');
  assert.deepEqual(quote(senzaTestamento({ coppia: 'convivente', figli: 2 })), { figli: 'tutto' });
  assert.deepEqual(quote(senzaTestamento({ coppia: 'coniuge', figli: 0, genitori: 0, fratelli: 0 })), { coniuge: 'tutto' });
});

test('senza testamento: coniuge con genitori e fratelli, 2/3 e minimo 1/4 ai genitori (art. 582)', () => {
  assert.deepEqual(quote(senzaTestamento({ coppia: 'coniuge', figli: 0, genitori: 2, fratelli: 0 })), { coniuge: '2/3', genitori: '1/3' });
  assert.deepEqual(quote(senzaTestamento({ coppia: 'coniuge', figli: 0, genitori: 1, fratelli: 2 })), { coniuge: '2/3', genitori: '1/4', fratelli: '1/12' });
  assert.deepEqual(quote(senzaTestamento({ coppia: 'coniuge', figli: 0, genitori: 0, fratelli: 2 })), { coniuge: '2/3', fratelli: '1/3' });
  // con un unilaterale: il resto dopo il quarto ai genitori si divide 2 a 1
  const u = senzaTestamento({ coppia: 'coniuge', figli: 0, genitori: 1, fratelli: 1, unilaterali: 1 });
  assert.deepEqual(quote(u), { coniuge: '2/3', genitori: '1/4', fratelli: '1/18', unilaterali: '1/36' });
  const somma = u.righe.reduce((s, r) => s + r.quota_totale, 0);
  assert.ok(Math.abs(somma - 1) < 1e-9);
});

test('senza testamento: genitori e fratelli per teste, ai genitori almeno metà (art. 571)', () => {
  assert.deepEqual(quote(senzaTestamento({ coppia: 'nessuno', figli: 0, genitori: 2, fratelli: 1 })), { genitori: '2/3', fratelli: '1/3' });
  const a = senzaTestamento({ coppia: 'nessuno', figli: 0, genitori: 1, fratelli: 3 });
  assert.deepEqual(quote(a), { genitori: '1/2', fratelli: '1/2' });
  assert.equal(q(a.righe, 'fratelli').ciascuno, '1/6');
  // solo fratelli, unilaterali a metà (art. 570)
  const f = senzaTestamento({ coppia: 'nessuno', figli: 0, genitori: 0, fratelli: 2, unilaterali: 1 });
  assert.equal(q(f.righe, 'fratelli').ciascuno, '2/5');
  assert.equal(q(f.righe, 'unilaterali').ciascuno, '1/5');
  // nessuno: parenti fino al sesto grado e Stato (artt. 572 e 586)
  const n = senzaTestamento({ coppia: 'nessuno', figli: 0, genitori: 0, fratelli: 0 });
  assert.equal(n.righe.length, 0);
  assert.equal(n.residuo, 'parenti');
  // nonni con fratelli: come un genitore (art. 571, terzo comma)
  assert.deepEqual(quote(senzaTestamento({ coppia: 'nessuno', figli: 0, genitori: 0, nonni: true, fratelli: 3 })), { nonni: '1/2', fratelli: '1/2' });
});

test('esempio in euro: le donazioni entrano nella massa (art. 556), senza testamento si divide il patrimonio', () => {
  const x = esempioInEuro({ coppia: 'coniuge', figli: 2 }, 300000, 30000);
  assert.equal(x.massa, 330000);
  assert.equal(x.disponibile, 82500);
  assert.equal(q(x.legittima, 'figli').euro_ciascuno, 82500);
  assert.equal(q(x.senza, 'coniuge').euro_totale, 100000);
  assert.equal(esempioInEuro({ coppia: 'coniuge', figli: 2 }, ''), null);
});

test('scopo e limite: al convivente solo la disponibile, oltre si rischia la riduzione', () => {
  const e = valutaTestamento({ coppia: 'convivente', figli: 1, patrimonio: '180.000', scopo: 'convivente', lascito: '100.000' });
  assert.equal(e.scelta.massimo.quota, '1/2');
  assert.equal(e.scelta.massimo_euro, 90000);
  assert.equal(e.scelta.esito, 'no');
  assert.equal(e.verdetto.tono, 'forse');
  assert.ok(e.voci.some((v) => /convivente non eredita/.test(v.titolo)));
  const ok = valutaTestamento({ coppia: 'convivente', figli: 1, patrimonio: 180000, scopo: 'convivente', lascito: 90000 });
  assert.equal(ok.scelta.esito, 'si');
});

test('massimo: al coniuge legittima più disponibile; a un figlio la sua parte più la disponibile', () => {
  assert.equal(massimo({ coppia: 'coniuge', figli: 2 }, 'coniuge').quota, '1/2');
  assert.equal(massimo({ coppia: 'coniuge', figli: 0, genitori: 1 }, 'coniuge').quota, '3/4');
  assert.equal(massimo({ coppia: 'nessuno', figli: 3 }, 'figlio').quota, '5/9');
  assert.equal(massimo({ coppia: 'coniuge', figli: 1 }, 'figlio').quota, '2/3');
  assert.equal(massimo({ coppia: 'nessuno', figli: 0, genitori: 0, fratelli: 2 }, 'terzi').quota, 'tutto');
  assert.equal(massimo({ coppia: 'nessuno', figli: 2 }, 'coniuge'), null);
});

test('valutazione: senza dati serve la famiglia; con i dati il verdetto dice la disponibile', () => {
  const vuota = valutaTestamento({});
  assert.equal(vuota.verdetto.tono, 'dato');
  assert.ok(vuota.voci.some((v) => v.dato === 'coppia') && vuota.voci.some((v) => v.dato === 'figli'));
  const senzaFratelli = valutaTestamento({ coppia: 'nessuno', figli: 0, genitori: 0 });
  assert.equal(senzaFratelli.verdetto.tono, 'dato', 'senza figli servono i fratelli per il confronto');
  const e = valutaTestamento({ coppia: 'coniuge', figli: 2, patrimonio: 320000, casa: true });
  assert.equal(e.verdetto.titolo, 'Puoi decidere liberamente di un quarto del patrimonio');
  assert.match(e.verdetto.testo, /80\.000/);
  assert.ok(e.voci.some((v) => /abitarci/.test(v.titolo)));
  assert.equal(e.confronto.length, 2);
  const f = valutaTestamento({ coppia: 'nessuno', figli: 0, genitori: 0, fratelli: 2 });
  assert.equal(f.verdetto.titolo, 'Puoi decidere di tutto il tuo patrimonio');
});

test('voci per i casi particolari: polizza, cointestato, impresa, estero, donazioni, testamento vecchio, tutore', () => {
  const e = valutaTestamento({ coppia: 'coniuge', figli: 2, polizze: true, cointestati: true, impresa: true, estero: true, donazioni: 20000, gia_testamento: true, figli_minori: true, esecutore: true });
  const titoli = e.voci.map((v) => v.titolo).join(' | ');
  for (const re of [/polizza vita/i, /cointestato/i, /patto di famiglia/i, /estero/i, /donazioni contano/i, /18 dicembre 2025/, /cambiarlo/, /tutore/, /esecutore/, /nascessero i figli/]) assert.match(titoli, re);
  assert.ok(e.fonti.some((f) => /182/.test(f.titolo)));
  assert.ok(e.fonti.some((f) => /650\/2012/.test(f.titolo)));
});

test('forme, nullità, conservazione e avviso 2027', () => {
  const e = valutaTestamento({ coppia: 'nessuno', figli: 1, forma: 'pubblico' });
  assert.deepEqual(e.forme.map((x) => x.id), ['olografo', 'pubblico', 'segreto']);
  assert.ok(e.forme.find((x) => x.id === 'pubblico').scelta);
  assert.ok(e.nullita.some((x) => /computer/.test(x.testo) && x.esito === 'no'));
  assert.ok(e.conservare.some((x) => /Registro generale/.test(x.titolo)));
  assert.equal(e.documento, 'notaio');
  assert.ok(e.avvisi.some((a) => /1° gennaio 2027/.test(a)));
  assert.ok(e.collegamenti.some((c) => c.strumento === 'eredita'));
});

test('documento: traccia da ricopiare a mano con spazi vuoti, niente dati personali', () => {
  const t = traccia({ coppia: 'coniuge', figli: 2, scopo: 'coniuge', esecutore: true, figli_minori: true });
  assert.match(t, /Revoco ogni mio precedente testamento/);
  assert.match(t, /per la metà del mio patrimonio/);
  assert.match(t, /esecutore testamentario/);
  assert.match(t, /tutore/);
  assert.match(t, /campo-vuoto[^>]*>firma/);
  const f = traccia({ coppia: 'nessuno', figli: 3, scopo: 'figlio' });
  assert.match(f, /per 5\/9/);
  assert.match(f, /ciascuno degli altri miei figli/);
  assert.match(traccia({ scopo: 'terzi' }), /a titolo di legato/);
  assert.ok(AVVERTENZE.some((a) => /stampato|computer/i.test(a)));
  assert.match(perIlNotaio({ coppia: 'coniuge', figli: 1 }), /un terzo/);
  const p = promemoria();
  assert.match(p, /password/i);
  assert.match(p, /non scriverle qui/);
  assert.equal(documento('promemoria'), p);
});

test('testo semplice per il server MCP', () => {
  const t = testo(valutaTestamento({ coppia: 'coniuge', figli: 2, patrimonio: 300000 }));
  assert.match(t, /Puoi decidere liberamente di un quarto/);
  assert.match(t, /i figli \(2\): con testamento almeno 1\/2/);
  assert.match(t, /Fonti verificate il 13 dicembre 2026/);
  assert.match(t, /non un parere legale/);
  assert.equal(testo(null), '');
});

test('domande e situazione', () => {
  const sez = new Set(SEZIONI.map((s) => s.id));
  assert.ok(DOMANDE.every((d) => sez.has(d.sezione)));
  for (const d of DOMANDE.filter((x) => ['numero', 'euro'].includes(x.tipo))) assert.match(d.segnaposto || '', /^es\. \d/, d.id);
  assert.ok(!DOMANDE.some((d) => /nome|codice fiscale|iban/i.test(d.etichetta)), 'nessun dato personale');
  assert.equal(situazione({ genitori: '2' }).genitori, 2);
  assert.equal(Object.keys(COPPIA).length, 7);
  assert.equal(Object.keys(SCOPI).length, 6);
  assert.equal(famiglia({ coppia: 'separato' }).coniuge, true);
  assert.equal(famiglia({ coppia: 'addebito' }).coniuge, false);
});

test('dati preparati: fonti.js uguale a fonti.json, quote verificate, URL ufficiali', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(DATI.verificato, json.verificato_il);
  assert.equal(VERIFICATO, '2026-12-13');
  assert.deepEqual(Object.keys(DATI.regole).sort(), json.regole.map((r) => r.id).sort());
  const R = DATI.regole;
  assert.deepEqual(R.legittima_figli.quote, { uno: [1, 2], piu: [2, 3] });
  assert.deepEqual(R.legittima_ascendenti.quote, { soli: [1, 3] });
  assert.deepEqual(R.legittima_coniuge.quote, { solo: [1, 2] });
  assert.deepEqual(R.legittima_coniuge_figli.quote, { uno: { coniuge: [1, 3], figli: [1, 3] }, piu: { coniuge: [1, 4], figli: [1, 2] } });
  assert.deepEqual(R.legittima_coniuge_ascendenti.quote, { coniuge: [1, 2], ascendenti: [1, 4] });
  assert.deepEqual(R.coniuge_figli.quote, { uno: [1, 2], piu: [1, 3] });
  assert.deepEqual(R.coniuge_ascendenti_fratelli.quote, { coniuge: [2, 3], minimo_ascendenti: [1, 4] });
  assert.deepEqual(R.genitori_fratelli.quote, { minimo_genitori: [1, 2] });
  for (const r of json.regole) {
    assert.ok(r.testo && r.norma?.titolo, r.id);
    for (const f of [r.norma, ...(r.fonti_extra || [])]) assert.match(f.url, /^https:\/\/(www\.normattiva\.it|eur-lex\.europa\.eu|www\.giustizia\.it|www\.notariato\.it)\//, r.id);
  }
  assert.ok(!/€|euro/i.test(JSON.stringify(json.regole.map((r) => r.testo))), 'nessun importo né costo notarile nelle regole');
  assert.equal(Object.keys(FONTI).length, json.regole.length);
});
