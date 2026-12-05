// Lavori in casa: aliquote per anno e immobile, tetti di spesa, rate, limite per reddito, mobili.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcolaDetrazione, testo, aliquotaBase, limiteReddito, euro, FONTI, VERIFICATO, LAVORI } from '../src/regole.js';
import { DOMANDE, SEZIONI, daRisposte } from '../src/domande.js';

const CASA = { immobile: 'principale', titolo: 'proprietario', bonifico: true, condominio: false, oggi: '2026-12-05' };
const calc = (lavori, o = {}) => calcolaDetrazione(lavori, { ...CASA, ...o });
const voce = (e, tipo) => e.voci.find((v) => v.tipo === tipo);

test('aliquote: 50% o 36% nel 2025 e nel 2026, 36% o 30% nel 2027', () => {
  assert.equal(aliquotaBase(2025, true), 50);
  assert.equal(aliquotaBase(2025, false), 36);
  assert.equal(aliquotaBase(2026, true), 50, 'legge 199/2025: il 2026 come il 2025');
  assert.equal(aliquotaBase(2026, false), 36);
  assert.equal(aliquotaBase(2027, true), 36);
  assert.equal(aliquotaBase(2027, false), 30);
  assert.equal(aliquotaBase(2028, true), null);
  assert.equal(voce(calc({ ristrutturazione: 10000 }, { anno: 2026 }), 'ristrutturazione').aliquota, 50);
  assert.equal(voce(calc({ ristrutturazione: 10000 }, { anno: 2026, immobile: 'altro' }), 'ristrutturazione').aliquota, 36);
  assert.equal(voce(calc({ ristrutturazione: 10000 }, { anno: 2027 }), 'ristrutturazione').aliquota, 36);
  assert.equal(voce(calc({ infissi: 10000 }, { anno: 2027, immobile: 'altro' }), 'infissi').aliquota, 30);
});

test('l\'aliquota più alta solo al proprietario: inquilino e familiare hanno l\'ordinaria anche sulla casa dove abitano', () => {
  const inq = calc({ fotovoltaico: 11000 }, { anno: 2026, titolo: 'inquilino' });
  assert.equal(voce(inq, 'fotovoltaico').aliquota, 36);
  assert.equal(inq.totale.detrazione, 3960);
  assert.ok(inq.requisiti.some((r) => /consenso scritto del proprietario/.test(r.spiegazione)));
  assert.equal(voce(calc({ ristrutturazione: 10000 }, { anno: 2027, titolo: 'familiare' }), 'ristrutturazione').aliquota, 30);
  const senza = calc({ ristrutturazione: 10000 }, { anno: 2026, titolo: undefined });
  assert.equal(voce(senza, 'ristrutturazione').stato, 'dato');
  assert.equal(senza.verdetto.tono, 'forse');
});

test('tetto di 96.000 euro per unità, in comune tra i lavori di ristrutturazione e ridotto dalle spese degli anni prima', () => {
  const e = calc({ ristrutturazione: 120000 }, { anno: 2026 });
  assert.equal(voce(e, 'ristrutturazione').ammessa, 96000);
  assert.equal(e.totale.detrazione, 48000);
  assert.match(voce(e, 'ristrutturazione').motivo, /24\.000 euro non si detraggono/);
  const insieme = calc({ ristrutturazione: 80000, fotovoltaico: 30000 }, { anno: 2026 });
  assert.equal(voce(insieme, 'fotovoltaico').ammessa, 16000);
  const prosegue = calc({ ristrutturazione: 70000 }, { anno: 2026, spese_anni_prima: 40000 });
  assert.equal(voce(prosegue, 'ristrutturazione').ammessa, 56000);
});

test('dieci rate annuali di pari importo, dal 730 dell\'anno dopo', () => {
  const e = calc({ ristrutturazione: 30000 }, { anno: 2026 });
  assert.equal(e.rate, 10);
  assert.equal(e.totale.detrazione, 15000);
  assert.equal(e.totale.rata, 1500);
  assert.equal(e.totale.primoAnno, 2026);
  assert.equal(e.totale.ultimoAnno, 2035);
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /15\.000 euro: 10 rate da 1\.500 euro/);
  const strano = calc({ ristrutturazione: 12345.67 }, { anno: 2025, immobile: 'altro' });
  assert.equal(voce(strano, 'ristrutturazione').detrazione, 4444.44);
  assert.equal(voce(strano, 'ristrutturazione').rata, 444.44);
});

test('ecobonus: tetti di detrazione per intervento (60.000 infissi, 30.000 riscaldamento)', () => {
  const inf = voce(calc({ infissi: 150000 }, { anno: 2026 }), 'infissi');
  assert.equal(inf.tetto.tipo, 'detrazione');
  assert.equal(inf.ammessa, 120000);
  assert.equal(inf.detrazione, 60000);
  const pdc = voce(calc({ pompa_calore: 120000 }, { anno: 2027, immobile: 'altro' }), 'pompa_calore');
  assert.equal(pdc.ammessa, 100000);
  assert.equal(pdc.detrazione, 30000);
  // L'ecobonus non consuma il tetto di 96.000 della ristrutturazione.
  const e = calc({ ristrutturazione: 96000, cappotto: 40000 }, { anno: 2026 });
  assert.equal(e.totale.ammessa, 136000);
});

test('caldaia solo a gas o gasolio esclusa dal 2025; ibrido e biomassa sì; senza tipo serve un dato', () => {
  for (const anno of [2025, 2026, 2027]) assert.equal(voce(calc({ caldaia: 4000 }, { anno, caldaia: 'fossile' }), 'caldaia').stato, 'no');
  const ib = voce(calc({ caldaia: 8000 }, { anno: 2026, caldaia: 'ibrido' }), 'caldaia');
  assert.equal(ib.stato, 'si');
  assert.equal(ib.detrazione, 4000);
  assert.equal(voce(calc({ caldaia: 8000 }, { anno: 2026 }), 'caldaia').stato, 'dato');
});

test('bonus mobili: 50% su 5.000 euro nel 2025 e 2026, niente nel 2027, lavori iniziati dall\'anno prima', () => {
  const e = calc({ ristrutturazione: 20000, mobili: 8000 }, { anno: 2026, inizio_lavori: 'stesso' });
  const m = voce(e, 'mobili');
  assert.equal(m.ammessa, 5000);
  assert.equal(m.detrazione, 2500);
  assert.equal(m.rata, 250);
  assert.equal(voce(calc({ ristrutturazione: 20000, mobili: 8000 }, { anno: 2025, inizio_lavori: 'stesso' }), 'mobili').detrazione, 2500);
  assert.equal(voce(calc({ ristrutturazione: 20000, mobili: 8000 }, { anno: 2027, inizio_lavori: 'stesso' }), 'mobili').stato, 'no');
  assert.equal(voce(calc({ mobili: 3000 }, { anno: 2026, inizio_lavori: 'prima' }), 'mobili').stato, 'no');
  const dopo = voce(calc({ mobili: 6000 }, { anno: 2026, inizio_lavori: 'anno_prima', mobili_anno_prima: 2000 }), 'mobili');
  assert.equal(dopo.ammessa, 3000, 'il tetto si riduce di quanto già detratto l\'anno prima');
  assert.equal(voce(calc({ mobili: 3000 }, { anno: 2026, inizio_lavori: 'stesso' }), 'mobili').stato, 'dato', 'servono i lavori sulla stessa casa');
});

test('mobili con carta sì, lavori senza bonifico parlante no', () => {
  const e = calc({ ristrutturazione: 20000, mobili: 4000 }, { anno: 2026, inizio_lavori: 'stesso', bonifico: false, carta: true });
  assert.equal(voce(e, 'ristrutturazione').stato, 'no');
  assert.equal(voce(e, 'ristrutturazione').detrazione, 0);
  assert.equal(voce(e, 'mobili').stato, 'si');
  assert.equal(voce(e, 'mobili').detrazione, 2000);
  assert.equal(voce(calc({ ristrutturazione: 20000, mobili: 4000 }, { anno: 2026, inizio_lavori: 'stesso', bonifico: false, carta: false }), 'mobili').stato, 'no');
  const senza = calc({ ristrutturazione: 20000 }, { anno: 2026, bonifico: undefined });
  assert.equal(voce(senza, 'ristrutturazione').stato, 'dato');
  assert.equal(voce(senza, 'ristrutturazione').detrazione, 10000, 'importo mostrato a condizione del bonifico');
  assert.ok(senza.requisiti.some((r) => r.dato === 'bonifico'));
});

test('limite per i redditi oltre 75.000 euro: importo base per coefficiente, contano le rate di spesa', () => {
  assert.equal(limiteReddito(75000), null);
  assert.deepEqual(limiteReddito(80000, 0), { base: 14000, coefficiente: 0.5, tetto: 7000 });
  assert.equal(limiteReddito(100000, 2).tetto, 11900);
  assert.equal(limiteReddito(100001, 1).tetto, 5600);
  assert.equal(limiteReddito(150000, 3).tetto, 8000);
  assert.equal(limiteReddito(150000, 1, true).tetto, 8000, 'figlio con disabilità: coefficiente 1');
  const e = calc({ ristrutturazione: 96000 }, { anno: 2026, reddito: 130000, figli: 1 });
  assert.equal(e.limiteReddito.rateSpesa, 9600);
  assert.equal(e.limiteReddito.applicato, true);
  assert.equal(e.totale.rata, 2800);
  assert.equal(e.totale.detrazione, 28000);
  assert.equal(e.totale.detrazioneSenzaLimite, 48000);
  const conAltre = calc({ ristrutturazione: 96000 }, { anno: 2026, reddito: 130000, figli: 1, altri_oneri: 1500 });
  assert.equal(conAltre.totale.rata, 2050);
  const sotto = calc({ ristrutturazione: 30000 }, { anno: 2026, reddito: 90000 });
  assert.equal(sotto.limiteReddito.applicato, false);
  assert.equal(sotto.totale.rata, 1500);
  assert.equal(calc({ ristrutturazione: 30000 }, { anno: 2026, reddito: 60000 }).limiteReddito, undefined);
});

test('barriere architettoniche: 75% nel 2025 solo per scale, rampe, ascensori; dal 2026 detrazione per ristrutturazione', () => {
  const e = calc({ barriere: 60000 }, { anno: 2025, barriere_tipo: 'ammessi', edificio: 'unifamiliare' });
  const b = voce(e, 'barriere');
  assert.equal(b.aliquota, 75);
  assert.equal(b.ammessa, 50000);
  assert.equal(b.detrazione, 37500);
  assert.equal(b.rata, 3750, 'dieci quote dal 2024 (d.l. 39/2024)');
  assert.equal(voce(calc({ barriere: 200000 }, { anno: 2025, barriere_tipo: 'ammessi', edificio: 'piccolo', unita: 4, condominio: true }), 'barriere').ammessa, 160000);
  assert.equal(voce(calc({ barriere: 20000 }, { anno: 2025, barriere_tipo: 'altro' }), 'barriere').aliquota, 50);
  const nel2026 = voce(calc({ barriere: 20000 }, { anno: 2026 }), 'barriere');
  assert.equal(nel2026.aliquota, 50);
  assert.match(nel2026.motivo, /75% per le barriere architettoniche non c'è più/);
});

test('verde scaduto, superbonus solo casi residui, manutenzione ordinaria solo in condominio', () => {
  for (const anno of [2025, 2026, 2027]) assert.equal(voce(calc({ verde: 5000 }, { anno }), 'verde').stato, 'no');
  assert.equal(voce(calc([{ tipo: 'superbonus', spesa: null }], { anno: 2025 }), 'superbonus').stato, 'forse');
  assert.match(voce(calc([{ tipo: 'superbonus' }], { anno: 2026 }), 'superbonus').motivo, /crateri/);
  assert.equal(voce(calc([{ tipo: 'superbonus' }], { anno: 2027 }), 'superbonus').stato, 'no');
  assert.equal(voce(calc({ manutenzione_ordinaria: 5000 }, { anno: 2026 }), 'manutenzione_ordinaria').stato, 'no');
  assert.equal(voce(calc({ manutenzione_ordinaria: 5000 }, { anno: 2026, condominio: true }), 'manutenzione_ordinaria').detrazione, 2500);
  assert.equal(calc({ verde: 5000 }, { anno: 2026 }).verdetto.tono, 'no');
});

test('sismabonus: aliquota fissa dell\'anno e tetto proprio di 96.000 euro', () => {
  const e = calc({ sismico: 100000, ristrutturazione: 50000 }, { anno: 2026 });
  assert.equal(voce(e, 'sismico').aliquota, 50);
  assert.equal(voce(e, 'sismico').ammessa, 96000);
  assert.equal(voce(e, 'ristrutturazione').ammessa, 50000);
  assert.equal(voce(calc({ sismico: 50000 }, { anno: 2027, immobile: 'altro' }), 'sismico').detrazione, 15000);
});

test('senza anno o senza lavori l\'esito chiede i dati', () => {
  assert.equal(calcolaDetrazione({ ristrutturazione: 1000 }, {}).verdetto.tono, 'neutro');
  assert.equal(calcolaDetrazione({}, { anno: 2026 }).verdetto.tono, 'neutro');
  assert.equal(calcolaDetrazione({ ristrutturazione: 0 }, { anno: 2026 }).voci.length, 0);
});

test('scadenze: ENEA 90 giorni dopo la fine dei lavori, 730 entro il 30 settembre dell\'anno dopo, ultimo giorno per pagare', () => {
  const e = calc({ infissi: 10000 }, { anno: 2026, fine_lavori: '2026-10-20' });
  const enea = e.scadenze.find((s) => /ENEA/.test(s.titolo));
  assert.equal(enea.data, '2027-01-18');
  assert.equal(enea.scaduta, false);
  assert.ok(e.scadenze.some((s) => s.data === '2027-09-30'));
  assert.ok(e.scadenze.some((s) => s.data === '2026-12-31' && s.giorniMancanti === 26));
  const vecchio = calc({ ristrutturazione: 10000 }, { anno: 2025 });
  assert.equal(vecchio.scadenze.find((s) => s.data === '2026-09-30').scaduta, true);
  const senzaFine = calc({ infissi: 10000 }, { anno: 2026 });
  assert.ok(senzaFine.requisiti.some((r) => r.dato === 'fine_lavori'));
  assert.ok(e.documenti.some((d) => /ENEA/.test(d)));
});

test('avvertenze: legge di bilancio 2027 e nuovo testo unico dei redditi', () => {
  const e = calc({ ristrutturazione: 10000 }, { anno: 2027 });
  assert.ok(e.avvertenze.some((a) => /Legge di bilancio 2027/.test(a.titolo)));
  assert.ok(e.avvertenze.some((a) => /testo unico/.test(a.titolo)));
  assert.ok(e.fonti.some((f) => f.id === 'testo_unico'));
  assert.ok(e.avvertenze.some((a) => /cessione del credito/.test(a.titolo)));
});

test('testo(): esito in testo semplice con importi, requisiti e fonti', () => {
  const t = testo(calc({ ristrutturazione: 30000, mobili: 8000 }, { anno: 2026, inizio_lavori: 'stesso' }));
  assert.match(t, /Detrai 17\.500 euro/);
  assert.match(t, /10 rate annuali da 1\.750 euro/);
  assert.match(t, /Requisiti:/);
  assert.match(t, /normattiva\.it/);
  assert.equal(testo(null), '');
  assert.equal(euro(8000), '8.000 euro');
  assert.equal(euro(1234.5), '1.234,50 euro');
});

test('domande: ogni lavoro ha il suo campo, le risposte diventano argomenti del calcolo', () => {
  const ids = new Set(DOMANDE.map((d) => d.id));
  for (const k of Object.keys(LAVORI)) assert.ok(ids.has(k), k);
  for (const d of DOMANDE) assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
  const { lavori, opz } = daRisposte({ anno: '2026', immobile: 'principale', titolo: 'proprietario', bonifico: true, ristrutturazione: 20000, mobili: 3000, inizio_lavori: 'stesso', caldaia_tipo: 'fossile', caldaia: 3000, superbonus: false });
  assert.deepEqual(lavori.map((l) => l.tipo), ['ristrutturazione', 'caldaia', 'mobili']);
  assert.equal(opz.anno, 2026);
  assert.equal(opz.caldaia, 'fossile');
  const e = calcolaDetrazione(lavori, { ...opz, oggi: '2026-12-05' });
  assert.equal(e.totale.detrazione, 11500);
});

test('dati: fonti.json coincide con le fonti del codice, tutte su siti ufficiali e verificate', () => {
  const dati = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(dati.verificato_il, VERIFICATO);
  assert.deepEqual(dati.fonti.map((f) => f.id).sort(), Object.keys(FONTI).sort());
  for (const f of dati.fonti) {
    assert.equal(f.url, FONTI[f.id].url, f.id);
    assert.ok(f.controllato.length > 20, f.id);
    assert.match(f.url, /^https:\/\/(www\.normattiva\.it|www\.gazzettaufficiale\.it|www\.efficienzaenergetica\.enea\.it|www\.agenziaentrate\.gov\.it)\//, f.id);
  }
  assert.ok(dati.robots['www.agenziaentrate.gov.it'].includes('bloccato'));
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<title>Lavori in casa: quanto detrai<\/title>/);
  assert.doesNotMatch(html, /border-left/);
});
