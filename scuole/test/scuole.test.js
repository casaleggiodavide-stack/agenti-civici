import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  scuoleComune, scuola, testo, riquadroPerTe, richiesta, responsabile, vociEdificio, leggiVoci, indicatoreSi, quota, confronta,
  sopraSoglia, alunniEdificio, conArticolo, cerca, cercaScuole, mappaComuni, eCodiceScuola, periodoDi, dataIt,
  FONTI, VOCI, SCADENZE, SOGLIA_PERSONE, VERIFICATO, INDICATORI,
} from '../src/regole.js';

const DATI = new URL('../dati/', import.meta.url);
const leggi = (rel) => JSON.parse(readFileSync(new URL(rel, DATI), 'utf8'));

// Le lettere di VOCI: agib cpi scia rinnovo inail dvr piano barriere rampe ascensore servoscala bagni porte tutelato nato palestra mensa fotovoltaico collaudo
const v = (o = {}) => VOCI.map((k) => o[k] ?? 'S').join('');

const ELENCO = {
  edilizia: { anno: '2024/25', dati_al: '2025-08-06', collaudo_anno: '2018/19' }, studenti: { anno: '2024/25' }, anagrafe: { anno: '2026/27' },
  mediane: {
    provincia: { XX: { agib: 50, antincendio: 40, collaudo: 60, barriere: 90, dvr: 100, piano: 100, comuni: 30 } },
    regione: { Toscana: { agib: 45, antincendio: 50, collaudo: 55, barriere: 95, dvr: 100, piano: 100, comuni: 200 } },
  },
  enti: { XX: { nome: 'Provincia di Prova', pec: 'provincia@pec.prova.it', sito: '' } },
  comuni: [
    ['099001', 'Provalunga', 'XX', 'Toscana', 3, 4],
    ['099002', 'Senzascuole', 'XX', 'Toscana', 0, 0],
    ['022205', 'Trento', 'TN', 'Trentino-Alto Adige', 0, 0],
    ['075096', 'Castro', 'LE', 'Puglia', 1, 3],
    ['016063', 'Castro', 'BG', 'Lombardia', 1, 1],
  ],
};
const PROV = {
  ente: { nome: 'Provincia di Prova', pec: 'provincia@pec.prova.it', sito: '' },
  comuni: {
    '099001': { pec: 'comune@pec.provalunga.it', sito: '', edifici: ['0990010001', '0990010002', '0990010003'], scuole: ['XXEE00001A', 'XXMM00001B', 'XXPS00001C', 'XXEE00002D'] },
    '099002': { pec: '', sito: '', edifici: [], scuole: [] },
  },
  edifici: {
    // primaria e media, 180 alunni, tutto in regola
    '0990010001': { istat: '099001', ind: 'Via Roma 1', cap: '50000', anno: 1965, periodo: 'tra il 1950 e il 1970', adatt: null, zona: 2, piani: 2, sc: ['XXEE00001A', 'XXMM00001B'], ordini: ['media', 'primaria'], enti: ['comune'], v: v() },
    // liceo, 600 alunni, senza agibilità, senza CPI né SCIA, collaudo non indicato
    '0990010002': { istat: '099001', ind: 'Viale Liceo 2', cap: '50000', anno: null, periodo: 'tra il 1976 e il 1992', adatt: null, zona: 2, piani: 3, sc: ['XXPS00001C'], ordini: ['superiore'], enti: ['provincia'], v: v({ agib: 'N', cpi: 'N', scia: 'X', collaudo: 'X', ascensore: 'N', servoscala: 'N', piano: 'N' }) },
    // piccola primaria, 40 alunni, schede discordi sull'agibilità, edificio assente nel 2018/19
    '0990010003': { istat: '099001', ind: 'Piazza Piccola 3', cap: '50000', anno: 2019, periodo: '', adatt: null, zona: 3, piani: 1, sc: ['XXEE00002D'], ordini: ['primaria'], enti: ['comune'], v: v({ agib: 'D', cpi: 'X', scia: 'X', barriere: 'X', collaudo: '-' }) },
  },
  scuole: {
    XXEE00001A: { codice: 'XXEE00001A', nome: 'Primaria Centro', tipo: 'Scuola primaria', ordine: 'primaria', istat: '099001', ind: 'Via Roma 1', istituto: 'XXIC00000Z', nomeIstituto: 'IC Provalunga', email: 'xxic00000z@istruzione.it', pec: '', sito: 'https://ic.provalunga.edu.it', classi: 5, alunni: 100, edifici: ['0990010001'], attiva: true },
    XXMM00001B: { codice: 'XXMM00001B', nome: 'Media Centro', tipo: 'Scuola primo grado', ordine: 'media', istat: '099001', ind: 'Via Roma 1', istituto: 'XXIC00000Z', nomeIstituto: 'IC Provalunga', email: '', pec: '', sito: '', classi: 4, alunni: 80, edifici: ['0990010001'], attiva: true },
    XXPS00001C: { codice: 'XXPS00001C', nome: 'Liceo Galilei', tipo: 'Liceo scientifico', ordine: 'superiore', istat: '099001', ind: 'Viale Liceo 2', istituto: 'XXPS00001C', nomeIstituto: 'Liceo Galilei', email: '', pec: '', sito: '', classi: 25, alunni: 600, edifici: ['0990010002'], attiva: true },
    XXEE00002D: { codice: 'XXEE00002D', nome: 'Primaria Frazione', tipo: 'Scuola primaria', ordine: 'primaria', istat: '099001', ind: 'Piazza Piccola 3', istituto: 'XXIC00000Z', nomeIstituto: 'IC Provalunga', email: '', pec: '', sito: '', classi: 3, alunni: 40, edifici: ['0990010003'], attiva: false },
    XXEE00009N: { codice: 'XXEE00009N', nome: 'Primaria Frazione', tipo: 'Scuola primaria', ordine: 'primaria', istat: '099001', ind: 'Piazza Piccola 3', istituto: 'XXIC00009N', nomeIstituto: 'IC Nuovo', email: '', pec: '', sito: '', edifici: [], attiva: true, codicePrima: 'XXEE00002D' },
  },
};
const INDICE_SCUOLE = { scuole: [['XXEE00001A', 'Primaria Centro', '099001', 1], ['XXEE00002D', 'Primaria Frazione', '099001', 0], ['XXEE00009N', 'Primaria Frazione', '099001', 1], ['XXMM00001B', 'Media Centro', '099001', 1], ['XXPS00001C', 'Liceo Galilei', '099001', 1]] };
const INDICE = { elenco: ELENCO, scuole: INDICE_SCUOLE, province: { XX: PROV } };
const PRIMA = new Date('2026-12-05T12:00:00');
const DOPO = new Date('2027-02-01T12:00:00');

test('le lettere di un edificio: ogni voce al suo posto, e «X» se la stringa è corta', () => {
  const o = leggiVoci(v({ cpi: 'N', collaudo: 'R' }));
  assert.equal(o.cpi, 'N');
  assert.equal(o.collaudo, 'R');
  assert.equal(o.agib, 'S');
  assert.equal(leggiVoci('SN').piano, 'X');
});

test('antincendio è «sì» con il CPI o con la SCIA; le schede discordi non contano come «sì»', () => {
  assert.equal(indicatoreSi(leggiVoci(v({ cpi: 'N', scia: 'S' })), 'antincendio'), true);
  assert.equal(indicatoreSi(leggiVoci(v({ cpi: 'S', scia: 'N' })), 'antincendio'), true);
  assert.equal(indicatoreSi(leggiVoci(v({ cpi: 'P', scia: 'X' })), 'antincendio'), false);
  assert.equal(indicatoreSi(leggiVoci(v({ agib: 'D' })), 'agib'), false);
  assert.equal(quota([leggiVoci(v()), leggiVoci(v({ agib: 'N' }))], 'agib'), 50);
  assert.equal(quota([], 'agib'), null);
});

test('il confronto con la mediana: entro 5 punti «in linea», altrimenti i punti di differenza', () => {
  assert.equal(confronta(52, 50).tono, 'pari');
  assert.equal(confronta(55, 50).parola, '5 punti sopra la mediana');
  assert.equal(confronta(20, 50).parola, '30 punti sotto la mediana');
  assert.equal(confronta(null, 50), null);
  assert.equal(confronta(30, 0).tono, 'piu', 'una mediana a zero è un valore valido');
});

test('la soglia dei 100 presenti: «sì» solo se gli alunni da soli la superano e non si dividono tra edifici', () => {
  assert.equal(SOGLIA_PERSONE, 100);
  assert.equal(sopraSoglia({ alunni: 101, classi: 5, esatto: true }), 'si');
  assert.equal(sopraSoglia({ alunni: 100, classi: 5, esatto: true }), 'dipende', 'oltre 100: con 100 alunni decidono insegnanti e personale');
  assert.equal(sopraSoglia({ alunni: 500, classi: 20, esatto: false }), 'dipende');
  assert.equal(sopraSoglia(null), 'dipende');
  const n = alunniEdificio(PROV.edifici['0990010001'], PROV.scuole);
  assert.deepEqual(n, { alunni: 180, classi: 9, esatto: true });
});

test('chi è responsabile (legge 23/1996, art. 3): Comune per primaria e media, Provincia per le superiori', () => {
  const ctx = { comune: { nome: 'Provalunga', sigla: 'XX', pec: 'comune@pec.provalunga.it' }, ente: PROV.ente };
  assert.deepEqual(responsabile(['comune'], ctx).enti.map((e) => e.nome), ['Comune di Provalunga']);
  assert.deepEqual(responsabile(['provincia'], ctx).enti.map((e) => e.pec), ['provincia@pec.prova.it']);
  assert.equal(responsabile(['comune', 'provincia'], ctx).enti.length, 2);
  assert.ok(responsabile(['nd'], ctx).nota.includes('CPIA'));
  const fvg = responsabile(['provincia'], { comune: { nome: 'Udine', sigla: 'UD' }, ente: { nome: 'Ente di Decentramento Regionale di Udine', pec: 'edr.udine@certregione.fvg.it' } });
  assert.ok(fvg.norme.includes('edr'));
  assert.ok(responsabile(['provincia'], { comune: { nome: 'Aosta', sigla: 'AO' }, ente: null }).valle.includes('Regione'));
});

test('le voci di un edificio senza documenti: stati, chi risponde, scadenze antincendio prima e dopo l\'8 gennaio 2027', () => {
  const ed = PROV.edifici['0990010002'];
  const voci = vociEdificio(ed, PROV.scuole, PRIMA);
  const per = Object.fromEntries(voci.map((x) => [x.id, x]));
  assert.equal(per.agib.stato, 'no');
  assert.equal(per.antincendio.stato, 'no');
  assert.equal(per.antincendio.soglia, 'si', '600 alunni: soglia superata');
  assert.match(per.antincendio.spiega, /entro l'8 gennaio 2027/);
  assert.equal(per.collaudo.stato, 'manca');
  assert.equal(per.vulnerabilita.stato, 'non_pubblicato');
  assert.equal(per.vulnerabilita.zona, 2);
  assert.equal(per.piano.chi, 'scuola');
  assert.match(per.barriere.spiega, /piano terra/, '3 piani senza ascensore né servoscala');
  const dopo = Object.fromEntries(vociEdificio(ed, PROV.scuole, DOPO).map((x) => [x.id, x]));
  assert.match(dopo.antincendio.spiega, /scaduto l'8 gennaio 2027/);
  assert.equal(SCADENZE.sciaParziale.data, '2027-01-08', 'nove mesi dalla Gazzetta Ufficiale dell\'8 aprile 2026');
  assert.equal(SCADENZE.completo.data, '2027-12-31');
});

test('dati discordi, assenti nel 2018/19 e piccoli edifici: mai «sì», sempre da chiedere', () => {
  const per = Object.fromEntries(vociEdificio(PROV.edifici['0990010003'], PROV.scuole, PRIMA).map((x) => [x.id, x]));
  assert.equal(per.agib.stato, 'discorde');
  assert.equal(per.agib.chiedi, true);
  assert.equal(per.collaudo.stato, 'assente');
  assert.equal(per.antincendio.stato, 'manca');
  assert.equal(per.antincendio.soglia, 'dipende');
  assert.match(per.antincendio.spiega, /40 alunni/);
});

test('il riepilogo del Comune: edifici per ente, quote, mediane della provincia e della Regione, alunni', () => {
  const s = scuoleComune(INDICE, '099001', PRIMA);
  assert.equal(s.esito, 'ok');
  assert.equal(s.n, 3);
  assert.deepEqual(s.perEnte, { comune: 2, provincia: 1, entrambi: 0, nd: 0 });
  assert.equal(s.alunni, 820);
  assert.equal(s.scuoleAttive, 3, 'la scuola con il codice non più attivo non si conta tra le attive');
  const ag = s.indicatori.find((i) => i.id === 'agib');
  assert.equal(ag.si, 1);
  assert.equal(Math.round(ag.quota), 33);
  assert.equal(ag.medianaProvincia, 50);
  assert.equal(ag.confrontoProvincia.parola, '17 punti sotto la mediana');
  assert.equal(s.daChiedere, 2, 'due edifici con documenti da chiedere oltre alla sismica');
  assert.deepEqual(Object.keys(INDICATORI), s.indicatori.map((i) => i.id));
  assert.equal(s.periodi['tra il 1950 e il 1970'], 1);
  assert.equal(s.periodi['dal 2018 in poi'], 1);
  assert.equal(s.scadenze.every((x) => !x.passata), true);
});

test('Comune senza edifici, Trentino-Alto Adige, Comune che non esiste: niente ipotesi', () => {
  assert.equal(scuoleComune(INDICE, '099002').esito, 'nessuno');
  const tn = scuoleComune(INDICE, '022205');
  assert.equal(tn.esito, 'fuori');
  assert.match(tn.motivo, /Province autonome/);
  assert.equal(scuoleComune(INDICE, '000000').trovato, false);
  assert.equal(scuoleComune({ elenco: ELENCO, province: {} }, '075096').esito, 'serve_dato');
});

test('la scheda di una scuola, anche con il codice nuovo collegato al precedente', () => {
  const s = scuola(INDICE, 'xxps00001c', PRIMA);
  assert.equal(s.esito, 'ok');
  assert.equal(s.scuola.nome, 'Liceo Galilei');
  assert.equal(s.edifici[0].responsabile.enti[0].nome, 'Provincia di Prova');
  const nuova = scuola(INDICE, 'XXEE00009N', PRIMA);
  assert.equal(nuova.codicePrima, 'XXEE00002D');
  assert.equal(nuova.edifici.length, 1);
  assert.equal(scuola(INDICE, 'ABC').trovato, false);
  assert.match(scuola(INDICE, 'ABC').motivo, /10 caratteri/);
});

test('la richiesta di accesso civico: solo i documenti che mancano, all\'ente giusto, senza dati personali', () => {
  const s = scuoleComune(INDICE, '099001', PRIMA);
  const liceo = s.edifici.find((e) => e.id === '0990010002');
  const r = richiesta(liceo, liceo.responsabile.enti[0]);
  assert.equal(r.destinatario, 'provincia@pec.prova.it');
  assert.match(r.testo, /articolo 5, comma 2, del decreto legislativo 14 marzo 2013, n\. 33/);
  assert.match(r.testo, /agibilità/);
  assert.match(r.testo, /vulnerabilità sismica/);
  assert.doesNotMatch(r.testo, /valutazione dei rischi/, 'il DVR si chiede alla scuola, non all\'ente');
  assert.match(r.testo, /\[nome e cognome\]/);
  assert.match(r.oggetto, /0990010002/);
  const inRegola = s.edifici.find((e) => e.id === '0990010001');
  assert.deepEqual(inRegola.daChiedere, ['vulnerabilita', 'adeguamento']);
});

test('testo e riquadro per «Per te» dicono sempre che il dato può essere in ritardo', () => {
  const s = scuoleComune(INDICE, '099001', PRIMA);
  const t = testo(s);
  assert.match(t, /Provalunga \(XX\), Toscana/);
  assert.match(t, /ritardo/);
  assert.match(t, /PEC provincia@pec\.prova\.it/);
  assert.doesNotMatch(t, /pericolos[ae] /i, 'niente classifiche di scuole pericolose');
  const r = riquadroPerTe(s);
  assert.equal(r.gruppo, 'comune');
  assert.equal(r.azioni[0].ancora, 'istat=099001');
  assert.match(r.testo, /ritardo/);
  assert.equal(riquadroPerTe(scuoleComune(INDICE, '022205')), null);
  assert.match(testo(scuola(INDICE, 'XXEE00009N', PRIMA)), /codice precedente XXEE00002D/);
  assert.match(testo({ trovato: false, istat: '123456' }), /123456/);
});

test('ricerca: Comuni con la sigla, scuole per codice e per nome con il Comune', () => {
  assert.deepEqual(cerca(ELENCO, 'Castro LE').map((r) => r.istat), ['075096']);
  assert.equal(cerca(ELENCO, 'castro').length, 2);
  assert.equal(eCodiceScuola('rmic8dz00r'), true);
  assert.equal(eCodiceScuola('RMIC8DZ00'), false);
  const m = mappaComuni(ELENCO);
  assert.deepEqual(cercaScuole(INDICE_SCUOLE, 'XXPS00001C', 8, m).map((r) => r.nome), ['Liceo Galilei']);
  assert.deepEqual(cercaScuole(INDICE_SCUOLE, 'frazione provalunga', 8, m).map((r) => r.codice), ['XXEE00009N', 'XXEE00002D'], 'prima la scuola attiva');
  assert.equal(cercaScuole(INDICE_SCUOLE, 'xxee0', 8, m).length, 3, 'codice parziale');
});

test('articoli davanti ai nomi degli enti', () => {
  assert.equal(conArticolo('Comune di Treviso', 'a'), 'al Comune di Treviso');
  assert.equal(conArticolo('Provincia di Treviso'), 'della Provincia di Treviso');
  assert.equal(conArticolo('Città Metropolitana di Roma Capitale', 'a'), 'alla Città Metropolitana di Roma Capitale');
  assert.equal(conArticolo('Ente di Decentramento Regionale di Udine'), "dell'Ente di Decentramento Regionale di Udine");
  assert.equal(conArticolo('Libero Consorzio Comunale di Enna', 'a'), 'al Libero Consorzio Comunale di Enna');
  assert.equal(conArticolo("l'ente proprietario", 'a'), "all'ente proprietario");
});

test('periodi di costruzione e date in italiano', () => {
  assert.equal(periodoDi({ anno: 1975 }), 'tra il 1971 e il 1975');
  assert.equal(periodoDi({ anno: 1976 }), 'tra il 1976 e il 1992');
  assert.equal(periodoDi({ anno: 1750 }), 'prima del 1800');
  assert.equal(periodoDi({ anno: null, periodo: 'tra il 1934 e il 1949' }), 'tra il 1934 e il 1949');
  assert.equal(periodoDi({ anno: null, periodo: '' }), 'non indicato');
  assert.equal(dataIt('2027-01-08'), '8 gennaio 2027');
});

test('fonti: ogni norma ha un indirizzo ufficiale e il file fonti.json è allineato', () => {
  assert.match(VERIFICATO, /^\d{4}-\d{2}-\d{2}$/);
  for (const [k, f] of Object.entries(FONTI)) {
    assert.ok(f.titolo && /^https:\/\//.test(f.url), k);
    assert.match(f.url, /normattiva\.it|gazzettaufficiale\.it|istruzione\.(it|gov\.it)|dati\.gov\.it|indicepa\.gov\.it|protezionecivile\.gov\.it|regione\.fvg\.it/, k);
  }
  const fj = leggi('fonti.json');
  assert.equal(fj.verificato_il, VERIFICATO);
  for (const k of Object.keys(FONTI)) assert.ok(fj.fonti.some((x) => x.id === k && x.url === FONTI[k].url), `fonti.json: ${k}`);
});

test('dati preparati: tutte le province, edifici coerenti, nessun nome di persona', () => {
  const elenco = leggi('comuni.json');
  assert.equal(elenco.licenza, 'IODL 2.0');
  assert.deepEqual(elenco.voci, VOCI, 'stesso ordine delle lettere dello script');
  assert.ok(elenco.comuni.length > 7800);
  const file = readdirSync(new URL('p/', DATI));
  assert.ok(file.length >= 100);
  const sigle = new Set(elenco.comuni.filter((c) => c[4] > 0).map((c) => c[2]));
  for (const s of sigle) assert.ok(file.includes(`${s}.json`), s);
  const tv = leggi('p/TV.json');
  const tvComune = tv.comuni['026086'];
  assert.ok(tvComune.edifici.length > 20, 'Treviso ha decine di edifici scolastici');
  for (const id of tvComune.edifici) {
    const e = tv.edifici[id];
    assert.equal(e.v.length, VOCI.length);
    assert.match(e.v, /^[SNPXDR-]+$/);
    for (const c of e.sc) assert.ok(tv.scuole[c], `scuola ${c} dell'edificio ${id}`);
  }
  const campi = new Set(Object.values(tv.scuole).flatMap((x) => Object.keys(x)));
  for (const vietato of ['dirigente', 'preside', 'responsabile', 'nominativo']) assert.ok(!campi.has(vietato), vietato);
  // il riepilogo calcolato nel browser coincide con le quote delle mediane dello script (stessa definizione)
  const s = scuoleComune({ elenco, province: { TV: tv } }, '026086', PRIMA);
  assert.equal(s.esito, 'ok');
  assert.equal(s.n, tvComune.edifici.length);
  assert.ok(s.enti.find((e) => e.tipo === 'provincia')?.pec, 'PEC della Provincia di Treviso');
  assert.ok(s.enti.find((e) => e.tipo === 'comune')?.pec, 'PEC del Comune di Treviso');
  const indice = leggi('scuole.json');
  assert.ok(indice.scuole.some((r) => r[0] === 'TVPC01000R'), 'il liceo Canova dell\'esempio');
});
