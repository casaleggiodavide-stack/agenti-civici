import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  calcola, testo, contributiAC, contributiGS, irpefLorda, detrazioneAutonomo, acconti, giornoUtile,
  sogliaDipendente, startUp, gruppoAteco2007, GRUPPI, FONTI, VERIFICATO,
} from '../src/regole.js';
import { indice, cerca, voce, gruppoUnico } from '../src/ateco.js';
import { DOMANDE } from '../src/domande.js';
import { vociApertura, lista, calendarioStampabile } from '../src/documento.js';

const OGGI = '2026-12-13';
const BASE = { attivita_prima: false, prosecuzione: false, subentro: false, altro_reddito: 'nessuno', ex_datore: false, partecipazioni: false };
const leggiJson = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));

test('Gestione separata: 30.000 euro, coefficiente 78%, 26,07% di contributi e 5% di imposta', () => {
  const e = calcola({ ...BASE, gruppo: '8', previdenza: 'gestione_separata', ricavi: 30000, anno_inizio: 2027 }, { oggi: OGGI });
  assert.equal(e.conto.base, 23400);
  assert.equal(e.conto.contributi.totale, 6100.38);
  assert.equal(e.conto.imponibile, 17299.62);
  assert.equal(e.conto.aliquota, 5);
  assert.equal(e.conto.imposta, 864.98);
  assert.equal(e.conto.netto, 23034.64);
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.startUp.fino, 2031);
});

test('Gestione separata al 24% per chi è già dipendente o pensionato, e massimale di 122.295 euro', () => {
  assert.equal(contributiGS(10000, true).totale, 2400);
  assert.equal(contributiGS(200000).totale, Math.round(122295 * 26.07) / 100);
});

test('artigiani con la riduzione del 35%: contributo fisso 2.941,49 euro e 24% oltre il minimale di 18.808', () => {
  const c = contributiAC(26800, 'artigiani', true);
  assert.equal(c.fisso, 2941.49);
  assert.equal(c.eccedenza, 1246.75);
  assert.equal(c.totale, 4188.24);
  // senza riduzione, commercianti sotto il minimale: solo il fisso della circolare 14/2026
  assert.equal(contributiAC(10000, 'commercianti', false).totale, 4611.64);
  assert.equal(contributiAC(10000, 'artigiani', false).totale, 4521.36);
  // oltre 56.224 euro l'aliquota sale di un punto
  const alto = contributiAC(60000, 'artigiani', false);
  assert.equal(alto.eccedenza, Math.round(((56224 - 18808) * 0.24 + (60000 - 56224) * 0.25) * 100) / 100);
});

test('limite dello stipendio dell\'anno prima: 35.000 euro nel 2025-2026, 30.000 dal 2027; non conta se il lavoro è finito', () => {
  assert.equal(sogliaDipendente(2026), 35000);
  assert.equal(sogliaDipendente(2027), 30000);
  const r = { ...BASE, gruppo: '9', previdenza: 'gestione_separata', ricavi: 20000, altro_reddito: 'dipendente', reddito_dip: 32000, cessato: false };
  const e26 = calcola({ ...r, anno_inizio: 2026 }, { oggi: OGGI });
  assert.equal(e26.esclusioni.find((x) => x.id === 'dipendente').esito, 'no');
  const e27 = calcola({ ...r, anno_inizio: 2027 }, { oggi: OGGI });
  assert.equal(e27.esclusioni.find((x) => x.id === 'dipendente').esito, 'si');
  assert.equal(e27.possibile, false);
  assert.equal(e27.verdetto.tono, 'no');
  const finito = calcola({ ...r, anno_inizio: 2027, cessato: true }, { oggi: OGGI });
  assert.equal(finito.possibile, true);
  // la pensione conta e non «finisce»
  const pens = calcola({ ...r, anno_inizio: 2027, altro_reddito: 'pensione', reddito_dip: 31000 }, { oggi: OGGI });
  assert.equal(pens.esclusioni.find((x) => x.id === 'dipendente').esito, 'si');
});

test('ex datore di lavoro e partecipazioni escludono; la pratica obbligatoria no', () => {
  const r = { ...BASE, gruppo: '8', previdenza: 'gestione_separata', ricavi: 30000, anno_inizio: 2027 };
  assert.equal(calcola({ ...r, ex_datore: true }, { oggi: OGGI }).possibile, false);
  assert.equal(calcola({ ...r, ex_datore: true, pratica: true }, { oggi: OGGI }).possibile, true);
  assert.equal(calcola({ ...r, partecipazioni: true }, { oggi: OGGI }).possibile, false);
  const dato = calcola({ gruppo: '8', previdenza: 'gestione_separata', ricavi: 30000 }, { oggi: OGGI });
  assert.ok(dato.esclusioni.every((x) => x.esito === 'dato'));
});

test('il 5%: cinque anni dall\'apertura e solo con i tre requisiti; altrimenti 15% e il conto al 5% a parte', () => {
  assert.equal(startUp({ ...BASE, anno_inizio: 2021 }, 2026).esito, 'no');
  assert.equal(startUp({ ...BASE, anno_inizio: 2022 }, 2026).esito, 'si');
  assert.equal(startUp({ ...BASE, anno_inizio: 2027, prosecuzione: true }, 2027).esito, 'no');
  assert.equal(startUp({ ...BASE, anno_inizio: 2027, subentro: true, ricavi_precedente: 90000 }, 2027).esito, 'no');
  assert.equal(startUp({ ...BASE, anno_inizio: 2027, subentro: true, ricavi_precedente: 60000 }, 2027).esito, 'si');
  const e = calcola({ gruppo: '9', previdenza: 'gestione_separata', ricavi: 30000, anno_inizio: 2027 }, { oggi: OGGI });
  assert.equal(e.startUp.esito, 'dato');
  assert.equal(e.conto.aliquota, 15);
  assert.ok(e.conto5.imposta < e.conto.imposta);
});

test('soglie: tra 85.000 e 100.000 si esce l\'anno dopo, oltre 100.000 subito; il primo anno conta l\'incasso dei mesi', () => {
  const r = { ...BASE, gruppo: '8', previdenza: 'gestione_separata', anno_inizio: 2024 };
  const a = calcola({ ...r, ricavi: 92000 }, { oggi: OGGI });
  assert.equal(a.soglie.esito, 'anno_dopo');
  assert.equal(a.verdetto.tono, 'forse');
  assert.equal(a.aliquota, 5);
  assert.equal(a.calendario.filter((s) => /Imposta/.test(s.titolo)).length, 1);
  assert.ok(a.calendario.some((s) => /passi al regime ordinario/.test(s.testo)));
  const b = calcola({ ...r, ricavi: 101000 }, { oggi: OGGI });
  assert.equal(b.soglie.esito, 'uscita');
  assert.equal(b.possibile, false);
  assert.equal(b.calendario.length, 0);
  const c = calcola({ ...r, anno_inizio: 2027, mese_inizio: '7', ricavi: 180000 }, { oggi: OGGI });
  assert.equal(c.soglie.incassoAnno, 90000);
  assert.equal(c.soglie.esito, 'anno_dopo');
});

test('IRPEF a scaglioni 2026 e detrazione per lavoro autonomo (TUIR artt. 11 e 13)', () => {
  assert.equal(irpefLorda(60000), 18000);
  assert.equal(irpefLorda(28000), 6440);
  assert.equal(detrazioneAutonomo(5000), 1265);
  assert.equal(detrazioneAutonomo(11000), 1077.96);
  assert.equal(detrazioneAutonomo(12000), 1093.99);
  assert.equal(detrazioneAutonomo(28000), 500);
  assert.equal(detrazioneAutonomo(60000), 0);
});

test('confronto con l\'ordinario alla pari: stesse spese, contributi sul reddito vero, IRPEF meno detrazione', () => {
  const e = calcola({ ...BASE, gruppo: '8', previdenza: 'gestione_separata', ricavi: 30000, spese: 3000, anno_inizio: 2027 }, { oggi: OGGI });
  const o = e.ordinario;
  assert.equal(o.reddito, 27000);
  assert.equal(o.contributi.totale, 7038.9);
  assert.equal(o.irpef, Math.round((irpefLorda(27000 - 7038.9) - detrazioneAutonomo(27000)) * 100) / 100);
  assert.equal(o.netto, Math.round((30000 - 3000 - 7038.9 - o.irpef) * 100) / 100);
  assert.equal(e.confronto.forfettario.netto, Math.round((30000 - 3000 - e.conto.contributi.totale - e.conto.imposta) * 100) / 100);
  // con uno stipendio in corso l'IRPEF in più si calcola sommando i redditi
  const d = calcola({ ...BASE, gruppo: '9', previdenza: 'gestione_separata', altra_copertura: true, ricavi: 10000, anno_inizio: 2026, altro_reddito: 'dipendente', reddito_dip: 30000, cessato: false }, { oggi: OGGI });
  assert.equal(d.ordinario.insieme, 30000);
  assert.equal(d.ordinario.detrazione, 0);
});

test('acconti: 50% e 50%, tutto a novembre se la prima rata non supera 103 euro, niente sotto 51,65 euro', () => {
  assert.deepEqual(acconti(864.98), { totale: 864.98, prima: 432.49, seconda: 432.49 });
  assert.deepEqual(acconti(150), { totale: 150, prima: 0, seconda: 150 });
  assert.deepEqual(acconti(50), { totale: 0, prima: 0, seconda: 0 });
});

test('date effettive: sabato e festivi slittano al primo giorno lavorativo', () => {
  assert.equal(giornoUtile('2027-06-30'), '2027-06-30');
  assert.equal(giornoUtile('2027-11-30'), '2027-11-30');
  assert.equal(giornoUtile('2029-06-30'), '2029-07-02');
  assert.equal(giornoUtile('2027-05-16'), '2027-05-17');
  assert.equal(giornoUtile('2026-05-16'), '2026-05-18'); // come nella circolare INPS 14/2026
});

test('calendario: nuova apertura 2027 con Gestione separata, saldo e primo acconto il 30 giugno 2028', () => {
  const e = calcola({ ...BASE, gruppo: '8', previdenza: 'gestione_separata', ricavi: 30000, anno_inizio: 2027, mese_inizio: '1' }, { oggi: OGGI });
  const giugno = e.calendario.find((s) => s.data === '2028-06-30' && /Imposta/.test(s.titolo));
  assert.equal(giugno.importo, 1297.47);
  const contr = e.calendario.find((s) => s.data === '2028-06-30' && /Gestione separata/.test(s.titolo));
  assert.equal(contr.importo, 8540.53);
  assert.ok(e.calendario.some((s) => s.data === '2028-11-30'));
  assert.ok(e.calendario.every((s) => !s.scaduta));
});

test('calendario: artigiana che apre a marzo 2027, prima rata sul minimale per un mese', () => {
  const e = calcola({ ...BASE, gruppo: '9', previdenza: 'artigiani', riduzione_35: true, ricavi: 38000, anno_inizio: 2027, mese_inizio: '3' }, { oggi: OGGI });
  const rata = e.calendario.find((s) => /rata 1 del 2027/.test(s.titolo));
  assert.equal(rata.data, '2027-05-17');
  assert.equal(rata.importo, Math.round((4513.92 / 12 * 0.65 + 0.62) * 100) / 100);
  assert.ok(e.calendario.some((s) => s.data === '2028-02-16'));
});

test('cassa professionale: senza i contributi della cassa il conto si ferma prima dei contributi', () => {
  const e = calcola({ ...BASE, gruppo: '8', previdenza: 'cassa', ricavi: 40000, anno_inizio: 2027 }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'neutro');
  assert.equal(e.conto.netto, null);
  const f = calcola({ ...BASE, gruppo: '8', previdenza: 'cassa', contributi_cassa: 5000, ricavi: 40000, anno_inizio: 2027 }, { oggi: OGGI });
  assert.equal(f.conto.imponibile, 40000 * 0.78 - 5000);
});

test('senza attività o ricavi: serve un dato, nessuna cifra inventata', () => {
  const e = calcola({}, { oggi: OGGI });
  assert.equal(e.conto, null);
  assert.equal(e.verdetto.tono, 'neutro');
  assert.equal(e.calendario.length, 0);
});

test('testo(esito) e documenti: conto, scadenze, avvertenza 2027, lista per aprire', () => {
  const r = { ...BASE, gruppo: '9', previdenza: 'commercianti', riduzione_35: true, ricavi: 45000, anno_inizio: 2027 };
  const e = calcola(r, { oggi: OGGI });
  const t = testo(e);
  assert.match(t, /Conto del forfettario/);
  assert.match(t, /d\.lgs\. 117\/2026/);
  assert.match(t, /bollo di 2 €/);
  assert.ok(vociApertura(r).some(([x]) => /ComUnica/.test(x)));
  assert.ok(vociApertura({ previdenza: 'gestione_separata' }).some(([x]) => /Gestione separata/.test(x)));
  assert.match(lista(r), /riduzione del 35%/);
  assert.match(calendarioStampabile(e), /Entro il/);
});

test('gruppi dell\'allegato 4 dai codici ATECO 2007', () => {
  assert.equal(gruppoAteco2007('10.71.10'), 1);
  assert.equal(gruppoAteco2007('47.81.01'), 3);
  assert.equal(gruppoAteco2007('47.89.01'), 4);
  assert.equal(gruppoAteco2007('47.11.10'), 2);
  assert.equal(gruppoAteco2007('46.18.99'), 6);
  assert.equal(gruppoAteco2007('68.31.00'), 5);
  assert.equal(gruppoAteco2007('62.01.00'), 9);
  assert.equal(gruppoAteco2007('74.10.21'), 8);
  assert.deepEqual(Object.values(GRUPPI).map((g) => g.coeff), [40, 40, 40, 54, 86, 62, 40, 78, 67]);
});

test('dati ATECO 2025 preparati: tutte le sottocategorie, gruppi coerenti con i codici 2022, ricerca', () => {
  const d = leggiJson('../dati/ateco.json');
  assert.match(d.licenza, /CC BY 4\.0/);
  assert.ok(d.voci.length > 1200, String(d.voci.length));
  for (const v of d.voci) {
    assert.match(v[0], /^\d\d\.\d\d\.\d\d$/);
    for (const g of v[2]) assert.ok(GRUPPI[g], `${v[0]}: gruppo ${g}`);
    if (v[2].length > 1) {
      assert.equal(v[4].length, v[2].length);
      for (const [g, righe] of v[4]) for (const [c22] of righe) assert.equal(gruppoAteco2007(c22), g, `${v[0]} → ${c22}`);
    }
  }
  assert.equal(gruppoUnico(voce(d.voci, '62.10.00')), 9);
  assert.equal(gruppoUnico(voce(d.voci, '691010')), 8);
  assert.equal(gruppoUnico(voce(d.voci, '55.20.41')), 7);
  assert.equal(gruppoUnico(voce(d.voci, '43.91.00')), 5);
  const I = indice(d.voci);
  assert.equal(cerca(I, 'parrucchiera')[0][0], '96.21.00');
  assert.equal(cerca(I, 'bed and breakfast')[0][0], '55.20.41');
  assert.equal(cerca(I, 'avvocato')[0][0], '69.10.10');
  assert.equal(cerca(I, '6210')[0][0], '62.10.00');
});

test('fonti: ogni fonte delle regole è in dati/fonti.json con le frasi ritrovate nel testo letto', () => {
  const f = leggiJson('../dati/fonti.json');
  assert.equal(f.verificato_il, VERIFICATO);
  for (const [k, v] of Object.entries(FONTI)) {
    assert.ok(f.fonti[k], k);
    assert.equal(f.fonti[k].url, v.url);
    if (!['agenzia', 'istat'].includes(k)) assert.ok(f.fonti[k].frasi_ritrovate.length > 0, k);
  }
  for (const d of DOMANDE) if (d.tipo === 'euro' || d.tipo === 'numero') assert.match(d.segnaposto || '', /^es\. \d/, d.id);
});
