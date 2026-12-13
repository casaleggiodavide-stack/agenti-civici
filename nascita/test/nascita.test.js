import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  periodoMaternita, finestraPaternita, giornataDipendente, aggiungiMesi, giorniLavorativi,
  valutaNascita, testo, FONTI, VERIFICATO, OPZIONI_PER,
} from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { letteraPaternita, letteraParentale, promemoria } from '../src/documento.js';

const OGGI = '2026-12-13';
const base = { evento: 'parto', data_presunta: '2027-03-15', nato: false, lavoro_madre: 'dipendente_privata', lavoro_altro: 'dipendente_privata', opzione: '2+3', lordo_mensile_madre: 2100, mensilita_madre: '13', orario6_madre: true };
const v = (extra = {}, oggi = OGGI) => valutaNascita({ ...base, ...extra }, { oggi });
const scad = (e, re) => e.scadenze.find((s) => re.test(s.titolo));

test('maternità 2+3: due mesi prima della data presunta, tre dopo, il giorno del parto in mezzo', () => {
  const p = periodoMaternita({ presunta: '2027-03-15' });
  assert.deepEqual([p.dal, p.al, p.giorni], ['2027-01-15', '2027-06-15', 152]);
});

test('maternità: flessibilità 1+4 e cinque mesi dopo il parto (art. 20 e art. 16, c. 1.1)', () => {
  const f = periodoMaternita({ presunta: '2027-03-15', opzione: '1+4' });
  assert.deepEqual([f.dal, f.al], ['2027-02-15', '2027-07-15']);
  const z = periodoMaternita({ presunta: '2027-03-15', opzione: '0+5' });
  assert.deepEqual([z.dal, z.al], ['2027-03-15', '2027-08-15']);
  // con lo 0+5 conta il giorno vero del parto
  assert.equal(periodoMaternita({ presunta: '2027-03-15', parto: '2027-03-20', opzione: '0+5' }).al, '2027-08-20');
});

test('parto prematuro: i giorni non goduti prima si aggiungono dopo (art. 16, lettera d)', () => {
  const p = periodoMaternita({ presunta: '2027-03-15', parto: '2027-03-05' });
  assert.equal(p.nonGoduti, 10);
  assert.equal(p.dal, '2027-01-15');
  assert.equal(p.al, '2027-06-15'); // 5 giugno + 10 giorni
  // parto prima ancora dell'inizio del congedo: il congedo parte dal parto e i due mesi interi si aggiungono dopo
  const molto = periodoMaternita({ presunta: '2027-03-15', parto: '2027-01-05' });
  assert.equal(molto.dal, '2027-01-05');
  assert.equal(molto.nonGoduti, 59);
  assert.equal(molto.al, '2027-06-03');
});

test('parto in ritardo: i giorni in più restano dentro il congedo (art. 16, lettera b)', () => {
  const p = periodoMaternita({ presunta: '2027-03-15', parto: '2027-03-22' });
  assert.deepEqual([p.dal, p.al, p.nonGoduti], ['2027-01-15', '2027-06-22', 0]);
});

test('autonome: due mesi prima e tre dopo la data vera del parto, senza flessibilità (art. 68)', () => {
  const e = v({ lavoro_madre: 'autonoma', opzione: '0+5', nato: true, data_parto: '2027-03-20', reddito_anno_prima: 7800 });
  assert.equal(e.maternita.dal, '2027-01-20');
  assert.equal(e.maternita.al, '2027-06-20');
  // 80% di 58,13 euro = 46,50 al giorno (circolare INPS 47/2026)
  assert.equal(e.maternita.indennita.giornaliera, 46.5);
  // reddito sotto 9.532,18 euro: altri tre mesi (legge 234/2021, comma 239)
  assert.equal(e.maternita.tre.al, '2027-09-20');
  assert.equal(valutaNascita({ ...base, lavoro_madre: 'autonoma', reddito_anno_prima: 9532.18 }, { oggi: OGGI }).maternita.tre, undefined);
});

test('indennità di maternità delle dipendenti: 80% della retribuzione giornaliera con i ratei', () => {
  const g = giornataDipendente(2100, 13);
  assert.equal(g.base, 70);
  assert.equal(g.ratei, 5.75);
  const e = v();
  assert.equal(e.maternita.indennita.giornaliera, 60.6);
  assert.equal(e.maternita.indennita.totale, 9211.2);
  assert.equal(giornataDipendente(null), null);
});

test('paternità: 10 giorni (20 con i gemelli) da 2 mesi prima a 5 mesi dopo, preavviso di 5 giorni', () => {
  const f = finestraPaternita({ presunta: '2027-03-15' });
  assert.deepEqual(f, { dal: '2027-01-15', al: '2027-08-14' });
  assert.equal(finestraPaternita({ presunta: '2027-03-15', parto: '2027-03-25' }).al, '2027-08-24');
  assert.equal(v({ gemelli: true }).paternita.giorni, 20);
  const e = v({ paternita_dal: '2027-03-16', paternita_al: '2027-03-30' });
  assert.equal(scad(e, /comunicazione del congedo di paternità/).data, '2027-03-11');
  // autonomi e Gestione separata esclusi
  assert.equal(v({ lavoro_altro: 'gestione_separata' }).paternita.spetta, 'no');
  assert.equal(v({ lavoro_altro: 'colf' }).paternita.spetta, 'si');
});

test('giorni lavorativi: weekend e Pasquetta esclusi', () => {
  // Pasqua 2027 è il 28 marzo: lunedì 29 è festivo
  assert.equal(giorniLavorativi('2027-03-16', '2027-03-29'), 9);
  assert.equal(giorniLavorativi('2027-03-16', '2027-03-30'), 10);
  assert.equal(giorniLavorativi('2027-03-20', '2027-03-21'), 0);
});

test('congedo parentale: fino ai 14 anni (legge 199/2025), tre mesi all\'80% entro i 6', () => {
  const e = v({ lordo_mensile_altro: 2400, mensilita_altro: '14' });
  const madre = e.parentale.find((x) => x.chi === 'madre');
  assert.equal(madre.fino, '2041-03-14');
  assert.equal(madre.fino80, '2033-03-14');
  assert.equal(madre.mese80, 1818);
  assert.equal(madre.mese30, 681.75);
  assert.match(e.parentaleCoppia.testo, /Insieme al massimo 10 mesi \(11/);
  // Gestione separata: 12 anni (legge 81/2017, art. 8); autonomi: primo anno (art. 69)
  const gs = v({ lavoro_altro: 'gestione_separata' }).parentale.find((x) => x.chi === 'altro');
  assert.equal(gs.fino, '2039-03-14');
  const aut = v({ lavoro_madre: 'autonoma' }).parentale.find((x) => x.chi === 'madre');
  assert.equal(aut.fino, '2028-03-14');
  assert.equal(aut.mesi, 3);
  // colf: niente congedo parentale pagato
  assert.equal(v({ lavoro_madre: 'colf' }).parentale.find((x) => x.chi === 'madre').mesi, 0);
});

test('congedo parentale: controllo dei mesi e del preavviso', () => {
  const ok = v({ parentale_mesi_madre: 4, parentale_mesi_altro: 3 });
  assert.equal(ok.voci.find((x) => /mesi di congedo parentale in tutto/.test(x.titolo)).esito, 'si');
  const esito = (m, a) => v({ parentale_mesi_madre: m, parentale_mesi_altro: a }).voci.find((x) => /mesi di congedo parentale in tutto/.test(x.titolo)).esito;
  // 11 mesi sono possibili solo se il padre ne prende almeno 3 (art. 32, comma 2)
  assert.equal(esito(6, 5), 'si');
  assert.equal(esito(6, 6), 'no');
  assert.equal(esito(7, 3), 'no'); // la madre al massimo 6
  assert.equal(esito(4, 7), 'si'); // il padre fino a 7 se ne prende almeno 3
  assert.equal(esito(9, 2), 'no');
  const p = v({ parentale_chi: 'madre', parentale_dal: '2027-07-01' });
  assert.equal(scad(p, /richiesta di congedo parentale/).data, '2027-06-26');
  assert.equal(scad(v({ parentale_chi: 'madre', parentale_dal: '2027-07-01', parentale_ore: true }), /richiesta di congedo parentale/).data, '2027-06-29');
  // la madre non può iniziare il parentale durante la maternità
  assert.ok(v({ parentale_chi: 'madre', parentale_dal: '2027-05-01' }).voci.some((x) => /prima della fine della maternità/.test(x.titolo)));
});

test('disoccupata: indennità se il congedo inizia entro 60 giorni o con la NASpI (art. 24)', () => {
  const dentro = v({ lavoro_madre: 'disoccupata', data_fine_lavoro: '2026-12-01' });
  assert.notEqual(dentro.maternita.spetta, 'no');
  const fuori = v({ lavoro_madre: 'disoccupata', data_fine_lavoro: '2026-10-01', naspi: false });
  assert.equal(fuori.maternita.spetta, 'no');
  const naspi = v({ lavoro_madre: 'disoccupata', data_fine_lavoro: '2026-10-01', naspi: true });
  assert.notEqual(naspi.maternita.spetta, 'no');
  assert.equal(v({ lavoro_madre: 'disoccupata' }).maternita.spetta, 'dato');
});

test('colf e Gestione separata: requisiti contributivi e stima', () => {
  assert.equal(v({ lavoro_madre: 'colf', contributi_colf: false }).maternita.spetta, 'no');
  assert.equal(v({ lavoro_madre: 'colf', contributi_colf: 'non_so' }).maternita.spetta, 'dato');
  const gs = v({ lavoro_madre: 'gestione_separata', mensilita_gs: true, reddito_gs: 36500 });
  assert.equal(gs.maternita.indennita.giornaliera, 80);
  // sopra il massimale 2026 si usa il massimale
  const alto = v({ lavoro_madre: 'gestione_separata', mensilita_gs: true, reddito_gs: 200000 });
  assert.equal(alto.maternita.indennita.giornaliera, Math.round((122295 / 365) * 0.8 * 100) / 100);
  assert.deepEqual(OPZIONI_PER.colf, ['2+3', '0+5']);
});

test('tutele, riposi, bonus: le date dal primo compleanno ai 120 giorni', () => {
  const e = v({ nato: true, data_parto: '2027-03-10', gemelli: true });
  assert.equal(scad(e, /Fine del divieto di licenziamento/).data, '2028-03-09');
  assert.equal(scad(e, /convalida delle dimissioni/).data, '2030-03-09');
  assert.equal(e.riposi.ore, 4);
  assert.equal(scad(e, /bonus nuovi nati/).data, '2027-07-08');
  assert.equal(scad(e, /Dichiarazione di nascita al Comune/).data, '2027-03-20');
  assert.equal(scad(e, /Comunica la data di nascita/).data, '2027-04-09');
  // sotto le 6 ore: un'ora (due con i gemelli)
  assert.equal(v({ orario6_madre: false }).riposi.ore, 1);
  // madre autonoma e padre dipendente: i riposi li prende il padre (art. 40)
  assert.equal(v({ lavoro_madre: 'autonoma' }).riposi.chi, 'altro');
});

test('adozione e affidamento: dall\'ingresso in famiglia', () => {
  const a = valutaNascita({ evento: 'adozione_nazionale', data_ingresso: '2027-01-18', lavoro_madre: 'dipendente_privata', lavoro_altro: 'dipendente_pubblica' }, { oggi: OGGI });
  assert.deepEqual([a.maternita.dal, a.maternita.al], ['2027-01-18', '2027-06-17']);
  assert.deepEqual([a.paternita.dal, a.paternita.al], ['2027-01-18', '2027-06-17']);
  assert.equal(a.parentale[0].fino, '2041-01-17');
  const f = valutaNascita({ evento: 'affidamento', data_ingresso: '2027-01-18', lavoro_madre: 'dipendente_privata' }, { oggi: OGGI });
  assert.equal(f.maternita.al, '2027-04-17');
  assert.equal(f.maternita.finestra, '2027-06-17');
});

test('domande e scadenze passate: la domanda di maternità diventa la prescrizione di un anno', () => {
  const e = valutaNascita({ ...base, data_presunta: '2026-11-25', nato: true, data_parto: '2026-11-20' }, { oggi: OGGI });
  const d = scad(e, /Domanda di maternità/);
  assert.equal(d.data, '2028-02-25'); // fine 25/2/2027 (20/2 + 5 giorni non goduti) + un anno
  assert.ok(e.domande.some((x) => /Bonus nuovi nati/.test(x.titolo)));
  assert.match(testo(e), /Le domande da fare/);
});

test('senza dati: verdetto «inizia da qui» e «serve un dato», mai un\'ipotesi', () => {
  assert.equal(valutaNascita({}, { oggi: OGGI }).verdetto.titolo, 'Inizia da qui');
  const e = valutaNascita({ evento: 'parto' }, { oggi: OGGI });
  assert.match(e.verdetto.titolo, /data presunta/);
  const senzaLavoro = valutaNascita({ evento: 'parto', data_presunta: '2027-03-15' }, { oggi: OGGI });
  assert.ok(senzaLavoro.voci.some((x) => x.dato === 'lavoro_madre'));
  assert.equal(senzaLavoro.maternita, null);
});

test('lettere: preavviso di legge e campi da completare, nessun dato inventato', () => {
  const e = v({ paternita_dal: '2027-03-16', paternita_al: '2027-03-30', parentale_chi: 'madre', parentale_dal: '2027-07-01', parentale_al: '2027-09-30' });
  const lp = letteraPaternita({}, e, OGGI);
  assert.match(lp, /art\. 27-bis/);
  assert.match(lp, /10 giorni lavorativi/);
  assert.match(lp, /campo-vuoto">\[nome e cognome\]/);
  const lc = letteraParentale({ nome: 'Anna Bianchi', datore: 'Rossi srl', luogo: 'Bologna' }, e, OGGI);
  assert.match(lc, /dal 1° luglio 2027 al 30 settembre 2027/);
  assert.match(lc, /cinque giorni/);
  assert.match(lc, /Rossi srl/);
  assert.match(promemoria(e), /Bonus nuovi nati/);
  assert.equal(letteraPaternita({}, v({ lavoro_altro: 'autonoma' }), OGGI), '');
});

test('domande: id unici, sezioni esistenti, segnaposto nei campi numerici', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  const sez = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) {
    assert.ok(sez.has(d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto && d.segnaposto.startsWith('es. '), d.id);
  }
});

test('dati preparati: fonti.js uguale a fonti.json, ogni regola con norma e indirizzo ufficiale', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length);
  for (const r of json.regole) {
    assert.ok(r.testo.length > 40, r.id);
    assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|www\.inps\.it)\//, r.id);
  }
  assert.equal(FONTI.valori.retribuzione_artigiane_commercianti, 58.13);
  assert.equal(FONTI.numeri.parentale_anni, 14);
  assert.ok(FONTI.avvertenze.some((a) => /legge di bilancio 2027/.test(a)));
});
