// Carta d'identità, passaporto e patente: scadenze al compleanno, finestre di rinnovo, carta di carta,
// patente per età e categoria, smarrimento, viaggi dei minori, costi, dati dei Comuni.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valutaDocumenti, testo, riquadroPerTe, scadenzaCie, anniPatente, anniPassaporto, compleannoDa, piuAnni, piuMesi, etaAl,
  cercaComune, comuneDaRiga, sportelli, FONTI, VERIFICATO, IMPORTI, FINE_CARTA_ESPATRIO, FINE_CARTA_ITALIA,
} from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, TITOLI } from '../src/documento.js';

const OGGI = { oggi: '2026-12-13' };
const v = (r) => valutaDocumenti(r, OGGI);
const doc = (e, id) => e.documenti.find((d) => d.id === id);
const scad = (e, id) => e.scadenze.find((s) => s.id === id);
const COMUNI = JSON.parse(readFileSync(new URL('../dati/comuni.json', import.meta.url), 'utf-8'));

test('date: compleanno, anni e mesi, anche il 29 febbraio', () => {
  assert.equal(etaAl('1980-03-05', '2026-03-04'), 45);
  assert.equal(etaAl('1980-03-05', '2026-03-05'), 46);
  assert.equal(compleannoDa('1980-03-05', '2035-12-13'), '2036-03-05');
  assert.equal(compleannoDa('1980-12-20', '2035-12-13'), '2035-12-20');
  assert.equal(compleannoDa('1980-12-13', '2035-12-13'), '2035-12-13');
  assert.equal(compleannoDa('2000-02-29', '2027-01-10'), '2027-02-28');
  assert.equal(piuAnni('2024-02-29', 1), '2025-02-28');
  assert.equal(piuMesi('2027-06-30', -4), '2027-02-28');
});

test('carta d\'identità elettronica: 9 anni più i giorni fino al compleanno per gli adulti, 3 e 5 anni per i minori', () => {
  // Esempi della regola del Ministero: richiesta il 13/12/2026.
  assert.equal(scadenzaCie('2026-12-13', '1980-03-05'), '2036-03-05'); // 9 anni + giorni fino al compleanno
  assert.equal(scadenzaCie('2026-12-13', '1980-12-20'), '2035-12-20');
  assert.equal(scadenzaCie('2026-12-13', '2015-06-01'), '2032-06-01'); // 11 anni: primo compleanno dopo 5 anni
  assert.equal(scadenzaCie('2026-12-13', '2025-01-10'), '2030-01-10'); // 1 anno: primo compleanno dopo 3 anni
  assert.equal(scadenzaCie('2026-12-13', '2008-12-14'), '2031-12-14'); // 17 anni il giorno della richiesta: 5 anni
  assert.equal(scadenzaCie('2026-12-13', null), null);
});

test('carta elettronica: rinnovo da 180 giorni prima, con le date in calendario', () => {
  const e = v({ nascita: '1975-06-10', ci_tipo: 'cie', ci_scadenza: '2027-06-10' });
  const ci = doc(e, 'ci');
  assert.equal(ci.stato, 'in_scadenza');
  assert.equal(ci.rinnovoDal, '2026-12-12');
  assert.equal(scad(e, 'ci_scadenza').data, '2027-06-10');
  const lontana = v({ nascita: '1975-06-10', ci_tipo: 'cie', ci_scadenza: '2031-06-10' });
  assert.equal(doc(lontana, 'ci').stato, 'valido');
  assert.equal(scad(lontana, 'ci_rinnovo').data, '2030-12-12');
  assert.equal(lontana.verdetto.tono, 'si');
  // Dalla data di rilascio, senza data di nascita: serve un dato.
  assert.ok(v({ eta: 40, ci_tipo: 'cie', ci_rilascio: '2019-03-03' }).serve.some((s) => s.dato === 'nascita'));
  // Carta elettronica del vecchio modello (prima del 4/7/2016): serve la scadenza stampata.
  assert.ok(v({ nascita: '1975-06-10', ci_tipo: 'cie', ci_rilascio: '2015-03-03' }).serve.some((s) => s.dato === 'ci_scadenza'));
  assert.equal(doc(v({ nascita: '1975-06-10', ci_tipo: 'cie', ci_rilascio: '2019-03-03' }), 'ci').scadenza, '2028-06-10');
});

test('carta di carta: niente espatrio dal 3 agosto 2026, in Italia solo alcuni usi fino al 31 gennaio 2027', () => {
  assert.equal(FINE_CARTA_ESPATRIO, '2026-08-03');
  assert.equal(FINE_CARTA_ITALIA, '2027-01-31');
  const e = v({ nascita: '1960-01-01', ci_tipo: 'cartacea', ci_scadenza: '2029-01-01' });
  assert.equal(doc(e, 'ci').stato, 'non_valido');
  assert.equal(e.verdetto.tono, 'no');
  assert.equal(scad(e, 'carta_italia').data, '2027-01-31');
  assert.ok(e.fonti.some((f) => f.id === 'ue_1208_5') && e.fonti.some((f) => f.id === 'dl108_11_c2'));
  // Dopo il 31 gennaio 2027 non si usa più neanche in Italia.
  const dopo = valutaDocumenti({ ci_tipo: 'cartacea', ci_scadenza: '2029-01-01' }, { oggi: '2027-02-01' });
  assert.ok(doc(dopo, 'ci').voci.some((x) => /non si può più usare/.test(x.titolo)));
  // Prima del 3 agosto 2026 l'espatrio era ancora possibile (esito «forse»).
  const prima = valutaDocumenti({ ci_tipo: 'cartacea', ci_scadenza: '2029-01-01' }, { oggi: '2026-07-01' });
  assert.equal(doc(prima, 'ci').voci[0].esito, 'forse');
});

test('patente: durata per età e categoria (art. 126 Codice della strada)', () => {
  assert.equal(anniPatente('ab', 49), 10);
  assert.equal(anniPatente('ab', 50), 5);
  assert.equal(anniPatente('ab', 70), 3);
  assert.equal(anniPatente('ab', 80), 2);
  assert.equal(anniPatente('c', 64), 5);
  assert.equal(anniPatente('c', 65), 2);
  assert.equal(anniPatente('d', 69), 5);
  assert.equal(anniPatente('d', 70), 3);
  assert.equal(anniPatente('speciale', 40), 5);
  assert.equal(anniPatente('speciale', 75), 3);
  assert.equal(anniPatente('x', 40), null);
});

test('patente B: rinnovo da 4 mesi prima, nuova durata contata dalla vecchia scadenza (esempio del Ministero)', () => {
  // Esempio MIT: patente allineata al compleanno, scade il 15 dicembre 2023, rinnovata per 10 anni → 15 dicembre 2033.
  const mit = valutaDocumenti({ nascita: '1980-12-15', pat_cat: 'ab', pat_scadenza: '2023-12-15' }, { oggi: '2023-11-01' });
  assert.equal(doc(mit, 'patente').nuovaScadenza, '2033-12-15');
  assert.equal(doc(mit, 'patente').rinnovoDal, '2023-08-15');
  // Esempio MIT: visita del 10/10/2013, compleanno il 15/12, 10 anni → 15/12/2023.
  const daRilascio = valutaDocumenti({ nascita: '1980-12-15', pat_cat: 'ab', pat_rilascio: '2013-10-10' }, { oggi: '2020-01-01' });
  assert.equal(doc(daRilascio, 'patente').scadenza, '2023-12-15');
  assert.equal(doc(daRilascio, 'patente').stimata, true);
  // 72 anni: rinnovo per 3 anni.
  const anziano = v({ nascita: '1954-03-01', pat_cat: 'ab', pat_scadenza: '2027-03-01' });
  assert.equal(doc(anziano, 'patente').anniNuovi, 3);
  assert.equal(doc(anziano, 'patente').nuovaScadenza, '2030-03-01');
  // Patente C: niente regola del compleanno, nessuna nuova data calcolata.
  const camion = v({ nascita: '1963-01-01', pat_cat: 'c', pat_scadenza: '2027-05-15' });
  assert.equal(doc(camion, 'patente').anniNuovi, 5);
  assert.equal(doc(camion, 'patente').nuovaScadenza, null);
  assert.ok(doc(camion, 'patente').voci.some((x) => /65 anni/.test(x.titolo)));
});

test('patente scaduta: multa, oltre 3 anni alla Motorizzazione, oltre 5 anni prova di guida', () => {
  const da1 = v({ nascita: '1970-01-01', pat_cat: 'ab', pat_scadenza: '2025-12-01' });
  assert.equal(doc(da1, 'patente').stato, 'scaduto');
  assert.ok(doc(da1, 'patente').voci.some((x) => /158 a 638/.test(x.testo)));
  assert.ok(v({ nascita: '1970-01-01', pat_cat: 'ab', pat_scadenza: '2023-01-01' }).fonti.some((f) => f.id === 'mit_quattro_mesi'));
  assert.ok(doc(v({ nascita: '1970-01-01', pat_cat: 'ab', pat_scadenza: '2023-01-01' }), 'patente').voci.some((x) => /Motorizzazione/.test(x.titolo)));
  assert.ok(doc(v({ nascita: '1970-01-01', pat_cat: 'ab', pat_scadenza: '2020-01-01' }), 'patente').voci.some((x) => /prova di guida/.test(x.titolo)));
});

test('passaporto: 10 anni, 5 e 3 per i minori; costi 73,50 + 42,70', () => {
  assert.equal(anniPassaporto(2), 3);
  assert.equal(anniPassaporto(3), 5);
  assert.equal(anniPassaporto(17), 5);
  assert.equal(anniPassaporto(18), 10);
  const e = v({ nascita: '1990-10-22', pass_ha: true, pass_rilascio: '2017-05-09' });
  const pa = doc(e, 'passaporto');
  assert.equal(pa.scadenza, '2027-05-09');
  assert.equal(pa.stimata, true);
  assert.equal(pa.stato, 'in_scadenza');
  assert.equal(pa.totale, 116.2);
  assert.equal(IMPORTI.passaporto_contributo, 73.5);
  assert.equal(IMPORTI.passaporto_libretto, 42.7);
});

test('costi della carta d\'identità: 16,79 allo Stato, più i diritti del Comune se li conosci', () => {
  const senza = doc(v({ ci_tipo: 'nessuna' }), 'ci');
  assert.equal(senza.totale, null);
  assert.equal(senza.costi[0].euro, 16.79);
  assert.equal(senza.costi[1].euro, null);
  const con = doc(v({ ci_tipo: 'nessuna', diritti_comune: 5.42 }), 'ci');
  assert.equal(Math.round(con.totale * 100), 2221);
});

test('smarrimento e furto: denuncia, patente con permesso provvisorio e tariffa N003 se scade entro 6 mesi', () => {
  const e = v({ eta: 41, ci_tipo: 'cie', ci_scadenza: '2030-09-30', pass_ha: true, pass_scadenza: '2029-03-02', pat_cat: 'ab', pat_scadenza: '2027-04-30', perso: 'tutti', perso_dove: 'italia' });
  const b = e.blocchi.find((x) => x.id === 'perso');
  assert.ok(b);
  assert.match(b.voci[0].testo, /48 ore/);
  const pat = b.voci.find((x) => x.titolo === 'Patente');
  assert.match(pat.testo, /N003/);
  assert.equal(e.verdetto.titolo, 'Fai subito la denuncia');
  const estero = v({ perso: 'passaporto', perso_dove: 'estero', pass_ha: true });
  assert.ok(estero.blocchi[0].voci.some((x) => /ETD/.test(x.testo)));
  const lontana = v({ eta: 41, pat_cat: 'ab', pat_scadenza: '2034-04-30', perso: 'patente' });
  assert.match(lontana.blocchi[0].voci.find((x) => x.titolo === 'Patente').testo, /N007/);
});

test('minori: assenso dei genitori, accompagnamento sotto i 14 anni, traccia dell\'assenso', () => {
  const piccola = v({ per_chi: 'figlio', nascita: '2017-06-03', pass_ha: false, viaggio: 'extra', partenza: '2027-07-15', assenso: 'uno_assente', con_chi: 'altri' });
  assert.equal(piccola.minore, true);
  const m = piccola.blocchi.find((x) => x.id === 'minore');
  assert.ok(m.voci.some((x) => /accompagnamento/.test(x.titolo)));
  assert.ok(m.voci.some((x) => /non può venire/.test(x.titolo)));
  assert.deepEqual(piccola.lettere, ['assenso']);
  const contrario = v({ eta: 10, pass_ha: false, assenso: 'contrario' });
  assert.ok(contrario.blocchi.find((x) => x.id === 'minore').voci.some((x) => /giudice tutelare/.test(x.testo)));
  const grande = v({ eta: 15, pass_ha: true, pass_scadenza: '2029-01-01', viaggio: 'extra', partenza: '2027-03-01' });
  assert.ok(grande.blocchi.find((x) => x.id === 'minore').voci.some((x) => /14 anni/.test(x.titolo)));
  const h = lettera('passaporto', { eta: 9 });
  assert.match(h, /legge 21 novembre 1967, n\. 1185/);
  assert.match(h, /nomi dei genitori/);
  assert.doesNotMatch(lettera('carta', { eta: 16 }), /nomi dei genitori/);
  assert.equal(Object.keys(TITOLI).length, 2);
});

test('viaggio: documento valido alla partenza, passaporto con meno di sei mesi', () => {
  const e = v({ nascita: '1990-10-22', ci_tipo: 'cie', ci_scadenza: '2030-10-22', pass_ha: true, pass_scadenza: '2027-05-09', viaggio: 'extra', partenza: '2027-04-10' });
  const b = e.blocchi.find((x) => x.id === 'viaggio');
  assert.equal(b.voci[0].esito, 'forse');
  const ue = v({ ci_tipo: 'cartacea', ci_scadenza: '2029-01-01', pass_ha: false, viaggio: 'ue', partenza: '2027-01-20' });
  assert.equal(ue.blocchi.find((x) => x.id === 'viaggio').voci[0].esito, 'no');
  assert.equal(ue.verdetto.tono, 'no');
  assert.ok(ue.blocchi.find((x) => x.id === 'viaggio').voci.some((x) => /provvisorio/.test(x.testo)));
});

test('esito vuoto, testo semplice, fonti ufficiali, domande coerenti', () => {
  const vuoto = v({});
  assert.equal(vuoto.verdetto.tono, 'neutro');
  const e = v({ nascita: '1979-04-20', ci_tipo: 'cie', ci_scadenza: '2030-04-20', pass_ha: true, pass_scadenza: '2029-03-01', pat_cat: 'ab', pat_scadenza: '2027-02-20' });
  const t = testo(e);
  assert.ok(t.includes(e.verdetto.titolo));
  assert.match(t, /Fonti \(verificate il 13 dicembre 2026\)/);
  assert.equal(VERIFICATO, '2026-12-13');
  for (const f of Object.values(FONTI)) assert.match(f.url, /^https:\/\/(www\.normattiva\.it|www\.cartaidentita\.interno\.gov\.it|www\.poliziadistato\.it|www\.mit\.gov\.it|eur-lex\.europa\.eu|www\.gazzettaufficiale\.it)\//);
  const ids = new Set(DOMANDE.map((d) => d.id));
  assert.equal(ids.size, DOMANDE.length);
  for (const d of DOMANDE) assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
  for (const d of DOMANDE.filter((x) => x.tipo === 'numero' || x.tipo === 'euro')) assert.ok(d.segnaposto, `segnaposto per ${d.id}`);
  // Il Comune non è mai nella data di nascita né in altri dati personali: solo codici pubblici nell'ancora.
  const r = riquadroPerTe({ istat: '026086', nome: 'Treviso', sigla: 'TV', regione: '05', pec_ufficio: 'postacertificata@cert.comune.treviso.it', ufficio: 'Anagrafe e toponomastica' }, '2026-12-13');
  assert.equal(r.azioni[0].ancora, 'istat=026086');
  assert.match(r.testo, /16,79/);
  assert.equal(riquadroPerTe(null), null);
});

test('dati dei Comuni: tutti i Comuni, ricerca per nome e sigla, ufficio anagrafe e tariffe regionali', () => {
  assert.ok(COMUNI.comuni.length > 7800);
  assert.match(COMUNI.fonte, /IndicePA/);
  const [castro] = cercaComune(COMUNI.comuni, 'Castro LE');
  assert.equal(castro.istat, '075096');
  const roma = comuneDaRiga(COMUNI.comuni.find((c) => c[0] === '058091'));
  assert.equal(roma.nome, 'Roma');
  assert.match(sportelli(roma).comune.ufficio.pec, /@pec\./);
  const palermo = comuneDaRiga(COMUNI.comuni.find((c) => c[0] === '082053'));
  assert.equal(sportelli(palermo).tariffe_speciali.regione, 'Sicilia');
  assert.equal(sportelli(roma).tariffe_speciali, null);
  for (const c of COMUNI.comuni.slice(0, 200)) assert.match(c[0], /^\d{6}$/);
});
