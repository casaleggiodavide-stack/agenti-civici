import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valutaAcqua, consumo, perditaOcculta, prescrizione, morosita, rate, bonus, depurazione, indennizzo, schedaComune, testo, riquadroPerTe,
  provaContatore, aggiungiLavorativi, lavorativiTra, mesiFatturazione, litriFamigliaTipo, piuMesi, STANDARD, FONTI, CIFRE, VERIFICATO,
} from '../src/regole.js';
import { lettera, oggetto, TITOLI } from '../src/documento.js';
import { DOMANDE, SEZIONI, ESEMPI, CASI } from '../src/domande.js';

const J = (p) => JSON.parse(readFileSync(new URL(`../dati/${p}`, import.meta.url), 'utf8'));
const OGGI = '2026-12-19';
const COMUNI = J('comuni.json').comuni, CONFRONTO = J('confronto.json');
const scheda = (istat) => schedaComune(COMUNI.find((c) => c[0] === istat), CONFRONTO);

test('fonti: ogni regola ha testo, norma e indirizzo; il modulo è allineato al JSON', () => {
  assert.equal(VERIFICATO, '2026-12-19');
  const json = J('fonti.json');
  assert.equal(json.regole.length, Object.keys(FONTI.regole).length);
  for (const r of json.regole) {
    assert.ok(r.testo && r.norma.titolo && /^https:\/\/www\.(arera|normattiva)\.it\//.test(r.norma.url), r.id);
    assert.equal(FONTI.regole[r.id].testo, r.testo);
  }
  assert.deepEqual(FONTI.cifre, json.cifre);
});

test('consumo: litri al giorno, a testa e rispetto al proprio solito', () => {
  const c = consumo({ mc: 49.2, periodo_dal: '2026-05-01', periodo_al: '2026-08-31', componenti: 4, consumo_medio_annuo: 73 });
  assert.equal(c.giorni, 123);
  assert.equal(Math.round(c.litriGiorno), 400);
  assert.equal(Math.round(c.litriPersona), 100);
  assert.equal(Math.round(c.medioGiorno), 200);
  assert.equal(c.anomalo, true); // esattamente il doppio: la soglia è «almeno pari al doppio»
  assert.equal(Math.round(litriFamigliaTipo()), 137);
  assert.equal(consumo({ mc: 40 }).stato, 'serve');
  assert.equal(consumo({ mc: 40, periodo_dal: '2026-05-01', periodo_al: '2026-04-01' }).stato, 'serve');
});

test('consumo: senza storico, oltre il doppio della famiglia tipo è solo un segnale', () => {
  const c = consumo({ mc: 100, periodo_dal: '2026-01-01', periodo_al: '2026-04-10', componenti: 2 });
  assert.equal(c.anomalo, null);
  assert.equal(c.segnale, true);
  const e = valutaAcqua({ caso: 'alta', mc: 100, periodo_dal: '2026-01-01', periodo_al: '2026-04-10', componenti: 2 }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'forse');
});

test('prova del contatore: 6 litri in 30 minuti sono 288 litri al giorno', () => {
  assert.deepEqual(provaContatore({ prova_litri: 6, prova_minuti: 30 }), { litriGiorno: 288, mcAnno: 105, perde: true });
  assert.equal(provaContatore({ prova_litri: 0, prova_minuti: 30 }).perde, false);
  assert.equal(provaContatore({ prova_litri: 6 }), null);
});

test('perdita occulta: soglia del doppio, eccedente e sconto con e senza franchigia', () => {
  const r = { mc: 130, periodo_dal: '2026-05-01', periodo_al: '2026-08-31', storico_mc: 42, tariffa_base: 1, tariffa_fognatura: 0.3, tariffa_depurazione: 0.7 };
  const p = perditaOcculta(r);
  assert.equal(p.supera, true);
  assert.equal(p.soglia, 84);
  assert.equal(p.eccedente, 88);
  assert.equal(p.euro.scarichi, 88); // 88 m³ × (0,30 + 0,70)
  assert.equal(p.euro.menoSenzaFranchigia, 132); // più 88 × 1 / 2
  assert.equal(p.euro.menoAlmeno, 112.5); // franchigia: 30% di 130 = 39 m³ senza sconto sull'acquedotto
  assert.equal(perditaOcculta({ ...r, mc: 83.9 }).supera, false);
  assert.equal(perditaOcculta({ ...r, mc: 84 }).supera, true);
  const senza = perditaOcculta({ ...r, tariffa_depurazione: undefined });
  assert.equal(senza.euro, undefined);
  assert.deepEqual(senza.mancano, ['tariffa_depurazione']);
  assert.equal(perditaOcculta({ mc: 130, periodo_dal: '2026-05-01', periodo_al: '2026-08-31' }).stato, 'serve');
});

test('perdita: se si vedeva, niente lettera per la perdita occulta', () => {
  const r = { caso: 'perdita', mc: 130, periodo_dal: '2026-05-01', periodo_al: '2026-08-31', storico_mc: 42, perdita_visibile: true };
  const e = valutaAcqua(r, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'forse');
  assert.ok(!e.documenti.includes('perdita'));
  assert.ok(valutaAcqua({ ...r, perdita_visibile: false }, { oggi: OGGI }).documenti.includes('perdita'));
});

test('prescrizione: due anni dal termine per emettere la fattura, non dalla data della bolletta', () => {
  // bolletta del 15/12/2026: meno 24 mesi = 15/12/2024, meno 45 giorni = 31/10/2024; con 4 mesi di periodo, sicuri fino al 30/6/2024
  const base = { data_emissione: '2026-12-15', data_scadenza: '2027-01-10', consumo_medio_annuo: 120 };
  const p = prescrizione({ ...base, consumi_dal: '2022-01-01', consumi_al: '2026-11-30', mc: 600 });
  assert.equal(p.limite, '2024-10-31');
  assert.equal(p.sicuro, '2024-06-30');
  assert.equal(p.stato, 'si');
  assert.ok(p.mcSicuri > 290 && p.mcSicuri < 310 && p.mcMassimi > p.mcSicuri);
  assert.equal(prescrizione({ ...base, consumi_dal: '2024-08-01' }).stato, 'forse');
  // consumi di due anni e un giorno prima della bolletta: non ancora prescritti
  assert.equal(prescrizione({ ...base, consumi_dal: '2024-12-14' }).stato, 'no');
  assert.equal(prescrizione({ ...base, consumi_dal: '2022-01-01', utente: 'impresa' }).motivo, 'impresa');
  assert.equal(prescrizione({ data_emissione: '2019-11-01', data_scadenza: '2019-12-01', consumi_dal: '2015-01-01' }).motivo, 'vecchia');
  assert.equal(mesiFatturazione(100), 6);
  assert.equal(mesiFatturazione(101), 4);
  assert.equal(piuMesi('2026-03-31', -1), '2026-02-28');
});

test('prescrizione: pagata o già richiesta non promette niente', () => {
  const r = { caso: 'prescrizione', data_emissione: '2026-12-15', consumi_dal: '2020-01-01', utente: 'famiglia' };
  assert.equal(valutaAcqua(r, { oggi: OGGI }).verdetto.tono, 'si');
  const pagata = valutaAcqua({ ...r, gia_pagata: true }, { oggi: OGGI });
  assert.equal(pagata.verdetto.tono, 'forse');
  assert.ok(!pagata.documenti.includes('prescrizione'));
  assert.equal(valutaAcqua({ ...r, gia_richiesti: true }, { oggi: OGGI }).verdetto.tono, 'forse');
});

test('morosità: 10, 25 e 40 giorni, rate fino a cinque giorni prima, tutela di chi ha il bonus', () => {
  const m = morosita({ data_scadenza: '2026-10-30', data_sollecito: '2026-11-18' }, OGGI);
  const d = Object.fromEntries(m.date.map((x) => [x.id, x.data]));
  assert.equal(d.sollecito, '2026-11-09');
  assert.equal(d.mora, '2026-11-24');
  assert.equal(d.termine, '2026-12-28');
  assert.equal(d.rate_mora, '2026-12-23');
  assert.equal(morosita({ data_scadenza: '2026-10-30', data_sollecito: '2026-11-18', termine_mora: '2026-12-10' }, OGGI).irregolare, '2026-12-28');
  assert.equal(morosita({ data_scadenza: '2026-10-30', bonus_attivo: true }, OGGI).protetto, true);
  assert.equal(morosita({}, OGGI).stato, 'serve');
  const e = valutaAcqua({ caso: 'non_pagata', data_scadenza: '2026-10-30', bonus_attivo: true, sospesa: 'bonus' }, { oggi: OGGI });
  assert.match(e.verdetto.titolo, /non te la possono togliere|30 euro/);
  assert.ok(e.documenti.includes('reclamo') && e.documenti.includes('rate'));
});

test('rate: solo se la bolletta supera dell\'80% la media', () => {
  assert.equal(rate({ importo: 180, importo_medio: 100 }).stato, 'no'); // 80% esatto: la regola chiede di superarlo
  const r = rate({ importo: 260, importo_medio: 100, data_scadenza: '2026-12-28' });
  assert.equal(r.stato, 'si');
  assert.equal(r.allegati, true);
  assert.equal(r.ultimo, '2027-01-07');
  assert.equal(rate({ importo: 260 }).stato, 'serve');
});

test('bonus: soglie 2026, quattro figli, condominio, conto in metri cubi ed euro', () => {
  const b = bonus({ isee: 9796, componenti: 4, intestatario: 'famiglia', tariffa_agevolata: 0.5, tariffa_fognatura: 0.3, tariffa_depurazione: 0.7 });
  assert.equal(b.esito, 'si');
  assert.equal(b.mc, 73);
  assert.equal(b.euro, 109.5);
  assert.equal(bonus({ isee: 9797 }).dato, 'figli4');
  assert.equal(bonus({ isee: 9797, figli4: false }).esito, 'no');
  assert.equal(bonus({ isee: 20000, figli4: true }).esito, 'si');
  assert.equal(bonus({ isee: 20001, figli4: true }).esito, 'no');
  assert.equal(bonus({ isee: 5000, intestatario: 'altri' }).esito, 'no');
  assert.equal(bonus({ isee: 5000, contatore_tipo: 'condominio' }).dato, 'luce_intestata');
  assert.equal(bonus({ isee: 5000, contatore_tipo: 'condominio', luce_intestata: true }).condominio, true);
  assert.equal(bonus({}).dato, 'isee');
});

test('depurazione: dovuta solo con il depuratore attivo, dubbia con i lavori in corso', () => {
  assert.equal(depurazione({ depuratore: 'attivo' }).esito, 'no');
  assert.equal(depurazione({ depuratore: 'assente', depurazione_pagata: 310 }).euro, 310);
  assert.equal(depurazione({ depuratore: 'lavori' }).esito, 'forse');
  assert.equal(depurazione({}).esito, 'dato');
  const e = valutaAcqua({ caso: 'depurazione', depuratore: 'assente', depurazione_pagata: 310 }, { oggi: OGGI });
  assert.deepEqual(e.documenti, ['depurazione']);
  assert.ok(e.fonti.some((f) => /335\/2008/.test(f.titolo)));
});

test('giorni lavorativi: niente sabati, domeniche e feste; i feriali contano il sabato', () => {
  assert.equal(aggiungiLavorativi('2026-12-04', 5), '2026-12-14'); // in mezzo c'è l'8 dicembre
  assert.equal(lavorativiTra('2026-12-04', '2026-12-14'), 5);
  const i = indennizzo({ standard: 'morosita', data_richiesta: '2026-12-11', data_fatto: '2026-12-14' }, OGGI);
  assert.equal(i.usato, 2); // sabato 12 e lunedì 14
  assert.equal(i.stato, 'no');
});

test('indennizzi: 30, 60 e 90 euro secondo il ritardo', () => {
  const v = (fatto) => indennizzo({ standard: 'voltura', data_richiesta: '2026-10-05', data_fatto: fatto }, OGGI);
  assert.equal(v('2026-10-12').stato, 'no'); // 5 giorni lavorativi
  assert.equal(v('2026-10-13').euro, 30); // 6
  assert.equal(v('2026-10-19').euro, 30); // 10: ancora entro il doppio
  assert.equal(v('2026-10-20').euro, 60); // 11
  assert.equal(v('2026-10-27').euro, 90); // 16
  assert.equal(indennizzo({ standard: 'voltura', data_richiesta: '2026-12-16' }, OGGI).stato, 'attesa');
  assert.equal(indennizzo({ standard: 'appuntamento' }, OGGI).euro, 30);
  assert.equal(indennizzo({ standard: 'interruzione', ore: 24 }, OGGI).stato, 'no');
  assert.equal(indennizzo({ standard: 'interruzione', ore: 50 }, OGGI).euro, 60);
  assert.equal(indennizzo({ standard: 'sostitutivo', ore: 150 }, OGGI).euro, 90);
  assert.deepEqual([48, 47, 24, 23, 16, 15].map((ore) => indennizzo({ standard: 'preavviso', ore }, OGGI).euro), [0, 30, 30, 60, 60, 90]);
  assert.equal(indennizzo({}, OGGI).stato, 'serve');
  assert.ok(STANDARD.length >= 25 && STANDARD.every((s) => s.n > 0 && /RQ[ST]I/.test(s.articolo)));
});

test('reclamo: 30 giorni lavorativi per la risposta, 50 giorni per la conciliazione', () => {
  const r = { caso: 'alta', mc: 60, periodo_dal: '2026-05-01', periodo_al: '2026-08-31' };
  const presto = valutaAcqua({ ...r, data_reclamo: '2026-12-01' }, { oggi: OGGI });
  assert.ok(presto.scadenze.some((s) => s.data === '2027-01-20' && /conciliazione/.test(s.titolo)));
  assert.ok(!presto.documenti.includes('conciliazione'));
  const tardi = valutaAcqua({ ...r, data_reclamo: '2026-10-01', risposta: 'nessuna' }, { oggi: OGGI });
  assert.ok(tardi.documenti.includes('conciliazione'));
  assert.ok(tardi.voci.some((v) => /in ritardo/.test(v.titolo)));
  assert.ok(valutaAcqua({ ...r, data_reclamo: '2026-12-10', risposta: 'insoddisfacente' }, { oggi: OGGI }).documenti.includes('conciliazione'));
  // la qualità dell'acqua e il bonus sono esclusi dalla conciliazione
  assert.ok(!valutaAcqua({ caso: 'qualita', qualita: 'torbida', data_reclamo: '2026-09-01' }, { oggi: OGGI }).documenti.includes('conciliazione'));
  assert.ok(!valutaAcqua({ caso: 'bonus', isee: 5000, data_reclamo: '2026-09-01' }, { oggi: OGGI }).documenti.includes('conciliazione'));
});

test('indennizzo: il limite di uno all\'anno è segnalato solo fino al 31 dicembre 2026', () => {
  const r = { caso: 'ritardo', standard: 'voltura', data_richiesta: '2026-11-02' };
  assert.ok(valutaAcqua(r, { oggi: '2026-12-31' }).voci.some((v) => /Uno all'anno/.test(v.titolo)));
  assert.ok(!valutaAcqua(r, { oggi: '2027-01-02' }).voci.some((v) => /Uno all'anno/.test(v.titolo)));
});

test('dati: quasi tutti i Comuni hanno i volumi, i totali tornano con ISTAT', () => {
  assert.ok(COMUNI.length > 7800);
  const con = COMUNI.filter((c) => c[4]);
  assert.ok(con.length / COMUNI.length > 0.99, `${con.length}/${COMUNI.length}`);
  const somma = (i) => con.reduce((a, c) => a + c[i], 0);
  assert.ok(Math.abs(100 * (1 - somma(5) / somma(4)) - 42) < 0.5); // ISTAT: 42,0% nel 2018
  assert.equal(CONFRONTO.regioni.Italia, 42.4); // ISTAT: 42,4% nel 2022
  assert.ok(Object.keys(CONFRONTO.gestori).length >= 107);
  assert.ok(con.filter((c) => c[3] === 'Sardegna').length > 370);
});

test('scheda del Comune: perdite, mediana dei simili, link di ARERA e riquadro per «Per te»', () => {
  const s = scheda('037006');
  assert.equal(s.nome, 'Bologna');
  assert.equal(s.rete.perdite, 28.1);
  assert.ok(s.rete.mediana > 0 && s.rete.nSimili >= 8);
  assert.match(s.link, /cercaPerComuneComboRegione=08&Ricercaoperatori_Province=037&Ricercaoperatori_Comuni=037006$/);
  assert.ok(s.gestori.provincia.includes('HERA S.P.A.'));
  assert.equal(s.gestori.inEconomia, null);
  const q = riquadroPerTe(s);
  assert.equal(q.azioni[0].ancora, 'istat=037006');
  assert.match(q.titolo, /28,1%/);
  assert.equal(riquadroPerTe(schedaComune(['999999', 'X', 'BO', 'Emilia-Romagna', null, null, null], CONFRONTO)), null);
  assert.equal(schedaComune(COMUNI.find((c) => c[1] === 'Alto Reno Terme'), CONFRONTO).gestori.inEconomia, 'COMUNE DI ALTO RENO TERME');
});

test('testo semplice, lettere ed esempi: nessun «undefined», ogni caso con verdetto e fonti', () => {
  for (const [k] of CASI) {
    const e = valutaAcqua({ caso: k }, { oggi: OGGI, comune: scheda('072006') });
    assert.ok(e.verdetto.titolo && e.fonti.length, k);
    const t = testo(e);
    assert.ok(!/undefined|NaN|null|\[object/.test(t), `${k}: ${t}`);
  }
  for (const [k, es] of Object.entries(ESEMPI)) {
    assert.ok(COMUNI.some((c) => c[0] === es.istat), k);
    const e = valutaAcqua(es.r, { oggi: OGGI, comune: scheda(es.istat) });
    assert.ok(!/undefined|NaN|null|\[object/.test(testo(e)), `${k}: ${testo(e)}`);
    assert.ok(e.documenti.length, k);
  }
  for (const tipo of Object.keys(TITOLI)) {
    for (const r of [{}, ...Object.values(ESEMPI).map((x) => x.r), ...['qualita', 'contratto', 'bonus'].map((c) => ({ caso: c }))]) {
      const h = lettera(r, tipo, OGGI);
      assert.ok(h.length > 200 && !/undefined|NaN|null|\[object/.test(h), `${tipo}: ${h}`);
      assert.ok(oggetto(r, tipo).length > 10);
    }
  }
});

test('domande: sezioni esistenti, segnaposto nei campi numerici, niente dati personali fuori dalla sezione «tuoi»', () => {
  const sezioni = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) {
    assert.ok(sezioni.has(d.sezione), d.id);
    if (d.tipo === 'numero' || d.tipo === 'euro') assert.ok(/^es\. /.test(d.segnaposto || ''), d.id);
  }
  for (const id of ['nome', 'indirizzo', 'codice_fornitura', 'riferimento', 'recapito']) assert.equal(DOMANDE.find((d) => d.id === id).sezione, 'tuoi');
  const ids = new Set(DOMANDE.map((d) => d.id));
  for (const es of Object.values(ESEMPI)) for (const k of Object.keys(es.r)) assert.ok(ids.has(k), k);
  assert.equal(CIFRE.bonus.soglia, 9796);
});
