// Il 730 senza perdere soldi: franchigia, tetti per voce, affitto, limite oltre 75.000 euro,
// riduzione oltre 120.000, taglio di 440 euro, deduzioni, tracciabilità, scadenze e dati preparati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcola, testo, irpef, limiteReddito, quota120, detrazioneAffitto, scadenzeDichiarazione, promemoria, euro, VOCI, FONTI, VERIFICATO, SOGLIE } from '../src/regole.js';
import { DOMANDE, SEZIONI, daRisposte } from '../src/domande.js';
import { promemoriaHtml } from '../src/documento.js';

const OGGI = '2026-12-13';
const c = (r) => calcola({ tracciabile: true, oggi: OGGI, ...r });
const voce = (e, id) => e.voci.find((v) => v.id === id);

test('spese mediche: 19% sulla parte oltre 129,11 euro, contanti ai privati esclusi, sotto franchigia niente', () => {
  const e = c({ sanitarie: 1500 });
  assert.equal(voce(e, 'sanitarie').ammessa, 1370.89);
  assert.equal(voce(e, 'sanitarie').detrazione, 260.47);
  const k = c({ sanitarie: 1500, sanitarie_contanti: 300 });
  assert.equal(voce(k, 'sanitarie').ammessa, 1070.89);
  const poco = c({ sanitarie: 120 });
  assert.equal(voce(poco, 'sanitarie').stato, 'no');
  assert.equal(poco.totale.detrazioni, 0);
  // gli ausili per la disabilità non hanno franchigia
  assert.equal(voce(c({ ausili: 1000 }), 'ausili').detrazione, 190);
});

test('veterinario: spesa fino a 550 euro meno 129,11, al massimo 79,97 euro di detrazione', () => {
  assert.equal(voce(c({ veterinario: 800 }), 'veterinario').ammessa, 420.89);
  assert.equal(voce(c({ veterinario: 800 }), 'veterinario').detrazione, 79.97);
  assert.equal(voce(c({ veterinario: 300 }), 'veterinario').detrazione, 32.47);
  assert.equal(voce(c({ veterinario: 100 }), 'veterinario').stato, 'no');
});

test('tetti per alunno, figlio, ragazzo e decesso (scuola 1.000, nido 632, sport 210, funerali 1.550)', () => {
  const e = c({ scuola: 2500, scuola_n: 2, asilo_nido: 1500, nido_n: 1, sport: 500, sport_n: 2, funerali: 4000, funerali_n: 2 });
  assert.equal(voce(e, 'scuola').ammessa, 2000);
  assert.equal(voce(e, 'scuola').detrazione, 380);
  assert.equal(voce(e, 'asilo_nido').detrazione, 120.08);
  assert.equal(voce(e, 'sport').ammessa, 420);
  assert.equal(voce(e, 'funerali').ammessa, 3100);
  // senza il numero di alunni e con una spesa sopra il tetto: serve un dato
  const s = c({ scuola: 1500 });
  assert.equal(voce(s, 'scuola').stato, 'dato');
  assert.equal(voce(s, 'scuola').ammessa, 1000);
  assert.equal(voce(c({ trasporti: 400 }), 'trasporti').ammessa, 250);
  assert.equal(voce(c({ affitto_studenti: 5000 }), 'affitto_studenti').detrazione, 500.27);
  assert.equal(voce(c({ mutuo: 5200 }), 'mutuo').detrazione, 760);
  assert.equal(voce(c({ agenzia: 3000 }), 'agenzia').detrazione, 190);
});

test('soglie di reddito: musica fino a 36.000, addetti all\'assistenza fino a 40.000; senza reddito serve un dato', () => {
  assert.equal(voce(c({ musica: 1200, reddito: 36000 }), 'musica').detrazione, 190);
  assert.equal(voce(c({ musica: 1200, reddito: 36000.01 }), 'musica').stato, 'no');
  assert.equal(voce(c({ badante: 3000, reddito: 40000 }), 'badante').detrazione, 399);
  assert.equal(voce(c({ badante: 3000, reddito: 40001 }), 'badante').stato, 'no');
  assert.equal(voce(c({ badante: 3000 }), 'badante').stato, 'dato');
});

test('assicurazioni: 530 euro per morte e invalidità, 750 con la tutela della disabilità grave, 1.291,14 con la non autosufficienza', () => {
  assert.equal(voce(c({ ass_vita: 700 }), 'assicurazioni').ammessa, 530);
  assert.equal(voce(c({ ass_vita: 400, ass_disabili: 500 }), 'assicurazioni').ammessa, 750);
  assert.equal(voce(c({ ass_vita: 300, ass_lct: 2000 }), 'assicurazioni').ammessa, 1291.14);
  assert.equal(voce(c({ calamita: 400 }), 'calamita').detrazione, 76);
});

test('affitto della casa dove abiti: importi fissi per contratto e reddito, giovani al 20% del canone, mesi in proporzione', () => {
  assert.equal(detrazioneAffitto({ tipo: 'libero', reddito: 15493.71 }).importo, 300);
  assert.equal(detrazioneAffitto({ tipo: 'libero', reddito: 20000 }).importo, 150);
  assert.equal(detrazioneAffitto({ tipo: 'libero', reddito: 31000 }).stato, 'no');
  assert.equal(detrazioneAffitto({ tipo: 'concordato', reddito: 20000 }).importo, 247.9);
  assert.equal(detrazioneAffitto({ tipo: 'trasferito', reddito: 12000 }).importo, 991.6);
  assert.equal(detrazioneAffitto({ tipo: 'giovani', reddito: 14000, canone: 7200 }).importo, 1440);
  assert.equal(detrazioneAffitto({ tipo: 'giovani', reddito: 14000, canone: 12000 }).importo, 2000);
  assert.equal(detrazioneAffitto({ tipo: 'giovani', reddito: 14000, canone: 3000 }).importo, 991.6);
  assert.equal(detrazioneAffitto({ tipo: 'giovani', reddito: 16000, canone: 7200 }).stato, 'no');
  assert.equal(detrazioneAffitto({ tipo: 'libero', reddito: 10000, mesi: 6 }).importo, 150);
  assert.equal(detrazioneAffitto({ tipo: 'libero' }).stato, 'dato');
  const e = c({ affitto_tipo: 'giovani', affitto_canone: 7200, reddito: 14000 });
  assert.equal(e.totale.detrazioni, 1440);
  assert.equal(voce(c({ affitto_tipo: 'no', reddito: 14000 }), 'affitto'), undefined);
});

test('limite oltre 75.000 euro (art. 16-ter): 14.000 o 8.000 per il coefficiente dei figli, sanitarie e mutui fino al 2024 fuori', () => {
  assert.equal(limiteReddito(75000), null);
  assert.deepEqual(limiteReddito(90000, 0), { base: 14000, coefficiente: 0.5, tetto: 7000 });
  assert.equal(limiteReddito(90000, 1).tetto, 9800);
  assert.equal(limiteReddito(90000, 2).tetto, 11900);
  assert.equal(limiteReddito(90000, 3).tetto, 14000);
  assert.equal(limiteReddito(100000.01, 0, true).tetto, 8000);
  const e = c({ reddito: 90000, figli_carico: 0, scuola: 1000, scuola_n: 1, ets: 10000, sanitarie: 3129.11 });
  assert.equal(e.limite.applicato, true);
  assert.equal(e.limite.somma, 11000);
  assert.equal(voce(e, 'scuola').ammessa, 636.36);
  assert.equal(voce(e, 'ets').ammessa, 6363.64);
  assert.equal(voce(e, 'sanitarie').detrazione, 570, 'le spese sanitarie restano fuori dal limite');
  // interessi del mutuo: fuori dal limite se il mutuo è fino al 2024, dentro se è dal 2025
  const vecchio = c({ reddito: 90000, figli_carico: 0, mutuo: 4000, ets: 6000 });
  assert.equal(vecchio.limite.somma, 6000);
  const nuovo = c({ reddito: 90000, figli_carico: 0, mutuo: 4000, mutuo_dal_2025: true, ets: 6000 });
  assert.equal(nuovo.limite.somma, 10000);
  assert.ok(nuovo.limite.applicato);
  // altre spese dell'anno (rate di lavori in casa) riempiono il tetto
  const altri = c({ reddito: 90000, figli_carico: 0, scuola: 1000, scuola_n: 1, altri_oneri: 7000 });
  assert.equal(voce(altri, 'scuola').detrazione, 0);
});

test('oltre 120.000 euro le detrazioni dell\'art. 15 scendono, ma non sanitarie, mutuo e asilo nido; a 240.000 si azzerano', () => {
  assert.equal(quota120(120000), 1);
  assert.equal(quota120(180000), 0.5);
  assert.equal(quota120(240000), 0);
  const e = c({ reddito: 180000, figli_carico: 3, sanitarie: 1129.11, mutuo: 1000, asilo_nido: 632, nido_n: 1, sport: 200, sport_n: 1 });
  assert.equal(voce(e, 'sanitarie').detrazione, 190);
  assert.equal(voce(e, 'mutuo').detrazione, 190);
  assert.equal(voce(e, 'asilo_nido').detrazione, 120.08);
  assert.equal(voce(e, 'sport').detrazione, 19);
  const z = c({ reddito: 240000, figli_carico: 3, sport: 200, sport_n: 1, sanitarie: 1129.11 });
  assert.equal(voce(z, 'sport').detrazione, 0);
  assert.equal(voce(z, 'sanitarie').detrazione, 190);
});

test('oltre 200.000 euro meno 440 euro sulle detrazioni al 19% (non le sanitarie), solo dalle spese del 2026', () => {
  const e = c({ reddito: 210000, figli_carico: 3, mutuo: 4000, sanitarie: 5129.11 });
  assert.equal(voce(e, 'mutuo').detrazione, 320);
  assert.equal(voce(e, 'sanitarie').detrazione, 950);
  assert.equal(e.taglio.importo, 440);
  const prima = c({ anno: 2025, reddito: 210000, figli_carico: 3, mutuo: 4000 });
  assert.equal(voce(prima, 'mutuo').detrazione, 760);
  assert.equal(prima.taglio, null);
  // il taglio non va sotto zero
  const poco = c({ reddito: 210000, figli_carico: 3, mutuo: 1000 });
  assert.equal(voce(poco, 'mutuo').detrazione, 0);
});

test('deduzioni: fondo pensione 5.300 euro dal 2026 (5.164,57 nel 2025), colf 1.549,37, risparmio con le aliquote IRPEF dell\'anno', () => {
  assert.equal(irpef(28000), 6440);
  assert.equal(irpef(50000, 2026), 13700);
  assert.equal(irpef(50000, 2025), 14140);
  assert.equal(irpef(60000, 2026), 18000);
  const e = c({ reddito: 40000, previdenza: 6000, colf: 2000 });
  assert.equal(voce(e, 'previdenza').deduzione, 5300);
  assert.equal(voce(e, 'colf').deduzione, 1549.37);
  assert.equal(e.totale.deduzioni, 6849.37);
  assert.equal(e.totale.risparmioDeduzioni, cent(irpef(40000) - irpef(40000 - 6849.37)));
  assert.ok(e.scadenze.some((s) => s.titolo.includes('fondo pensione') && s.data === '2027-12-31'));
  const p = c({ anno: 2025, reddito: 40000, previdenza: 6000 });
  assert.equal(voce(p, 'previdenza').deduzione, 5164.57);
  assert.equal(p.totale.risparmioDeduzioni, 1807.6);
  // senza reddito la deduzione c'è, il risparmio no
  assert.equal(c({ previdenza: 1000 }).totale.risparmioDeduzioni, null);
});
const cent = (n) => Math.round(n * 100) / 100;

test('donazioni al Terzo settore: 30%, 35% al volontariato, e l\'alternativa della deduzione quando conviene', () => {
  assert.equal(voce(c({ ets: 1000 }), 'ets').detrazione, 300);
  assert.equal(voce(c({ ets: 1000, ets_odv: true }), 'ets').detrazione, 350);
  assert.equal(voce(c({ ets: 40000 }), 'ets').ammessa, 30000);
  const alto = voce(c({ ets: 1000, reddito: 60000 }), 'ets');
  assert.equal(alto.alternativa.risparmio, 430);
  assert.match(alto.motivo, /conviene la deduzione/);
});

test('tracciabilità e università: contanti da verificare, non statali con il tetto del decreto', () => {
  const e = calcola({ tracciabile: false, scuola: 500, scuola_n: 1, sanitarie: 500, oggi: OGGI });
  assert.equal(voce(e, 'scuola').stato, 'forse');
  assert.equal(voce(e, 'sanitarie').stato, 'si');
  assert.ok(calcola({ scuola: 500, scuola_n: 1, oggi: OGGI }).requisiti.some((x) => x.dato === 'tracciabile'));
  assert.equal(voce(c({ universita: 2000, universita_tipo: 'statale' }), 'universita').detrazione, 380);
  assert.equal(voce(c({ universita: 6000, universita_tipo: 'non_statale' }), 'universita').stato, 'dato');
  assert.equal(voce(c({ universita: 6000, universita_tipo: 'non_statale', universita_tetto: 3700 }), 'universita').detrazione, 703);
});

test('scadenze: 31 dicembre per pagare, 730 il 30 settembre, integrativo il 25 ottobre, Redditi 31 ottobre con lo slittamento', () => {
  const s = scadenzeDichiarazione(2026, OGGI);
  const d = (t) => s.find((x) => x.titolo.includes(t));
  assert.equal(d('Ultimo giorno per pagare').data, '2026-12-31');
  assert.equal(d('Precompilata disponibile').data, '2027-04-30');
  assert.equal(d('Invio del 730').data, '2027-09-30');
  assert.equal(d('730 integrativo').data, '2027-10-25');
  const red = d('Modello Redditi 2027');
  assert.equal(red.calendario, '2027-10-31');
  assert.equal(red.data, '2027-11-02', '31 ottobre domenica, 1° novembre festivo');
  assert.match(red.testo, /per prudenza invia prima/);
  assert.equal(d('integrativa a tuo favore').data, '2032-12-31');
  const v = scadenzeDichiarazione(2025, OGGI);
  assert.equal(v.find((x) => x.titolo === '730 integrativo').data, '2026-10-26', '25 ottobre 2026 è domenica');
  assert.ok(v.find((x) => x.titolo === '730 integrativo').scaduta);
  assert.equal(v.find((x) => x.titolo.startsWith('Modello Redditi 2026')).data, '2026-11-02');
  assert.equal(v.find((x) => x.titolo.includes('integrativa')).data, '2031-12-31');
  assert.ok(!v.some((x) => x.titolo.includes('Ultimo giorno per pagare')));
});

test('esito vuoto, verdetto, testo semplice e promemoria senza dati personali', () => {
  const vuoto = calcola({ oggi: OGGI });
  assert.equal(vuoto.verdetto.tono, 'neutro');
  const e = c({ reddito: 38000, sanitarie: 1400, scuola: 1300, scuola_n: 2, sport: 450, sport_n: 2, mutuo: 2200, trasporti: 300 });
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /^Recuperi circa /);
  const t = testo(e);
  for (const x of ['Spese mediche', 'Scadenze:', 'Fonti verificate il 13 dicembre 2026', 'non una consulenza fiscale']) assert.ok(t.includes(x), x);
  const html = promemoriaHtml(e, { tutte: true });
  for (const v of Object.values(VOCI)) assert.ok(html.includes(v.etichetta.replace(/'/g, '&#39;')), v.etichetta);
  assert.ok(!/codice fiscale [A-Z]{6}/.test(html));
  assert.equal(promemoria(e).flatMap((g) => g.voci).length, Object.keys(VOCI).length);
  const mie = promemoriaHtml(e, { tutte: false });
  assert.ok(!mie.includes('Veterinario'));
  assert.equal(euro(1549.37), '1.549,37 euro');
});

test('domande: id unici, segnaposto realistici, ogni voce ha la sua domanda, risposte pulite', () => {
  const id = DOMANDE.map((d) => d.id);
  assert.equal(new Set(id).size, id.length);
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (['euro', 'numero'].includes(d.tipo)) assert.match(d.segnaposto || '', /^(es\. |dal decreto)/, d.id);
  }
  for (const v of Object.keys(VOCI)) assert.ok(id.includes(v) || (v === 'affitto' && id.includes('affitto_tipo')) || (v === 'assicurazioni' && id.includes('ass_vita')), v);
  const r = daRisposte({ anno: '2025', affitto_tipo: 'no', figlio_disabile: 'non_so', sanitarie: 100 });
  assert.deepEqual(r, { anno: 2025, sanitarie: 100 });
});

test('dati preparati: fonti.json con tutte le fonti, la data di verifica e le cifre controllate', () => {
  const f = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(f.verificato_il, VERIFICATO);
  assert.match(VERIFICATO, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(f.fonti.map((x) => x.id).sort(), Object.keys(FONTI).sort());
  for (const x of f.fonti) {
    assert.ok(x.controllato && x.url.startsWith('https://'), x.id);
    if (x.id !== 'agenzia') assert.match(x.url, /normattiva\.it/, x.id);
  }
  assert.ok(f.fonti.find((x) => x.id === 'tuir16ter').cifre.includes('a) 14.000 euro'));
  assert.ok(f.robots['www.agenziaentrate.gov.it'].includes('bloccato'));
  assert.ok(f.da_verificare_a_mano.length >= 5);
  assert.equal(SOGLIE.previdenza[2026], 5300);
});
