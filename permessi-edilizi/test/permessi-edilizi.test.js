import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaPermesso, tolleranza, sanzioni, testo, riquadroPerTe, TITOLI, FONTI, GLOSSARIO, INTERVENTI, VERIFICATO } from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, destinatario } from '../src/documento.js';

const base = { centro_storico: false, vincolo_paesaggio: 'no', vincolo_culturale: false, condominio: false, regione: 'Lazio', stato_lavori: 'da_fare', oggi: '2026-12-13' };
const v = (r) => valutaPermesso({ ...base, ...r });

test('tramezzi: CILA senza strutture, SCIA con muri portanti, «serve un dato» se non si sa', () => {
  assert.equal(v({ intervento: 'tramezzi', strutture: false }).titolo, 'cila');
  const s = v({ intervento: 'tramezzi', strutture: true });
  assert.equal(s.titolo, 'scia');
  assert.ok(s.voci.some((x) => /zone sismiche/.test(x.spiegazione)));
  const n = v({ intervento: 'tramezzi', strutture: 'non_so' });
  assert.equal(n.titolo, null);
  assert.equal(n.verdetto.titolo, 'Serve un dato');
});

test('bagno: rifarlo è libero (glossario 19), crearne uno nuovo è CILA', () => {
  const a = v({ intervento: 'bagno', bagno_tipo: 'rifare' });
  assert.equal(a.titolo, 'libera');
  assert.ok(a.glossario.some((g) => g.n === 19));
  assert.equal(v({ intervento: 'bagno', bagno_tipo: 'nuovo', strutture: false }).titolo, 'cila');
});

test('finestre: sostituzione libera, nuove aperture SCIA; con vincolo il dubbio del permesso di costruire', () => {
  assert.equal(v({ intervento: 'finestre', finestre_tipo: 'uguali' }).titolo, 'libera');
  const a = v({ intervento: 'finestre', finestre_tipo: 'aperture' });
  assert.equal(a.titolo, 'scia');
  const c = v({ intervento: 'finestre', finestre_tipo: 'aperture', vincolo_culturale: true });
  assert.ok(c.voci.some((x) => /permesso di costruire/.test(x.spiegazione) && x.esito === 'forse'));
  assert.ok(c.culturale && c.culturale.giorni === 120);
});

test('VEPA libere (art. 6, b-bis); veranda fissa con permesso di costruire e agibilità', () => {
  const vepa = v({ intervento: 'veranda', veranda_tipo: 'vepa' });
  assert.equal(vepa.titolo, 'libera');
  assert.ok(vepa.voci.some((x) => /microaerazione/.test(x.spiegazione)));
  const fissa = v({ intervento: 'veranda', veranda_tipo: 'fissa' });
  assert.equal(fissa.titolo, 'pdc');
  assert.equal(fissa.verdetto.tono, 'no');
  assert.ok(fissa.voci.some((x) => /agibilità/.test(x.spiegazione) && /77 a 464/.test(x.spiegazione)));
});

test('pergotenda libera (b-ter); in area tutelata per legge la tenda è esente (A.22), la copertura fissa è una tettoia', () => {
  const t = v({ intervento: 'pergola', pergola_tipo: 'tenda', vincolo_paesaggio: 'legge' });
  assert.equal(t.titolo, 'libera');
  assert.equal(t.paesaggio.regime, 'esente');
  assert.equal(t.paesaggio.voce, 'A.22');
  const f = v({ intervento: 'pergola', pergola_tipo: 'fissa', pertinenza_nc: 'no' });
  assert.equal(f.titolo, 'cila');
  assert.match(f.verdetto.testo, /tettoia/);
});

test('tettoia: CILA come pertinenza minore, permesso se nuova costruzione; paesaggio B.17 fino a 30 mq', () => {
  assert.equal(v({ intervento: 'tettoia', pertinenza_nc: 'no' }).titolo, 'cila');
  assert.equal(v({ intervento: 'tettoia', pertinenza_nc: 'si' }).titolo, 'pdc');
  const p30 = v({ intervento: 'tettoia', pertinenza_nc: 'no', vincolo_paesaggio: 'decreto', superficie_mq: 30 });
  assert.equal(p30.paesaggio.regime, 'semplificata');
  assert.equal(p30.paesaggio.voce, 'B.17');
  assert.equal(v({ intervento: 'tettoia', pertinenza_nc: 'no', vincolo_paesaggio: 'decreto', superficie_mq: 31 }).paesaggio.regime, 'ordinaria');
});

test('fotovoltaico: integrato libero anche in zona A; sopraelevato in zona A con PAS; in area tutelata per legge PAS', () => {
  assert.equal(v({ intervento: 'fotovoltaico', pannelli_posa: 'integrati', centro_storico: true }).titolo, 'libera');
  assert.equal(v({ intervento: 'fotovoltaico', pannelli_posa: 'sopraelevati', centro_storico: true }).titolo, 'pas');
  assert.equal(v({ intervento: 'fotovoltaico', pannelli_posa: 'sopraelevati', centro_storico: false }).titolo, 'libera');
  assert.equal(v({ intervento: 'fotovoltaico', pannelli_posa: 'integrati', vincolo_paesaggio: 'legge' }).titolo, 'pas');
  const d = v({ intervento: 'fotovoltaico', pannelli_posa: 'integrati', vincolo_paesaggio: 'decreto' });
  assert.equal(d.paesaggio.regime, 'rinnovabili_30');
  assert.equal(v({ intervento: 'fotovoltaico', pannelli_posa: 'integrati', vincolo_culturale: true }).titolo, 'pas');
});

test('condizionatore: libero; in vincolo per legge e visibile, PAS e semplificata B.7', () => {
  assert.equal(v({ intervento: 'condizionatore' }).titolo, 'libera');
  const c = v({ intervento: 'condizionatore', vincolo_paesaggio: 'legge', visibile: true });
  assert.equal(c.titolo, 'pas');
  assert.equal(c.paesaggio.voce, 'B.7');
});

test('cambio d\'uso: da negozio a casa in zona B senza opere con SCIA; in zona A con opere pesanti permesso; fuori dalle zone A-C decide la Regione', () => {
  const r = { intervento: 'cambio_uso', uso_da: 'commerciale', uso_a: 'residenziale', zona_abc: true, piano_terra: false };
  assert.equal(v({ ...r, opere_uso: 'nessuna' }).titolo, 'scia');
  assert.equal(v({ ...r, opere_uso: 'pesanti', centro_storico: true }).titolo, 'pdc');
  assert.equal(v({ ...r, opere_uso: 'nessuna', zona_abc: false }).titolo, null);
  assert.equal(v({ ...r, opere_uso: 'nessuna', piano_terra: true }).titolo, null);
  assert.equal(v({ intervento: 'cambio_uso', uso_da: 'residenziale', uso_a: 'residenziale', opere_uso: 'leggere' }).titolo, 'scia');
  assert.equal(v({ intervento: 'cambio_uso', uso_da: 'rurale', uso_a: 'residenziale', opere_uso: 'nessuna' }).titolo, null);
});

test('sanzioni: CILA tardiva 1.000 euro, 333,33 a lavori in corso; SCIA 516 euro in corso', () => {
  assert.equal(sanzioni('cila', 'finiti').importo, 1000);
  assert.equal(sanzioni('cila', 'in_corso').importo, 333.33);
  assert.equal(sanzioni('scia', 'in_corso').importo, 516);
  assert.match(sanzioni('scia', 'finiti').testo, /1\.032 e 10\.328/);
  assert.equal(sanzioni('libera', 'finiti'), null);
  assert.equal(sanzioni('cila', 'da_fare'), null);
  const e = v({ intervento: 'bagno', bagno_tipo: 'nuovo', strutture: false, stato_lavori: 'finiti' });
  assert.ok(e.voci.some((x) => x.esito === 'no' && /1\.000 euro/.test(x.titolo)));
});

test('scadenze: SCIA in zona A, permesso di costruire (60 e 90 giorni), accesso agli atti in 30', () => {
  const s = v({ intervento: 'tramezzi', strutture: true, centro_storico: true, data_presentazione: '2027-01-11' });
  assert.ok(s.scadenze.some((x) => x.data === '2027-02-10' && /Centro storico/.test(x.titolo)));
  const p = v({ intervento: 'ampliamento', data_presentazione: '2027-01-11', data_richiesta_atti: '2026-12-01' });
  assert.deepEqual(p.scadenze.map((x) => x.data), ['2026-12-31', '2027-03-12', '2027-04-11']);
  assert.equal(p.scadenze[0].giorniMancanti, 18);
});

test('tolleranze dell\'art. 34-bis: 6% sotto 60 mq, 5% sotto 100, 4% fino a 300, 2% dopo il 24 maggio 2024', () => {
  assert.equal(tolleranza({ superficie_utile: 55, prima_2024: true }).percentuale, 6);
  assert.equal(tolleranza({ superficie_utile: 99.5, prima_2024: true }).percentuale, 5);
  assert.equal(tolleranza({ superficie_utile: 100, prima_2024: true }).percentuale, 4);
  assert.equal(tolleranza({ superficie_utile: 300, prima_2024: true }).percentuale, 3);
  assert.equal(tolleranza({ superficie_utile: 501, prima_2024: true }).percentuale, 2);
  assert.equal(tolleranza({ superficie_utile: 55, prima_2024: false }).percentuale, 2);
  assert.equal(tolleranza({ prima_2024: true }).percentuale, null);
  const c = tolleranza({ superficie_utile: 85, prima_2024: true, misura_titolo: 2.7, misura_reale: 2.62 }).controllo;
  assert.equal(c.entro, true);
  assert.equal(tolleranza({ misura_titolo: 2.7, misura_reale: 2.62 }).controllo.entro, false);
});

test('ampliamento in vincolo: semplificata fino al 10% e 100 mc (B.1), ordinaria oltre', () => {
  assert.equal(v({ intervento: 'ampliamento', vincolo_paesaggio: 'legge', volume_esistente: 450, volume_nuovo: 40 }).paesaggio.regime, 'semplificata');
  assert.equal(v({ intervento: 'ampliamento', vincolo_paesaggio: 'legge', volume_esistente: 2000, volume_nuovo: 150 }).paesaggio.regime, 'ordinaria');
  assert.equal(v({ intervento: 'ampliamento', vincolo_paesaggio: 'legge' }).paesaggio.regime, 'dato');
});

test('condominio, Regione a statuto speciale, riforma in discussione e testo semplice', () => {
  const e = v({ intervento: 'barriere', barriere_tipo: 'interne', condominio: true, regione: 'Sicilia' });
  assert.equal(e.titolo, 'libera');
  assert.ok(e.voci.some((x) => /tre mesi/.test(x.spiegazione) && x.link === '../condominio/'));
  assert.ok(e.avvertenze.some((a) => /statuto speciale/.test(a.testo)));
  assert.ok(e.avvertenze.some((a) => /A\.C\. 2826/.test(a.testo)));
  const t = testo(e);
  assert.match(t, /Fonti verificate il/);
  assert.doesNotMatch(t, /Claude|Anthropic/);
  assert.equal(riquadroPerTe({ regione: 'Sardegna' }).titolo, 'Sardegna: titoli edilizi con legge propria');
  assert.equal(riquadroPerTe({}), null);
});

test('senza lavoro scelto: invito a scegliere; ogni lavoro produce un esito senza errori', () => {
  assert.equal(valutaPermesso({}).verdetto.tono, 'neutro');
  for (const i of INTERVENTI) {
    const e = valutaPermesso({ intervento: i.id });
    assert.ok(e.verdetto.titolo && e.fonti.length, i.id);
  }
  assert.equal(valutaPermesso({ intervento: 'altro' }).glossario.length, 58);
});

test('lettera di accesso agli atti: campi da completare evidenziati, PEC del destinatario', () => {
  const html = lettera({ comune_immobile: 'Perugia', titolo_richiedente: 'acquirente', motivo_atti: 'vendita' });
  assert.match(html, /Al Comune di Perugia/);
  assert.match(html, /campo-vuoto/);
  assert.match(html, /preliminare/);
  assert.match(html, /9-bis, comma 1-bis/);
  assert.equal(destinatario({ pec_comune: 'protocollo@comune.esempio.it' }).pec, 'protocollo@comune.esempio.it');
});

test('dati preparati: 58 voci del glossario, fonti con URL ufficiali, domande coerenti', () => {
  assert.equal(GLOSSARIO.length, 58);
  assert.deepEqual(GLOSSARIO.map((g) => g.n), Array.from({ length: 58 }, (_, i) => i + 1));
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, f] of Object.entries(FONTI)) assert.match(f.url, /^https:\/\/www\.(normattiva|gazzettaufficiale|camera)\.it\//, id);
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(json.fonti.length, Object.keys(FONTI).length);
  assert.ok(json.fonti.every((f) => f.letto_il === '2026-12-13' && f.controllato && f.frase));
  for (const t of Object.values(TITOLI)) for (const id of t.fonti) assert.ok(FONTI[id], id);
  const sezioni = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) {
    assert.ok(sezioni.has(d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.match(d.segnaposto || '', /^es\. /, d.id);
  }
});
