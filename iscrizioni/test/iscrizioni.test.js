import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valutaIscrizione, scuolaPer, finestra, bonusNido, tasseScolastiche, terminiRifiuto, terminiAccesso, testo, riquadroPerTe,
  compie, anniAl, luogoDa, num, FONTI, CASI, CLASSI, RIFIUTI, RICHIESTE, VERIFICATO, ANNO,
} from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, TIPI } from '../src/documento.js';

const OGGI = { oggi: '2026-12-19' };
const CIRCOLARE = { anno: '2027/2028', protocollo: '1', data: '2026-12-22', apertura: '2027-01-12', chiusura: '2027-02-13', url: 'https://www.mim.gov.it/' };
const esito = (nascita, classe = 'infanzia') => scuolaPer({ nascita, classe }).esito;
const leggi = (f) => JSON.parse(readFileSync(new URL(`../dati/${f}`, import.meta.url), 'utf8'));

test('date limite della primaria: 31 dicembre 2027 (obbligo) e 30 aprile 2028 (anticipo)', () => {
  assert.equal(esito('2021-12-31'), 'primaria');
  assert.equal(scuolaPer({ nascita: '2021-12-31', classe: 'infanzia' }).scelta, 'deve');
  assert.equal(esito('2022-01-01'), 'primaria_anticipo');
  assert.equal(esito('2022-04-30'), 'primaria_anticipo');
  assert.equal(scuolaPer({ nascita: '2022-04-30', classe: 'infanzia' }).scelta, 'puo');
  assert.equal(esito('2022-05-01'), 'infanzia');
  assert.equal(esito('2021-01-01'), 'primaria');
  assert.equal(esito('2020-12-31'), 'primaria_ritardo');
});

test('date limite della scuola dell\'infanzia: tre anni entro il 31 dicembre o, in anticipo, il 30 aprile', () => {
  assert.equal(esito('2024-12-31', 'nido'), 'infanzia');
  assert.equal(esito('2025-01-01', 'nido'), 'infanzia_anticipo');
  assert.equal(esito('2025-04-30', 'nido'), 'infanzia_anticipo');
  assert.equal(esito('2025-05-01', 'nido'), 'nido');
  assert.equal(scuolaPer({ nascita: '2024-06-01', classe: 'nido' }).obbligo, false);
  assert.equal(scuolaPer({ nascita: '2024-06-01', classe: 'nido' }).modo, 'cartacea');
  // nato il 29 febbraio
  assert.equal(compie('2024-02-29', 3).toISOString().slice(0, 10), '2027-03-01');
  assert.equal(anniAl('2021-12-31', '2027-12-30'), 5);
});

test('dalla classe frequentata: media e superiori con domanda, classi intermedie d\'ufficio', () => {
  assert.equal(scuolaPer({ classe: 'primaria5' }).esito, 'media');
  assert.equal(scuolaPer({ classe: 'media3' }).modo, 'online');
  for (const c of ['primaria', 'media12', 'superiore1', 'superiore3', 'superiore4']) assert.equal(scuolaPer({ classe: c }).modo, 'ufficio', c);
  assert.equal(scuolaPer({ classe: 'superiore2' }).esito, 'terza');
  assert.equal(scuolaPer({ classe: 'superiore5' }).esito, 'fine');
  assert.equal(scuolaPer({ classe: 'infanzia' }).manca, 'nascita');
});

test('circolare non uscita: lo dice, mostra le date dell\'anno prima e ricorda di controllare', () => {
  const f = finestra(OGGI);
  assert.equal(f.ufficiale, false);
  assert.deepEqual([f.apertura, f.chiusura], ['2026-01-13', '2026-02-21']);
  const e = valutaIscrizione({ caso: 'iscrivere', nascita: '2021-06-14', classe: 'infanzia', luogo: 'ordinaria' }, OGGI);
  assert.match(e.scheda.find((x) => x.etichetta === 'Quando').valore, /non ci sono ancora.*13 gennaio 2026.*21 febbraio 2026/s);
  assert.equal(e.scadenze[0].data, '2027-01-08');
  assert.ok(!e.scadenze.some((s) => /Ultimo giorno per le iscrizioni/.test(s.titolo)));
  // passata la data del promemoria, se ne propone una nuova
  assert.equal(valutaIscrizione({ caso: 'iscrivere', classe: 'media3' }, { oggi: '2027-01-09' }).scadenze[0].data, '2027-01-16');
});

test('circolare uscita: date ufficiali in calendario, poi domande chiuse', () => {
  const e = valutaIscrizione({ caso: 'iscrivere', classe: 'media3', luogo: 'ordinaria' }, { ...OGGI, circolare: CIRCOLARE });
  assert.deepEqual(e.scadenze.map((s) => s.data), ['2027-01-12', '2027-02-13']);
  assert.match(e.scheda.find((x) => x.etichetta === 'Quando').valore, /dal 12 gennaio 2027 al 13 febbraio 2027/);
  assert.equal(finestra({ circolare: CIRCOLARE, oggi: '2027-02-14' }).stato, 'chiusa');
  assert.equal(finestra({ circolare: CIRCOLARE, oggi: '2027-02-13' }).stato, 'aperta');
  assert.match(riquadroPerTe({ istat: '037006', nome: 'Bologna', sigla: 'BO', scuole: 186 }, { ...OGGI, circolare: CIRCOLARE }).titolo, /12 gennaio/);
});

test('Valle d\'Aosta, Trento e Bolzano: niente Unica e niente date nazionali', () => {
  assert.deepEqual(['AO', 'TN', 'BZ', 'MI'].map(luogoDa), ['vda', 'trento', 'bolzano', 'ordinaria']);
  const e = valutaIscrizione({ caso: 'iscrivere', classe: 'primaria5' }, { ...OGGI, comune: { istat: '022205', nome: 'Trento', sigla: 'TN', regione: 'Trentino-Alto Adige' } });
  assert.ok(e.voci.some((v) => /regole locali/.test(v.titolo)));
  assert.equal(e.scadenze.length, 0);
  assert.ok(!e.scheda.some((x) => x.link?.url.includes('unica')));
});

test('minore straniero senza documenti: iscrizione con riserva in ogni momento, classe decisa dal collegio', () => {
  const e = valutaIscrizione({ caso: 'iscrivere', nascita: '2017-05-20', classe: 'nessuna', straniero: true, senza_documenti: true }, OGGI);
  assert.equal(e.scuola.esito, 'classe_da_stabilire');
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.voci.some((v) => /con riserva/.test(v.titolo)));
  assert.deepEqual(e.documenti.map((d) => d.tipo), ['riserva']);
  assert.match(FONTI.regole.stranieri.testo, /collegio dei docenti/);
  assert.match(e.scheda.find((x) => x.etichetta === 'Quando').valore, /Adesso/);
  // a sedici anni compiuti l'obbligo è finito
  assert.equal(esito('2010-03-01', 'nessuna'), 'adulti');
});

test('vaccinazioni: all\'infanzia si perde il posto, dalla primaria no', () => {
  const inf = valutaIscrizione({ caso: 'iscrivere', nascita: '2024-06-01', classe: 'nido', vaccini: false }, OGGI);
  assert.equal(inf.voci.find((v) => /vaccinazioni/i.test(v.titolo)).esito, 'no');
  const pri = valutaIscrizione({ caso: 'iscrivere', nascita: '2021-06-01', classe: 'infanzia', vaccini: false }, OGGI);
  assert.equal(pri.voci.find((v) => /vaccinazioni/i.test(v.titolo)).esito, 'forse');
  assert.ok(pri.scadenze.some((s) => s.data === '2027-07-10'));
});

test('bonus nido: importi per nascita e ISEE, mai più della retta, undici mesi al massimo', () => {
  const b = (p) => bonusNido({ nascita: '2025-11-03', ...p });
  assert.equal(b({ isee: 40000 }).massimo, 3600);
  assert.equal(b({ isee: 40000.01 }).massimo, 1500);
  assert.equal(b({}).massimo, 1500);
  assert.equal(bonusNido({ nascita: '2023-12-31', isee: 25000.99 }).massimo, 3000);
  assert.equal(bonusNido({ nascita: '2023-12-31', isee: 25001 }).massimo, 2500);
  assert.equal(bonusNido({ nascita: '2024-01-01', isee: 25001 }).massimo, 3600);
  assert.equal(b({ isee: 22000, retta: 420, mesi: 11 }).totale, 3600);
  assert.equal(b({ isee: 22000, retta: 420, mesi: 12 }).totale, 3600);
  assert.equal(b({ isee: 22000, retta: 420, mesi: 12 }).resto, 1440);
  assert.equal(b({ isee: 22000, retta: 420, mesi: 10 }).totale, 3272.7);
  assert.equal(b({ isee: 22000, retta: 200, mesi: 10 }).totale, 2000);
  assert.equal(b({ retta: 420, mesi: 11 }).totale, 1500);
  assert.equal(b({ isee: 22000, retta: 0, mesi: 5 }).totale, 0);
});

test('bonus nido: finisce ad agosto dell\'anno dei tre anni; nido non autorizzato escluso; date giuste', () => {
  const v = (r, oggi = '2026-12-19') => valutaIscrizione({ caso: 'nido', autorizzato: true, isee: 20000, retta: 400, mesi: 10, ...r }, { oggi });
  assert.equal(v({ nascita: '2023-11-10' }, '2026-10-01').verdetto.tono, 'no');
  assert.match(v({ nascita: '2023-11-10' }, '2026-10-01').verdetto.titolo, /ad agosto/);
  assert.equal(v({ nascita: '2023-11-10' }, '2026-08-31').verdetto.tono, 'si');
  assert.equal(v({ nascita: '2025-11-03', autorizzato: false }).verdetto.tono, 'no');
  assert.deepEqual(v({ nascita: '2025-11-03' }).scadenze.map((s) => s.data), ['2026-12-31', '2027-01-31', '2027-04-30']);
  assert.match(v({ nascita: '2025-11-03', malattia: true }).verdetto.titolo, /3\.600/);
});

test('tasse scolastiche: solo quarto e quinto anno, esonero con ISEE fino a 20.000 o media dell\'otto', () => {
  const t = tasseScolastiche({ classe: 'superiore4', isee: 20000 });
  assert.deepEqual([t.quarto, t.quinto, t.esonero], [21.17, 27.22, 'isee']);
  assert.equal(tasseScolastiche({ classe: 'superiore4', isee: 20000.01, media: 7.99 }).esonero, null);
  assert.equal(tasseScolastiche({ classe: 'superiore4', isee: 50000, media: 8 }).esonero, 'media');
  assert.equal(tasseScolastiche({ classe: 'media3' }).dovute, false);
});

test('rifiuto: reclamo 15 giorni, TAR 60 senza agosto e con lo slittamento, accesso 30 più 30', () => {
  assert.deepEqual(terminiRifiuto('2026-12-09'), { reclamo: '2026-12-24', tar: '2027-02-08', presidente: '2027-04-08' });
  assert.equal(terminiRifiuto('2027-07-20').tar, '2027-10-19');
  assert.deepEqual(terminiAccesso('2026-12-10'), { silenzio: '2027-01-09', ricorso: '2027-02-08' });
  const e = valutaIscrizione({ caso: 'rifiuto', classe: 'media3', motivo_rifiuto: 'ordine', data_rifiuto: '2026-12-09' }, OGGI);
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.voci.some((v) => /data di invio/.test(v.titolo)));
  assert.deepEqual(e.documenti.map((d) => d.tipo), ['accesso']);
  const inf = valutaIscrizione({ caso: 'rifiuto', nascita: '2024-08-21', motivo_rifiuto: 'documenti' }, OGGI);
  assert.equal(inf.verdetto.tono, 'forse');
});

test('cambio di indirizzo: entro il 31 gennaio nel biennio, esame integrativo dopo', () => {
  const r = { caso: 'trasferire', classe: 'superiore1', momento: 'corso', altro_indirizzo: true };
  assert.ok(valutaIscrizione(r, OGGI).scadenze.some((s) => s.data === '2027-01-31'));
  const tardi = valutaIscrizione(r, { oggi: '2027-02-01' });
  assert.ok(tardi.voci.some((v) => v.esito === 'no'));
  assert.equal(tardi.scadenze.length, 0);
  assert.ok(valutaIscrizione({ ...r, classe: 'superiore3' }, OGGI).voci.some((v) => /esame integrativo/.test(v.titolo)));
});

test('contributo volontario: si può non pagare; nella paritaria conta il contratto; aiuti per i libri del 2027', () => {
  assert.equal(valutaIscrizione({ caso: 'soldi', richiesta: 'contributo', importo: 150 }, OGGI).verdetto.tono, 'si');
  assert.equal(valutaIscrizione({ caso: 'soldi', richiesta: 'contributo', tipo_scuola: 'paritaria' }, OGGI).documenti.length, 0);
  const libri = (isee) => valutaIscrizione({ caso: 'soldi', richiesta: 'aiuti', classe: 'media3', isee_scuola: isee }, OGGI).voci.find((v) => /Nuovo contributo/.test(v.titolo)).esito;
  assert.deepEqual([libri(40000), libri(40001), libri(undefined)], ['forse', 'no', 'dato']);
});

test('ogni combinazione dà un verdetto, testi puliti, date valide e lettere che si scrivono', () => {
  const nascite = [undefined, '2026-12-01', '2025-02-10', '2024-05-05', '2022-02-02', '2021-07-07', '2017-01-30', '2012-09-09'];
  let n = 0;
  for (const [caso] of CASI) for (const [classe] of [[undefined], ...CLASSI]) for (const nascita of nascite) for (const richiesta of caso === 'soldi' ? RICHIESTE.map((x) => x[0]) : [undefined]) for (const motivo_rifiuto of caso === 'rifiuto' ? RIFIUTI.map((x) => x[0]) : [undefined]) {
    const r = { caso, classe, nascita, richiesta, motivo_rifiuto, data_rifiuto: caso === 'rifiuto' ? '2026-12-09' : undefined };
    const e = valutaIscrizione(r, OGGI);
    assert.ok(e.verdetto?.titolo && e.verdetto.testo, JSON.stringify(r));
    const t = testo(e);
    assert.ok(!/\b(undefined|null|NaN|Invalid)\b|\[object/.test(t), `${JSON.stringify(r)} ${t.match(/.{40}(\bundefined|\bnull\b|NaN|Invalid|\[object).{20}/)?.[0]}`);
    for (const s of e.scadenze) assert.match(s.data, /^\d{4}-\d\d-\d\d$/);
    assert.ok(e.fonti.length && e.fonti.every((f) => f.url.startsWith('https://')));
    for (const d of e.documenti) assert.ok(TIPI.includes(d.tipo) && lettera(r, d.tipo).includes('campo-vuoto'));
    n += 1;
  }
  assert.ok(n > 500);
  assert.ok(valutaIscrizione({}, OGGI).verdetto.titolo);
});

test('lettere: dati scritti protetti, senza il nome del sito, importi e date giuste', () => {
  const h = lettera({ importo: 150, nome: '<b>Anna</b>', scuola: 'Liceo X' }, 'contributo_no');
  assert.ok(h.includes('&lt;b&gt;Anna') && h.includes('150') && h.includes('Liceo X'));
  for (const t of TIPI) assert.ok(!/polpo/i.test(lettera({}, t)), t);
  assert.match(lettera({ data_rifiuto: '2026-12-09', motivo_rifiuto: 'posti' }, 'accesso'), /9 dicembre 2026.*mancanza di posti/s);
});

test('dati e fonti: ogni regola ha una norma, il modulo è allineato al JSON, Comuni completi', () => {
  const f = leggi('fonti.json');
  assert.equal(VERIFICATO, f.verificato_il);
  assert.equal(ANNO, f.valori.anno_scolastico);
  assert.deepEqual(Object.keys(FONTI.regole), f.regole.map((r) => r.id));
  for (const r of f.regole) { assert.deepEqual(FONTI.regole[r.id].testo, r.testo); assert.match(r.norma.url, /^https:\/\//); }
  const c = leggi('comuni.json');
  assert.ok(c.comuni.length > 7850);
  assert.ok(c.comuni.every((r) => /^\d{6}$/.test(r[0]) && r[1] && /^[A-Z]{2}$/.test(r[2]) && r[3] && Number.isInteger(r[4])));
  assert.equal(new Set(c.comuni.map((r) => r[0])).size, c.comuni.length);
  const q = riquadroPerTe({ istat: '037006', nome: 'Bologna', sigla: 'BO', scuole: 186 }, OGGI);
  assert.deepEqual(Object.keys(q).sort(), ['azioni', 'etichetta', 'fonte', 'gruppo', 'id', 'testo', 'titolo', 'tono']);
  assert.equal(riquadroPerTe({}), null);
});

test('domande: sezioni esistenti, segnaposto sui numeri, nessun nome vietato nei testi pubblici', () => {
  const sezioni = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) { assert.ok(sezioni.has(d.sezione), d.id); if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto, d.id); if (d.visibile) assert.equal(typeof d.visibile({}), 'boolean', d.id); }
  const pagina = ['../index.html', '../src/regole.js', '../src/documento.js', '../src/domande.js', '../web/app.js', '../dati/fonti.json'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/claude|anthropic|border-left/i.test(pagina));
  assert.deepEqual([num('22.000'), num('1.234,50'), num(''), num('-3')], [22000, 1234.5, null, null]);
});
