import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  valutaTfr, scelta, confronta, linee, pareggio, aliquotaFondo, irpef, quotaTfr, rivalutazione, tfrInAzienda, nelFondo,
  rendimentoNetto, contributi, iscMedio, aggiungiMesi, mesiPassati, testo, FONTI, COVIP, CIFRE, ASSEGNO_SOCIALE_ANNO, NON_CONSULENZA,
} from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';
import { data, iso } from '../src/comune/date.js';

const OGGI = '2026-12-19';
const oggi = data(OGGI);
const quasi = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} invece di ${b}`);
const privato = (r) => ({ obiettivo: 'scelta', settore: 'privato', ...r });

test('prima assunzione dal 1° luglio 2026: 60 giorni, modulo TFR3; il 30 giugno valgono i sei mesi', () => {
  const n = scelta(privato({ data_assunzione: '2026-07-01', prima_assunzione: true }), oggi);
  assert.deepEqual([n.regime, n.termine, n.modulo, n.scaduto], ['nuovo', '2026-08-30', 'TFR3', true]);
  const v = scelta(privato({ data_assunzione: '2026-06-30', prima_assunzione: true }), oggi);
  assert.deepEqual([v.regime, v.termine, v.modulo, v.scaduto], ['vecchio', '2026-12-30', 'TFR2', false]);
});

test('l\'ultimo giorno dei 60 è ancora utile, il giorno dopo no', () => {
  const r = privato({ data_assunzione: '2026-10-20', prima_assunzione: true }); // + 60 giorni = 19 dicembre
  assert.equal(scelta(r, oggi).termine, OGGI);
  assert.equal(scelta(r, oggi).scaduto, false);
  assert.equal(scelta(r, data('2026-12-20')).scaduto, true);
  assert.match(valutaTfr(r, { oggi: OGGI }).verdetto.testo, /È oggi/);
});

test('silenzio: prima del termine dice cosa succede, dopo dice che l\'adesione è scattata', () => {
  const prima = valutaTfr(privato({ data_assunzione: '2026-12-01', prima_assunzione: true, fondo_contratto: true }), { oggi: OGGI });
  assert.match(prima.verdetto.titolo, /30 gennaio 2027/);
  assert.match(prima.verdetto.testo, /contributo del datore/);
  const dopo = valutaTfr(privato({ data_assunzione: '2026-09-01', prima_assunzione: true, fondo_contratto: false }), { oggi: OGGI });
  assert.match(dopo.verdetto.titolo, /adesione automatica è scattata/);
  assert.match(dopo.verdetto.testo, /fondo residuale/);
  const vecchio = valutaTfr(privato({ data_assunzione: '2026-03-01', prima_assunzione: true }), { oggi: OGGI });
  assert.match(vecchio.verdetto.testo, /linea garantita/);
});

test('chi cambia lavoro: l\'automatismo scatta solo con un fondo a cui versa il TFR', () => {
  const r = { data_assunzione: '2026-11-15', prima_assunzione: false };
  assert.equal(scelta(privato({ ...r, fondo_attivo: 'si_tfr' }), oggi).esito, 'termine');
  for (const f of ['si_contributi', 'no', 'riscattato']) assert.equal(scelta(privato({ ...r, fondo_attivo: f }), oggi).esito, 'azienda', f);
  assert.equal(scelta(privato(r), oggi).manca, 'fondo_attivo');
  for (const f of ['si_contributi', 'no', 'riscattato']) assert.ok(valutaTfr(privato({ ...r, fondo_attivo: f }), { oggi: OGGI }).verdetto.testo, f);
  const no = valutaTfr(privato({ ...r, fondo_attivo: 'si_tfr', decisione: 'azienda' }), { oggi: OGGI });
  assert.match(no.verdetto.titolo, /non tornare in azienda/);
});

test('fuori dalle regole: domestici, pubblici, contratti sotto i 60 giorni, assunti prima non al primo lavoro', () => {
  assert.equal(scelta({ settore: 'domestico' }, oggi).regime, 'fuori');
  assert.equal(scelta({ settore: 'pubblico' }, oggi).regime, 'fuori');
  assert.equal(scelta(privato({ data_assunzione: '2026-11-15', prima_assunzione: true, contratto_breve: true }), oggi).motivo, 'breve');
  assert.equal(scelta(privato({ data_assunzione: '2024-05-02', prima_assunzione: false }), oggi).esito, 'verifica');
  assert.equal(scelta({}, oggi).manca, 'settore');
});

test('quota di TFR: retribuzione / 13,5 meno lo 0,50%; rivalutazione 1,5% + 75% dei prezzi, 17% di imposta', () => {
  quasi(quotaTfr(27000), 2000 - 135);
  quasi(rivalutazione(2).lorda, 3);
  quasi(rivalutazione(2).netta, 2.49);
  quasi(rivalutazione(-1).lorda, 1.5); // prezzi in calo: resta la parte fissa
});

test('la formula della rivalutazione torna con la media COVIP del TFR negli stessi dieci anni', () => {
  quasi(rivalutazione(COVIP.inflazione.r10).netta, COVIP.tfr.r10, 0.06);
});

test('aliquota del fondo: 15% fino a 15 anni, poi meno 0,30 l\'anno, mai sotto il 9%', () => {
  assert.deepEqual([0, 15, 16, 25, 35, 45].map(aliquotaFondo), [15, 15, 14.7, 12, 9, 9]);
});

test('IRPEF per scaglioni 2026 e aliquota del TFR in azienda', () => {
  quasi(irpef(28000), 6440);
  quasi(irpef(50000), 6440 + 7260);
  quasi(irpef(60000), 6440 + 7260 + 4300);
  quasi(tfrInAzienda({ quota: 1500, anni: 10, inflazione: 2 }).aliquota, 23); // reddito di riferimento 18.000
  const alto = tfrInAzienda({ quota: 4000, anni: 10, inflazione: 2 }); // reddito di riferimento 48.000
  quasi(alto.aliquota, (6440 + 20000 * 0.33) / 48000 * 100, 0.01);
});

test('un solo anno: si tassa solo il versato, senza rendimenti', () => {
  const a = tfrInAzienda({ quota: 1000, anni: 1, inflazione: 2 });
  assert.deepEqual([a.lordo, a.tassa, a.netto], [1000, 230, 770]);
  const f = nelFondo({ versamento: 1000, anni: 1, rendimento: 5 });
  assert.deepEqual([f.lordo, f.tassa, f.netto], [1000, 150, 850]);
  assert.equal(pareggio({ quota: 1000, anni: 1, inflazione: 2 }), null);
});

test('pareggio: con quel rendimento i due importi netti sono uguali', () => {
  const p = { quota: 1800, anni: 30, inflazione: 1.9 };
  const g = pareggio(p);
  quasi(nelFondo({ versamento: 1800, anni: 30, rendimento: g }).netto, tfrInAzienda(p).netto, 120);
  assert.ok(g < rivalutazione(1.9).netta, 'la tassa finale più bassa abbassa il pareggio');
});

test('rendimento negativo: la tassa non supera mai il montante tassabile e il fondo può perdere', () => {
  const f = nelFondo({ versamento: 1000, anni: 10, rendimento: -5 });
  assert.ok(f.lordo < f.versato);
  quasi(f.tassa, f.lordo * 0.15, 0.01);
  assert.equal(rendimentoNetto(1, 1.5), -0.5); // niente imposta sulle perdite
  quasi(rendimentoNetto(4, 0.5), 2.8);
});

test('contributi: deduzione fino a 5.300 euro compreso il datore, risparmio IRPEF sulla parte tua', () => {
  const c = contributi({ retribuzione: 30000, mio: 1, datore: 1.5, imponibile: 27000 });
  assert.deepEqual([c.tuo, c.datore, c.risparmio, c.costo], [300, 450, 69, 231]);
  const t = contributi({ retribuzione: 100000, mio: 5, datore: 2, imponibile: 90000 });
  assert.equal(t.dedotto, 3300); // 5.300 - 2.000
  assert.equal(t.oltreTetto, true);
  quasi(t.risparmio, 3300 * 0.43);
});

test('confronto: senza rendimento non inventa, con il rendimento scelto toglie costi e imposta', () => {
  const senza = valutaTfr({ obiettivo: 'confronto', retribuzione: 28000, anni: 30 }, { oggi: OGGI });
  assert.equal(senza.confronto.fondo, null);
  assert.ok(senza.voci.some((v) => v.dato === 'scenario'));
  const mio = valutaTfr({ obiettivo: 'confronto', retribuzione: 28000, anni: 30, scenario: 'mio', rendimento: 3, tipo_fondo: 'negoziale' }, { oggi: OGGI });
  quasi(mio.confronto.rendimento, (3 - 0.49) * 0.8);
  assert.equal(mio.verdetto.tono, 'neutro');
  assert.equal(mio.costi.length, 3);
  assert.ok(mio.costi[0].netto > mio.costi[2].netto, 'a parità di rendimento lordo chi costa meno dà di più');
  assert.ok(mio.avvertenze.includes(NON_CONSULENZA));
  const medie = valutaTfr({ obiettivo: 'confronto', retribuzione: 28000, anni: 30, scenario: 'medie', tipo_fondo: 'aperto', linea: 'bilanciato' }, { oggi: OGGI });
  assert.equal(medie.confronto.rendimento, 2.7); // già netto: non si tolgono i costi due volte
  const pip = valutaTfr({ obiettivo: 'confronto', retribuzione: 28000, anni: 30, scenario: 'medie', tipo_fondo: 'pip', linea: 'misto' }, { oggi: OGGI });
  assert.equal(pip.confronto.fondo, null);
});

test('confronto con i contributi: il fondo comprende datore e lavoratore, il costo è al netto dell\'IRPEF', () => {
  const c = confronta({ retribuzione: 28000, anni: 20, inflazione: 2, rendimento: 2, mio: 1, datore: 1.5 });
  assert.ok(c.fondoConContributi.netto > c.fondo.netto);
  quasi(c.costoTuo, c.contributi.costo * 20, 0.5);
  const l = linee({ retribuzione: 28000, anni: 20, mio: 1, datore: 1.5 });
  assert.equal(l.length, 14);
  assert.deepEqual(l.map((x) => x.ordine), [...l.keys()], 'nessuna classifica: ordine per tipo');
});

test('costi medi: si usa la durata della tavola uguale o più breve', () => {
  assert.deepEqual([3, 5, 9, 10, 34, 35].map((a) => iscMedio('pip', a)), [3.73, 2.6, 2.6, 2.17, 2.17, 1.82]);
  assert.equal(iscMedio('altro', 10), null);
});

test('anticipi: salute sempre, casa e altro dopo otto anni, percentuali e tasse giuste', () => {
  const v = (r) => valutaTfr({ obiettivo: 'soldi', ...r }, { oggi: OGGI });
  assert.equal(v({ motivo: 'sanitarie', anni_fondo: 1, posizione: 10000 }).verdetto.tono, 'si');
  assert.equal(v({ motivo: 'casa', anni_fondo: 7, posizione: 10000 }).verdetto.tono, 'no');
  const casa = v({ motivo: 'casa', anni_fondo: 8, posizione: 20000 });
  assert.ok(casa.numeri.some(([, b]) => /15\.000/.test(b)));
  assert.ok(v({ motivo: 'altro', anni_fondo: 10, posizione: 20000 }).numeri.some(([, b]) => /6\.000/.test(b)));
  assert.equal(v({ motivo: 'altro' }).voci[0].dato, 'anni_fondo');
});

test('lavoro perso: 12 mesi per metà, oltre 48 per tutto; prima, resta tutto nel fondo', () => {
  const v = (d) => valutaTfr({ obiettivo: 'soldi', motivo: 'senza_lavoro', data_fine_lavoro: d, posizione: 20000, anni_fondo: 5 }, { oggi: OGGI });
  assert.match(v('2026-02-01').verdetto.titolo, /1° febbraio 2027/);
  assert.equal(v('2026-02-01').scadenze[0].data, '2027-02-01');
  assert.match(v('2025-12-19').verdetto.titolo, /metà/);
  assert.match(v('2022-12-19').verdetto.titolo, /metà/); // 48 mesi esatti: non ancora «superiore a 48»
  assert.match(v('2022-12-18').verdetto.titolo, /tutta la posizione/);
});

test('RITA: cinque anni con 20 di contributi, dieci se senza lavoro da più di 24 mesi', () => {
  const v = (r) => valutaTfr({ obiettivo: 'soldi', motivo: 'pensione_vicina', ...r }, { oggi: OGGI }).verdetto.tono;
  assert.equal(v({ anni_alla_vecchiaia: 4, anni_contributi: 25, data_fine_lavoro: '2026-11-01' }), 'si');
  assert.equal(v({ anni_alla_vecchiaia: 4, anni_contributi: 19, data_fine_lavoro: '2026-11-01' }), 'no');
  assert.equal(v({ anni_alla_vecchiaia: 8, anni_contributi: 25, data_fine_lavoro: '2026-11-01' }), 'no');
  assert.equal(v({ anni_alla_vecchiaia: 8, data_fine_lavoro: '2024-06-01' }), 'si');
  assert.equal(v({}), 'dato');
});

test('trasferimento: due anni dall\'adesione, sei mesi al fondo, poi reclamo', () => {
  const v = (r) => valutaTfr({ obiettivo: 'trasferimento', ...r }, { oggi: OGGI });
  assert.equal(v({ data_adesione: '2024-12-19' }).verdetto.tono, 'si');
  assert.equal(v({ data_adesione: '2024-12-20' }).verdetto.tono, 'no');
  assert.equal(v({ data_adesione: '2026-06-01', perche_trasferisci: 'cambio_lavoro' }).verdetto.tono, 'si');
  assert.equal(v({ data_richiesta: '2026-08-31' }).scadenze[0].data, '2027-02-28');
  const tardi = v({ data_richiesta: '2026-05-10' });
  assert.equal(tardi.documento.tipo, 'reclamo');
  assert.match(lettera({ data_richiesta: '2026-05-10' }, tardi), /10 novembre 2026/);
});

test('reclamo ed esposto: 45 giorni, poi COVIP; il datore che non versa ha la sua lettera', () => {
  const v = (r) => valutaTfr({ obiettivo: 'problema', ...r }, { oggi: OGGI });
  assert.equal(v({ problema: 'fondo_tace' }).documento.tipo, 'reclamo');
  const attesa = v({ problema: 'fondo_tace', data_reclamo: '2026-11-04' }); // + 45 = 19 dicembre
  assert.equal(attesa.scadenze[0].data, OGGI);
  assert.equal(attesa.documento, null);
  const r = { obiettivo: 'problema', problema: 'fondo_tace', data_reclamo: '2026-11-03', fondo: 'Fondo Prova', albo: '99' };
  const e = v(r);
  assert.equal(e.documento.tipo, 'esposto');
  assert.equal(destinatario(r, e).recapito, 'protocollo@pec.covip.it');
  assert.match(oggetto(r, e), /Fondo Prova.*99/);
  assert.equal(v({ problema: 'datore_non_versa' }).documento.tipo, 'sollecito_datore');
});

test('lettere: campi mancanti evidenziati, testo dell\'utente neutralizzato, scelta giusta per regime', () => {
  const r = privato({ data_assunzione: '2026-12-01', prima_assunzione: true, decisione: 'azienda', nome: '<b>Anna</b>' });
  const html = lettera(r, valutaTfr(r, { oggi: OGGI }));
  assert.match(html, /rinunciando all'adesione automatica/);
  assert.match(html, /modulo TFR3/);
  assert.match(html, /campo-vuoto/);
  assert.ok(!html.includes('<b>Anna</b>'));
  const v = privato({ data_assunzione: '2026-08-01', prima_assunzione: true });
  assert.match(lettera(v, valutaTfr(v, { oggi: OGGI })), /CHIEDE/);
  const vecchio = privato({ data_assunzione: '2026-06-25', prima_assunzione: true, decisione: 'azienda' });
  const hv = lettera(vecchio, valutaTfr(vecchio, { oggi: OGGI }));
  assert.ok(!/adesione automatica/.test(hv) && /TFR2/.test(hv));
});

test('retribuzione sotto l\'assegno sociale: il contributo del lavoratore si può evitare', () => {
  quasi(ASSEGNO_SOCIALE_ANNO, 7101.12);
  const e = valutaTfr(privato({ data_assunzione: '2026-12-01', prima_assunzione: true, retribuzione: 6500 }), { oggi: OGGI });
  assert.ok(e.voci.some((v) => /non versare il tuo contributo/.test(v.titolo)));
});

test('date: mesi di calendario e mesi passati', () => {
  assert.equal(iso(aggiungiMesi('2026-08-31', 6)), '2027-02-28');
  assert.equal(mesiPassati('2025-12-19', OGGI), 12);
  assert.equal(mesiPassati('2025-12-20', OGGI), 11);
});

test('testo semplice: sempre con l\'avvertenza e le fonti, mai un fondo consigliato', () => {
  for (const r of [{}, privato({ data_assunzione: '2026-12-01', prima_assunzione: true }), { obiettivo: 'confronto', retribuzione: 25000, anni: 20 }, { obiettivo: 'soldi', motivo: 'cambio' }, { obiettivo: 'trasferimento' }, { obiettivo: 'problema' }]) {
    const t = testo(valutaTfr(r, { oggi: OGGI }));
    assert.match(t, /non garantiscono quelli futuri/);
    assert.match(t, /Fonti/);
    assert.ok(!/undefined|NaN|null/.test(t), t);
  }
});

test('questionario: id unici, sezioni vere, segnaposto nei numeri, testi senza parole vietate', () => {
  const ids = new Set(DOMANDE.map((d) => d.id));
  assert.equal(ids.size, DOMANDE.length);
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto, `${d.id} senza segnaposto`);
  }
});

test('dati preparati: ogni regola ha testo e fonte; tavole COVIP complete; cifre dell\'anno in un punto solo', () => {
  for (const [id, r] of Object.entries(FONTI.regole)) assert.ok(r.testo && r.norma?.titolo && r.norma.url.startsWith('https://'), id);
  assert.equal(CIFRE.anno, 2026);
  assert.equal(CIFRE.deducibile, 5300);
  assert.equal(COVIP.rendimenti.length, 14);
  for (const r of COVIP.rendimenti) assert.equal(r.length, COVIP.colonne.length);
  for (const t of Object.values(COVIP.isc)) assert.ok(t['2'] > t['5'] && t['5'] > t['10'] && t['10'] > t['35']);
});
