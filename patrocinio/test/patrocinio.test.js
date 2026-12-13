// L'avvocato pagato dallo Stato: soglia, familiari, deroghe, esclusioni, dove si presenta, documenti, dati preparati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaPatrocinio, sogliaPer, annoRedditi, redditoContato, tribunaleDi, ordineDi, dovePresentare, testo, riquadroPerTe, euro, FONTI, VERIFICATO, SOGLIA, MAGGIORAZIONE, TIPI, REATI, COMUNI_CON_TRIBUNALE, ORDINI } from '../src/regole.js';
import { documento, oggetto } from '../src/documento.js';
import { DOMANDE, SEZIONI, situazione } from '../src/domande.js';
import DATI from '../src/dati/fonti.js';
import TRIB from '../src/dati/tribunali.js';

const OGGI = { oggi: '2026-12-13' };
const v = (s) => valutaPatrocinio(s, OGGI);
const BASE = { tipo: 'civile', fase: 'prima', ruolo: 'attore', cittadinanza: 'italiana', conviventi: 0, reddito_tuo: 10000, redditi_esenti_tuoi: 0, istat: '015146' };

test('senza tipo di causa: serve un dato, mai un\'ipotesi', () => {
  const e = v({});
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.voci.some((x) => x.dato === 'tipo'));
  const f = v({ tipo: 'civile', conviventi: 2, reddito_tuo: 5000 });
  assert.equal(f.verdetto.tono, 'dato', 'mancano esenti e familiari');
  assert.deepEqual(f.reddito.manca, ['redditi_esenti_tuoi', 'reddito_familiari']);
});

test('soglia vigente: 13.659,64 euro dal decreto 22/4/2025 (GU 11/7/2025)', () => {
  assert.equal(SOGLIA, 13659.64);
  assert.equal(DATI.importi.decreto.data_gu, '2025-07-11');
  assert.match(DATI.importi.decreto.url, /gazzettaufficiale\.it.*25A03904/);
  assert.equal(sogliaPer('civile', 4).totale, 13659.64, 'nel civile non sale con i familiari');
  assert.equal(sogliaPer('tributario', 2).totale, 13659.64);
});

test('nel penale la soglia sale di 1.032,91 euro per ogni familiare convivente (art. 92)', () => {
  assert.equal(MAGGIORAZIONE, 1032.91);
  assert.equal(sogliaPer('penale_indagato', 3).totale, 16758.37);
  assert.equal(sogliaPer('penale_offeso', 1).totale, 14692.55);
  assert.equal(sogliaPer('penale_indagato', 3, true).totale, 13659.64, 'se conta solo il reddito proprio non si somma e non sale');
  const e = v({ tipo: 'penale_indagato', fase_penale: 'indagini', condanna: 'no', piu_difensori: false, conviventi: 3, reddito_tuo: 15000, redditi_esenti_tuoi: 0, reddito_familiari: 1700, istat: '063049' });
  assert.equal(e.reddito.totale, 16700);
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.fonti.some((f) => /art\. 92/.test(f.titolo)));
});

test('caso limite: reddito uguale alla soglia è ammesso, un centesimo in più no', () => {
  assert.equal(v({ ...BASE, reddito_tuo: 13659.64 }).verdetto.tono, 'si');
  const e = v({ ...BASE, reddito_tuo: 13659.65 });
  assert.equal(e.verdetto.tono, 'no');
  assert.match(e.verdetto.testo, /0,01 euro/);
});

test('redditi dei familiari conviventi ed esenti si sommano (art. 76, commi 2 e 3)', () => {
  const e = v({ ...BASE, conviventi: 2, reddito_tuo: 8000, redditi_esenti_tuoi: 1200, reddito_familiari: 5000 });
  assert.equal(e.reddito.totale, 14200);
  assert.equal(e.verdetto.tono, 'no');
});

test('conta solo il reddito proprio: conflitto con i conviventi o separazione (art. 76, comma 4)', () => {
  const r = redditoContato({ tipo: 'civile', conviventi: 2, conflitto: true, reddito_tuo: 9000, redditi_esenti_tuoi: 0 });
  assert.equal(r.soloProprio, true);
  assert.equal(r.totale, 9000);
  const e = v({ tipo: 'separazione', fase: 'prima', conviventi: 1, reddito_tuo: 12000, redditi_esenti_tuoi: 0, reddito_familiari: 0 });
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.voci.some((x) => /coniuge non si somma/.test(x.titolo)));
});

test('vittime di alcuni reati: ammesse anche sopra la soglia (art. 76, commi 4-ter e 4-quater)', () => {
  for (const reato of Object.keys(REATI).filter((k) => k !== 'altro')) {
    const e = v({ tipo: 'penale_offeso', reato, reddito_tuo: 90000 });
    assert.equal(e.verdetto.tono, 'si', reato);
    assert.equal(e.deroga, true);
  }
  assert.ok(v({ tipo: 'penale_offeso', reato: 'orfano' }).fonti.some((f) => /4-quater/.test(f.titolo)));
  const altro = v({ tipo: 'penale_offeso', reato: 'altro', conviventi: 0, reddito_tuo: 20000, redditi_esenti_tuoi: 0 });
  assert.equal(altro.verdetto.tono, 'no', 'per un furto conta la soglia');
});

test('esclusioni: cessione di crediti (art. 121), evasione fiscale definitiva e più difensori (art. 91)', () => {
  assert.equal(v({ ...BASE, cessione_crediti: true }).verdetto.tono, 'no');
  const ev = v({ tipo: 'penale_indagato', condanna: 'evasione', conviventi: 0, reddito_tuo: 1000, redditi_esenti_tuoi: 0 });
  assert.equal(ev.verdetto.tono, 'no');
  assert.match(ev.verdetto.titolo, /evasione/);
  const due = v({ tipo: 'penale_indagato', piu_difensori: true, conviventi: 0, reddito_tuo: 1000, redditi_esenti_tuoi: 0 });
  assert.equal(due.verdetto.tono, 'forse');
  const mafia = v({ tipo: 'penale_indagato', condanna: 'mafia', conviventi: 0, reddito_tuo: 1000, redditi_esenti_tuoi: 0 });
  assert.equal(mafia.verdetto.tono, 'forse', 'presunzione superabile con prova contraria (C. cost. 139/2010)');
});

test('stranieri: regolari ammessi; senza permesso «da verificare»; redditi esteri con il consolato', () => {
  const p = v({ ...BASE, cittadinanza: 'permesso' });
  assert.equal(p.verdetto.tono, 'si');
  assert.ok(p.allegati.some((a) => /consolato/.test(a)));
  assert.equal(v({ ...BASE, cittadinanza: 'senza' }).verdetto.tono, 'forse');
  assert.equal(v({ ...BASE, cittadinanza: 'ue' }).allegati.some((a) => /consolato/.test(a)), false);
});

test('dove si presenta: ordine degli avvocati nel civile, giudice nel penale, commissioni per TAR e tributario', () => {
  const c = dovePresentare({ tipo: 'civile', istat: '063049' });
  assert.equal(c.chi, 'coa');
  assert.equal(c.ordine.nome, 'Consiglio dell\'ordine degli avvocati di Napoli');
  assert.match(c.ordine.sito, /^https:\/\/www\.ordineavvocatinapoli\.it/);
  const p = dovePresentare({ tipo: 'penale_indagato', fase_penale: 'indagini', istat: '063049' });
  assert.equal(p.chi, 'giudice');
  assert.match(p.testo, /indagini preliminari \(GIP\)/);
  assert.equal(dovePresentare({ tipo: 'amministrativo' }).chi, 'commissione_tar');
  assert.equal(dovePresentare({ tipo: 'tributario' }).chi, 'commissione_cgt');
  assert.equal(dovePresentare({ tipo: 'civile', fase: 'impugnazione', istat: '063049' }).ordine, null, 'in appello l\'ordine è quello del giudice dell\'impugnazione');
  assert.equal(ordineDi('061005').nome, 'Consiglio dell\'ordine degli avvocati di Napoli Nord', 'Aversa');
  assert.equal(ordineDi('066049').nome, 'Consiglio dell\'ordine degli avvocati dell\'Aquila');
});

test('l\'anno dei redditi: da novembre l\'ultima dichiarazione è quella dell\'anno prima', () => {
  assert.deepEqual([annoRedditi('2026-12-13').anno, annoRedditi('2026-12-13').certo], [2025, true]);
  const g = annoRedditi('2027-03-10');
  assert.equal(g.certo, false);
  assert.match(g.testo, /2026.*altrimenti quelli del 2025/);
});

test('scadenze: comunicazione annuale (1 anno + 30 giorni) e ricorso contro il rigetto (20 giorni)', () => {
  const e = v({ tipo: 'penale_indagato', conviventi: 0, reddito_tuo: 1000, redditi_esenti_tuoi: 0, data_istanza: '2026-02-28', data_rigetto: '2026-12-10' });
  const varz = e.scadenze.find((s) => s.id === 'variazioni');
  assert.equal(varz.data, '2027-03-30');
  const rig = e.scadenze.find((s) => s.id === 'ricorso_rigetto');
  assert.equal(rig.data, '2026-12-30');
  assert.equal(rig.giorniMancanti, 17);
  const bis = v({ ...BASE, data_istanza: '2024-02-29' });
  assert.equal(bis.scadenze[0].data, '2025-03-30', '29 febbraio + 1 anno = 28 febbraio, più 30 giorni');
  assert.equal(bis.scadenze[0].scaduta, true);
});

test('cosa copre e cosa no; revoca e false dichiarazioni (artt. 95, 112, 125, 136)', () => {
  const c = v(BASE);
  assert.ok(c.copre.some((x) => /contributo unificato/.test(x)));
  assert.ok(c.non_copre.some((x) => /altra parte se perdi/.test(x)));
  assert.ok(c.revoca.some((x) => /mala fede o colpa grave/.test(x)));
  assert.ok(c.revoca.some((x) => /1\.549,37 euro/.test(x)));
  const p = v({ tipo: 'penale_offeso', reato: 'stalking' });
  assert.ok(p.revoca.some((x) => /5 anni/.test(x)));
  assert.ok(p.copre.some((x) => /parte civile/.test(x)));
});

test('istanza: campi da completare tra parentesi quadre, autocertificazione, nessun dato inventato', () => {
  const r = { ...BASE, conviventi: 2, reddito_familiari: 1500, nome: 'Anna Bianchi' };
  const e = v(r);
  const html = documento('istanza', r, e);
  assert.match(html, /CONSIGLIO DELL&#39;ORDINE DEGLI AVVOCATI DI MILANO/);
  assert.match(html, /Anna Bianchi/);
  assert.match(html, /\[codice fiscale\]/);
  assert.match(html, /13\.659,64 euro/);
  assert.match(html, /11\.500,00 euro/);
  assert.equal((html.match(/<tr><td>\d/g) || []).length, 2, 'una riga per ogni convivente');
  assert.match(html, /art\. 122/);
  assert.match(html, /entro trenta giorni/);
  const pen = documento('istanza', { tipo: 'penale_offeso', reato: 'violenza_sessuale' }, v({ tipo: 'penale_offeso', reato: 'violenza_sessuale', istat: '058091' }));
  assert.match(pen, /comma 4-ter/);
  assert.match(pen, /Tribunale di Roma/);
  assert.match(documento('variazioni', { ...r, data_istanza: '2026-01-10' }, v({ ...r, data_istanza: '2026-01-10' })), /10\/01\/2026/);
  assert.match(oggetto('istanza'), /115/);
});

test('testo(esito) per il server MCP e riquadro per «Per te»', () => {
  const t = testo(v(BASE));
  assert.match(t, /Puoi chiedere/);
  assert.match(t, /Consiglio dell'ordine degli avvocati di Milano/);
  assert.match(t, /Fonti verificate il 13 dicembre 2026/);
  assert.match(t, /non un parere legale/);
  const q = riquadroPerTe('072006');
  assert.equal(q.titolo, 'Consiglio dell\'ordine degli avvocati di Bari');
  assert.equal(q.azioni[0].ancora, 'istat=072006');
  assert.equal(riquadroPerTe('999999'), null);
  assert.equal(euro(1234.5), '1.234,50 euro');
});

test('fonti: fonti.js allineato a fonti.json, ogni regola con URL ufficiale', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.deepEqual(json, DATI);
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, f] of Object.entries(FONTI)) {
    assert.ok(f.titolo && f.testo, id);
    assert.ok(/^https:\/\/(www\.normattiva\.it|www\.gazzettaufficiale\.it|www\.giustizia\.it|www\.consiglionazionaleforense\.it)\//.test(f.url), `${id}: ${f.url}`);
  }
  for (const tipo of Object.keys(TIPI)) assert.ok(v({ ...BASE, tipo }).fonti.every((f) => f.url.startsWith('https://')), tipo);
});

test('dati preparati: ogni Comune ha tribunale e ordine; 140 ordini come nell\'elenco del CNF', () => {
  assert.equal(TRIB.tribunali.length, 145);
  assert.equal(ORDINI, 140);
  assert.ok(COMUNI_CON_TRIBUNALE > 7900);
  assert.ok(TRIB.tribunali.every((t) => Number.isInteger(t.coa) && TRIB.coa[t.coa]), 'ogni tribunale ha il suo ordine');
  assert.equal(new Set(TRIB.tribunali.map((t) => t.coa)).size, 140, 'ogni ordine ha almeno un tribunale');
  assert.ok(TRIB.coa.filter((c) => c.sito).length >= 135, 'siti da IndicePA');
  assert.ok(TRIB.coa.every((c) => !c.sito || /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/.test(c.sito)));
  assert.ok(TRIB.coa.every((c) => !c.pec || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(c.pec)));
  assert.equal(tribunaleDi('058091').nome, 'Tribunale di Roma');
  assert.equal(ordineDi(58091).nome, 'Consiglio dell\'ordine degli avvocati di Roma', 'anche con il codice numerico');
  const comuni = JSON.parse(readFileSync(new URL('../dati/comuni.json', import.meta.url), 'utf8'));
  assert.deepEqual(comuni.campi, ['istat', 'nome', 'sigla']);
  assert.ok(comuni.comuni.every((c) => c.length === 3), 'niente PEC né altri dati nell\'elenco dei Comuni');
});

test('domande: id unici, sezioni esistenti, segnaposto realistici nei campi numerici', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  const sez = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) {
    assert.ok(sez.has(d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.match(d.segnaposto || '', /^es\. \d/, d.id);
  }
  assert.equal(situazione({ comune: { istat: '072006' }, conflitto: 'non_so' }).istat, '072006');
  assert.equal(situazione({ conflitto: 'non_so' }).conflitto, undefined);
});
