// Un'eredità: scadenze, franchigie, quote, rinuncia, minori, esonero, imposte sugli immobili.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaEredita, testo, quoteSenzaTestamento, legittima, valoreCatastale, calcolaImposta, impostaErede, impostePerImmobili, aggiungiMesi, FONTI, VERIFICATO, LEGAMI } from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';
import { DOMANDE, SEZIONI, situazione } from '../src/domande.js';
import DATI from '../src/dati/fonti.js';

const OGGI = { oggi: '2026-12-05' };
const v = (s) => valutaEredita(s, OGGI);
const scad = (e, id) => e.scadenze.find((x) => x.id === id);
const quota = (q, chi) => q.righe.find((r) => r.chi === chi);
const BASE = { data_decesso: '2026-10-10', legame: 'figlio', testamento: 'no', coniuge: true, figli: 2, minori: false, debiti: false, possesso: false, intenzione: 'accettare' };

test('senza dati: serve la data del decesso; una data futura è un errore', () => {
  const e = v({});
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.voci.some((x) => x.dato === 'data_decesso'));
  assert.equal(v({ data_decesso: '2027-01-10' }).verdetto.titolo, 'La data del decesso è nel futuro');
});

test('scadenze: dichiarazione a 12 mesi, imposta 90 giorni dopo, prescrizione a 10 anni', () => {
  const e = v({ ...BASE, immobili: true, rendita_abitazioni: 40000 });
  assert.equal(scad(e, 'dichiarazione').data, '2027-10-10');
  assert.equal(scad(e, 'dieci_anni').data, '2036-10-10');
  // imposta dovuta solo se una quota supera la franchigia: 40.000 × 1,05 × 120 = 5.040.000, un terzo a testa
  assert.equal(scad(e, 'imposta').data, '2028-01-08');
  assert.equal(scad(e, 'dichiarazione').scaduta, false);
  assert.ok(e.avvisi.some((a) => /2027/.test(a)), 'la dichiarazione scade nel 2027: avviso sul nuovo testo unico');
});

test('chi ha in mano beni: tre mesi, anche a fine mese (30 novembre → 28 febbraio)', () => {
  assert.equal(aggiungiMesi('2026-11-30', 3).toISOString().slice(0, 10), '2027-02-28');
  assert.equal(aggiungiMesi('2027-11-30', 3).toISOString().slice(0, 10), '2028-02-29');
  const e = v({ ...BASE, data_decesso: '2026-11-30', possesso: true, intenzione: 'non_so', debiti: 'non_so' });
  assert.equal(scad(e, 'tre_mesi').data, '2027-02-28');
  assert.equal(e.verdetto.tono, 'forse');
  assert.match(e.verdetto.titolo, /28 febbraio 2027/);
});

test('tre mesi passati con beni in mano e senza inventario: la rinuncia rischia di non valere', () => {
  const e = v({ ...BASE, data_decesso: '2026-06-01', possesso: true, intenzione: 'rinunciare' });
  assert.equal(e.verdetto.tono, 'no');
  assert.ok(scad(e, 'tre_mesi').scaduta);
  assert.ok(e.professionista.some((p) => /tre mesi/.test(p)));
});

test('senza beni in mano: dieci anni per decidere e niente scadenza dei tre mesi', () => {
  const e = v({ ...BASE, possesso: false });
  assert.equal(scad(e, 'tre_mesi'), undefined);
  assert.ok(e.voci.some((x) => /dieci anni/.test(x.titolo)));
});

test('franchigie e aliquote: coniuge e figli 4% oltre 1 milione, fratelli 6% oltre 100.000, parenti 6%, altri 8%, disabilità grave 1,5 milioni', () => {
  assert.equal(impostaErede(1_000_000, 'figlio').imposta, 0);
  assert.equal(impostaErede(1_200_000, 'coniuge').imposta, 8000);
  assert.equal(impostaErede(1_200_000, 'genitore').imposta, 8000);
  assert.equal(impostaErede(150_000, 'fratello').imposta, 3000);
  assert.equal(impostaErede(100_000, 'fratello').imposta, 0);
  assert.equal(impostaErede(50_000, 'parente').imposta, 3000);
  assert.equal(impostaErede(50_000, 'altro').imposta, 4000);
  assert.equal(impostaErede(1_400_000, 'figlio', { disabile: true }).imposta, 0);
  assert.equal(impostaErede(200_000, 'altro', { disabile: true }).imposta, 0);
  assert.equal(impostaErede(100_150, 'fratello').imposta, 0, 'sotto i 10 euro non si paga');
});

test('quote senza testamento: coniuge e un figlio metà ciascuno; coniuge e più figli un terzo al coniuge; solo figli in parti uguali', () => {
  let q = quoteSenzaTestamento({ coniuge: true, figli: 1 });
  assert.equal(quota(q, 'coniuge').totale, '1/2');
  assert.equal(quota(q, 'figli').totale, '1/2');
  q = quoteSenzaTestamento({ coniuge: true, figli: 3 });
  assert.equal(quota(q, 'coniuge').totale, '1/3');
  assert.equal(quota(q, 'figli').totale, '2/3');
  assert.equal(quota(q, 'figli').ciascuno, '2/9');
  q = quoteSenzaTestamento({ coniuge: false, figli: 4 });
  assert.equal(quota(q, 'figli').ciascuno, '1/4');
  assert.equal(q.complesso, false);
});

test('quote senza testamento senza figli: coniuge 2/3, genitori almeno 1/4; genitori e fratelli per capi con metà ai genitori', () => {
  let q = quoteSenzaTestamento({ coniuge: true, figli: 0, genitori: 2, fratelli: 0 });
  assert.equal(quota(q, 'coniuge').totale, '2/3');
  assert.equal(quota(q, 'genitori').ciascuno, '1/6');
  q = quoteSenzaTestamento({ coniuge: true, figli: 0, genitori: 1, fratelli: 2 });
  assert.equal(quota(q, 'genitori').totale, '1/4');
  assert.equal(quota(q, 'fratelli').totale, '1/12');
  assert.equal(quota(q, 'fratelli').ciascuno, '1/24');
  q = quoteSenzaTestamento({ coniuge: false, figli: 0, genitori: 1, fratelli: 3 });
  assert.equal(quota(q, 'genitori').totale, '1/2', 'per capi sarebbe 1/4: ai genitori spetta almeno la metà');
  assert.equal(quota(q, 'fratelli').ciascuno, '1/6');
  q = quoteSenzaTestamento({ coniuge: false, figli: 0, genitori: 2, fratelli: 1 });
  assert.equal(quota(q, 'genitori').totale, '2/3', 'per capi supera la metà');
  q = quoteSenzaTestamento({ coniuge: true, figli: 0, genitori: 0, fratelli: 0 });
  assert.equal(quota(q, 'coniuge').totale, '1');
});

test('casi complessi: figli premorti, fratelli unilaterali, nessun parente stretto → notaio o avvocato', () => {
  assert.equal(quoteSenzaTestamento({ coniuge: true, figli: 1, figli_premorti: true }).complesso, true);
  assert.equal(quoteSenzaTestamento({ figli: 0, genitori: 0, fratelli: 1, fratelli_unilaterali: true }).complesso, true);
  const q = quoteSenzaTestamento({ coniuge: false, figli: 0, genitori: 0, fratelli: 0 });
  assert.equal(q.complesso, true);
  assert.equal(q.righe.length, 0);
  assert.deepEqual(quoteSenzaTestamento({ coniuge: true }).mancano, ['figli']);
  const e = v({ ...BASE, figli_premorti: true });
  assert.ok(e.professionista.length > 0);
});

test('legittima: coniuge e un figlio 1/3 ciascuno; coniuge e più figli 1/4 e 1/2; solo genitori 1/3; fratelli niente', () => {
  let l = legittima({ coniuge: true, figli: 1 });
  assert.equal(quota(l, 'coniuge').totale, '1/3');
  assert.equal(l.disponibile, '1/3');
  l = legittima({ coniuge: true, figli: 2 });
  assert.equal(quota(l, 'coniuge').totale, '1/4');
  assert.equal(quota(l, 'figli').ciascuno, '1/4');
  assert.equal(l.disponibile, '1/4');
  l = legittima({ coniuge: false, figli: 0, genitori: 2 });
  assert.equal(quota(l, 'genitori').totale, '1/3');
  l = legittima({ coniuge: true, figli: 0, genitori: 1 });
  assert.equal(quota(l, 'genitori').totale, '1/4');
  assert.equal(l.disponibile, '1/4');
  l = legittima({ coniuge: false, figli: 0, genitori: 0, fratelli: 3 });
  assert.equal(l.righe.length, 0);
  assert.equal(l.disponibile, '1');
  const e = v({ ...BASE, testamento: 'si', testamento_tipo: 'olografo' });
  assert.equal(e.quote.tipo, 'legittima');
  assert.ok(e.passi.some((p) => /notaio/.test(p.titolo)), 'testamento olografo: va pubblicato da un notaio');
});

test('rinuncia: davanti a notaio o cancelliere, niente dichiarazione di successione, al tuo posto i tuoi figli', () => {
  const e = v({ ...BASE, intenzione: 'rinunciare', debiti: true, conti: true });
  assert.equal(e.dichiarazione.dovuta, false);
  assert.equal(scad(e, 'dichiarazione'), undefined);
  assert.ok(e.voci.some((x) => /tuoi figli/.test(x.titolo)));
  assert.ok(e.passi.some((p) => p.titolo === 'Firma la rinuncia' && /cancelleria/.test(p.dove)));
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.fonti.some((f) => /art\. 519/.test(f.titolo)));
});

test('minori o incapaci: beneficio d\'inventario obbligatorio e autorizzazione del giudice tutelare o del notaio', () => {
  const e = v({ ...BASE, minori: true });
  assert.match(e.verdetto.titolo, /beneficio d'inventario/);
  assert.ok(e.voci.some((x) => /minori/.test(x.titolo)));
  assert.ok(e.passi.some((p) => /autorizzazione/.test(p.titolo)));
  assert.ok(e.fonti.some((f) => /artt\. 471 e 472/.test(f.titolo)));
  assert.ok(e.fonti.some((f) => /149\/2022/.test(f.titolo)));
});

test('esonero: coniuge e figli, 100.000 euro o meno, niente immobili; un euro in più o una casa e la dichiarazione serve', () => {
  const s = { ...BASE, immobili: false, conti: true };
  let e = v({ ...s, altri_beni: 100000 });
  assert.equal(e.dichiarazione.dovuta, false);
  assert.ok(e.lettere.includes('esonero'));
  assert.equal(e.verdetto.titolo, 'La dichiarazione di successione non è obbligatoria');
  e = v({ ...s, altri_beni: 100001 });
  assert.equal(e.dichiarazione.dovuta, true);
  e = v({ ...s, immobili: true, altri_beni: 1000 });
  assert.equal(e.dichiarazione.dovuta, true);
  e = v({ ...s, testamento: 'no', coniuge: false, figli: 0, genitori: 0, fratelli: 2, legame: 'fratello', altri_beni: 5000 });
  assert.equal(e.dichiarazione.dovuta, true, 'eredi fratelli: niente esonero');
  e = v({ ...s });
  assert.equal(e.dichiarazione.dovuta, null);
  assert.ok(e.voci.some((x) => x.dato === 'altri_beni'));
});

test('valore catastale: rendita × 1,05 × 110/120; terreni reddito dominicale × 1,25 × 90', () => {
  const c = valoreCatastale({ rendita_prima_casa: 1000, rendita_abitazioni: 100, rendita_uffici: 1000, rendita_negozi: 1000, rendita_b: 100, reddito_dominicale: 100 });
  const val = (campo) => c.voci.find((x) => x.campo === campo).valore;
  assert.equal(val('rendita_prima_casa'), 115500);
  assert.equal(val('rendita_abitazioni'), 12600);
  assert.equal(val('rendita_uffici'), 63000);
  assert.equal(val('rendita_negozi'), 42840);
  assert.equal(val('rendita_b'), 17640);
  assert.equal(val('reddito_dominicale'), 11250);
  assert.equal(c.prima_casa, 115500);
});

test('imposte ipotecaria e catastale: 2% e 1% con minimo 200; prima casa 200 + 200', () => {
  assert.deepEqual(impostePerImmobili(100000, 0), { ipotecaria: 2000, catastale: 1000, totale: 3000 });
  assert.deepEqual(impostePerImmobili(5000, 0), { ipotecaria: 200, catastale: 200, totale: 400 });
  assert.deepEqual(impostePerImmobili(0, 90000), { ipotecaria: 200, catastale: 200, totale: 400 });
  assert.deepEqual(impostePerImmobili(100000, 90000), { ipotecaria: 2200, catastale: 1200, totale: 3400 });
});

test('calcolo completo: fratelli eredi di 2 case e conti, spese del funerale fino a 1.032,91 euro', () => {
  const q = quoteSenzaTestamento({ coniuge: false, figli: 0, genitori: 0, fratelli: 2 });
  const c = calcolaImposta({ rendita_abitazioni: 1000, altri_beni: 200000, spese_funerarie: 5000, legame: 'fratello', quote: q.righe });
  assert.equal(c.immobili.totale, 126000);
  assert.equal(c.funerale_dedotto, 1032.91);
  assert.equal(c.netto, 324967.09);
  const tu = c.tua;
  assert.equal(tu.valore, 162483.55);
  assert.equal(tu.imposta, Math.round((162483.55 - 100000) * 0.06));
  assert.equal(c.ipocatastali.ipotecaria, 2520);
  assert.equal(c.ipocatastali.catastale, 1260);
  assert.equal(c.rate, 8);
  const e = v({ ...BASE, legame: 'fratello', coniuge: false, figli: 0, genitori: 0, fratelli: 2, immobili: true, rendita_abitazioni: 1000, altri_beni: 200000, spese_funerarie: 5000 });
  assert.equal(e.calcolo.tua.imposta, tu.imposta);
  assert.ok(scad(e, 'imposta'));
});

test('quota indicata a mano con il testamento', () => {
  const e = v({ ...BASE, testamento: 'si', testamento_tipo: 'notaio', legame: 'altro', altri_beni: 50000, quota_percento: 50 });
  assert.equal(e.calcolo.tua.valore, 25000);
  assert.equal(e.calcolo.tua.imposta, 2000);
  assert.equal(e.dichiarazione.dovuta, true, 'erede estraneo: niente esonero');
});

test('dichiarazione scaduta: tono negativo e invito a metterti in regola', () => {
  const e = v({ ...BASE, data_decesso: '2025-06-01', immobili: true, debiti: false });
  assert.equal(e.verdetto.tono, 'no');
  assert.ok(scad(e, 'dichiarazione').scaduta);
});

test('banca, pensione, auto, utenze: passi e collegamenti agli altri strumenti', () => {
  const e = v({ ...BASE, legame: 'coniuge', conti: true, veicoli: true });
  assert.ok(e.passi.some((p) => /banca/.test(p.titolo) && p.lettera === 'banca'));
  assert.ok(e.passi.some((p) => /superstiti/.test(p.titolo) && p.link === 'mi-spetta'));
  assert.ok(e.passi.some((p) => /PRA/.test(p.titolo)));
  assert.ok(e.collegamenti.some((c) => c.strumento === 'disdette'));
  assert.ok(e.lettere.includes('banca'));
});

test('testo semplice, fonti e lettere', () => {
  const e = v({ ...BASE, immobili: true, conti: true, rendita_prima_casa: 800, prima_casa: true, altri_beni: 60000 });
  const t = testo(e);
  assert.match(t, /Scadenze:/);
  assert.match(t, /Quote senza testamento:/);
  assert.match(t, /non un parere legale/);
  assert.ok(!/Claude|Anthropic/.test(t));
  assert.ok(e.fonti.length > 10);
  assert.ok(e.fonti.every((f) => f.url.startsWith('https://')));
  const r = { nome: 'Mario Rossi', defunto: 'Anna Bianchi', data_decesso: '2026-10-10', legame: 'figlio', banca: 'Banca X' };
  assert.match(lettera('banca', r), /art\. 119, comma 4/);
  assert.match(lettera('banca', r), /non costituisce accettazione/);
  assert.match(lettera('esonero', r), /art\. 28, comma 7/);
  assert.match(lettera('esonero', r), /10 ottobre 2026/);
  assert.match(oggetto('banca', r), /Anna Bianchi/);
  assert.equal(lettera('altro', r), '');
});

test('domande: id unici, ogni sezione esiste, legami e situazione dal questionario', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  const sez = new Set(SEZIONI.map((s) => s.id));
  assert.ok(DOMANDE.every((d) => sez.has(d.sezione)));
  assert.equal(Object.keys(LEGAMI).length, 7);
  const s = situazione({ debiti_ns: 'non_so', genitori: '2' });
  assert.equal(s.debiti, 'non_so');
  assert.equal(s.genitori, 2);
  assert.equal(situazione({ debiti_ns: 'si' }).debiti, true);
});

test('dati preparati: fonti.js uguale a fonti.json, importi verificati, URL ufficiali', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(DATI.verificato, json.verificato_il);
  assert.equal(VERIFICATO, '2026-12-05');
  assert.deepEqual(Object.keys(DATI.regole).sort(), json.regole.map((r) => r.id).sort());
  const R = DATI.regole;
  assert.deepEqual(R.aliquote.franchigie, { coniuge_retta: 1000000, fratelli: 100000, disabile: 1500000 });
  assert.deepEqual(R.aliquote.aliquote, { coniuge_retta: 0.04, fratelli: 0.06, parenti: 0.06, altri: 0.08 });
  assert.equal(R.esonero.soglia, 100000);
  assert.equal(R.termine_12_mesi.mesi, 12);
  assert.equal(R.pagamento_90.giorni, 90);
  assert.equal(R.possesso_3_mesi.mesi, 3);
  assert.equal(R.prescrizione_10.anni, 10);
  assert.equal(R.spese_deducibili.massimo_funerale, 1032.91);
  for (const r of json.regole) {
    assert.ok(r.testo && r.norma?.titolo, r.id);
    assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|www\.inps\.it|www\.arera\.it)\//, r.id);
    assert.ok(!/agenziaentrate/.test(JSON.stringify(r)), 'il sito dell\'Agenzia delle Entrate non è stato letto: non va citato');
  }
  assert.ok(Object.keys(FONTI).length === json.regole.length);
});
