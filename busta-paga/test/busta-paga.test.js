import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valutaBusta, testo, conto, contributiAnno, aliquoteContributi, fiscoAnno, detrazioneConiuge, detrazioneFigli, detrazioneAscendenti,
  quotaTfr, lordoAnnuo, prescrizione, riconosciAliquota, preparaComune, irpefMese, FONTI, GLOSSARIO, P, VERIFICATO,
} from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, oggetto } from '../src/documento.js';
import { doveVanno, ANNO_IMPOSTA } from '../../tasse/src/regole.js';

const leggi = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const stato = leggi('../../tasse/dati/stato.json');
const comuni = leggi('../../tasse/dati/comuni.json').comuni;
const comune = (istat) => { const riga = comuni.find((c) => c[0] === istat); return preparaComune(stato, riga, leggi(`../../tasse/dati/p/${riga[2]}.json`)[istat]); };
const BARI = comune('072006');
const vicino = (a, b, t = 0.011, m = '') => assert.ok(Math.abs(a - b) <= t, `${m} ${a} invece di ${b}`);
const base = { periodo: 'anno', mensilita: '13', rapporto: 'privato', azienda: 'industria' };

test('stesso conto di «Dove finiscono le mie tasse» su tutta la scala dei redditi e in più Comuni', () => {
  assert.equal(P.anno, ANNO_IMPOSTA);
  for (const c of [BARI, comune('001272'), comune('058091'), comune('015146')]) {
    for (const lordo of [6000, 9000, 12000, 16000, 16600, 18000, 22000, 24000, 30000, 31000, 36000, 44000, 60000, 90000]) {
      const mio = conto(lordo, base, c);
      const suo = doveVanno({ modo: 'stima', tipo: 'dipendente', reddito: mio.imponibile }, stato.cofog, c);
      // il trattamento integrativo tra 15.000 e 28.000 dipende dai familiari: qui non ce ne sono
      vicino(mio.netto, mio.imponibile - suo.saldo, 0.03, `${c.nome} ${lordo}`);
      vicino(mio.fisco.netta, suo.irpef.netta, 0.011);
    }
  }
});

test('contributi: aliquote per settore, apprendista, pubblico', () => {
  const tot = (r) => Math.round(aliquoteContributi(r).totale * 100) / 100;
  assert.equal(tot({ azienda: 'industria' }), 9.19);
  assert.equal(tot({ azienda: 'industria15' }), 9.49);
  assert.equal(tot({ azienda: 'servizi5' }), 9.36);
  assert.equal(tot({ azienda: 'servizi' }), 9.46);
  assert.equal(tot({ azienda: 'servizi15' }), 9.76);
  assert.equal(tot({ azienda: 'industria', apprendista: true }), 5.84);
  assert.equal(tot({ azienda: 'vista', aliquota_vista: 9.599 }), 9.6);
  assert.equal(tot({ rapporto: 'pubblico', ente: 'stato' }), 9.15);
  assert.equal(tot({ rapporto: 'pubblico', ente: 'enti' }), 9.2);
  assert.equal(tot({ rapporto: 'pubblico', ente: 'stato', tfs: true }), 11.15);
  assert.equal(aliquoteContributi({}).note.length, 1);
});

test('contributi: 1% oltre la prima fascia e massimale per chi versa dal 1996', () => {
  const a = contributiAnno(60000, { azienda: 'industria' });
  vicino(a.righe.find((x) => x.id === 'uno').euro, (60000 - 56224) * 0.01);
  const b = contributiAnno(150000, { azienda: 'industria', nuovo_iscritto: true });
  vicino(b.totale, 122295 * 0.0919 + (122295 - 56224) * 0.01, 0.02);
  assert.ok(contributiAnno(150000, { azienda: 'industria', nuovo_iscritto: false }).totale > b.totale);
  assert.match(contributiAnno(150000, { azienda: 'industria' }).note.join(' '), /dal 1996/);
});

test('madri di tre figli: esonero fino a 3.000 euro', () => {
  const r = { azienda: 'industria', mamma3: true };
  vicino(contributiAnno(20000, r).totale, 0);
  vicino(contributiAnno(40000, r).totale, 40000 * 0.0919 - 3000);
});

test('familiari a carico: coniuge, figli da 21 anni, genitori', () => {
  assert.equal(detrazioneConiuge(15000), 690);
  vicino(detrazioneConiuge(7500), 745);
  assert.equal(detrazioneConiuge(30000), 710);
  assert.equal(detrazioneConiuge(34900), 720);
  assert.equal(detrazioneConiuge(60000), 345);
  assert.equal(detrazioneConiuge(80001), 0);
  vicino(detrazioneFigli(19000, 1), 760);
  vicino(detrazioneFigli(19000, 1, 50), 380);
  vicino(detrazioneFigli(22000, 2), 1520);
  assert.equal(detrazioneFigli(95000, 1), 0);
  vicino(detrazioneAscendenti(20000, 1), 562.5);
});

test('taglio del cuneo e trattamento integrativo sulle soglie', () => {
  const b = (x, r = {}) => Object.fromEntries(fiscoAnno(x, r).bonus.map((y) => [y.id, y.euro]));
  assert.deepEqual(b(14000), { somma: 742, integrativo: 1200 });
  assert.deepEqual(b(8000), { somma: 568 }); // IRPEF lorda 1.840 < 1.880: niente trattamento integrativo
  assert.equal(b(8500).integrativo, 1200);
  assert.deepEqual(b(20000), { somma: 960 });
  assert.deepEqual(b(20001), {});
  assert.equal(fiscoAnno(20001, {}).detrazioni.find((d) => d.id === 'cuneo').euro, 1000);
  assert.equal(fiscoAnno(36000, {}).detrazioni.find((d) => d.id === 'cuneo').euro, 500);
  assert.ok(!fiscoAnno(40001, {}).detrazioni.some((d) => d.id === 'cuneo'));
});

test('trattamento integrativo sopra 15.000 euro quando i familiari a carico superano l\'imposta', () => {
  const senza = fiscoAnno(16000, {});
  assert.ok(!senza.bonus.some((x) => x.id === 'integrativo'));
  const con = fiscoAnno(16000, { coniuge_carico: true });
  // 1.910 + 1.190 × 0,9230 + 690 − 3.680
  vicino(con.bonus.find((x) => x.id === 'integrativo').euro, 1910 + 1190 * 0.923 + 690 - 3680);
  assert.equal(con.netta, 0);
});

test('anno non intero: detrazioni in proporzione, minimo di legge e percentuale sul reddito riportato all\'anno', () => {
  const f = fiscoAnno(3000, { a_termine: true }, 3 / 12);
  assert.equal(f.detrazioni.find((d) => d.id === 'lavoro').euro, 1380);
  assert.equal(fiscoAnno(3000, { a_termine: false }, 3 / 12).detrazioni[0].euro, 690);
  // 10.000 euro in sei mesi valgono 20.000 in un anno: 4,8% e non 5,3%
  vicino(fiscoAnno(10000, {}, 0.5).bonus.find((x) => x.id === 'somma').euro, 480);
  vicino(fiscoAnno(10000, {}, 0.5).bonus.find((x) => x.id === 'integrativo').euro, 600);
});

test('lordo: mensile, annuo, part-time, mesi', () => {
  assert.equal(lordoAnnuo({ lordo: 1800, periodo: 'mese', mensilita: '14' }).annuo, 25200);
  assert.equal(lordoAnnuo({ lordo: 1720, mensilita: '14', part_time: true, lordo_pieno: true, percentuale: 60 }).annuo, 14448);
  assert.equal(lordoAnnuo({ lordo: 1000, mensilita: '13', part_time: true, lordo_pieno: false }).annuo, 13000);
  assert.equal(lordoAnnuo({ lordo: 26000, periodo: 'anno', mensilita: '13', tutto_anno: false, mesi: 6 }).annuo, 13000);
  assert.deepEqual(lordoAnnuo({}).servono.map((s) => s.id), ['lordo', 'mensilita']);
});

test('mese normale, tredicesima senza detrazioni e conguaglio che chiude l\'anno', () => {
  for (const [lordo, mensilita] of [[14000, '13'], [26000, '13'], [33000, '14'], [45000, '14'], [52000, '13']]) {
    const e = valutaBusta({ ...base, lordo, mensilita }, { comune: BARI });
    const m = e.mese, n = Number(mensilita) - 12;
    assert.equal(m.aggiuntiva.detrazioni, 0);
    if (lordo < 50000) assert.ok(m.aggiuntiva.netto < m.ordinario.netto, String(lordo));
    vicino(m.ordinario.netto * 12 + m.aggiuntiva.netto * n - m.conguaglio - e.annuo.addizionali, e.annuo.netto, 1, String(lordo));
  }
  vicino(irpefMese(28000 / 12), 6440 / 12, 0.02);
});

test('TFR: lordo diviso 13,5 meno lo 0,50%; nel pubblico non si calcola', () => {
  const t = quotaTfr(27000);
  assert.equal(t.quota, 2000);
  assert.equal(t.contributo, 135);
  assert.equal(t.anno, 1865);
  assert.equal(valutaBusta({ ...base, rapporto: 'pubblico', lordo: 27000 }).tfr, null);
});

test('fondo pensione: si toglie dal reddito fino a 5.300 euro', () => {
  const senza = conto(40000, base, BARI);
  const con = conto(40000, { ...base, fondo_annuo: 1000 }, BARI);
  vicino(con.imponibile, senza.imponibile - 1000);
  assert.ok(senza.netto - con.netto < 1000);
  vicino(conto(90000, { ...base, fondo_annuo: 7000 }, BARI).imponibile, conto(90000, base, BARI).imponibile - 5300);
});

test('aumento: la differenza dei due conti, voce per voce, e l\'imposta del 5% sui rinnovi', () => {
  const r = { ...base, caso: 'aumento', lordo: 27500, aumento: 120, aumento_periodo: 'mese' };
  const a = valutaBusta(r, { comune: BARI }).aumento;
  assert.equal(a.lordo, 1560);
  vicino(a.netto, conto(29060, r, BARI).netto - conto(27500, r, BARI).netto);
  vicino(a.lordo + a.righe.reduce((x, y) => x + y.euro, 0), a.netto, 0.03);
  const n = valutaBusta({ ...r, rinnovo: true, reddito_2025_ok: true }, { comune: BARI }).aumento.rinnovo;
  vicino(n.netto, (1560 - 1560 * 0.0919) * 0.95, 0.03);
  assert.equal(valutaBusta({ ...r, rinnovo: true, reddito_2025_ok: false }).aumento.rinnovo.esito, 'no');
  assert.equal(valutaBusta({ ...r, rinnovo: true }).aumento.rinnovo.esito, 'dato');
  assert.equal(valutaBusta({ ...r, rapporto: 'pubblico', rinnovo: true, reddito_2025_ok: true }).aumento.rinnovo, null);
});

test('aumento che fa perdere un bonus: lo dice', () => {
  // da 8.490 a 8.510 euro circa di imponibile la somma del cuneo scende dal 7,1% al 5,3%
  const e = valutaBusta({ ...base, caso: 'aumento', lordo: 9350, aumento: 50, aumento_periodo: 'anno' }, { comune: BARI });
  assert.ok(e.aumento.netto < 0, String(e.aumento.netto));
  assert.equal(e.verdetto.tono, 'forse');
  assert.match(e.verdetto.titolo, /non ti resta nulla/);
});

const BUSTA = { caso: 'controllo', periodo: 'mese', lordo: 1850, mensilita: '13', rapporto: 'privato', azienda: 'industria15', b_mese: '10', b_anno: 2026, b_lordo: 1850 };
function bustaGiusta() {
  const m = valutaBusta(BUSTA, { comune: BARI }).mese;
  const o = m.ordinario;
  return { ...BUSTA, b_contributi: o.contributi, b_imponibile: o.imponibile, b_irpef_lorda: o.lorda, b_detrazioni: o.detrazioni, b_irpef: o.irpef, b_bonus: 0, b_addizionali: m.rataAddizionali, b_netto: m.nettoConRate };
}

test('controllo: una busta costruita con le regole torna in ogni voce', () => {
  const e = valutaBusta(bustaGiusta(), { comune: BARI });
  assert.equal(e.verdetto.tono, 'si');
  assert.deepEqual(e.controllo.voci.map((v) => v.esito), Array(7).fill('torna'));
  assert.ok(e.controllo.chiude);
});

test('controllo: detrazione del cuneo mancante, una sola voce diversa, totale che torna', () => {
  const b = bustaGiusta();
  const e = valutaBusta({ ...b, b_detrazioni: b.b_detrazioni - 83.33, b_irpef: b.b_irpef + 83.33, b_netto: b.b_netto - 83.33 }, { comune: BARI });
  assert.ok(e.controllo.chiude);
  assert.deepEqual(e.controllo.diverse.map((v) => v.id), ['detrazioni']);
  assert.match(e.controllo.diverse[0].testo, /taglio del cuneo/);
});

test('controllo: netto più basso, cause secondo il mese; l\'altra trattenuta scritta chiude il conto', () => {
  const b = bustaGiusta();
  const e = valutaBusta({ ...b, b_netto: b.b_netto - 60 }, { comune: BARI });
  vicino(e.controllo.differenza, -60, 0.02);
  const titoli = e.controllo.cause.map((c) => c.titolo).join('|');
  assert.match(titoli, /Trattenute che hai firmato/);
  assert.doesNotMatch(titoli, /Conguaglio/);
  assert.ok(valutaBusta({ ...b, b_netto: b.b_netto - 60, b_altre: 60 }, { comune: BARI }).controllo.chiude);
  const dic = valutaBusta({ ...b, b_mese: '12', b_addizionali: 0, b_netto: b.b_netto - 200 }, { comune: BARI });
  assert.equal(dic.controllo.cause[0].titolo, 'Conguaglio di fine anno');
  assert.ok(!dic.controllo.cause.some((c) => c.titolo === 'Rate delle addizionali'));
  const piu = valutaBusta({ ...b, b_netto: b.b_netto + 90 }, { comune: BARI });
  assert.match(piu.controllo.cause[0].titolo, /Straordinari/);
});

test('controllo: mese con la tredicesima e lordo fisso mancante', () => {
  const m = valutaBusta(BUSTA, { comune: BARI }).mese;
  const e = valutaBusta({ ...BUSTA, b_mese: '12', b_lordo: 3700, b_con_aggiuntiva: true, b_aggiuntiva: 1850, b_netto: m.ordinario.netto + m.aggiuntiva.netto }, { comune: BARI });
  assert.ok(e.controllo.chiude, JSON.stringify(e.controllo.differenza));
  const s = valutaBusta({ ...bustaGiusta(), lordo: undefined }, { comune: BARI });
  assert.equal(s.verdetto.tono, 'si');
  assert.match(s.note.join(' '), /uso il lordo di questo mese/);
});

test('controllo: dati mancanti e anni diversi dal 2026', () => {
  assert.deepEqual(valutaBusta({ ...BUSTA, b_lordo: undefined }).servono.map((s) => s.id), ['b_lordo', 'b_netto']);
  const e = valutaBusta({ ...BUSTA, b_anno: 2024, b_netto: 1400 });
  assert.equal(e.verdetto.tono, 'dato');
  assert.equal(e.controllo, null);
});

test('riconosce la percentuale dei contributi', () => {
  assert.match(riconosciAliquota(9.49).nome, /cassa integrazione straordinaria/);
  assert.match(riconosciAliquota(5.84).nome, /apprendista/);
  assert.equal(riconosciAliquota(7.5), null);
});

test('prescrizione: cinque anni dal giorno di paga', () => {
  assert.equal(prescrizione('2026-11-27'), '2031-11-27');
  assert.equal(prescrizione('2024-02-29'), '2029-02-28');
  assert.equal(prescrizione(''), null);
});

test('addizionali: senza Comune serve un dato, ma sono zero se l\'IRPEF è zero', () => {
  assert.equal(valutaBusta({ ...base, lordo: 27000 }).annuo.regionale.euro, null);
  assert.equal(valutaBusta({ ...base, lordo: 8000 }).annuo.regionale.euro, 0);
});

test('lettere: tre tipi, voci diverse riportate, niente testo non protetto', () => {
  const b = bustaGiusta();
  const r = { ...b, b_detrazioni: 100, b_irpef: 200, nome: '<b>Ada</b>' };
  const e = valutaBusta(r, { comune: BARI });
  const t = lettera(r, e);
  assert.match(t, /Detrazioni: in busta/);
  assert.match(t, /&lt;b&gt;Ada/);
  assert.match(oggetto(r), /ottobre 2026/);
  assert.match(lettera({ ...r, lettera: 'correzione' }, e), /1219 c\.c\..*2943 c\.c\./s);
  assert.match(lettera({ ...r, lettera: 'consegna' }, e), /legge 5 gennaio 1953/);
  assert.match(lettera({ caso: 'controllo' }, valutaBusta({ caso: 'controllo' })), /campo-vuoto/);
});

test('testo semplice per ogni caso, senza valori rotti', () => {
  for (const r of [{}, { ...base, lordo: 27500 }, { ...base, caso: 'aumento', lordo: 27500, aumento: 100 }, bustaGiusta(), { ...BUSTA, b_anno: 2023 }, { caso: 'controllo' }]) {
    for (const c of [null, BARI]) assert.doesNotMatch(testo(valutaBusta(r, { comune: c })), /undefined|NaN|null|\[object/);
  }
});

test('fonti e dati: ogni fonte citata esiste, con indirizzo e frasi ritrovate; domande ben formate', () => {
  const d = leggi('../dati/fonti.json');
  assert.equal(d.verificato_il, VERIFICATO);
  assert.ok(Object.keys(d.fonti).length >= 30);
  for (const [k, f] of Object.entries(d.fonti)) {
    assert.match(f.url, /^https:\/\//, k);
    assert.ok(f.frasi_ritrovate.length, k);
    assert.ok(FONTI[k], k);
  }
  for (const [t, , f] of GLOSSARIO) if (f) assert.ok(FONTI[f], `${t}: ${f}`);
  const src = readFileSync(new URL('../src/regole.js', import.meta.url), 'utf8');
  for (const m of src.matchAll(/fonte: '([a-z0-9_]+)'/g)) assert.ok(FONTI[m[1]], m[1]);
  const sez = new Set(SEZIONI.map((s) => s.id));
  for (const q of DOMANDE) {
    assert.ok(sez.has(q.sezione), q.id);
    if (['numero', 'euro'].includes(q.tipo)) assert.ok(q.segnaposto, `segnaposto ${q.id}`);
  }
  assert.equal(new Set(DOMANDE.map((q) => q.id)).size, DOMANDE.length);
});
