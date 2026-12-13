// I miei dati personali: diritti degli artt. 15-22, termini dell'art. 12, reclamo al Garante o giudice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaPrivacy, testo, termineRisposta, termineRicorso, aggiungiMesi, lettera as quale, FONTI, VERIFICATO, CASI, CHI, DIRITTI } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';
import { DOMANDE, conLettera } from '../src/domande.js';
import { iso } from '../src/comune/date.js';

const OGGI = '2026-12-13';
const val = (s, oggi = OGGI) => valutaPrivacy(s, { oggi });
const voce = (e, re) => e.voci.find((v) => re.test(v.titolo));
const scad = (e, re) => e.scadenze.find((s) => re.test(s.titolo));
const testoDi = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const tipi = (e) => e.documenti.map((d) => d.tipo);

test('un mese di calendario dal ricevimento, tre con la proroga (art. 12, par. 3), fine mese e bisestile', () => {
  assert.equal(iso(termineRisposta('2026-10-15')), '2026-11-15');
  assert.equal(iso(termineRisposta('2026-10-15', true)), '2027-01-15');
  assert.equal(iso(termineRisposta('2027-01-31')), '2027-02-28', '31 gennaio + 1 mese = 28 febbraio');
  assert.equal(iso(termineRisposta('2028-01-31')), '2028-02-29', 'anno bisestile');
  assert.equal(iso(aggiungiMesi('2026-11-30', 3)), '2027-02-28');
  assert.equal(termineRisposta(''), null);
  assert.equal(FONTI.regole.termine.mesi, 1);
  assert.equal(FONTI.regole.termine.mesi_proroga, 2);
});

test('ricorso al tribunale: 30 giorni, se cade di sabato o festivo passa al primo giorno utile', () => {
  assert.equal(iso(termineRicorso('2026-11-02')), '2026-12-02');
  assert.equal(iso(termineRicorso('2026-11-07')), '2026-12-07', '7 dicembre 2026 è lunedì');
  assert.equal(iso(termineRicorso('2026-11-26')), '2026-12-28', '26 dicembre festivo, 27 domenica');
  assert.equal(iso(termineRicorso('2026-11-14')), '2026-12-14', '14 dicembre lunedì');
});

test('senza caso: serve un dato, nessuna lettera; pubblicità: rimanda a Basta telefonate', () => {
  const vuoto = val({});
  assert.equal(vuoto.verdetto.tono, 'dato');
  assert.equal(vuoto.documenti.length, 0);
  const pub = val({ caso: 'pubblicita' });
  assert.equal(pub.documenti.length, 0);
  assert.ok(pub.rimandi.some((r) => r.url === '../telemarketing/'));
});

test('ogni caso dei diritti ha la lettera giusta e l\'articolo giusto', () => {
  const attese = { vedere: 'accesso', correggere: 'rettifica', cancellare: 'cancellazione', opporsi: 'opposizione', limitare: 'limitazione', portare: 'portabilita', motore: 'deindicizzazione', violazione: 'violazione' };
  for (const [caso, tipo] of Object.entries(attese)) {
    const e = val({ caso, chi: 'azienda' });
    assert.equal(tipi(e)[0], tipo, caso);
    assert.deepEqual(tipi(e), [tipo, 'reclamo'], `${caso}: prima la richiesta, poi la traccia del reclamo`);
    assert.equal(e.diritto, DIRITTI[tipo]);
    assert.ok(e.scadenze.length === 0, 'senza data niente scadenze');
  }
  assert.equal(DIRITTI.accesso.articoli, 'art. 15');
  assert.equal(DIRITTI.cancellazione.articoli, 'art. 17');
});

test('richiesta senza risposta: attesa fino al mese, poi reclamo con la traccia in cima', () => {
  const attesa = val({ caso: 'vedere', chi: 'azienda', data_richiesta: '2026-11-20', risposta: 'no' });
  assert.equal(attesa.verdetto.tono, 'forse');
  assert.match(attesa.verdetto.titolo, /20 dicembre 2026/);
  assert.equal(scad(attesa, /Ultimo giorno per la risposta/).data, '2026-12-20');
  assert.equal(scad(attesa, /da oggi puoi fare reclamo/).data, '2026-12-21');
  // l'ultimo giorno esatto: ancora in attesa
  const giusto = val({ caso: 'vedere', chi: 'azienda', data_richiesta: '2026-11-13', risposta: 'no' });
  assert.equal(giusto.verdetto.tono, 'forse');
  const scaduto = val({ caso: 'vedere', chi: 'azienda', data_richiesta: '2026-11-12', risposta: 'no' });
  assert.match(scaduto.verdetto.titolo, /reclamo al Garante/);
  assert.deepEqual(tipi(scaduto), ['reclamo', 'accesso']);
  assert.ok(voce(scaduto, /termine per risponderti è passato/));
});

test('proroga: tre mesi dalla richiesta; rifiuto o risposta parziale: subito reclamo o giudice, non tutti e due', () => {
  const pro = val({ caso: 'cancellare', chi: 'azienda', motivo_canc: 'consenso', data_richiesta: '2026-10-01', risposta: 'proroga' });
  assert.equal(scad(pro, /Ultimo giorno/).data, '2027-01-01');
  assert.equal(pro.verdetto.tono, 'forse');
  const no = val({ caso: 'cancellare', chi: 'azienda', motivo_canc: 'consenso', data_richiesta: '2026-12-01', risposta: 'rifiuto' });
  assert.match(no.verdetto.titolo, /reclamo/);
  assert.match(no.verdetto.testo, /non tutti e due/);
  assert.ok(no.fonti.some((f) => /140-bis/.test(f.titolo)));
});

test('causa già fatta: niente reclamo al Garante per lo stesso fatto (art. 140-bis, comma 2)', () => {
  const e = val({ caso: 'vedere', chi: 'azienda', data_richiesta: '2026-09-01', risposta: 'no', giudice: true });
  assert.match(e.verdetto.titolo, /giudice/);
  assert.ok(!tipi(e).includes('reclamo'));
  const d = DOMANDE.find((q) => q.id === 'data_reclamo');
  assert.equal(d.visibile({ caso: 'vedere', giudice: true }), false);
});

test('reclamo già fatto: tre mesi per le notizie, nove per decidere, 30 giorni per il tribunale se tace', () => {
  const e = val({ caso: 'vedere', chi: 'azienda', data_reclamo: '2026-03-10', risposta_garante: 'nessuna' });
  assert.equal(scad(e, /a che punto/).data, '2026-06-10');
  assert.equal(scad(e, /silenzio del Garante/).data, '2026-07-10');
  assert.equal(scad(e, /deve decidere/).data, '2026-12-10');
  assert.equal(scad(e, /non ha deciso/).data, '2027-01-11', '9 gennaio 2027 è sabato: si passa a lunedì 11');
  assert.equal(e.verdetto.tono, 'forse');
  const dodici = val({ caso: 'vedere', chi: 'azienda', data_reclamo: '2026-03-10', risposta_garante: 'dodici' });
  assert.equal(scad(dodici, /deve decidere/).data, '2027-03-10');
  const deciso = val({ caso: 'vedere', chi: 'azienda', data_reclamo: '2026-03-10', risposta_garante: 'decisione', data_decisione: '2026-12-01' });
  assert.equal(scad(deciso, /contro la decisione/).data, '2026-12-31');
});

test('ente pubblico: sempre il responsabile della protezione dei dati; niente portabilità (art. 20, par. 3)', () => {
  const e = val({ caso: 'portare', chi: 'ente' });
  assert.equal(tipi(e)[0], 'accesso');
  assert.ok(voce(e, /portabilità non vale/));
  assert.match(e.destinatario.chi, /responsabile della protezione dei dati/);
  const medico = val({ caso: 'vedere', chi: 'sanita' });
  assert.ok(voce(medico, /singolo medico/));
});

test('cancellazione: il motivo dell\'art. 17 e le eccezioni per chi conserva per legge', () => {
  const e = val({ caso: 'cancellare', chi: 'lavoro', motivo_canc: 'non_servono' });
  assert.match(voce(e, /motivo previsto/).spiegazione, /lett\. a/);
  assert.ok(voce(e, /conservati per legge/));
  const senza = val({ caso: 'cancellare', chi: 'azienda' });
  assert.ok(senza.voci.some((v) => v.dato === 'motivo_canc'));
  const html = testoDi(lettera({ caso: 'cancellare', motivo_canc: 'consenso', titolare: 'Palestra Alfa srl' }, 'cancellazione'));
  assert.match(html, /revoca con la presente il consenso/);
  assert.match(html, /art\. 17, par\. 2/);
});

test('motore di ricerca: deindicizzazione, art. 64-ter se assolto, moduli di Google e Bing', () => {
  const e = val({ caso: 'motore', penale: true, inesatta: true, ruolo_pubblico: false });
  assert.equal(tipi(e)[0], 'deindicizzazione');
  assert.ok(e.fonti.some((f) => /64-ter/.test(f.titolo)));
  assert.ok(e.passi.some((p) => /reportcontent\.google\.com/.test(p.testo) && /bing\.com/.test(p.testo)));
  assert.ok(voce(e, /false vanno tolte/));
  const html = testoDi(lettera({ caso: 'motore', penale: true, nome: 'Anna Bianchi', indirizzi_web: 'https://esempio.it/a' }, 'deindicizzazione'));
  assert.match(html, /C-131\/12/);
  assert.match(html, /64-ter/);
  assert.match(html, /https:\/\/esempio\.it\/a/);
});

test('telecamere: solo casa sua nessuna lettera; casa tua possibile reato; condominio 7 giorni e delibera', () => {
  const sua = val({ caso: 'telecamere', tele_chi: 'vicino', riprende: 'sua' });
  assert.equal(sua.documenti.length, 0);
  assert.equal(conLettera({ caso: 'telecamere', tele_chi: 'vicino', riprende: 'sua' }), false);
  const mia = val({ caso: 'telecamere', tele_chi: 'vicino', riprende: 'mia' });
  assert.ok(voce(mia, /reato/));
  assert.ok(mia.fonti.some((f) => /615-bis/.test(f.titolo)));
  assert.match(mia.verdetto.titolo, /spostare la telecamera/);
  const cond = val({ caso: 'telecamere', tele_chi: 'condominio', delibera: false, cartello: false });
  assert.ok(voce(cond, /Senza delibera/));
  assert.ok(voce(cond, /Manca il cartello/));
  assert.equal(FONTI.regole.video_condominio.giorni, 7);
  assert.match(testoDi(lettera({ caso: 'telecamere', tele_chi: 'condominio' }, 'telecamere')), /1122-ter/);
});

test('dati sanitari diffusi, foto intime, furto di dati', () => {
  const san = val({ caso: 'sanitari', chi: 'lavoro', sanitari_cosa: 'diffusi' });
  assert.ok(voce(san, /non possono essere diffusi/));
  assert.equal(tipi(san)[0], 'cancellazione');
  const copia = val({ caso: 'sanitari', chi: 'sanita', sanitari_cosa: 'copia' });
  assert.ok(copia.rimandi.some((r) => r.url === '../sanita/'));
  const intime = val({ caso: 'diffusi', intime: true });
  assert.equal(intime.documenti.length, 0);
  assert.match(intime.verdetto.titolo, /48 ore/);
  assert.ok(intime.passi.some((p) => /servizi\.gpdp\.it/.test(p.link || '')));
  const furto = val({ caso: 'violazione', chi: 'web', dati_violati: 'pagamento', danno: true });
  assert.ok(furto.passi.some((p) => /banca/.test(p.titolo)));
  assert.ok(voce(furto, /risarcimento/));
  assert.equal(FONTI.regole.violazione.ore, 72);
});

test('minori: 14 anni, cyberbullismo 24 e 48 ore, poi il Garante', () => {
  const piccolo = val({ caso: 'minori', eta_minore: 12, bullismo: false });
  assert.ok(voce(piccolo, /fa il genitore/));
  assert.equal(tipi(piccolo)[0], 'cancellazione');
  const grande = val({ caso: 'minori', eta_minore: 14, bullismo: true });
  assert.ok(voce(grande, /14 anni può chiedere anche da solo/));
  assert.equal(tipi(grande)[0], 'cyberbullismo');
  const attesa = val({ caso: 'minori', eta_minore: 14, bullismo: true, data_richiesta: '2026-12-12' });
  assert.equal(scad(attesa, /confermarti/).data, '2026-12-13');
  assert.equal(scad(attesa, /tolto i contenuti/).data, '2026-12-14');
  assert.equal(attesa.verdetto.tono, 'forse');
  const scaduto = val({ caso: 'minori', eta_minore: 14, bullismo: true, data_richiesta: '2026-12-10' });
  assert.match(scaduto.verdetto.titolo, /Garante/);
  assert.deepEqual(tipi(scaduto), ['reclamo', 'cyberbullismo']);
});

test('le lettere: destinatari, oggetti, dati del minore e del defunto lasciati da completare, niente dati nell\'oggetto', () => {
  const r = { caso: 'vedere', per_conto: 'defunto', nome: 'Luca Verdi', titolare: 'Alfa spa', recapito_titolare: 'privacy@alfa.it' };
  const html = testoDi(lettera(r, 'accesso'));
  assert.match(html, /2-terdecies/);
  assert.match(html, /entro un mese/);
  assert.deepEqual(destinatario(r, 'accesso'), { nome: 'Alfa spa', pec: 'privacy@alfa.it' });
  assert.equal(destinatario(r, 'reclamo').pec, 'protocollo@pec.gpdp.it');
  assert.doesNotMatch(oggetto(r, 'accesso'), /Luca/);
  const rec = testoDi(lettera({ ...r, data_richiesta: '2026-10-01', risposta: 'no' }, 'reclamo', 'accesso'));
  assert.match(rec, /140-bis/);
  assert.match(rec, /Elenco dei documenti allegati/);
  assert.match(rec, /1 ottobre 2026/);
  for (const tipo of Object.keys(TITOLI)) assert.ok(lettera({ caso: 'vedere' }, tipo, 'accesso').length > 200, tipo);
});

test('domande: ogni scelta del motore è nel questionario, i campi numerici hanno un segnaposto', () => {
  const caso = DOMANDE.find((d) => d.id === 'caso');
  assert.deepEqual(caso.opzioni, CASI);
  assert.deepEqual(DOMANDE.find((d) => d.id === 'chi').opzioni, CHI);
  for (const d of DOMANDE.filter((q) => q.tipo === 'numero')) assert.ok(d.segnaposto, d.id);
  for (const [c] of CASI) assert.equal(typeof quale({ caso: c }), c === 'pubblicita' || c === 'telecamere' ? 'object' : 'string', c);
});

test('testo semplice e fonti: ogni fonte ha titolo e indirizzo ufficiale, data di verifica', () => {
  const e = val({ caso: 'cancellare', chi: 'azienda', motivo_canc: 'non_servono', data_richiesta: '2026-10-01', risposta: 'no' });
  const t = testo(e);
  assert.match(t, /reclamo al Garante/);
  assert.match(t, /non un parere legale/);
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, r] of Object.entries(FONTI.regole)) {
    assert.ok(r.testo && r.norma.titolo, id);
    assert.match(r.norma.url, /^https:\/\/(eur-lex\.europa\.eu|www\.normattiva\.it|www\.garanteprivacy\.it|servizi\.gpdp\.it|reportcontent\.google\.com|www\.bing\.com)\//, id);
  }
});

test('dati preparati: fonti.js è allineato a fonti.json', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(json.verificato_il, FONTI.verificato);
  assert.deepEqual(json.regole.map((r) => r.id).sort(), Object.keys(FONTI.regole).sort());
  for (const r of json.regole) assert.equal(FONTI.regole[r.id].testo, r.testo, r.id);
  assert.match(json.stato_regolamento, /non è stato modificato/);
  assert.ok(json.robots['eur-lex.europa.eu'] && json.robots['normattiva.it'] && json.robots['garanteprivacy.it']);
});
