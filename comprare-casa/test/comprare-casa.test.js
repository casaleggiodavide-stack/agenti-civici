// Comprare casa: imposte con e senza prima casa, prezzo-valore, IVA, requisiti, scadenze, credito,
// Fondo di garanzia Consap, mutuo, provvigione, testi pronti e fonti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  imposte, confrontoImposte, valoreCasa, requisitiPrimaCasa, esitoRequisiti, creditoImposta, fondoGaranzia,
  interessiPrimoAnno, detrazioneInteressi, sostitutivaMutuo, mediazione, valutaAcquisto, testo, alla, euro,
  FONTI, VERIFICATO, CONTROLLI, TOOL_MCP,
} from '../src/regole.js';
import { valoreCatastale } from '../../eredita/src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { letteraVenditore, promemoriaNotaio } from '../src/documento.js';

const OGGI = '2026-12-13';
const BASE = { venditore: 'privato', prezzo: 220000, categoria: 'A/2', rendita: 650, prima_casa: true, residenza: 'gia', altra_casa_comune: false, altra_casa_agevolata: false };

test('registro dal privato: 2% prima casa, 9% altrimenti, ipotecaria e catastale 50 euro', () => {
  const con = imposte({ venditore: 'privato', prezzo: 200000, prima_casa: true });
  assert.equal(con.regime, 'registro');
  assert.equal(con.registro, 4000);
  assert.equal(con.ipotecaria + con.catastale, 100);
  assert.equal(con.totale, 4100);
  const senza = imposte({ venditore: 'privato', prezzo: 200000, prima_casa: false });
  assert.equal(senza.registro, 18000);
  assert.equal(senza.totale, 18100);
  assert.equal(confrontoImposte({ venditore: 'privato', prezzo: 200000 }).risparmio, 14000);
});

test('minimo di 1.000 euro di registro anche con base bassa', () => {
  const x = imposte({ venditore: 'privato', prezzo: 30000, prima_casa: true });
  assert.equal(x.registro, 1000, '2% di 30.000 = 600, si paga 1.000');
  assert.equal(x.minimo_applicato, true);
  assert.equal(x.totale, 1100);
  const y = imposte({ venditore: 'privato', prezzo: 50000, prima_casa: true });
  assert.equal(y.registro, 1000, 'esattamente 1.000');
  assert.equal(y.minimo_applicato, false);
});

test('prezzo-valore: usa valoreCatastale di eredita/ (110 prima casa, 120 altre), con le pertinenze', () => {
  assert.equal(valoreCasa({ rendita: 650, prima_casa: true }).valore, valoreCatastale({ rendita_prima_casa: 650 }).totale);
  assert.equal(valoreCasa({ rendita: 650, prima_casa: true }).valore, 75075);
  assert.equal(valoreCasa({ rendita: 650, prima_casa: false }).valore, 81900);
  assert.equal(valoreCasa({ rendita: 600, rendita_pertinenze: 100, prima_casa: true }).valore, 80850);
  const pv = imposte({ ...BASE, prezzo_valore: true });
  assert.equal(pv.base_tipo, 'catastale');
  assert.equal(pv.registro, 1502);
  assert.equal(pv.totale, 1602);
  assert.equal(imposte({ ...BASE, prima_casa: false, prezzo_valore: true }).totale, 7471);
  assert.equal(imposte({ venditore: 'privato', prima_casa: true, prezzo_valore: true }).manca, 'rendita');
});

test('dall\'impresa con IVA: 4% prima casa, 10% altrimenti, 22% A/1-A/8-A/9; tre imposte fisse da 200 euro', () => {
  const p = imposte({ venditore: 'impresa_iva', prezzo: 300000, prima_casa: true });
  assert.equal(p.iva, 12000);
  assert.equal(p.registro + p.ipotecaria + p.catastale, 600);
  assert.equal(p.totale, 12600);
  assert.equal(imposte({ venditore: 'impresa_iva', prezzo: 300000, prima_casa: false }).iva, 30000);
  const l = imposte({ venditore: 'impresa_iva', prezzo: 300000, prima_casa: true, lusso: true });
  assert.equal(l.aliquota, 22, 'le case di lusso non hanno il 4%');
  assert.equal(confrontoImposte({ venditore: 'impresa_iva', prezzo: 300000, lusso: true }).con, null);
  // il prezzo-valore non vale con l'IVA
  assert.equal(imposte({ venditore: 'impresa_iva', prezzo: 300000, prima_casa: true, rendita: 500, prezzo_valore: true }).base_tipo, 'prezzo');
  // impresa senza IVA: registro come da privato
  assert.equal(imposte({ venditore: 'impresa_esente', prezzo: 200000, prima_casa: true }).totale, 4100);
});

test('requisiti della nota II-bis: categoria, residenza, altra casa nel Comune, casa già agevolata', () => {
  assert.equal(esitoRequisiti(requisitiPrimaCasa(BASE)), 'si');
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ ...BASE, categoria: 'A/8' })), 'no');
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ ...BASE, residenza: 'no' })), 'no');
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ ...BASE, residenza: 'entro18' })), 'forse');
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ ...BASE, altra_casa_comune: true })), 'no');
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ ...BASE, altra_casa_agevolata: true })), 'no');
  const due = requisitiPrimaCasa({ ...BASE, altra_casa_agevolata: true, vendo_vecchia: true });
  assert.equal(esitoRequisiti(due), 'forse');
  assert.match(due.find((x) => x.id === 'agevolata').spiegazione, /entro due anni/);
  // la vecchia casa agevolata nello stesso Comune non conta se la vendi entro due anni (comma 4-bis)
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ ...BASE, altra_casa_comune: true, altra_casa_agevolata: true, vendo_vecchia: true })), 'forse');
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ ...BASE, altra_casa_comune: true, altra_casa_agevolata: true, vendo_vecchia: false })), 'no');
  assert.equal(esitoRequisiti(requisitiPrimaCasa({ prima_casa: true })), 'dato');
  const pert = requisitiPrimaCasa({ ...BASE, pertinenza: true, pertinenze_stessa_categoria: true }).find((x) => x.id === 'pertinenze');
  assert.match(pert.spiegazione, /una sola pertinenza per categoria/);
});

test('scadenze dal rogito: 18 mesi per la residenza, 2 anni per la vecchia casa, 5 anni, fine mese', () => {
  const e = valutaAcquisto({ ...BASE, residenza: 'entro18', altra_casa_agevolata: true, vendo_vecchia: true, data_rogito: '2027-08-31', mutuo: 150000 }, { oggi: OGGI });
  const s = Object.fromEntries(e.scadenze.map((x) => [x.id, x.data]));
  assert.equal(s.residenza, '2029-02-28', '31 agosto + 18 mesi = 28 febbraio');
  assert.equal(s.vendita, '2029-08-31');
  assert.equal(s.cinque_anni, '2032-08-31');
  assert.equal(s.abitazione, '2028-08-31');
  const p = valutaAcquisto({ ...BASE, data_preliminare: '2026-12-05', caparra: 20000, tipo_caparra: 'confirmatoria' }, { oggi: OGGI });
  const reg = p.scadenze.find((x) => x.id === 'registrazione');
  assert.equal(reg.data, '2027-01-04');
  assert.equal(p.preliminare.imposta, 300, '200 euro + 0,5% di 20.000');
  assert.equal(p.voci.find((v) => v.id === 'caparra').titolo, 'Caparra confirmatoria');
});

test('credito d\'imposta: entro un anno dalla vendita, fino all\'imposta nuova', () => {
  const c = creditoImposta({ imposta_pagata_prima: 3000, imposta_nuova: 1502, data_vendita: '2026-03-10', data_rogito: '2027-03-10' });
  assert.equal(c.esito, 'si', 'il giorno esatto dopo un anno è ancora in tempo');
  assert.equal(c.importo, 1502, 'non oltre l\'imposta dovuta sul nuovo acquisto');
  assert.equal(creditoImposta({ data_vendita: '2026-03-10', data_rogito: '2027-03-11' }).esito, 'no');
  assert.equal(creditoImposta({ data_vendita: '2026-03-10' }).entro, '2027-03-10');
  assert.equal(creditoImposta({ data_vendita: '2027-05-10', data_rogito: '2027-02-01' }).esito, 'forse', 'compra prima di vendere: prassi da controllare');
  // nell'esito: si scala dal registro del rogito
  const e = valutaAcquisto({ ...BASE, prezzo_valore: true, venduta_agevolata: true, data_vendita: '2026-06-01', imposta_pagata_prima: 900, data_rogito: '2027-01-20' }, { oggi: OGGI });
  assert.equal(e.credito.importo, 900);
  assert.ok(e.righe.some(([n, v]) => /Credito/.test(n) && v === -900));
  // niente credito se il nuovo acquisto non è prima casa
  assert.equal(valutaAcquisto({ ...BASE, prima_casa: false, venduta_agevolata: true, data_vendita: '2026-06-01' }, { oggi: OGGI }).credito.esito, 'no');
});

test('Fondo prima casa Consap: 50%, 80% con ISEE e mutuo oltre l\'80%, famiglie numerose 80-85-90%, disabili, esclusioni', () => {
  const g = (d, oggi = OGGI) => fondoGaranzia({ prezzo: 200000, mutuo: 170000, ...d }, { oggi });
  assert.equal(g({ categoria: 'under36', isee: 30000 }).percentuale, 80);
  assert.equal(g({ categoria: 'under36', isee: 30000 }).garanzia, 136000);
  assert.equal(g({ categoria: 'under36', isee: 30000, mutuo: 150000 }).percentuale, 50, '75% del prezzo: niente garanzia elevata');
  assert.equal(g({ categoria: 'under36', isee: 30000, mutuo: 150000, oneri: 0 }).ltv, 75);
  assert.equal(g({ categoria: 'coppia', isee: 45000 }).percentuale, 50);
  assert.equal(g({ categoria: 'under36' }).esito, 'forse');
  assert.equal(g({ categoria: 'numerosa', figli_under21: 3, isee: 40000 }).percentuale, 80);
  assert.equal(g({ categoria: 'numerosa', figli_under21: 4, isee: 45000 }).percentuale, 85);
  assert.equal(g({ categoria: 'numerosa', figli_under21: 6, isee: 50000 }).percentuale, 90);
  assert.equal(g({ categoria: 'numerosa', figli_under21: 4, isee: 46000 }).esito, 'no', 'oltre la soglia ISEE non si è nella categoria');
  assert.equal(g({ categoria: 'numerosa', figli_under21: 2, isee: 20000 }).esito, 'no');
  assert.equal(g({ categoria: 'disabile', isee: 39000, mutuo: 100000 }).percentuale, 80, 'per i disabili niente soglia dell\'80% del prezzo');
  assert.equal(g({ categoria: 'disabile', isee: 39000 }, '2026-07-01').esito, 'no', 'prima del 3 agosto 2026');
  assert.equal(g({ categoria: 'under36', isee: 30000, mutuo: 260000, prezzo: 300000 }).esito, 'no', 'oltre 250.000 euro');
  assert.equal(g({ categoria: 'under36', proprietario_altri: true }).esito, 'no');
  assert.equal(g({ categoria: 'under36', isee: 30000, eta: 36 }).esito, 'no');
  assert.equal(g({ categoria: 'nessuna' }).esito, 'no');
  assert.equal(g({ categoria: 'under36', isee: 30000 }, '2028-01-10').percentuale, 50, 'dal 2028 la garanzia elevata finisce, salvo proroga');
});

test('mutuo: rata e interessi del primo anno, detrazione del 19% fino a 4.000 euro, imposta sostitutiva', () => {
  const ip = interessiPrimoAnno(180000, 3, 25);
  assert.equal(ip.rata, 853.58);
  assert.ok(ip.interessi > 5300 && ip.interessi < 5340, String(ip.interessi));
  assert.equal(detrazioneInteressi(ip.interessi).detrazione, 760, 'tetto di 4.000 euro: 760 euro');
  assert.equal(detrazioneInteressi(2000).detrazione, 380);
  assert.equal(interessiPrimoAnno(120000, 0, 20).interessi, 0);
  assert.equal(interessiPrimoAnno(120000, 3, null), null);
  assert.equal(sostitutivaMutuo(180000, true).imposta, 450);
  assert.equal(sostitutivaMutuo(180000, false).imposta, 3600);
  // detrazione solo se la casa è abitazione principale con l'agevolazione
  const no = valutaAcquisto({ ...BASE, prima_casa: false, mutuo: 180000, tasso: 3, durata: 25 }, { oggi: OGGI });
  assert.equal(no.mutuo.detrazione, null);
  assert.equal(no.mutuo.sostitutiva.aliquota, 2);
});

test('agenzia: provvigione più IVA al 22%, detrazione del 19% fino a 1.000 euro solo per l\'abitazione principale', () => {
  const m = mediazione({ prezzo: 200000, percento: 3, abitazione_principale: true });
  assert.equal(m.netto, 6000);
  assert.equal(m.lordo, 7320);
  assert.equal(m.detrazione, 190);
  assert.equal(mediazione({ importo: 700, abitazione_principale: true }).detrazione, 162.26, '19% di 854 euro con IVA');
  assert.equal(mediazione({ prezzo: 200000, percento: 3, abitazione_principale: false }).detrazione, 0);
  assert.equal(mediazione({ prezzo: 200000 }), null);
});

test('valutaAcquisto: verdetto, conto totale, under 36 scaduto, avvertenza dal 2027 e legge di bilancio', () => {
  const e = valutaAcquisto({ ...BASE, prezzo_valore: true, data_rogito: '2027-03-15', mutuo: 180000, tasso: 3, durata: 25, eta: 31, categoria_fondo: 'under36', isee: 28000, provvigione_percento: 3, notaio_preventivo: 2500 }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /1\.602 euro/);
  assert.equal(e.totale, 1502 + 100 + 450 + 8052 + 2500);
  assert.equal(e.under36.esito, 'no');
  assert.match(e.under36.testo, /31 dicembre 2023/);
  assert.equal(e.mutuo.fondo.percentuale, 80);
  assert.ok(e.avvertenze.some((a) => /1° gennaio 2027/.test(a.titolo)));
  assert.ok(e.avvertenze.some((a) => /Legge di bilancio 2027/.test(a.titolo)));
  assert.ok(e.fonti.some((f) => f.id === 'tu2027'));
  assert.equal(e.controlli.length, CONTROLLI.length);
  // dati mancanti: «serve un dato», nessuna ipotesi
  assert.equal(valutaAcquisto({}, { oggi: OGGI }).verdetto.tono, 'neutro');
  assert.equal(valutaAcquisto({ venditore: 'privato' }, { oggi: OGGI }).verdetto.dato, 'prezzo');
  assert.equal(valutaAcquisto({ prezzo: 100000 }, { oggi: OGGI }).verdetto.dato, 'venditore');
  // requisito mancante: niente agevolazione
  const no = valutaAcquisto({ ...BASE, altra_casa_comune: true }, { oggi: OGGI });
  assert.equal(no.verdetto.tono, 'no');
  assert.equal(no.scelto.aliquota, 9);
  // il prezzo-valore proposto quando conviene
  const pv = valutaAcquisto(BASE, { oggi: OGGI });
  assert.match(pv.voci.find((v) => v.id === 'prezzo_valore').testo, /1\.602 euro/);
});

test('testo semplice, tool MCP, testi pronti senza dati personali', () => {
  const e = valutaAcquisto({ ...BASE, prezzo_valore: true, mutuo: 150000, tasso: 3, durata: 20 }, { oggi: OGGI });
  const t = testo(e);
  assert.match(t, /registro 2% su 75\.075 euro \(valore catastale\) = 1\.502 euro/);
  assert.match(t, /Controlli prima del rogito/);
  assert.equal(TOOL_MCP.nome, 'comprare_casa_tasse');
  assert.match(TOOL_MCP.esegui(BASE, OGGI), /Imposte/);
  assert.equal(alla(80), 'all\'80%');
  assert.equal(alla(2), 'al 2%');
  assert.equal(euro(1234.5), '1.234,50 euro');
  const l = letteraVenditore({ caparra: 10000 });
  assert.match(l, /\[Nome e cognome\]/);
  assert.match(l, /amministratore di condominio/);
  assert.match(l, /confirmatoria o penitenziale/);
  const n = promemoriaNotaio(e);
  assert.match(n, /prezzo-valore/);
  assert.match(n, /0,25%/);
});

test('domande: sezioni valide, segnaposto realistici nei campi numerici, opzioni coerenti con le regole', () => {
  const ids = new Set(DOMANDE.map((d) => d.id));
  assert.equal(ids.size, DOMANDE.length);
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (d.tipo === 'numero' || d.tipo === 'euro') assert.match(d.segnaposto || '', /^es\. \d/, d.id);
  }
  for (const id of ['venditore', 'prezzo', 'categoria', 'rendita', 'prima_casa', 'residenza', 'mutuo', 'categoria_fondo', 'isee']) assert.ok(ids.has(id), id);
  const vis = (id, r) => { const d = DOMANDE.find((x) => x.id === id); return !d.visibile || d.visibile(r); };
  assert.equal(vis('rendita', { venditore: 'impresa_iva' }), false);
  assert.equal(vis('residenza', { prima_casa: true }), true);
  assert.equal(vis('residenza', { prima_casa: false }), false);
  assert.equal(vis('figli_under21', { mutuo: 100000, categoria_fondo: 'numerosa' }), true);
});

test('dati: fonti.json coincide con le fonti del codice, tutte su siti ufficiali e verificate', () => {
  const dati = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(dati.verificato_il, VERIFICATO);
  assert.deepEqual(dati.fonti.map((f) => f.id).sort(), Object.keys(FONTI).sort());
  for (const f of dati.fonti) {
    assert.equal(f.url, FONTI[f.id].url, f.id);
    assert.ok(f.controllato.length > 40, f.id);
    assert.match(f.url, /^https:\/\/(www\.normattiva\.it|www\.consap\.it|www\.agenziaentrate\.gov\.it)\//, f.id);
  }
  assert.ok(dati.robots['www.agenziaentrate.gov.it'].includes('bloccato'));
  assert.ok(dati.robots['www.consap.it'].includes('PDF'));
  assert.ok(dati.da_verificare_a_mano.length >= 3);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<title>Comprare casa: tasse e controlli<\/title>/);
  assert.doesNotMatch(html, /border-left/);
  assert.doesNotMatch(html, /alberiperilfuturo/);
});
