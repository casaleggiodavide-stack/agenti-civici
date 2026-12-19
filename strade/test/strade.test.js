import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  indicizza, cerca, stradeComune, somma, diversi, tendenza, fasciaDi, simili, confronta, multe, pianoTraffico, competenza, datiPerLettera, richiestaAtti,
  fraseConfronto, riquadroPerTe, testo, pc, morti, feriti, incidenti, FONTI, INTERVENTI, QUOTE_208, FASCE_ORE, provincia,
} from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';

const qui = new URL('../dati/', import.meta.url);
const leggi = (f) => JSON.parse(readFileSync(new URL(f, qui), 'utf8'));
const COMUNI = leggi('comuni.json'), CONFRONTO = leggi('confronto.json');
const SIGLE = [...new Set(COMUNI.comuni.map((c) => c[2]))];
const TUTTE = Object.fromEntries(SIGLE.map((s) => [s, leggi(`p/${s}.json`)]));
const IDX = indicizza(COMUNI, CONFRONTO, TUTTE);
const di = (nome, sigla) => stradeComune(IDX, IDX.righe.find((r) => r.nome === nome && r.sigla === sigla).istat);
const ANNI = CONFRONTO.anni;
const ESITI = IDX.righe.map((r) => stradeComune(IDX, r.istat));

// ---------- regole ----------

test('somma: solo gli anni scelti, incidenti, morti e feriti separati', () => {
  assert.deepEqual(somma([[1, 0, 2], [3, 1, 4], [5, 0, 6]], [2023, 2024, 2025], [2024, 2025]), [8, 1, 10]);
  assert.deepEqual(somma([], [2025], [2025]), [0, 0, 0]);
});

test('differenze: con numeri piccoli non si parla di aumento o calo', () => {
  assert.equal(diversi(0, 0), 'caso');
  assert.equal(diversi(3, 0), 'caso', 'da zero a tre può essere il caso');
  assert.equal(diversi(8, 3), 'caso');
  assert.equal(diversi(200, 100), 'piu');
  assert.equal(diversi(100, 200), 'meno');
  assert.equal(diversi(105, 100), 'caso');
  assert.equal(diversi(9, 0), 'piu', 'la soglia è due volte la radice della somma');
  assert.equal(diversi(4, 0), 'caso', 'esattamente sulla soglia resta il caso');
});

test('tendenza: ultimi tre anni contro il 2017-2019, non contro la pandemia', () => {
  const s = ANNI.map((a) => [a === 2020 ? 1 : a >= 2023 ? 100 : 50, 0, 0]);
  const t = tendenza(s, ANNI);
  assert.deepEqual(t.ultimi, [2023, 2024, 2025]);
  assert.deepEqual(t.prima, [2017, 2018, 2019]);
  assert.equal(t.esito, 'piu');
  assert.match(t.testo, /300 incidenti nel 2023-2025, 150 nel 2017-2019/);
  assert.match(tendenza(ANNI.map(() => [0, 0, 0]), ANNI).testo, /Nessun incidente né/);
  assert.equal(tendenza([[1, 0, 0]], [2025]), null);
});

test('classi di abitanti: gli estremi vanno nella classe giusta', () => {
  const l = CONFRONTO.limiti;
  assert.equal(CONFRONTO.fasce[fasciaDi(999, l)], 'meno di 1.000 abitanti');
  assert.equal(CONFRONTO.fasce[fasciaDi(1000, l)], 'da 1.000 a 2.000 abitanti');
  assert.equal(CONFRONTO.fasce[fasciaDi(250000, l)], 'oltre 250.000 abitanti');
  assert.equal(CONFRONTO.fasce.length, l.length + 1);
});

test('simili: stessa Regione se ci sono almeno 10 Comuni, altrimenti tutta Italia, e lo dice', () => {
  const v = simili(CONFRONTO, '05', 'Veneto', 85652);
  assert.equal(v.ambito, 'italia');
  const p = simili(CONFRONTO, '05', 'Veneto', 3000);
  assert.equal(p.ambito, 'regione');
  assert.match(p.dove, /in Veneto/);
  assert.match(simili(CONFRONTO, '07', 'Liguria', 600).dove, /Comuni con meno di 1\.000 abitanti in Liguria/);
  for (const e of ESITI) assert.ok(e.simili.n >= 10, e.comune.nome);
});

test('confronto: «più alto» solo oltre il margine del caso', () => {
  const g = { t: 2, n: 50 };
  assert.equal(confronta(100, 10000, g).esito, 'caso');
  assert.equal(confronta(118, 10000, g).esito, 'caso');
  assert.equal(confronta(125, 10000, g).esito, 'piu');
  assert.equal(confronta(75, 10000, g).esito, 'meno');
  assert.equal(confronta(110000, 10000000, g).esito, 'vicino', 'con numeri grandi il 10% è sicuro ma resta vicino');
  assert.equal(confronta(1, 200, { t: 0, n: 50 }).esito, 'caso', 'un incidente in un paese di 200 abitanti non basta');
  assert.equal(confronta(5, 0, g), null);
  assert.equal(confronta(100, 10000, g).tasso, 2);
});

test('preposizioni: nel Lazio, nelle Marche, Valle d\'Aosta senza provincia', () => {
  assert.match(simili(CONFRONTO, '12', 'Lazio', 3000).dove, /nel Lazio$/);
  assert.match(simili(CONFRONTO, '11', 'Marche', 3000).dove, /nelle Marche$/);
  assert.match(testo(di('Aosta', 'AO')), /\nValle d'Aosta, 2021-2025/);
});

test('singolari, plurali e percentuali piccole', () => {
  assert.equal(morti(1), '1 persona morta');
  assert.equal(morti(0), 'nessuna persona morta');
  assert.equal(feriti(1234), '1.234 persone ferite');
  assert.equal(incidenti(1), '1 incidente');
  assert.equal(pc(1, 1000), 'meno dell\'1%');
  assert.equal(pc(0, 10), '0%');
  assert.equal(pc(3, 0), '—');
});

test('multe: dato mancante, zero e importo sono tre cose diverse', () => {
  assert.equal(multe(undefined, [2025], 1000, null).stato, 'serve-dato');
  assert.equal(multe([100, null], [2024, 2025], 1000, null).stato, 'serve-dato');
  const zero = multe([0, 0], [2024, 2025], 1000, null);
  assert.equal(zero.stato, 'zero');
  assert.match(zero.testo, /Unione di Comuni/);
  const ok = multe([0, 5000], [2024, 2025], 1000, { mu: 3, nmu: 20 });
  assert.equal(ok.stato, 'ok');
  assert.equal(ok.ultimo.perAbitante, 5);
});

test('art. 208: le quote su 100 euro fanno 100 e metà è vincolata', () => {
  const q = QUOTE_208.map((x) => Number(x.euro.replace(',', '.')));
  assert.equal(q.reduce((a, b) => a + b, 0), 100);
  assert.equal(q[0] + q[1] + q[2], 50);
  assert.equal(q[0], 50 / 4);
});

test('piano del traffico: obbligo sopra i 30.000 abitanti, non a 30.000 esatti', () => {
  assert.equal(pianoTraffico(30000).obbligo, false);
  assert.equal(pianoTraffico(30001).obbligo, true);
});

test('competenza: fuori dal centro abitato si scrive al proprietario della strada', () => {
  assert.equal(competenza('fuori').altro, true);
  assert.match(competenza('fuori').testo, /Provincia.*ANAS/);
  assert.match(competenza('centro').testo, /sindaco/);
});

test('ogni fonte citata esiste e le norme puntano a Normattiva', () => {
  for (const i of Object.values(INTERVENTI)) for (const f of i.fonti) assert.ok(FONTI[f], f);
  for (const [k, f] of Object.entries(FONTI)) {
    assert.match(f.url, /^https:\/\//, k);
    if (/^(cds|reg\d|tuel|accesso|l241)/.test(k)) assert.match(f.url, /normattiva\.it.*~art\d+/, k);
  }
  assert.match(INTERVENTI.dosso.sapere, /soccorso/);
});

// ---------- la lettera ----------

test('lettera: dati del Comune, campi vuoti evidenziati, niente HTML dalle risposte, niente nome del sito', () => {
  const e = di('Treviso', 'TV');
  const h = lettera({ intervento: 'dosso', luogo: 'via <b>Roma</b>', motivo: 'le auto vanno forte', firme: 35 }, e, 'pec@esempio.it');
  assert.match(h, /Nel 2021-2025 nel Comune di Treviso l&#39;ISTAT ha registrato/);
  assert.match(h, /via &lt;b&gt;Roma/);
  assert.match(h, /35 in tutto/);
  assert.match(h, /Le auto vanno forte\./);
  assert.match(h, /campo-vuoto/);
  assert.doesNotMatch(h, /[Pp]olpo|undefined|\bnull\b|\bNaN\b/);
  assert.match(oggetto({ intervento: 'dosso' }, e), /Treviso/);
  assert.doesNotMatch(lettera({}, null), /undefined|\bnull\b|\bNaN\b/);
});

test('lettera: senza incidenti non inventa numeri', () => {
  const e = ESITI.find((x) => x.cinque[0] === 0);
  assert.match(datiPerLettera(e)[0], /non ha registrato incidenti/);
  assert.equal(datiPerLettera(e).length, 1);
});

test('accesso agli atti: anni e articoli giusti', () => {
  const [piano, soldi] = richiestaAtti(di('Lecce', 'LE'));
  assert.match(piano.testo, /Comune di Lecce/);
  assert.match(soldi.testo, /2023, 2024 e 2025/);
  assert.match(soldi.testo, /12-quater/);
});

test('domande: ogni domanda ha una sezione, i campi numerici hanno un segnaposto', () => {
  const s = new Set(SEZIONI.map((x) => x.id));
  for (const d of DOMANDE) { assert.ok(s.has(d.sezione), d.id); if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto, d.id); }
});

// ---------- i dati preparati ----------

test('dati: tutti i Comuni, e la somma è quella pubblicata dall\'ISTAT', () => {
  assert.ok(COMUNI.comuni.length > 7850);
  for (const s of SIGLE) assert.ok(existsSync(new URL(`p/${s}.json`, qui)), s);
  assert.ok(ESITI.every((e) => !e.errore));
  const anno = (a) => ESITI.reduce((t, e) => { const r = e.serie.find((x) => x.anno === a); return [t[0] + r.incidenti, t[1] + r.morti, t[2] + r.feriti]; }, [0, 0, 0]);
  assert.deepEqual(anno(2025), [177207, 2868, 237822]);
  assert.equal(anno(2019)[1], 3173);
  assert.equal(anno(2024)[0], 173364);
});

test('dati: numeri interi, morti e feriti coerenti, abitanti presenti', () => {
  for (const e of ESITI) {
    assert.ok(e.comune.abitanti > 0, e.comune.nome);
    assert.equal(e.serie.length, ANNI.length);
    for (const r of e.serie) {
      for (const k of ['incidenti', 'morti', 'feriti']) assert.ok(Number.isInteger(r[k]) && r[k] >= 0, e.comune.nome);
      assert.ok(r.morti + r.feriti >= r.incidenti, `${e.comune.nome} ${r.anno}: ogni incidente ha almeno una persona ferita o morta`);
    }
  }
});

test('dati: ci sono anche i Comuni senza incidenti, la Sardegna e i Comuni nati da fusioni', () => {
  assert.ok(ESITI.filter((e) => e.cinque[0] === 0).length > 300);
  const ss = di('Sassari', 'SS');
  assert.ok(ss.cinque[0] > 500);
  assert.equal(ss.provincia.nome, 'Sassari');
  assert.ok(di('Uggiate con Ronago', 'CO').serie[0].anno === 2016);
  assert.ok(di('Cagliari', 'CA').provincia.incidenti > 0);
});

test('dati: strade urbane e fuori città fanno il totale dell\'anno', () => {
  const con = ESITI.filter((e) => e.strade);
  assert.ok(con.length > 400);
  for (const e of con) assert.equal(e.strade.urbane[0] + e.strade.fuori[0], e.serie.at(-1).incidenti, e.comune.nome);
});

test('dati: le tabelle della provincia fanno il totale, le fasce coprono 24 ore', () => {
  assert.equal(FASCE_ORE.reduce((a, [, da, fino]) => a + fino - da, 0), 24);
  for (const k of Object.keys(CONFRONTO.province)) {
    const p = provincia(CONFRONTO.province[k]);
    const s = (r) => r.reduce((a, x) => a + x.n, 0);
    assert.equal(s(p.strade), p.incidenti, p.nome);
    assert.ok(Math.abs(s(p.luoghi) - p.incidenti) <= Math.max(3, p.incidenti * 0.002), p.nome);
    assert.equal(p.persone.length, 3, p.nome);
  }
  for (const u of Object.values(CONFRONTO.utenti)) assert.equal(u.pedoni + u.bici + u.motocicli + u.ciclomotori + u.altri, u.totale);
});

// ---------- esito, testo, Per te ----------

test('ricerca: nome intero, omonimi con la sigla, accenti', () => {
  assert.equal(cerca(IDX, 'treviso', 1)[0].istat, '026086');
  assert.equal(cerca(IDX, 'Castro LE', 1)[0].sigla, 'LE');
  assert.equal(cerca(IDX, 'forli', 1)[0].nome, 'Forlì');
  assert.deepEqual(cerca(IDX, '   '), []);
});

test('errori leggibili se manca il Comune o la provincia', () => {
  assert.match(stradeComune(IDX, '999999').errore, /Non trovo/);
  assert.match(stradeComune(indicizza(COMUNI, CONFRONTO, {}), '026086').errore, /provincia TV/);
  assert.equal(riquadroPerTe({ errore: 'x' }), null);
  assert.equal(testo({ errore: 'x' }), 'x');
});

test('testo e riquadro per tutti i Comuni: niente buchi, niente giudizi, avvertenza sui numeri piccoli', () => {
  for (const e of ESITI) {
    const t = testo(e), q = riquadroPerTe(e);
    assert.doesNotMatch(t + JSON.stringify(q) + fraseConfronto(e), /undefined|\bNaN\b|\bnull incident|maglia nera|[Pp]eggior/, e.comune.nome);
    assert.equal(q.id, 'strade');
    assert.equal(q.azioni[0].ancora, `istat=${e.comune.istat}`);
    if (e.cinque[0] < 30) assert.match(t, /Numeri piccoli/);
  }
});
