// Separazione e divorzio: strade possibili, termini per il divorzio, costi certi, criteri senza cifre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaSeparazione, testo, quandoDivorzio, quandoScioglimento, confermaInComune, aggiungiMesi, figliCheContano, FONTI, VERIFICATO, COSTI, MESI_DIVORZIO } from '../src/regole.js';
import { DOMANDE, SEZIONI, situazione, comunePossibile } from '../src/domande.js';
import { lettera, oggetto } from '../src/documento.js';
import DATI from '../src/dati/fonti.js';

const OGGI = { oggi: '2026-12-13' };
const v = (s) => valutaSeparazione(s, OGGI);
const strada = (e, id) => e.strade.find((x) => x.id === id);
const NESSUN_FIGLIO = { figli_minori: false, figli_non_autosufficienti: false, figli_disabili: false };
const BASE = { legame: 'matrimonio', fase: 'inizio', accordo: 'si', ...NESSUN_FIGLIO, trasferimenti: false };

test('senza il legame: si chiede quello, niente strade', () => {
  const e = v({});
  assert.equal(e.verdetto.tono, 'dato');
  assert.deepEqual(e.mancano, ['legame']);
  assert.equal(e.strade.length, 0);
});

test('sposati d\'accordo, senza figli e senza passaggi di beni: il Comune è possibile, 16 euro al massimo', () => {
  const e = v(BASE);
  assert.equal(strada(e, 'comune').stato, 'si');
  assert.equal(strada(e, 'negoziazione').stato, 'si');
  assert.equal(strada(e, 'congiunta').stato, 'si');
  assert.equal(strada(e, 'cumulo').stato, 'si');
  assert.equal(strada(e, 'giudiziale').stato, 'forse');
  assert.equal(e.costi.find((c) => c.fonte === 'comune_costo').euro, 16);
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(comunePossibile(BASE));
});

test('in Comune non si può con figli comuni minori, maggiorenni non autosufficienti o con disabilità grave', () => {
  for (const k of ['figli_minori', 'figli_non_autosufficienti', 'figli_disabili']) {
    const e = v({ ...BASE, [k]: true });
    assert.equal(strada(e, 'comune').stato, 'no', k);
    assert.match(strada(e, 'comune').perche, /figli/);
    assert.equal(strada(e, 'negoziazione').stato, 'si', 'con gli avvocati sì, con l\'autorizzazione del PM');
    assert.match(strada(e, 'negoziazione').comporta.join(' '), /autorizza/);
  }
  assert.equal(figliCheContano({ figli_minori: false, figli_non_autosufficienti: false }), null, 'manca una risposta: non si sa');
});

test('in Comune non si può con passaggi di beni o una tantum; l\'assegno periodico invece sì', () => {
  const e = v({ ...BASE, trasferimenti: true });
  assert.equal(strada(e, 'comune').stato, 'no');
  assert.match(strada(e, 'comune').perche, /assegno periodico invece sì/);
  assert.equal(strada(e, 'negoziazione').stato, 'si');
  assert.ok(!comunePossibile({ ...BASE, trasferimenti: true }));
});

test('senza accordo: solo la causa giudiziale, 98 euro più 27, e il patrocinio', () => {
  const e = v({ ...BASE, accordo: 'no', figli_minori: true });
  assert.equal(strada(e, 'giudiziale').stato, 'si');
  for (const id of ['comune', 'negoziazione', 'congiunta']) assert.equal(strada(e, id).stato, 'no', id);
  assert.equal(strada(e, 'cumulo').stato, 'forse');
  assert.deepEqual(e.costi.filter((c) => c.euro > 0).map((c) => c.euro), [COSTI.contributo_contenziosa.euro, COSTI.anticipazione.euro]);
  assert.deepEqual([COSTI.contributo_contenziosa.euro, COSTI.anticipazione.euro], [98, 27]);
  assert.ok(e.collegamenti.some((c) => c.strumento === 'patrocinio'));
  assert.ok(e.criteri.some((c) => c.id === 'separazione_giudiziale'), 'si spiega l\'addebito');
  assert.match(strada(e, 'giudiziale').comporta.join(' '), /dove vivono abitualmente i figli/);
});

test('accordo solo in parte: avvocati e domanda congiunta da valutare', () => {
  const e = v({ ...BASE, accordo: 'parziale' });
  assert.equal(strada(e, 'comune').stato, 'no');
  assert.equal(strada(e, 'negoziazione').stato, 'forse');
  assert.equal(strada(e, 'congiunta').stato, 'forse');
  assert.equal(strada(e, 'giudiziale').stato, 'si');
});

test('termini per il divorzio: 6 mesi se consensuale, 12 se giudiziale, dal giorno dopo; fine mese col calendario comune', () => {
  assert.deepEqual(quandoDivorzio('2026-06-10', 'comune'), { mesi: 6, compiuto: '2026-12-10', dal: '2026-12-11', fonte: 'termini_divorzio' });
  assert.equal(quandoDivorzio('2026-06-10', 'negoziazione').dal, '2026-12-11');
  assert.equal(quandoDivorzio('2026-06-10', 'giudiziale').dal, '2027-06-11');
  assert.equal(quandoDivorzio('2026-08-31', 'consensuale').compiuto, '2027-02-28');
  assert.equal(quandoDivorzio('2027-08-31', 'consensuale').compiuto, '2028-02-29', 'anno bisestile');
  assert.equal(quandoDivorzio('2026-06-10', 'non_so'), null);
  assert.equal(quandoDivorzio('2026-02-30', 'comune'), null, 'data inesistente');
  assert.equal(aggiungiMesi('2026-12-31', 2).toISOString().slice(0, 10), '2027-02-28');
  assert.deepEqual(MESI_DIVORZIO, { comune: 6, negoziazione: 6, consensuale: 6, giudiziale: 12 });
});

test('già separati: la data del divorzio, passata o futura, e l\'avviso se siete tornati insieme', () => {
  const e = v({ ...BASE, fase: 'separati', tipo_separazione: 'negoziazione', data_separazione: '2026-03-01' });
  const d = e.date.find((x) => x.id === 'divorzio_negoziazione');
  assert.equal(d.data, '2026-09-02');
  assert.equal(d.passata, true);
  assert.match(d.testo, /data certificata nell'accordo/);
  const f = v({ ...BASE, fase: 'separati', tipo_separazione: 'giudiziale', data_separazione: '2026-03-01', riconciliazione: true });
  assert.equal(f.date[0].data, '2027-03-02');
  assert.equal(f.date[0].passata, false);
  assert.ok(f.avvisi.some((a) => /tornati insieme/.test(a.titolo)));
  assert.ok(v({ ...BASE, fase: 'separati' }).mancano.includes('data_separazione'));
  assert.ok(v({ ...BASE, fase: 'separati', data_separazione: '2026-03-01' }).mancano.includes('tipo_separazione'));
});

test('separazione prevista: senza tipo calcolo i due casi; in Comune anche la conferma dopo 30 giorni', () => {
  const e = v({ ...BASE, data_separazione: '2027-01-15' });
  assert.deepEqual(e.date.map((d) => [d.id, d.data]), [['divorzio_consensuale', '2027-07-16'], ['divorzio_giudiziale', '2028-01-16']]);
  assert.ok(e.avvisi.some((a) => /futuro/.test(a.titolo)));
  const c = v({ ...BASE, tipo_separazione: 'comune', data_separazione: '2027-01-15' });
  assert.equal(c.date.find((d) => d.id === 'conferma').data, '2027-02-14');
  assert.equal(confermaInComune('2027-01-15'), '2027-02-14');
  assert.match(c.date.find((d) => d.id === 'divorzio_comune').testo, /primo atto firmato in Comune \(non dalla conferma\)/);
});

test('unione civile: prima la dichiarazione, poi tre mesi; niente separazione', () => {
  const e = v({ legame: 'unione_civile', fase: 'inizio', accordo: 'si', ...NESSUN_FIGLIO, trasferimenti: false });
  assert.equal(strada(e, 'dichiarazione').stato, 'si');
  assert.equal(strada(e, 'comune').stato, 'forse', 'dopo i tre mesi');
  assert.ok(!strada(e, 'cumulo'));
  const d = v(situazione({ legame: 'unione_civile', fase_unione: 'dichiarato', data_dichiarazione: '2026-11-30', accordo: 'si', ...NESSUN_FIGLIO, trasferimenti: false }));
  assert.equal(strada(d, 'dichiarazione').stato, 'fatto');
  assert.equal(strada(d, 'comune').stato, 'si');
  assert.equal(d.date[0].data, '2027-03-01');
  assert.deepEqual(quandoScioglimento('2026-11-30'), { mesi: 3, compiuto: '2027-02-28', dal: '2027-03-01', fonte: 'unione_civile' });
  assert.ok(d.criteri.some((c) => c.id === 'assegno_divorzile'));
});

test('conviventi: nessuna procedura; con figli avvocati o tribunale, senza contributo unificato', () => {
  const s = v({ legame: 'convivenza', ...NESSUN_FIGLIO, contratto: false });
  assert.deepEqual(s.strade.map((x) => x.id), ['fine_convivenza']);
  assert.equal(s.verdetto.titolo, 'Per lasciarvi non serve una procedura');
  assert.ok(s.criteri.some((c) => c.id === 'alimenti_conviventi'));
  const f = v({ legame: 'convivenza', figli_minori: true, accordo: 'si', contratto: true, casa: 'affitto' });
  assert.deepEqual(f.strade.map((x) => x.id), ['fine_convivenza', 'contratto', 'negoziazione', 'congiunta', 'giudiziale']);
  assert.ok(!strada(f, 'comune'), 'i conviventi non vanno in Comune per i figli');
  assert.equal(f.costi.find((c) => c.fonte === 'contributo_figli').euro, 0);
  assert.ok(!f.costi.some((c) => c.fonte === 'contributo'));
  assert.ok(f.criteri.some((c) => c.id === 'casa_affitto'));
  assert.match(f.verdetto.titolo, /per i figli/);
});

test('violenza: il 1522 prima di tutto, niente mediazione, le strade senza giudice diventano da valutare', () => {
  const e = v({ ...BASE, violenza: true });
  assert.equal(e.verdetto.tono, 'no');
  assert.match(e.verdetto.titolo, /1522/);
  assert.equal(e.avvisi[0].tono, 'no');
  assert.ok(e.avvisi[0].fonti.includes('mediazione_violenza'));
  assert.equal(strada(e, 'comune').stato, 'forse');
  assert.match(strada(e, 'comune').perche, /davvero libero/);
  assert.ok(e.collegamenti.some((c) => c.strumento === 'denuncia'));
  assert.ok(e.documenti.some((d) => /denunce/.test(d)));
});

test('criteri senza cifre: figli, casa, assegni; nessun importo di mantenimento nell\'esito', () => {
  const e = v({ ...BASE, accordo: 'si', figli_minori: true, casa: 'proprieta_comune', regime: 'comunione', redditi: 'uno_senza' });
  const id = e.criteri.map((c) => c.id);
  for (const k of ['affidamento', 'mantenimento_figli', 'casa_familiare', 'assegno_separazione', 'assegno_divorzile', 'comunione']) assert.ok(id.includes(k), k);
  assert.equal(e.criteri[0].tono, 'forse', 'con redditi diversi gli assegni vengono prima');
  assert.match(FONTI.mantenimento_figli.testo, /non dà tabelle/);
  // le sole cifre in euro dell'esito sono i costi certi delle norme
  const cifre = [...testo(e).matchAll(/(\d+) euro/g)].map((m) => Number(m[1]));
  assert.ok(cifre.every((n) => [16, 27, 43, 86, 98, 196].includes(n)), cifre.join(','));
  assert.ok(e.promemoria.some((p) => p.tema === 'Mantenimento dei figli' && p.voci.some((x) => /straordinarie/.test(x))));
  assert.ok(e.documenti.some((d) => /piano genitoriale/.test(d)));
});

test('cumulo e avvisi: contributi doppi, esenzione dal bollo con la regola del 2027', () => {
  const e = v(BASE);
  assert.match(e.costi.find((c) => c.voce.includes('congiunta')).testo, /86 euro/);
  const bollo = e.costi.find((c) => c.fonte === 'esenzione_bollo');
  assert.equal(bollo.euro, 0);
  assert.ok(e.fonti.some((f) => f.id === 'esenzione_bollo_2027' && /123\/2025/.test(f.titolo)));
  assert.ok(e.avvisi.some((a) => /bilancio 2027/.test(a.testo)));
});

test('testo semplice, lettera al Comune e domande coerenti', () => {
  const t = testo(v({ ...BASE, fase: 'separati', tipo_separazione: 'comune', data_separazione: '2026-06-10' }));
  assert.match(t, /11 dicembre 2026/);
  assert.match(t, /non un parere legale/);
  const r = { ...BASE, nome: 'Anna Bianchi', comune_ufficio: 'Parma', competenza: 'residenza', avvocato: false };
  const html = lettera(r);
  assert.match(html, /Parma/);
  assert.match(html, /art\. 12 del decreto-legge 12 settembre 2014, n\. 132/);
  assert.match(html, /senza avvocato/);
  assert.match(html, /campo-vuoto/, 'i campi mancanti restano evidenziati');
  assert.match(oggetto({ legame: 'unione_civile' }), /scioglimento dell'unione civile/);
  const ids = new Set(DOMANDE.map((d) => d.id));
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto, `segnaposto per ${d.id}`);
  }
  for (const m of ['legame', 'fase', 'accordo', 'figli_minori', 'trasferimenti', 'data_separazione', 'tipo_separazione', 'data_dichiarazione', 'contratto']) assert.ok(ids.has(m), m);
  // ogni «mancano» punta a una domanda vera
  for (const s of [{}, { legame: 'matrimonio' }, { legame: 'matrimonio', fase: 'separati', accordo: 'si' }, { legame: 'unione_civile', fase: 'dichiarato' }, { legame: 'convivenza' }]) {
    for (const m of v(s).mancano) assert.ok(ids.has(m) || m === 'fase_unione', m);
  }
});

test('dati preparati: fonti verificate, URL ufficiali, modulo allineato a fonti.json', () => {
  const j = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, '2026-12-13');
  assert.equal(DATI.verificato, j.verificato_il);
  assert.deepEqual(Object.keys(DATI.regole), j.regole.map((r) => r.id), 'rilancia scripts/separazione-dati.py');
  const ufficiali = /^https:\/\/(www\.normattiva\.it|dait\.interno\.gov\.it|www\.giustizia\.it|www\.comune\.brescia\.it|www\.1522\.eu)\//;
  for (const r of j.regole) {
    assert.match(r.norma.url, ufficiali, r.id);
    assert.ok(r.testo.length > 40, r.id);
  }
  // ogni fonte citata dalle regole esiste
  const tutte = [BASE, { ...BASE, accordo: 'no', figli_minori: true, regime: 'comunione', violenza: true, casa: 'affitto' }, { legame: 'convivenza', figli_minori: true, contratto: true }, { legame: 'unione_civile', fase: 'dichiarato', data_dichiarazione: '2026-10-01' }];
  for (const s of tutte) {
    const e = v(s);
    for (const st of e.strade) for (const f of st.fonti) assert.ok(FONTI[f], f);
    for (const c of e.criteri) assert.ok(FONTI[c.fonte], c.fonte);
  }
});
