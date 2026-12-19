import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaMalattia, primoGiorno, mediaGiornaliera, indennitaInps, indennitaSeparata, pagaColf, stima, reperibilita, assenzaVisita, comporto, testo, num, aggiungiMesi, VERIFICATO, FONTI, IMPORTI } from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, oggetto, TITOLI, COME } from '../src/documento.js';

const OGGI = { oggi: '2026-12-19' };
const R = FONTI.regole;
const operaio = { tema: 'adesso', chi: 'privato', categoria: 'operaio', contratto: 'indeterminato', paga_mensile: 1560, mensilita: 13 };

test('le fonti: ogni regola ha testo, titolo e indirizzo https, e coincide con dati/fonti.json', () => {
  const j = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(j.verificato_il, VERIFICATO);
  assert.equal(Object.keys(R).length, j.regole.length);
  for (const r of j.regole) {
    assert.ok(R[r.id].testo.length > 20, r.id);
    assert.equal(R[r.id].testo, r.testo);
    assert.match(r.norma.url, /^https:\/\//);
    assert.ok(r.norma.titolo);
  }
  assert.equal(IMPORTI.anno, 2026);
  assert.equal(Math.round(IMPORTI.massimale / 365 * 100) / 100, IMPORTI.giornaliero);
});

test('numeri all\'italiana e mesi di calendario', () => {
  assert.equal(num('1.650,50'), 1650.5);
  assert.equal(num(''), null);
  assert.equal(aggiungiMesi('2026-08-31', 6).toISOString().slice(0, 10), '2027-02-28');
});

test('primo giorno: il giorno prima del certificato vale se è feriale', () => {
  // mercoledì 16 -> giovedì 17 dicembre 2026
  const si = primoGiorno({ data_inizio: '2026-12-16', data_certificato: '2026-12-17' });
  assert.equal(si.data.toISOString().slice(0, 10), '2026-12-16');
  assert.equal(si.persi, 0);
  // domenica 13 -> lunedì 14: serviva la guardia medica
  const no = primoGiorno({ data_inizio: '2026-12-13', data_certificato: '2026-12-14' });
  assert.equal(no.data.toISOString().slice(0, 10), '2026-12-14');
  assert.equal(no.persi, 1);
  // sabato 12 -> domenica 13
  assert.equal(primoGiorno({ data_inizio: '2026-12-12', data_certificato: '2026-12-13' }).persi, 1);
  // martedì 8 dicembre è festivo
  assert.equal(primoGiorno({ data_inizio: '2026-12-08', data_certificato: '2026-12-09' }).persi, 1);
});

test('primo giorno: due giorni di ritardo restano scoperti, prima del 4 settembre serviva la visita a casa', () => {
  const g = primoGiorno({ data_inizio: '2026-12-14', data_certificato: '2026-12-16' });
  assert.equal(g.persi, 2);
  assert.equal(g.data.toISOString().slice(0, 10), '2026-12-16');
  assert.match(primoGiorno({ data_inizio: '2026-06-09', data_certificato: '2026-06-10' }).nota, /venuto a casa/);
  assert.equal(primoGiorno({}), null);
});

test('media giornaliera: gli esempi della circolare INPS 30/2010', () => {
  assert.equal(mediaGiornaliera({ categoria: 'operaio', paga_mensile: 600, mensilita: 13 }).euro, 25);
  assert.equal(mediaGiornaliera({ categoria: 'impiegato', paga_mensile: 750, mensilita: 14 }).euro, 29.17);
});

test('indennità operaio: carenza, 50%, niente domeniche e festivi', () => {
  // 1-12 dicembre 2026: carenza 1, 2, 3; pagati 4, 5, 7, 9, 10, 11, 12 (6 domenica, 8 festivo)
  const i = indennitaInps({ ...operaio, data_inizio: '2026-12-01', fine_prognosi: '2026-12-12' });
  assert.equal(i.media.euro, 65);
  assert.equal(i.carenza, 3);
  assert.equal(i.g50, 7);
  assert.equal(i.nonPagati, 2);
  assert.equal(i.inps, 227.5);
});

test('indennità impiegato: dal 21° giorno 66,66%', () => {
  const i = indennitaInps({ ...operaio, categoria: 'impiegato', paga_mensile: 1800, mensilita: 14, data_inizio: '2026-10-01', fine_prognosi: '2026-10-30' });
  assert.equal(i.media.euro, 70);
  assert.deepEqual([i.carenza, i.g50, i.g66], [3, 17, 10]);
  assert.equal(i.inps, Math.round((17 * 35 + 10 * 70 * 0.6666) * 100) / 100);
});

test('pubblici esercizi 80%, disoccupati due terzi', () => {
  const b = indennitaInps({ ...operaio, categoria: 'esercizi', data_inizio: '2026-12-01', fine_prognosi: '2026-12-12' });
  assert.equal(b.g80, 7);
  assert.equal(b.inps, 364);
  const d = indennitaInps({ ...operaio, chi: 'cessato', data_inizio: '2026-12-01', fine_prognosi: '2026-12-12' });
  assert.equal(d.inps, Math.round(227.5 * 2 / 3 * 100) / 100);
});

test('massimo 180 giorni nell\'anno solare; il conto riparte il 1° gennaio', () => {
  const i = indennitaInps({ ...operaio, categoria: 'impiegato', giorni_anno: 175, data_inizio: '2026-12-22', fine_prognosi: '2027-01-05' });
  assert.equal(i.giorni, 15);
  assert.equal(i.oltre, 5); // 22-26 dentro, 27-31 oltre, dal 1° gennaio di nuovo pagati
  assert.equal(i.g50, 7);
});

test('contratto a termine: almeno 30 giorni, e niente dopo la fine del contratto', () => {
  const s = { ...operaio, categoria: 'impiegato', contratto: 'termine', data_inizio: '2026-09-01', fine_prognosi: '2026-10-20' };
  assert.equal(indennitaInps({ ...s, giorni_lavorati: 12 }).oltre, 20);
  const f = indennitaInps({ ...s, giorni_lavorati: 200, fine_contratto: '2026-09-30' });
  assert.equal(f.dopoContratto, 20);
  assert.equal(f.oltre, 0);
});

test('ricaduta: la carenza non si ripete e il conto dei 20 giorni continua', () => {
  const i = indennitaInps({ ...operaio, categoria: 'impiegato', ricaduta: true, giorni_precedenti: 18, data_inizio: '2026-10-05', fine_prognosi: '2026-10-09' });
  assert.deepEqual([i.carenza, i.g50, i.g66], [0, 2, 3]);
});

test('ricovero senza familiari a carico: due quinti, il giorno delle dimissioni intero', () => {
  const s = { ...operaio, categoria: 'impiegato', paga_mensile: 1800, mensilita: 12, data_inizio: '2026-10-01', fine_prognosi: '2026-10-10', ricovero: true, ricovero_dal: '2026-10-01', ricovero_al: '2026-10-08' };
  // 4 giorni pagati in ricovero (4-7), 3 fuori (8-10); media 60
  assert.equal(indennitaInps({ ...s, familiari_carico: false }).inps, 4 * 12 + 3 * 30);
  assert.equal(indennitaInps({ ...s, familiari_carico: true }).inps, 7 * 30);
});

test('integrazione del datore fino alla percentuale del contratto', () => {
  const s = stima({ ...operaio, data_inizio: '2026-12-01', fine_prognosi: '2026-12-12', integrazione: 100 });
  assert.equal(s.importo, 7 * 65);
  assert.ok(s.righe.some((r) => /Integrazione del datore/.test(r[0]) && r[1].replace(/\s/g, ' ') === '227,50 €'));
});

test('visita fiscale: prima assenza i primi dieci giorni, seconda anche la metà dopo', () => {
  const s = { ...operaio, tema: 'visita', categoria: 'impiegato', paga_mensile: 1800, mensilita: 12, data_inizio: '2026-10-01', fine_prognosi: '2026-10-20', motivo: 'altro', data_visita: '2026-10-05' };
  const una = indennitaInps({ ...s, assenze: '1' });
  assert.equal(una.persa, 7 * 30); // giorni 4-10
  assert.equal(una.inps, 10 * 30);
  const due = indennitaInps({ ...s, assenze: '2' });
  assert.equal(due.persa, 7 * 30 + 5 * 30);
  assert.equal(indennitaInps({ ...s, assenze: '1', motivo: 'medica', prova: true }).persa, 0);
});

test('visita fiscale: motivi, prove ed esenzioni', () => {
  const s = { tema: 'visita', chi: 'privato', assenze: '1' };
  assert.equal(assenzaVisita({ ...s, motivo: 'medica', prova: true }).tono, 'si');
  assert.equal(assenzaVisita({ ...s, motivo: 'medica', prova: false }).tono, 'forse');
  assert.equal(assenzaVisita({ ...s, motivo: 'altro' }).tono, 'no');
  assert.equal(assenzaVisita({ ...s, motivo: 'altro', esenzione: 'salvavita' }).tono, 'si');
  assert.equal(assenzaVisita({ tema: 'visita', chi: 'privato', assenze: '0' }), null);
  assert.equal(reperibilita({ chi: 'privato', esenzione: 'invalidita' }).obbligo, 'no');
  assert.equal(reperibilita({ chi: 'privato', esenzione: 'servizio' }).obbligo, 'si');
  assert.equal(reperibilita({ chi: 'pubblico', esenzione: 'servizio' }).obbligo, 'no');
  assert.equal(reperibilita({ chi: 'separata', esenzione: 'salvavita' }).obbligo, 'si');
  assert.deepEqual(reperibilita({ chi: 'pubblico' }).orari, ['10-12', '17-19']);
});

test('Gestione separata: importi 2026, un sesto dei giorni, sotto i quattro giorni niente', () => {
  const s = { chi: 'separata', mesi_contributi: 6, giorni_lavorati: 180, data_inizio: '2026-11-01', fine_prognosi: '2026-11-10' };
  const g = indennitaSeparata(s);
  assert.equal(g.semplice, 40.21);
  assert.equal(g.tetto, 30);
  assert.equal(g.totale, 402.1);
  assert.equal(indennitaSeparata({ ...s, mesi_contributi: 2 }).semplice, 26.8);
  assert.equal(indennitaSeparata({ ...s, mesi_contributi: 12 }).doppia, 107.22);
  assert.equal(indennitaSeparata({ ...s, giorni_lavorati: 60 }).tetto, 20);
  assert.equal(indennitaSeparata({ ...s, giorni_lavorati: 365 }).tetto, 60);
  assert.equal(indennitaSeparata({ ...s, fine_prognosi: '2026-11-03' }).totale, 0);
  assert.ok(indennitaSeparata({ ...s, reddito_alto: true }).niente);
});

test('colf: 8, 10 o 15 giorni, metà paga per i primi tre', () => {
  const s = { chi: 'domestico', anzianita: '6m2a', paga_mensile: 1200, data_inizio: '2026-12-01', fine_prognosi: '2026-12-14' };
  const c = pagaColf(s);
  assert.deepEqual([c.pagati, c.meta, c.interi], [10, 3, 7]);
  assert.equal(c.totale, 3 * 20 + 7 * 40);
  assert.equal(pagaColf({ ...s, giorni_anno: 6 }).pagati, 4);
  assert.deepEqual(pagaColf({ chi: 'domestico' }).mancano, ['anzianita']);
});

test('pubblico: accessorio tolto per dieci giorni, non con il ricovero', () => {
  const s = { tema: 'adesso', chi: 'pubblico', accessorio_mese: 180, data_inizio: '2026-12-01', fine_prognosi: '2026-12-20' };
  assert.equal(stima(s).importo, -60);
  assert.equal(stima({ ...s, ricovero: true }).importo, null);
  assert.equal(stima({ ...s, esenzione: 'salvavita' }).importo, null);
});

test('comporto: conto, ultimo giorno e allarme', () => {
  const s = { tema: 'comporto', chi: 'privato', comporto_limite: 180, comporto_finestra: 'mobile', comporto_fatti: 60, data_inizio: '2026-10-01', fine_prognosi: '2027-01-15' };
  const c = comporto(s, OGGI); // 80 giorni dal 1° ottobre al 19 dicembre
  assert.equal(c.correnti, 80);
  assert.equal(c.usati, 140);
  assert.equal(c.residui, 40);
  assert.equal(c.ultimo, '2027-01-28');
  assert.equal(c.stato, 'ok');
  assert.equal(comporto({ ...s, comporto_fatti: 80 }, OGGI).stato, 'allarme');
  assert.equal(comporto({ ...s, comporto_fatti: 120 }, OGGI).stato, 'superato');
  assert.equal(comporto({ ...s, comporto_fatti: 120, comporto_esclusi: 40 }, OGGI).residui, 20);
  assert.equal(comporto({ ...s, comporto_fatti: 40 }, OGGI).ultimo, '2027-02-17');
});

test('comporto: con il conto per anno il 1° gennaio si riparte; l\'evento singolo non somma il passato', () => {
  const s = { tema: 'comporto', chi: 'privato', comporto_limite: 180, comporto_fatti: 60, data_inizio: '2026-10-01', fine_prognosi: '2026-12-31' };
  assert.equal(comporto({ ...s, comporto_finestra: 'solare' }, OGGI).riparteAnno, true);
  assert.equal(valutaMalattia({ ...s, comporto_finestra: 'solare' }, OGGI).scadenze.length, 0);
  assert.equal(comporto({ ...s, comporto_finestra: 'evento' }, OGGI).usati, 80);
});

test('comporto: colf dal contratto, Funzioni centrali 18 mesi, senza limite serve un dato', () => {
  assert.equal(comporto({ chi: 'domestico', anzianita: '6m2a', data_inizio: '2026-12-01' }, OGGI).limite, 45);
  assert.equal(comporto({ chi: 'domestico', anzianita: 'oltre2', malattia_tipo: 'oncologica' }, OGGI).limite, 270);
  assert.equal(comporto({ chi: 'pubblico', funzioni_centrali: true }, OGGI).limite, 546);
  const e = valutaMalattia({ tema: 'comporto', chi: 'privato' }, OGGI);
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.lettere.includes('comporto'));
});

test('malattie gravi: 24 mesi e 10 ore dal 74%, 30 giorni per cure sopra il 50%', () => {
  const s = { tema: 'grave', chi: 'privato', categoria: 'impiegato', malattia_tipo: 'oncologica' };
  const si = valutaMalattia({ ...s, invalidita: 74 }, OGGI);
  assert.equal(si.verdetto.tono, 'si');
  assert.deepEqual(si.lettere.slice(0, 2), ['congedo', 'permessi']);
  const no = valutaMalattia({ ...s, invalidita: 73 }, OGGI);
  assert.equal(no.verdetto.tono, 'forse');
  assert.ok(!no.lettere.includes('congedo'));
  assert.ok(no.voci.some((v) => /30 giorni/.test(v.titolo)));
  assert.ok(!valutaMalattia({ ...s, invalidita: 50 }, OGGI).voci.some((v) => /30 giorni l'anno per cure/.test(v.titolo)));
  assert.match(valutaMalattia({ tema: 'grave', chi: 'separata', malattia_tipo: 'cronica', invalidita: 80, mesi_contributi: 12 }, OGGI).voci.map((v) => v.spiegazione).join(' '), /300 giorni/);
});

test('figlio malato: sotto i 3 anni senza limite, fino a 14 dieci giorni, colf no', () => {
  const f = (eta, chi = 'privato') => valutaMalattia({ tema: 'figlio', chi, figlio_eta: eta }, OGGI);
  assert.match(f(2).verdetto.titolo, /finché è malato/);
  assert.match(f(3).verdetto.titolo, /10 giorni/);
  assert.match(f(13).verdetto.titolo, /10 giorni/);
  assert.equal(f(14).verdetto.tono, 'no');
  assert.equal(f(2, 'domestico').verdetto.tono, 'no');
  assert.equal(f(5).reperibilita, null);
});

test('rifiuto dell\'INPS: 90 giorni, poi un anno per il giudice', () => {
  const s = { tema: 'rifiuto', chi: 'privato', categoria: 'operaio', data_rifiuto: '2026-11-20' };
  const e = valutaMalattia(s, OGGI);
  assert.equal(e.scadenze.find((x) => x.regola === 'ricorso').data, '2027-02-18');
  // 90 giorni dal 22 novembre cadono di sabato 20 febbraio: si passa a lunedì 22
  assert.equal(valutaMalattia({ ...s, data_rifiuto: '2026-11-22' }, OGGI).scadenze.find((x) => x.regola === 'ricorso').data, '2027-02-22');
  const r = valutaMalattia({ ...s, data_ricorso: '2026-12-01' }, OGGI);
  assert.equal(r.scadenze.find((x) => x.regola === 'decadenza').data, '2028-03-01');
  assert.equal(valutaMalattia({ tema: 'rifiuto', chi: 'pubblico' }, OGGI).verdetto.tono, 'no');
});

test('certificato su carta: due giorni, se cade in un festivo si sposta', () => {
  const e = valutaMalattia({ ...operaio, data_inizio: '2026-12-23', certificato_tipo: 'cartaceo', data_certificato: '2026-12-23' }, OGGI);
  assert.equal(e.scadenze.find((x) => x.regola === 'cartaceo').data, '2026-12-28'); // 25 e 26 festivi, 27 domenica
});

test('chi ha perso il lavoro: entro 60 giorni, e solo dal tempo indeterminato', () => {
  const s = { tema: 'adesso', chi: 'cessato', categoria: 'operaio', contratto: 'indeterminato', fine_lavoro: '2026-10-20', data_inizio: '2026-12-19', fine_prognosi: '2026-12-30', paga_mensile: 1560 };
  assert.ok(valutaMalattia(s, OGGI).stima);
  assert.equal(valutaMalattia({ ...s, fine_lavoro: '2026-10-19' }, OGGI).stima, null);
  assert.equal(valutaMalattia({ ...s, contratto: 'termine' }, OGGI).verdetto.tono, 'no');
});

test('ogni combinazione di tema e lavoro dà un verdetto, un testo e fonti valide', () => {
  const extra = { data_inizio: '2026-12-10', data_certificato: '2026-12-10', fine_prognosi: '2026-12-30', certificato_tipo: 'telematico', paga_mensile: 1500, assenze: '1', motivo: 'casa', anzianita: 'oltre2', mesi_contributi: 5, giorni_lavorati: 100, comporto_limite: 180, comporto_fatti: 10, comporto_finestra: 'mobile', malattia_tipo: 'cronica', invalidita: 80, estero_dove: 'altro', figlio_eta: 4, data_rifiuto: '2026-12-01' };
  for (const tema of ['adesso', 'visita', 'comporto', 'grave', 'ferie', 'estero', 'figlio', 'rifiuto']) for (const chi of ['privato', 'pubblico', 'domestico', 'separata', 'autonomo', 'cessato']) for (const categoria of ['operaio', 'industria', undefined]) for (const x of [{}, extra]) {
    const e = valutaMalattia({ tema, chi, categoria, ...x }, OGGI);
    const dove = `${tema} ${chi} ${categoria} ${Object.keys(x).length}`;
    assert.ok(e.verdetto?.titolo && e.verdetto.testo, dove);
    const t = testo(e);
    assert.ok(!/undefined|NaN|\bnull\b|\[object/.test(t), `${dove}: ${t.match(/.{30}(undefined|NaN|null|\[object).{10}/)?.[0]}`);
    for (const f of e.fonti) assert.match(f.url, /^https:/, dove);
    for (const l of e.lettere) { assert.ok(TITOLI[l] && COME[l] && oggetto(l, {}), l); assert.ok(!/undefined|NaN/.test(lettera(l, { tema, chi, ...x })), `${dove} ${l}`); }
  }
  assert.equal(valutaMalattia({}, OGGI).verdetto.tono, 'dato');
});

test('domande: id unici, sezioni esistenti, segnaposto nei numeri, nessuna diagnosi', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  const sez = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) {
    assert.ok(sez.has(d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.match(d.segnaposto || '', /^es\. /, d.id);
    if (['scelta', 'elenco'].includes(d.tipo)) assert.ok(d.opzioni.length > 1, d.id);
  }
  assert.ok(!ids.includes('diagnosi'));
  const e = valutaMalattia({ tema: 'grave', chi: 'privato' }, OGGI);
  for (const v of e.voci.filter((x) => x.dato)) assert.ok(ids.includes(v.dato), v.dato);
});

test('le lettere non portano il nome del sito e citano le norme', () => {
  const g = lettera('giustificazione', { motivo: 'medica', prova: true, data_visita: '2026-12-18' });
  assert.match(g, /463/);
  assert.ok(!/polpo/i.test(Object.keys(TITOLI).map((k) => lettera(k, {})).join('')));
  assert.match(lettera('congedo', { invalidita: 80 }), /106\/2025/);
  assert.match(lettera('ferie', {}), /616/);
});
