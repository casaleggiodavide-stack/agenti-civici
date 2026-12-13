import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  stimaTari, bonusSociale, sogliaBonus, schedaComune, valutaTari, testo, riquadroPerTe, fasciaDi, rispetto,
  ultimoGiornoRicorso, ultimoGiornoRimborso, ultimoGiornoCessazione, decadenzaAccertamento, FONTI, VERIFICATO,
} from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';
import { DOMANDE, ESEMPI } from '../src/domande.js';

const J = (p) => JSON.parse(readFileSync(new URL(`../dati/${p}`, import.meta.url), 'utf8'));
const OGGI = '2026-12-13';
const scheda = (istat) => {
  const riga = J('comuni.json').comuni.find((c) => c[0] === istat);
  const [, nome, sigla, regione] = riga;
  return schedaComune({ istat, nome, sigla, regione }, J(`p/${sigla}.json`)[istat] || null, J('confronto.json'));
};

test('fonti: verificate a dicembre 2026, ogni regola con norma e indirizzo', () => {
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, r] of Object.entries(FONTI.regole)) {
    assert.ok(r.testo && r.norma?.titolo && /^https:\/\//.test(r.norma.url), id);
  }
  assert.equal(FONTI.regole.zona_non_servita.percento_massimo, 40);
  assert.equal(FONTI.regole.servizio_mancato.percento_massimo, 20);
  assert.equal(FONTI.regole.dichiarazione.giorni, 90);
});

test('stima: quota fissa al metro quadro più quota variabile, TEFA al 5% se non indicata', () => {
  const s = stimaTari({ mq: 90, componenti: 3, quota_fissa: 1.152, quota_variabile: 98.4 });
  assert.equal(s.stato, 'ok');
  assert.equal(s.tariffa, 202.08); // 103,68 + 98,40
  assert.equal(s.tefa, 10.1);
  assert.equal(s.totale, 212.18);
  assert.ok(s.tefaDaLegge);
  const t = stimaTari({ mq: 90, componenti: 3, quota_fissa: 1.152, quota_variabile: 98.4, tefa: 3 });
  assert.equal(t.tefa, 6.06);
});

test('stima: senza le cifre della delibera non si stima niente', () => {
  const s = stimaTari({ mq: 80, componenti: 2 });
  assert.equal(s.stato, 'serve');
  assert.deepEqual(s.servono.map((x) => x.id), ['quota_fissa', 'quota_variabile']);
  assert.equal(stimaTari({}).servono.length, 4);
  assert.equal(stimaTari({ mq: 0, componenti: 2, quota_fissa: 1, quota_variabile: 50 }).stato, 'serve');
});

test('stima: riduzioni non cumulabili, si applica la più alta; cumulabili una dopo l\'altra', () => {
  const base = { mq: 100, componenti: 1, quota_fissa: 1, quota_variabile: 100, tefa: 0, rid_unico: 30, compostaggio: true, rid_compostaggio: 20 };
  assert.equal(stimaTari(base).tariffa, 140); // 200 − 30%
  assert.equal(stimaTari({ ...base, cumulabili: true }).tariffa, 112); // 200 × 0,7 × 0,8
  assert.equal(stimaTari({ ...base, rid_base: 'variabile' }).tariffa, 170); // 100 + 100 × 0,7
});

test('stima: zona non servita, mai più del 40% della tariffa', () => {
  const base = { mq: 100, componenti: 2, quota_fissa: 1, quota_variabile: 100, tefa: 0, zona_non_servita: true };
  assert.equal(stimaTari({ ...base, perc_zona: 30 }).tariffa, 60);
  assert.equal(stimaTari({ ...base, perc_zona: 60 }).tariffa, 80); // ridotta al tetto del 40%
  const senza = stimaTari(base);
  assert.equal(senza.massimoZona, 80);
  assert.equal(senza.tariffa, 200);
});

test('bonus sociale: soglia 9.530 euro per le DSU 2025, 9.796 dal 2026, 20.000 con quattro figli', () => {
  assert.equal(sogliaBonus(2025), 9530);
  assert.equal(sogliaBonus(2026), 9796);
  assert.equal(sogliaBonus(2027), 9796);
  assert.equal(sogliaBonus(2024), null);
  assert.equal(bonusSociale({ isee: 9600, anno_dsu: 2026 }).esito, 'si');
  assert.equal(bonusSociale({ isee: 9600, anno_dsu: 2025 }).esito, 'dato'); // sopra 9.530: dipende dai figli
  assert.equal(bonusSociale({ isee: 9600, anno_dsu: 2025, figli4: false }).esito, 'no');
  assert.equal(bonusSociale({ isee: 18000, figli4: true }).esito, 'si');
  assert.equal(bonusSociale({ isee: 21000, figli4: true }).esito, 'no');
  assert.equal(bonusSociale({}).esito, 'dato');
  assert.equal(bonusSociale({ isee: 8000, anno_dsu: 2026 }, 200).euro, 50);
});

test('ricorso contro l\'accertamento: 60 giorni, agosto escluso, sabato e festivi spostano', () => {
  assert.equal(ultimoGiornoRicorso('2026-11-20'), '2027-01-19');
  // notifica il 10 luglio: 21 giorni a luglio, agosto sospeso, poi 39 giorni da settembre → 9 ottobre 2026 (venerdì)
  assert.equal(ultimoGiornoRicorso('2026-07-10'), '2026-10-09');
  // notifica in agosto: si parte dal 1° settembre; 30 ottobre è venerdì
  assert.equal(ultimoGiornoRicorso('2026-08-12'), '2026-10-30');
  // 60 giorni dal 4 ottobre 2025 → 3 dicembre 2025 (mercoledì)
  assert.equal(ultimoGiornoRicorso('2025-10-04'), '2025-12-03');
  // se cade di sabato si passa al lunedì: 60 giorni dal 3 marzo 2026 = sabato 2 maggio → lunedì 4 maggio
  assert.equal(ultimoGiornoRicorso('2026-03-03'), '2026-05-04');
  assert.equal(ultimoGiornoRicorso(''), null);
});

test('rimborso cinque anni, cessazione 90 giorni, decadenza dell\'accertamento al 31 dicembre del quinto anno', () => {
  assert.equal(ultimoGiornoRimborso('2023-12-16'), '2028-12-16');
  assert.equal(ultimoGiornoRimborso('2024-02-29'), '2029-02-28');
  assert.equal(ultimoGiornoCessazione('2026-11-03'), '2027-02-01');
  assert.equal(decadenzaAccertamento(2021), '2026-12-31');
});

test('accertamento: avviso arrivato dopo il sesto anno è un motivo di ricorso; sanzioni a un terzo', () => {
  const tardi = valutaTari({ caso: 'accertamento', anno_tari: 2019, data_notifica: '2026-02-10', omessa: 'omessa', importo: 400 }, { oggi: '2026-02-20' });
  assert.ok(tardi.voci.some((v) => /arrivato tardi/.test(v.titolo) && v.esito === 'si'));
  assert.ok(tardi.voci.some((v) => /un terzo/.test(v.titolo)));
  assert.ok(tardi.voci.some((v) => /senza avvocato/.test(v.titolo)));
  const dubbio = valutaTari({ caso: 'accertamento', anno_tari: 2020, data_notifica: '2026-03-02' }, { oggi: '2026-03-10' });
  assert.ok(dubbio.voci.some((v) => /da controllare/.test(v.titolo)));
  const ok = valutaTari({ caso: 'accertamento', anno_tari: 2021, data_notifica: '2026-11-20' }, { oggi: OGGI });
  assert.match(ok.verdetto.titolo, /19 gennaio 2027/);
  assert.ok(ok.fonti.some((f) => /175\/2024/.test(f.titolo)));
});

test('errore sui metri quadri: rettifica con la differenza in euro', () => {
  const e = valutaTari({ caso: 'errore', tipo_errore: 'mq', mq: 78, mq_avviso: 96, quota_fissa: 1.5, quota_variabile: 100, componenti: 2 }, { oggi: OGGI });
  const v = e.voci.find((x) => /m² in più/.test(x.titolo));
  assert.match(v.titolo, /18 m²/);
  assert.match(v.spiegazione, /27\s€/);
  assert.deepEqual(e.documenti, ['rettifica']);
  const no = valutaTari({ caso: 'errore', tipo_errore: 'mq', mq: 96, mq_avviso: 90 }, { oggi: OGGI });
  assert.deepEqual(no.documenti, []);
});

test('cessazione: entro 90 giorni vale dal giorno della vendita; dopo, dal giorno della richiesta', () => {
  const in_tempo = valutaTari({ caso: 'cessazione', data_cessazione: '2026-11-03' }, { oggi: OGGI });
  assert.equal(in_tempo.scadenze[0].data, '2027-02-01');
  assert.deepEqual(in_tempo.documenti, ['cessazione']);
  const tardi = valutaTari({ caso: 'cessazione', data_cessazione: '2026-01-10', data_comunicazione: '2026-06-01' }, { oggi: OGGI });
  assert.ok(tardi.voci.some((v) => v.esito === 'forse' && /dopo 90 giorni/.test(v.titolo)));
  const accert = valutaTari({ caso: 'accertamento', tipo_errore: 'venduto', anno_tari: 2022, data_cessazione: '2021-03-15', data_notifica: '2026-11-20' }, { oggi: OGGI });
  assert.ok(accert.voci.some((v) => /non era più tua/.test(v.titolo)));
  assert.ok(accert.documenti.includes('rettifica'));
});

test('rimborso: oltre cinque anni non si chiede più', () => {
  const ok = valutaTari({ caso: 'rimborso', data_pagamento: '2023-12-16', importo_rimborso: 214 }, { oggi: OGGI });
  assert.deepEqual(ok.documenti, ['rimborso']);
  const no = valutaTari({ caso: 'rimborso', data_pagamento: '2020-06-16' }, { oggi: OGGI });
  assert.deepEqual(no.documenti, []);
  assert.ok(no.voci.some((v) => v.esito === 'no'));
});

test('lettere: campi personali vuoti da completare, mai l\'IBAN dalle risposte', () => {
  const r = { caso: 'accertamento', tipo_errore: 'gia_pagato', anno_tari: 2022, data_notifica: '2026-11-20', data_pagamento: '2022-12-16', importo: 180 };
  const h = lettera(r, 'rettifica', { nome: 'Bologna', pec: 'protocollo@pec.esempio.it' });
  assert.match(h, /annullamento/);
  assert.match(h, /10-quater/);
  assert.match(h, /19 gennaio 2027/);
  assert.match(h, /campo-vuoto">codice fiscale/);
  assert.match(oggetto(r, 'rettifica'), /autotutela/);
  const rim = lettera({ caso: 'rimborso', importo_rimborso: 214 }, 'rimborso', null);
  assert.match(rim, /IBAN <span class="campo-vuoto">/);
  assert.match(lettera({ caso: 'cessazione', motivo_cessazione: 'vendita', data_cessazione: '2026-11-03' }, 'cessazione'), /3 novembre 2026/);
});

test('dati ISPRA preparati: elenco, confronto e province coerenti', () => {
  const idx = J('comuni.json');
  assert.ok(idx.comuni.length > 7800);
  assert.deepEqual(idx.anni_costi, [2024, 2023]);
  const conf = J('confronto.json');
  const p = readdirSync(new URL('../dati/p/', import.meta.url));
  assert.ok(p.length >= 107);
  let conCosto = 0;
  for (const f of p) {
    const d = J(`p/${f}`);
    for (const [istat, s] of Object.entries(d)) {
      assert.match(istat, /^\d{6}$/);
      if (s.costo !== undefined) {
        conCosto += 1;
        assert.ok(s.costo > 30 && s.costo < 2000, `${istat} ${s.costo}`);
        assert.ok(conf.gruppi[s.gruppo], `${istat} senza gruppo`);
      }
      if (s.rd !== undefined) assert.ok(s.rd >= 0 && s.rd <= 100, istat);
    }
  }
  assert.ok(conCosto > 6500, `solo ${conCosto} Comuni con il costo`);
});

test('scheda del Comune: Bologna accanto ai Comuni emiliani oltre 50.000 abitanti, riquadro di «Per te»', () => {
  const s = scheda('037006');
  assert.equal(s.costo.anno, 2024);
  assert.ok(s.costo.mediana > 100 && s.costo.nSimili >= 8);
  assert.match(s.costo.ambito, /Emilia-Romagna oltre 50\.000/);
  assert.ok(s.rd.percento > 50);
  assert.equal(s.costo.voci.reduce((a, v) => a + v.euro, 0).toFixed(0), s.costo.euro.toFixed(0));
  const q = riquadroPerTe(s);
  assert.equal(q.id, 'tari');
  assert.equal(q.azioni[0].ancora, 'istat=037006');
  assert.equal(riquadroPerTe({ costo: null }), null);
  // un Comune di un'unione: il costo è dell'insieme
  const u = scheda('069012');
  assert.ok(u.costo?.unione?.n > 1);
});

test('fasce e confronto con la mediana', () => {
  assert.equal(fasciaDi(1999), 'fino a 2.000 abitanti');
  assert.equal(fasciaDi(50001), 'oltre 50.000 abitanti');
  assert.equal(fasciaDi(0), null);
  assert.equal(rispetto(110, 100).tono, 'pari');
  assert.equal(rispetto(130, 100).parola, '30% in più');
  assert.equal(rispetto(80, 100).tono, 'meno');
  assert.equal(rispetto(100, null), null);
});

test('esempi della pagina: ogni esempio dà un esito e un testo, con domande vere', () => {
  const ids = new Set(DOMANDE.map((d) => d.id));
  for (const [k, e] of Object.entries(ESEMPI)) {
    for (const id of Object.keys(e.r)) assert.ok(ids.has(id), `${k}: ${id}`);
    const es = valutaTari(e.r, { oggi: OGGI, comune: scheda(e.istat) });
    assert.ok(es.verdetto.titolo, k);
    assert.match(testo(es), /non un parere legale/);
  }
  const num = DOMANDE.filter((d) => d.tipo === 'numero' || d.tipo === 'euro');
  for (const d of num) assert.match(d.segnaposto || '', /^es\. /, d.id);
});
