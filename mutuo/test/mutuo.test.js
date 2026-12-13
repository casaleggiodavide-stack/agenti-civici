import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rata, piano, confronto, versamento, sogliaUsura, controlloUsura, giorniLavorativiDopo, penaleSurroga, rimborsoPolizza, mesiOFrazione, valutaMutuo, testo, tassoAttuale, FONTI, SOGLIE } from '../src/regole.js';
import { DOMANDE } from '../src/domande.js';
import { lettera, documentiSospensione } from '../src/documento.js';

const OGGI = '2026-12-13';
const quasi = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} invece di ${b}`);

test('rata alla francese: 100.000 € al 3% per 20 anni = 554,60 €; tasso zero = capitale diviso le rate', () => {
  quasi(rata(100000, 3, 240, 12), 554.60);
  quasi(rata(120000, 0, 240, 12), 500);
  quasi(rata(100000, 4, 40, 2), 3655.57); // semestrale, 20 anni
  assert.equal(rata(0, 3, 240), null);
});

test('piano: il debito si chiude all\'ultima rata e capitale + interessi = totale pagato', () => {
  const p = piano(100000, 3, 240, 12);
  assert.equal(p.righe.length, 240);
  assert.equal(p.righe.at(-1).residuo, 0);
  quasi(p.righe.reduce((s, x) => s + x.capitale, 0), 100000, 0.5);
  quasi(p.capitale + p.interessi, p.totale, 0.05);
  assert.equal(p.perAnno.length, 20);
  assert.equal(p.perAnno[0].rate, 12);
  quasi(p.righe[0].interessi, 250); // 100.000 × 3% / 12
});

test('variabile: tasso = indice + spread; manca lo spread → serve un dato', () => {
  assert.equal(tassoAttuale({ tipo_tasso: 'variabile', valore_indice: 2.05, spread: 1.2 }).tasso, 3.25);
  assert.equal(tassoAttuale({ tipo_tasso: 'variabile', valore_indice: 2.05 }).manca, 'spread');
  const e = valutaMutuo({ obiettivo: 'conti', capitale_residuo: 100000, anni_residui: 20, tipo_tasso: 'variabile', valore_indice: 2.05 }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.voci.some((v) => v.dato === 'spread'));
});

test('confronto surroga: tasso più basso, stessa durata → risparmio = differenza dei totali meno i costi', () => {
  const c = confronto({ capitale: 120000, tasso: 3.25, n: 216, tassoNuovo: 2.9, costi: 300 });
  assert.ok(c.risparmio > 0);
  quasi(c.risparmio, c.attuale.totale - c.nuovo.totale - 300, 0.02);
  assert.equal(c.stessaDurata, true);
  const peggio = confronto({ capitale: 120000, tasso: 3, n: 216, tassoNuovo: 3, nNuovo: 300 });
  assert.ok(peggio.risparmio < 0, 'allungando la durata gli interessi totali salgono');
});

test('versamento anticipato: con la stessa rata finisce prima, con la stessa durata la rata scende; tutto = estinzione', () => {
  const d = versamento({ capitale: 120000, tasso: 3, n: 216, importo: 20000, modo: 'durata' });
  assert.ok(d.rateInMeno > 0 && d.interessiRisparmiati > 0);
  assert.equal(d.dopo.rata, d.prima.rata);
  const r = versamento({ capitale: 120000, tasso: 3, n: 216, importo: 20000, modo: 'rata' });
  assert.equal(r.dopo.n, 216);
  quasi(r.dopo.rata, rata(100000, 3, 216), 0.01);
  assert.ok(d.interessiRisparmiati > r.interessiRisparmiati, 'accorciare la durata fa risparmiare di più');
  assert.equal(versamento({ capitale: 50000, tasso: 3, n: 120, importo: 50000 }).totale, true);
});

test('soglia dell\'usura: trimestre giusto, categoria giusta, regola di legge', () => {
  const q4 = sogliaUsura('2026-12-13', 'fisso');
  assert.equal(q4.soglia, 9.65); // 4,52 × 1,25 + 4
  assert.equal(sogliaUsura('2026-12-13', 'variabile').soglia, 9.425);
  assert.equal(sogliaUsura('2003-05-10', 'variabile').categoria, 'unica'); // una sola categoria fino al 30/6/2004
  // il 2° trimestre 2011 è diviso: prima e dopo il 14 maggio (d.l. 70/2011)
  assert.equal(sogliaUsura('2011-05-13', 'fisso').soglia, 7.02);
  assert.equal(sogliaUsura('2011-05-14', 'fisso').soglia, 9.85);
  assert.equal(sogliaUsura('2027-01-15', 'fisso'), null);
});

test('controllo usura: conta la soglia della firma, un TAEG sopra è un segnale', () => {
  const s = controlloUsura({ taeg: 8.5, giorno: '2025-02-10', tipo: 'fisso' }); // soglia 8,2375
  assert.equal(s.esito, 'segnale');
  assert.equal(controlloUsura({ taeg: 6.1, giorno: '2012-02-10', tipo: 'fisso' }).esito, 'sotto');
  assert.equal(controlloUsura({ taeg: 6.1, giorno: '1996-01-01', tipo: 'fisso' }).esito, 'fuori');
  assert.equal(controlloUsura({ giorno: '2012-02-10', tipo: 'fisso' }).esito, 'dato');
  const e = valutaMutuo({ obiettivo: 'usura', data_stipula: '2025-02-10', taeg_contratto: 8.5, tipo_tasso_firma: 'fisso' }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'forse');
  assert.match(e.verdetto.titolo, /segnale/i);
  assert.equal(e.documento.tipo, 'documenti');
});

test('surroga: 30 giorni lavorativi senza sabati, domeniche e festivi; 1% per mese o frazione', () => {
  assert.equal(giorniLavorativiDopo('2026-09-01', 30).toISOString().slice(0, 10), '2026-10-13'); // il 4 ottobre è festivo dal 2026, ma è domenica
  assert.equal(giorniLavorativiDopo('2026-12-01', 30).toISOString().slice(0, 10), '2027-01-18'); // 8, 25, 26 dicembre, 1 e 6 gennaio esclusi
  assert.equal(mesiOFrazione('2026-10-13', '2026-10-14'), 1);
  assert.equal(mesiOFrazione('2026-10-13', '2026-12-13'), 2);
  assert.equal(mesiOFrazione('2026-10-13', '2026-12-14'), 3);
  assert.deepEqual(penaleSurroga({ richiesta: '2026-09-01', fine: '2026-12-13', valore: 120000 }), { termine: '2026-10-13', mesi: 2, importo: 2400 });
  assert.equal(penaleSurroga({ richiesta: '2026-09-01', fine: '2026-10-13', valore: 120000 }).mesi, 0);
  const e = valutaMutuo({ obiettivo: 'surroga', capitale_residuo: 120000, anni_residui: 18, tipo_tasso: 'fisso', tasso_fisso: 4, intestatario: 'persona', data_richiesta_surroga: '2026-09-01', colpa: 'vecchia' }, { oggi: OGGI });
  assert.equal(e.documento.tipo, 'reclamo');
  assert.match(e.verdetto.titolo, /2\.400/);
});

test('surroga di un\'impresa: le regole gratuite non valgono', () => {
  const e = valutaMutuo({ obiettivo: 'surroga', intestatario: 'impresa' }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'no');
});

test('estinzione: persona fisica e casa → niente penale; penale chiesta → reclamo; polizza → tetto pro rata', () => {
  const base = { obiettivo: 'estinzione', capitale_residuo: 64000, anni_residui: 11, tipo_tasso: 'fisso', tasso_fisso: 3.4, intestatario: 'persona', scopo: 'prima_casa' };
  const e = valutaMutuo(base, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.documento.tipo, 'conteggio');
  assert.equal(valutaMutuo({ ...base, penale_chiesta: true }, { oggi: OGGI }).documento.motivo, 'penale_estinzione');
  assert.equal(valutaMutuo({ ...base, intestatario: 'impresa' }, { oggi: OGGI }).verdetto.tono, 'forse');
  assert.deepEqual(rimborsoPolizza({ premio: 2400, anni: 20, inizio: '2016-03-15', fine: '2026-12-13' }), { mesiTotali: 240, mesiPassati: 128, mesiResidui: 112, massimo: 1120 });
  const p = valutaMutuo({ ...base, polizza: true, premio_polizza: 2400, anni_polizza: 20, data_stipula: '2016-03-15' }, { oggi: OGGI });
  assert.ok(p.numeri.some(([a, b]) => /polizza/.test(a) && /1\.120/.test(b)));
});

test('Fondo di solidarietà: requisiti, durata secondo i giorni, esclusioni', () => {
  const base = { obiettivo: 'sospensione', scopo: 'prima_casa', data_stipula: '2019-06-20', importo_originario: 185000, isee: 21500, ritardo_90: false, evento: 'riduzione_orario', giorni_evento: 160, data_evento: '2026-10-05' };
  const e = valutaMutuo(base, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /12 mesi/);
  assert.equal(e.documento.tipo, 'sospensione');
  assert.ok(e.scadenze.some((s) => s.data === '2029-10-05'));
  assert.match(valutaMutuo({ ...base, giorni_evento: 400 }, { oggi: OGGI }).verdetto.titolo, /18 mesi/);
  assert.match(valutaMutuo({ ...base, giorni_evento: 100, mesi_gia_sospesi: 4 }, { oggi: OGGI }).verdetto.titolo, /2 mesi/);
  assert.equal(valutaMutuo({ ...base, isee: 30001 }, { oggi: OGGI }).verdetto.tono, 'no');
  assert.equal(valutaMutuo({ ...base, importo_originario: 260000 }, { oggi: OGGI }).verdetto.tono, 'no');
  assert.equal(valutaMutuo({ ...base, scopo: 'ristrutturazione' }, { oggi: OGGI }).verdetto.tono, 'no');
  assert.equal(valutaMutuo({ ...base, data_stipula: '2026-03-01' }, { oggi: OGGI }).verdetto.tono, 'no', 'meno di un anno di ammortamento');
  assert.equal(valutaMutuo({ ...base, data_evento: '2023-11-01' }, { oggi: OGGI }).verdetto.tono, 'no', 'evento di più di tre anni fa');
  assert.equal(valutaMutuo({ ...base, evento: 'dimissioni' }, { oggi: OGGI }).verdetto.tono, 'no');
  assert.equal(valutaMutuo({ ...base, isee: undefined }, { oggi: OGGI }).verdetto.tono, 'dato');
});

test('rinegoziazione da variabile a fisso: nessun diritto per legge dopo il 31/12/2023', () => {
  const e = valutaMutuo({ obiettivo: 'rinegoziazione', capitale_residuo: 100000, anni_residui: 20, tipo_tasso: 'variabile', valore_indice: 2, spread: 1.5, tasso_offerto: 3.1, tipo_offerto: 'fisso' }, { oggi: OGGI });
  assert.ok(e.voci.some((v) => v.esito === 'no' && /variabile a fisso/.test(v.titolo)));
  assert.equal(FONTI.regole.rinegozia_scaduta.scaduta, '2023-12-31');
  assert.ok(e.confronto);
  assert.equal(e.documento.tipo, 'rinegoziazione');
});

test('reclamo: 60 giorni per la risposta, 12 mesi per l\'ABF', () => {
  const e = valutaMutuo({ obiettivo: 'reclamo', motivo_reclamo: 'polizza', data_reclamo: '2026-09-01', risposta: 'no' }, { oggi: OGGI });
  assert.deepEqual(e.scadenze.map((s) => s.data), ['2026-10-31', '2027-09-01']);
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.rimandi.some((r) => r.url === '../banca/'));
  assert.equal(valutaMutuo({ obiettivo: 'reclamo', motivo_reclamo: 'polizza' }, { oggi: OGGI }).documento.tipo, 'reclamo');
});

test('lettere: niente dati inventati, campi da completare evidenziati, checklist del Fondo per evento', () => {
  const r = { obiettivo: 'surroga', capitale_residuo: 120000, anni_residui: 18, tipo_tasso: 'fisso', tasso_fisso: 4, tasso_offerto: 2.9, intestatario: 'persona' };
  const e = valutaMutuo(r, { oggi: OGGI });
  const html = lettera(r, e);
  assert.match(html, /120-quater/);
  assert.match(html, /campo-vuoto/);
  assert.match(html, /2,9%/);
  assert.ok(documentiSospensione('invalidita').some((d) => /ASL/.test(d)));
  assert.equal(documentiSospensione('morte').length, 2);
});

test('testo semplice e domande coerenti con le regole', () => {
  const e = valutaMutuo({ obiettivo: 'conti', capitale_residuo: 100000, anni_residui: 20, tipo_tasso: 'fisso', tasso_fisso: 3 }, { oggi: OGGI });
  const t = testo(e);
  assert.match(t, /554,6/);
  assert.match(t, /non è un parere legale/);
  const ids = new Set(DOMANDE.map((d) => d.id));
  assert.equal(ids.size, DOMANDE.length, 'id ripetuti');
  for (const d of DOMANDE) if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto, `${d.id} senza segnaposto`);
});

test('dati preparati: tassi soglia completi dal 1997, senza buchi, calcolati con la regola di legge', () => {
  const t = SOGLIE.trimestri;
  assert.ok(t.length >= 200);
  assert.equal(t[0].dal, '1997-04-02');
  assert.ok(SOGLIE.ultimo >= '2026-12-31');
  for (const x of t) {
    const attesa = x.dal >= '2011-05-14' ? Math.min(x.tegm * 1.25 + 4, x.tegm + 8) : x.tegm * 1.5;
    quasi(x.soglia, attesa, 0.0001);
    assert.ok(['unica', 'fisso', 'variabile'].includes(x.categoria));
  }
  for (const giorno of ['1999-06-01', '2004-07-01', '2015-02-28', '2020-09-15', '2025-11-30']) assert.ok(sogliaUsura(giorno, 'variabile'), giorno);
  for (const [id, r] of Object.entries(FONTI.regole)) assert.ok(r.norma?.url?.startsWith('https://') && r.testo, id);
});
