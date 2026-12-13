import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  valutaConcorsi, requisiti, aiuti, termineTar, termineStraordinario, terminiAccesso, validitaGraduatoria,
  posizioneInGraduatoria, aggiungiAnni, slugRegione, nomeRegione, riepilogoBandi, filtraBandi, riquadroPerTe,
  testo, FONTI, VERIFICATO, PREFERENZE, NUMERI,
} from '../src/regole.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-13';
const tutto = { caso: 'partecipare', cittadinanza: 'italiana', eta: 30, titolo_richiesto: 'diploma', titolo: 'diploma', diritti_politici: true, licenziato: false, condanne: 'no', spid: true, pec: true };
const esito = (r) => Object.fromEntries(requisiti(r).map((v) => [v.titolo, v.esito]));

test('requisiti completi: verdetto sì, con le fonti del D.P.R. 487/1994', () => {
  const e = valutaConcorsi(tutto, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.fonti.some((f) => /487\/1994, art\. 2/.test(f.titolo)));
});

test('età: 17 anni non basta, 18 sì, e non c\'è un limite massimo', () => {
  assert.equal(esito({ ...tutto, eta: 17 })['Età'], 'no');
  assert.equal(esito({ ...tutto, eta: 18 })['Età'], 'si');
  assert.equal(esito({ ...tutto, eta: 64 })['Età'], 'si');
  assert.equal(valutaConcorsi({ ...tutto, eta: 17 }, { oggi: OGGI }).verdetto.tono, 'no');
});

test('titolo di studio: confronto con quello del bando, e titolo in arrivo', () => {
  assert.equal(esito({ ...tutto, titolo_richiesto: 'laurea', titolo: 'diploma' })['Titolo di studio'], 'no');
  assert.equal(esito({ ...tutto, titolo_richiesto: 'laurea', titolo: 'magistrale' })['Titolo di studio'], 'si');
  assert.equal(esito({ ...tutto, titolo_richiesto: 'diploma', titolo: 'in_corso' })['Titolo di studio'], 'forse');
  const estero = requisiti({ ...tutto, titolo: 'laurea', titolo_estero: true }).find((v) => v.titolo === 'Titolo preso all\'estero');
  assert.match(estero.spiegazione, /15 giorni/);
});

test('cittadinanza: UE e lungo periodo sì ma non per i posti riservati; altro permesso no', () => {
  assert.equal(esito({ ...tutto, cittadinanza: 'ue' }).Cittadinanza, 'forse');
  assert.equal(esito({ ...tutto, cittadinanza: 'lungo_periodo' }).Cittadinanza, 'forse');
  assert.equal(esito({ ...tutto, cittadinanza: 'altro_permesso' })['Cittadinanza e permesso di soggiorno'], 'no');
  assert.ok(requisiti({ ...tutto, cittadinanza: 'ue' })[0].fonte.titolo.includes('174/1994'));
});

test('licenziamento o esclusione dall\'elettorato: requisito mancante; condanna definitiva da valutare', () => {
  assert.equal(esito({ ...tutto, licenziato: true })['Precedenti impieghi pubblici'], 'no');
  assert.equal(esito({ ...tutto, diritti_politici: false })['Diritti civili e politici'], 'no');
  assert.equal(esito({ ...tutto, condanne: 'definitiva' }).Condanne, 'forse');
  assert.equal(esito({ ...tutto, condanne: 'in_corso' })['Procedimenti penali'], 'forse');
});

test('senza SPID o senza risposte: da controllare o serve un dato', () => {
  assert.equal(esito({ ...tutto, spid: false })['Identità digitale'], 'forse');
  const e = valutaConcorsi({ caso: 'partecipare' }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.voci.filter((v) => v.esito === 'dato').length >= 5);
});

test('aiuti: DSA fino al 50% di tempo, esonero dalla preselezione all\'80%, riserve', () => {
  assert.match(aiuti({ disabilita: 'dsa' })[0].spiegazione, /50%/);
  assert.ok(aiuti({ disabilita: 'disabilita80' }).some((v) => v.titolo === 'Niente preselezione'));
  assert.ok(!aiuti({ disabilita: 'disabilita' }).some((v) => v.titolo === 'Niente preselezione'));
  const a = aiuti({ disabilita: 'disabilita', collocamento_mirato: true, militare: true, figli: 2 });
  assert.ok(a.some((v) => /50%/.test(v.spiegazione) && v.titolo.includes('disabilità')));
  assert.ok(a.some((v) => /30%/.test(v.spiegazione)));
  assert.ok(a.some((v) => /metà dei posti/.test(v.spiegazione)));
  assert.match(a.find((v) => v.titolo === 'Titoli di preferenza').spiegazione, /2 figli/);
  assert.equal(PREFERENZE.length, 14);
  assert.equal(PREFERENZE.at(-1)[0], 'p');
});

test('TAR: 60 giorni con sospensione di agosto e slittamento dal sabato', () => {
  assert.deepEqual(termineTar('2026-12-13'), { scadenza: '2027-02-11', sospesa: false, slittata: false });
  // 10 luglio: 21 giorni a luglio, agosto non conta, 39 a settembre-ottobre
  assert.equal(termineTar('2026-07-10').scadenza, '2026-10-09');
  // notificato in agosto: si parte dal 1° settembre
  assert.equal(termineTar('2026-08-10').scadenza, '2026-10-30');
  // 1° dicembre + 60 = sabato 30 gennaio 2027: lunedì 1° febbraio
  assert.deepEqual(termineTar('2026-12-01'), { scadenza: '2027-02-01', sospesa: false, slittata: true });
  assert.equal(termineTar(null), null);
});

test('ricorso straordinario: 120 giorni senza sospensione feriale', () => {
  assert.equal(termineStraordinario('2026-12-02'), '2027-04-01');
  // 1° giugno + 120 = 29 settembre (agosto conta)
  assert.equal(termineStraordinario('2026-06-01'), '2026-09-29');
  // 8 agosto 2026 + 120 = 6 dicembre 2026, domenica: lunedì 7
  assert.equal(termineStraordinario('2026-08-08'), '2026-12-07');
});

test('accesso agli atti: silenzio dopo 30 giorni, poi 30 per il TAR', () => {
  assert.deepEqual(terminiAccesso('2026-11-02'), { silenzio: '2026-12-02', ricorso: '2027-01-04' });
  const e = valutaConcorsi({ caso: 'dopo', problema: 'voto_prova', data_conoscenza: '2026-12-01', data_accesso: '2026-12-05' }, { oggi: OGGI });
  assert.ok(e.scadenze.some((s) => s.titolo === 'Silenzio sulla richiesta di accesso' && s.data === '2027-01-04'));
  assert.ok(e.documenti.includes('accesso'));
});

test('graduatoria: 2 anni in generale, 3 per gli enti locali, 4 per la polizia locale', () => {
  assert.equal(validitaGraduatoria('2025-03-14', 'stato').scadenza, '2027-03-14');
  assert.equal(validitaGraduatoria('2025-03-14', 'locale').scadenza, '2028-03-14');
  assert.equal(validitaGraduatoria('2025-03-14', 'locale', true).anni, 4);
  assert.equal(aggiungiAnni('2024-02-29', 2).toISOString().slice(0, 10), '2026-02-28');
  assert.equal(validitaGraduatoria(null, 'stato'), null);
});

test('idonei: al massimo il 20% dei posti, per difetto; eccezioni senza limite', () => {
  assert.equal(posizioneInGraduatoria(20, 20).esito, 'vincitore');
  assert.equal(posizioneInGraduatoria(20, 24).esito, 'idoneo');
  assert.equal(posizioneInGraduatoria(20, 25).esito, 'oltre');
  assert.equal(posizioneInGraduatoria(4, 5).esito, 'oltre'); // 20% di 4 = 0,8 → 0 idonei
  assert.equal(posizioneInGraduatoria(5, 6).esito, 'idoneo');
  assert.equal(posizioneInGraduatoria(5, 40, 'sanita_scuola').esito, 'idoneo_senza_limite');
  assert.equal(posizioneInGraduatoria(5, 7, 'non_so').eccezioneDaVerificare, true);
  assert.equal(posizioneInGraduatoria(0, 3), null);
});

test('dopo il concorso: titoli con la lettera di correzione, verdetto sul TAR, termini passati', () => {
  const e = valutaConcorsi({ caso: 'dopo', problema: 'titoli', data_conoscenza: '2026-12-01', verbali_visti: false, punti_attribuiti: 4.5, punti_attesi: 6 }, { oggi: OGGI });
  assert.deepEqual(e.documenti, ['accesso', 'correzione']);
  assert.match(e.verdetto.titolo, /1 febbraio 2027/);
  assert.ok(e.calcolo.righe.some((r) => r.includes('1,5')));
  const vecchio = valutaConcorsi({ caso: 'dopo', problema: 'esclusione', data_conoscenza: '2026-01-10' }, { oggi: OGGI });
  assert.equal(vecchio.verdetto.tono, 'no');
  const scorr = valutaConcorsi({ caso: 'dopo', problema: 'scorrimento', ente_tipo: 'locale', data_graduatoria: '2025-03-14', posti: 20, posizione: 23 }, { oggi: OGGI });
  assert.equal(scorr.documenti.length, 0);
  assert.ok(scorr.voci.some((v) => v.titolo === 'Sei tra gli idonei'));
  assert.ok(scorr.scadenze.some((s) => s.data === '2028-03-14'));
});

test('testo(): esito leggibile con fonti e avvertenza', () => {
  const t = testo(valutaConcorsi(tutto, { oggi: OGGI }));
  assert.match(t, /Hai i requisiti generali/);
  assert.match(t, /normattiva\.it/);
  assert.match(t, /non un parere legale/);
  assert.equal(testo(null), '');
});

test('fonti: ogni norma ha un indirizzo ufficiale, verificate a dicembre 2026', () => {
  assert.equal(VERIFICATO, '2026-12-13');
  for (const f of Object.values(FONTI)) assert.match(f.url, /^https:\/\/www\.(normattiva|gazzettaufficiale)\.it\//);
  assert.equal(NUMERI.idonei_percento, 20);
});

test('domande: id unici, scelte valide, segnaposto sui numeri', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE.filter((x) => x.tipo === 'numero')) assert.ok(d.segnaposto?.startsWith('es. '), d.id);
  for (const d of DOMANDE.filter((x) => x.tipo === 'scelta' || x.tipo === 'elenco')) assert.ok(d.opzioni.length > 1, d.id);
});

test('regioni: nomi dei file come li scrive lo script dei dati', () => {
  assert.equal(slugRegione('Valle d\'Aosta'), 'valle-d-aosta');
  assert.equal(slugRegione('Friuli-Venezia Giulia'), 'friuli-venezia-giulia');
  assert.equal(slugRegione('Emilia-Romagna'), 'emilia-romagna');
  assert.equal(nomeRegione('trentino-alto-adige'), 'Trentino-Alto Adige');
  assert.equal(nomeRegione('atlantide'), null);
});

test('bandi: filtro senza accenti, ordinamento e riepilogo', () => {
  const lista = [
    { id: 'a', titolo: 'Istruttore amministrativo', ente: 'Comune di Forlì', chiusura: '2026-12-20', posti: 2 },
    { id: 'b', titolo: 'Infermiere', ente: 'ASL', chiusura: '2027-01-15', posti: 30 },
    { id: 'c', titolo: 'Vecchio', ente: 'Comune', chiusura: '2026-11-01', posti: 1 },
  ];
  const r = riepilogoBandi(lista, OGGI);
  assert.equal(r.bandi, 2);
  assert.equal(r.posti, 32);
  assert.equal(r.inScadenza, 1);
  assert.deepEqual(filtraBandi(r.aperti, { cerca: 'forli' }).map((b) => b.id), ['a']);
  assert.deepEqual(filtraBandi(r.aperti, { ordine: 'posti', verso: -1 }).map((b) => b.id), ['b', 'a']);
});

test('dati preparati dal portale inPA: forma, Regioni, bandi aperti alla data di aggiornamento', () => {
  const indice = JSON.parse(readFileSync(new URL('../dati/regioni.json', import.meta.url), 'utf8'));
  assert.match(indice.licenza, /CC BY/);
  assert.equal(Object.keys(indice.regioni).length, 21);
  const file = readdirSync(new URL('../dati/r/', import.meta.url));
  for (const [nome, c] of Object.entries(indice.regioni)) {
    assert.ok(file.includes(`${c.file}.json`), nome);
    assert.equal(c.file, slugRegione(nome));
    const d = JSON.parse(readFileSync(new URL(`../dati/r/${c.file}.json`, import.meta.url), 'utf8'));
    assert.equal(d.bandi.length, c.bandi, nome);
    for (const b of d.bandi) {
      assert.match(b.id, /^[0-9a-f]{32}$/);
      assert.ok(b.titolo && b.chiusura >= indice.aggiornato, b.id);
      assert.ok(b.posti === null || Number.isInteger(b.posti));
    }
  }
  const q = riquadroPerTe({ regione: 'Lombardia' }, indice);
  assert.equal(q.id, 'concorsi');
  assert.equal(q.azioni[0].ancora, 'regione=lombardia');
  assert.equal(riquadroPerTe({ regione: 'Atlantide' }, indice), null);
});
