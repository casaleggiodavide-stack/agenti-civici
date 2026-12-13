// Amministratore di sostegno: chi può chiedere, quando serve, termini, rendiconto, tribunale, documenti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaSostegno, testo, legittimato, tribunaleDi, prossimoRendiconto, aggiungiMesi, riquadroPerTe, FONTI, VERIFICATO, CHI, COMUNI_CON_TRIBUNALE } from '../src/regole.js';
import { documento, oggetto } from '../src/documento.js';
import { DOMANDE, SEZIONI, situazione } from '../src/domande.js';
import DATI from '../src/dati/fonti.js';
import TRIB from '../src/dati/tribunali.js';

const OGGI = { oggi: '2026-12-13' };
const v = (s) => valutaSostegno(s, OGGI);
const scad = (e, id) => e.scadenze.find((x) => x.id === id);
const BASE = { obiettivo: 'nomina', chi: 'figlio', eta: 84, condizione: 'demenza', capisce: 'no', pensione_conti: true, istat: '015146' };

test('senza risposte: serve un dato, mai un\'ipotesi', () => {
  const e = v({});
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.voci.some((x) => x.dato === 'obiettivo'));
  assert.ok(e.voci.some((x) => x.dato === 'chi'));
});

test('chi può chiedere (artt. 406 e 417 c.c.): parenti fino al quarto grado, affini fino al secondo, non gli amici', () => {
  for (const k of ['se_stesso', 'coniuge', 'convivente', 'figlio', 'genitore', 'fratello', 'nipote_nonno', 'zio_nipote', 'cugino', 'affine_1', 'affine_2']) assert.equal(legittimato(k).puo, true, k);
  assert.equal(legittimato('servizi').tipo, 'servizi');
  assert.equal(legittimato('affine_lontano').puo, false);
  assert.equal(legittimato('altro').puo, false);
  assert.equal(legittimato('boh').puo, null);
  const e = v({ ...BASE, chi: 'altro' });
  assert.equal(e.verdetto.tono, 'forse');
  assert.deepEqual(e.lettere, ['servizi'], 'chi non può chiedere riceve solo la lettera ai servizi sociali');
});

test('non capisce più e va gestita la pensione: serve l\'amministratore, una procura nuova non vale', () => {
  const e = v(BASE);
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /Serve l'amministratore/);
  assert.equal(e.alternative.find((a) => a.titolo === 'Una procura nuova').basta, false);
  assert.ok(e.lettere.includes('ricorso') && e.lettere.includes('allegati') && e.lettere.includes('servizi'));
  assert.ok(e.poteri.some((p) => p.id === 'pensione_conti'));
});

test('capisce e firma: per pensione e banca forse basta una procura; se spreca o viene raggirata no', () => {
  const e = v({ ...BASE, obiettivo: 'capire', capisce: 'si', firma_banca: true });
  assert.equal(e.verdetto.tono, 'forse');
  assert.equal(e.alternative.find((a) => a.titolo === 'Una procura').basta, true);
  const r = v({ ...BASE, obiettivo: 'capire', capisce: 'si', rischi: true });
  assert.equal(r.verdetto.tono, 'si');
  assert.equal(r.alternative.find((a) => a.titolo === 'Una procura').basta, false);
});

test('quello che c\'è già: procura generale per la sola pensione, DAT per le sole cure', () => {
  assert.equal(v({ ...BASE, procura: 'generale' }).verdetto.tono, 'forse');
  assert.equal(v({ ...BASE, procura: 'generale', casa: true }).verdetto.tono, 'si', 'per vendere la casa la procura generale non basta (art. 1708)');
  assert.equal(v({ ...BASE, pensione_conti: false, cure: true, dat: true }).verdetto.tono, 'forse');
  assert.equal(v({ ...BASE, cointestato: true }).verdetto.tono, 'forse');
  assert.equal(v({ ...BASE, cointestato: true, pratiche: true }).verdetto.tono, 'si');
});

test('minorenni: decreto solo nell\'ultimo anno prima dei 18 (art. 405, secondo comma)', () => {
  assert.equal(v({ ...BASE, eta: 15 }).verdetto.tono, 'no');
  const e = v({ ...BASE, eta: 17 });
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.voci.some((x) => /18 anni/.test(x.titolo)));
});

test('il giudice decide entro 60 giorni dal ricorso', () => {
  const e = v({ ...BASE, data_ricorso: '2026-11-01' });
  assert.equal(scad(e, 'decreto').data, '2026-12-31');
  assert.equal(v({ ...BASE, data_ricorso: '2027-01-10' }).voci.some((x) => x.dato === 'data_ricorso'), true, 'data futura');
});

test('reclamo in 10 giorni, anche ad agosto; se cade di sabato o festivo slitta (art. 155 c.p.c.)', () => {
  // 5 agosto 2026 + 10 = sabato 15 agosto (Ferragosto) → lunedì 17 agosto: nessuna sospensione feriale
  assert.equal(scad(v({ ...BASE, data_comunicazione: '2026-08-05' }), 'reclamo').data, '2026-08-17');
  assert.equal(scad(v({ ...BASE, data_comunicazione: '2026-12-01' }), 'reclamo').data, '2026-12-11');
  assert.equal(scad(v({ ...BASE, data_comunicazione: '2026-12-01' }), 'reclamo').scaduta, true, 'l\'11 dicembre è passato');
});

test('rendiconto: ogni anno dalla nomina, o con la cadenza del decreto; mesi di calendario', () => {
  assert.equal(aggiungiMesi('2026-08-31', 6).toISOString().slice(0, 10), '2027-02-28');
  assert.equal(prossimoRendiconto('2026-02-10', 'annuale', '2026-12-13').toISOString().slice(0, 10), '2027-02-10');
  assert.equal(prossimoRendiconto('2026-03-31', 'semestrale', '2026-12-13').toISOString().slice(0, 10), '2027-03-31');
  assert.equal(prossimoRendiconto('2025-12-13', 'annuale', '2026-12-13').toISOString().slice(0, 10), '2026-12-13', 'oggi conta');
  const e = v({ obiettivo: 'in_corso', chi: 'figlio', data_nomina: '2026-02-10' });
  assert.equal(scad(e, 'rendiconto').data, '2027-02-10');
  assert.match(e.verdetto.titolo, /10 febbraio 2027/);
  assert.ok(v({ obiettivo: 'in_corso', chi: 'figlio' }).voci.some((x) => x.dato === 'data_nomina'));
});

test('fine dell\'incarico: conto finale entro due mesi (art. 385 c.c.)', () => {
  const e = v({ obiettivo: 'revoca', chi: 'figlio', data_fine: '2026-12-31' });
  assert.equal(scad(e, 'conto_finale').data, '2027-02-28');
});

test('servizi sociali: presentano il ricorso ma non possono fare gli amministratori (art. 408)', () => {
  const e = v({ ...BASE, chi: 'servizi', proposto: 'ricorrente' });
  assert.ok(e.voci.some((x) => x.esito === 'no' && /non può essere amministratore/.test(x.titolo)));
});

test('designazione anticipata: solo per sé, dal notaio, con la bozza', () => {
  const e = v({ obiettivo: 'designare', chi: 'se_stesso' });
  assert.equal(e.verdetto.tono, 'si');
  assert.deepEqual(e.lettere, ['designazione']);
  assert.equal(e.tribunale, null);
  assert.equal(v({ obiettivo: 'designare', chi: 'figlio' }).verdetto.tono, 'forse');
});

test('costi: niente contributo unificato, 27 euro da verificare, niente avvocato', () => {
  const e = v(BASE);
  assert.equal(e.costi.find((c) => c.titolo === 'Contributo unificato').importo, 0);
  assert.equal(e.costi.find((c) => c.titolo === 'Anticipazione per le notifiche').importo, 27);
  assert.equal(e.costi.find((c) => c.titolo === 'Avvocato').importo, 0);
  assert.ok(e.avvisi.some((a) => /2027/.test(a)) && e.avvisi.some((a) => /tribunale, non più alla corte d'appello/.test(a)));
});

test('il ricorso: campi mancanti tra parentesi quadre, dati inseriti al loro posto, esenzione dichiarata', () => {
  const r = { ...BASE, nome: 'Anna Bianchi', persona_nome: 'Maria Rossi', urgente: true, si_sposta: false, proposto: 'ricorrente', comune_firma: 'Milano' };
  const e = v(r);
  const html = documento('ricorso', r, e);
  assert.match(html, /Anna Bianchi/);
  assert.match(html, /Maria Rossi/);
  assert.match(html, /\[codice fiscale\]/);
  assert.match(html, /art\. 10, comma 3, del d\.P\.R\. 115\/2002/);
  assert.match(html, /art\. 405, quarto comma/);
  assert.match(html, /nel luogo in cui si trova/);
  if (e.tribunale) assert.ok(html.includes(e.tribunale.nome.toUpperCase()));
  const vuoto = documento('ricorso', {}, v({}));
  assert.match(vuoto, /\[nome e cognome\]/);
  assert.match(documento('servizi', { chi: 'altro' }, v({ chi: 'altro' })), /art\. 406, terzo comma/);
  assert.match(oggetto('servizi', { chi: 'altro' }), /^Segnalazione/);
  assert.match(documento('designazione', { scelto_nome: 'Luca Verdi' }), /Luca Verdi/);
});

test('testo semplice, fonti e domande', () => {
  const t = testo(v(BASE));
  assert.match(t, /Fonti verificate il 13 dicembre 2026/);
  assert.match(t, /non un parere legale/);
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, f] of Object.entries(FONTI)) assert.ok(/^https:\/\/www\.(normattiva|giustizia)\.it\//.test(f.url), id);
  assert.ok(Object.keys(DATI.regole).length >= 45);
  const ids = new Set(DOMANDE.map((d) => d.id));
  assert.equal(ids.size, DOMANDE.length, 'id unici');
  for (const d of DOMANDE) assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
  for (const d of DOMANDE.filter((x) => x.tipo === 'numero')) assert.ok(d.segnaposto, `${d.id} senza segnaposto`);
  assert.equal(DOMANDE.find((d) => d.id === 'chi').opzioni.length, Object.keys(CHI).length);
  assert.equal(situazione({ comune: { istat: '075035', nome: 'Lecce', sigla: 'LE' } }).istat, '075035');
});

test('dati preparati: il tribunale competente per ogni Comune (Giustizia Map)', () => {
  const comuni = JSON.parse(readFileSync(new URL('../dati/comuni.json', import.meta.url), 'utf8')).comuni;
  assert.ok(comuni.length > 7800);
  assert.ok(TRIB.tribunali.length >= 140 && TRIB.tribunali.length <= 150, `${TRIB.tribunali.length} tribunali`);
  assert.ok(COMUNI_CON_TRIBUNALE / comuni.length > 0.97, `${COMUNI_CON_TRIBUNALE} Comuni su ${comuni.length}`);
  // casi controllati a mano sulla Giustizia Map il 13/12/2026
  assert.equal(tribunaleDi('012070')?.nome, 'Tribunale di Busto Arsizio', 'Gallarate');
  assert.equal(tribunaleDi('061005')?.nome, 'Tribunale di Napoli nord in Aversa', 'Aversa');
  assert.equal(tribunaleDi('016065')?.nome, 'Tribunale di Bergamo', 'Castro (BG), non Castro (LE)');
  assert.equal(tribunaleDi('075017')?.nome, 'Tribunale di Lecce', 'Castro (LE)');
  assert.equal(tribunaleDi('020071')?.nome, 'Tribunale di Mantova', 'Borgo Virgilio, nato da una fusione');
  assert.equal(tribunaleDi('058091')?.nome, 'Tribunale di Roma');
  assert.equal(tribunaleDi('021008')?.nome, 'Tribunale di Bolzano');
  assert.equal(tribunaleDi('999999'), null);
  for (const t of TRIB.tribunali) assert.ok(t.nome.startsWith('Tribunale') && t.indirizzo, t.nome);
  const q = riquadroPerTe('012070');
  assert.equal(q.titolo, 'Tribunale di Busto Arsizio');
  assert.equal(q.azioni[0].ancora, 'istat=012070');
  assert.equal(riquadroPerTe('999999'), null);
});
