import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaLavori, terminiDifetti, prezzoInPiu, pianoPagamenti, mediazione, giudice, daRestituire, aggiungiMesi, testo, num, CASI, FONTI, VERIFICATO } from '../src/regole.js';
import { lettera, tipoLettera, TITOLI } from '../src/documento.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { iso } from '../src/comune/date.js';

const oggi = '2026-12-19';
const valuta = (s) => valutaLavori(s, { oggi });
const nudo = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('fonti: il modulo corrisponde al JSON verificato e ogni norma ha un indirizzo ufficiale', () => {
  const j = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, j.verificato_il);
  assert.equal(Object.keys(FONTI.regole).length, j.regole.length);
  for (const r of j.regole) {
    assert.equal(FONTI.regole[r.id].testo, r.testo);
    assert.match(r.norma.url, /^https:\/\/www\.normattiva\.it\/uri-res\/N2Ls\?urn:nir:.+~art/);
  }
});

test('impresa: denuncia entro 60 giorni dalla scoperta, causa entro 2 anni dalla consegna (art. 1667)', () => {
  const [t, ...altri] = terminiDifetti({ esecutore: 'impresa', data_consegna: '2026-08-20', data_scoperta: '2026-10-20' }, { oggi });
  assert.equal(altri.length, 0);
  assert.equal(iso(t.denuncia), '2026-12-19');
  assert.equal(iso(t.azione), '2028-08-20');
  assert.equal(t.stato, 'in_tempo'); // l'ultimo giorno è ancora buono
  assert.equal(terminiDifetti({ esecutore: 'impresa', data_consegna: '2026-08-20', data_scoperta: '2026-10-19' }, { oggi })[0].stato, 'scaduta');
});

test('artigiano: 8 giorni dalla scoperta e un anno dalla consegna (art. 2226)', () => {
  const [t] = terminiDifetti({ esecutore: 'artigiano', data_consegna: '2026-03-01', data_scoperta: '2026-12-11' }, { oggi });
  assert.equal(iso(t.denuncia), '2026-12-19');
  assert.equal(iso(t.azione), '2027-03-01');
  assert.equal(t.aperta, true);
  const tardi = terminiDifetti({ esecutore: 'artigiano', data_consegna: '2025-12-01', data_scoperta: '2026-12-15' }, { oggi })[0];
  assert.equal(tardi.azioneScaduta, true);
  assert.equal(tardi.aperta, false);
});

test('non so chi ha lavorato: vale per prudenza il termine più breve', () => {
  const e = valuta({ caso: 'vizi', esecutore: 'non_so', data_consegna: '2026-11-01', data_scoperta: '2026-12-15' });
  assert.equal(e.termini.length, 2);
  assert.match(e.verdetto.titolo, /entro il 23 dicembre 2026/);
  const tardi = valuta({ caso: 'vizi', esecutore: 'non_so', data_consegna: '2026-11-01', data_scoperta: '2026-12-01' });
  assert.equal(tardi.verdetto.tono, 'forse'); // 8 giorni passati, 60 no
});

test('se la ditta ha ammesso il difetto la denuncia non serve, ma i due anni restano', () => {
  const s = { caso: 'vizi', esecutore: 'impresa', data_consegna: '2026-01-10', data_scoperta: '2026-02-01', riconosciuto: true };
  assert.equal(valuta(s).termini[0].stato, 'non_serve');
  assert.equal(valuta(s).verdetto.tono, 'si');
  assert.equal(valuta({ ...s, data_consegna: '2024-01-10' }).verdetto.tono, 'no');
});

test('denuncia già fatta: in tempo o tardiva secondo la data', () => {
  const s = { caso: 'vizi', esecutore: 'impresa', data_consegna: '2026-05-01', data_scoperta: '2026-06-01', denunciato: true };
  assert.equal(valuta({ ...s, data_denuncia: '2026-07-31' }).termini[0].stato, 'fatta');
  assert.equal(valuta({ ...s, data_denuncia: '2026-08-01' }).termini[0].stato, 'tardiva');
  assert.equal(valuta(s).verdetto.tono, 'forse');
});

test('difetto visibile accettato senza riserve: niente garanzia, salvo i gravi difetti dell\'edificio', () => {
  const s = { caso: 'vizi', esecutore: 'impresa', data_consegna: '2026-12-01', data_scoperta: '2026-12-01', visibile: 'si', accettazione: 'accettato' };
  assert.equal(valuta(s).verdetto.tono, 'no');
  assert.equal(valuta({ ...s, accettazione: 'riserve' }).verdetto.tono, 'si');
  assert.match(valuta({ ...s, gravita: 'edificio' }).verdetto.titolo, /1° dicembre 2027/);
});

test('gravi difetti: dieci anni, denuncia entro un anno dalla scoperta, causa entro un anno dalla denuncia (art. 1669)', () => {
  const s = { caso: 'vizi', esecutore: 'impresa', gravita: 'edificio', data_consegna: '2020-06-15', data_scoperta: '2026-09-10' };
  const e = valuta(s);
  const g = e.termini.find((t) => t.tipo === 'gravi');
  assert.equal(iso(g.denuncia), '2027-09-10');
  assert.equal(iso(g.fineGaranzia), '2030-06-15');
  assert.equal(e.verdetto.tono, 'si');
  const fatta = valuta({ ...s, denunciato: true, data_denuncia: '2026-10-01' }).termini.find((t) => t.tipo === 'gravi');
  assert.equal(iso(fatta.azione), '2027-10-01');
  assert.equal(valuta({ ...s, data_consegna: '2015-01-01' }).verdetto.tono, 'no');
});

test('negozio che vende e monta a un consumatore: due anni, nessun termine di denuncia, rimando alla garanzia', () => {
  const s = { caso: 'vizi', esecutore: 'venditore', consumatore: true, lavoro: 'infissi', data_consegna: '2025-06-01', data_scoperta: '2026-03-01' };
  const e = valuta(s);
  assert.equal(e.termini[0].tipo, 'consumo');
  assert.equal(iso(e.termini[0].azione), '2027-08-01');
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.rimandi.some((r) => r.href === '../garanzia/'));
  assert.equal(terminiDifetti({ ...s, consumatore: false }, { oggi })[0].giorni, 8);
});

test('diffida: 15 giorni dal ricevimento, poi il contratto è sciolto (art. 1454)', () => {
  const s = { caso: 'ritardo', esecutore: 'impresa', data_termine: '2026-11-01', diffidato: true, data_diffida: '2026-12-04' };
  const e = valuta(s);
  assert.equal(e.scadenze.find((x) => x.titolo === 'Scade la diffida').data, '2026-12-19');
  assert.equal(e.lettera, 'diffida'); // l'ultimo giorno la ditta può ancora rimediare
  assert.equal(valuta({ ...s, data_diffida: '2026-12-03' }).lettera, 'risoluzione');
  assert.ok(valuta({ ...s, giorni_diffida: 7 }).voci.some((v) => /Meno di 15 giorni/.test(v.titolo)));
});

test('termine essenziale: tre giorni per chiedere ancora il lavoro (art. 1457)', () => {
  const e = valuta({ caso: 'ritardo', esecutore: 'impresa', data_termine: '2026-12-17', essenziale: true });
  assert.ok(e.scadenze.some((x) => x.data === '2026-12-20'));
  assert.equal(e.lettera, 'risoluzione');
});

test('acconto e ditta sparita: somma da restituire, doppio solo con la caparra, crediti e denuncia', () => {
  assert.equal(daRestituire({ caso: 'sparita', pagato: 6000, lavori_fatti: 1500 }), 4500);
  assert.equal(daRestituire({ caso: 'ritardo', cantiere: 'mai', pagato: 6000 }), 6000);
  assert.equal(daRestituire({ caso: 'sparita', pagato: 6000 }), null);
  const c = valuta({ caso: 'sparita', esecutore: 'impresa', pagato: 4500, lavori_fatti: 0, anticipo: 'caparra' });
  assert.ok(c.voci.some((v) => /9\.000 euro/.test(v.titolo)));
  const a = valuta({ caso: 'sparita', esecutore: 'impresa', pagato: 4500, lavori_fatti: 0, anticipo: 'acconto' });
  assert.ok(!a.voci.some((v) => /9\.000/.test(v.titolo)));
  for (const h of ['../crediti/', '../denuncia/', '../truffe/']) assert.ok(a.rimandi.some((r) => r.href === h), h);
});

test('prezzo: lavori non autorizzati, prezzo a corpo, rincari oltre il decimo, sesto', () => {
  const b = { prezzo: 18000, prezzo_chiesto: 23500, tipo_prezzo: 'corpo' };
  assert.equal(prezzoInPiu({ ...b, motivo_extra: 'ditta', extra_scritto: false }).contestabile, 5500);
  assert.equal(prezzoInPiu({ ...b, motivo_extra: 'ditta', extra_scritto: true }).tono, 'si');
  assert.equal(prezzoInPiu({ ...b, tipo_prezzo: 'misura', motivo_extra: 'ditta', extra_scritto: true }).tono, 'forse');
  const c = prezzoInPiu({ ...b, motivo_extra: 'costi' });
  assert.equal(c.decimo, 1800);
  assert.equal(c.revisione, 3700);
  assert.equal(c.contestabile, 1800);
  assert.equal(prezzoInPiu({ prezzo: 18000, prezzo_chiesto: 19800, tipo_prezzo: 'corpo', motivo_extra: 'costi' }).revisione, 0); // esattamente il 10%
  assert.equal(prezzoInPiu({ ...b, motivo_extra: 'mie' }).sesto, 3000);
  assert.equal(prezzoInPiu({ ...b, prezzo_chiesto: 20500, motivo_extra: 'mie' }).tono, 'no');
  assert.equal(prezzoInPiu({ tipo_prezzo: 'nessuno', esecutore: 'artigiano' }).regola, 'prezzo_mancante_opera');
  assert.equal(prezzoInPiu({ ...b, motivo_extra: 'ditta' }).dato, 'extra_scritto');
});

test('recesso: 14 giorni da consumatore fuori sede, 30 con visita a sorpresa, 12 mesi in più senza informazione', () => {
  const s = { caso: 'recesso', esecutore: 'impresa', consumatore: true, dove_firmato: 'casa', data_contratto: '2026-12-05', informato: true };
  const fine = (r) => valuta(r).scadenze.find((x) => /ripensarci/.test(x.titolo))?.data;
  assert.equal(fine(s), '2026-12-19');
  assert.equal(fine({ ...s, dove_firmato: 'visita' }), '2027-01-04');
  assert.equal(fine({ ...s, informato: false }), '2027-12-19');
  assert.equal(fine({ ...s, consumatore: false }), undefined);
  assert.equal(fine({ ...s, dove_firmato: 'sede' }), undefined);
  assert.match(nudo(lettera(s, valuta(s))), /artt\. 52 e 54 del codice del consumo/);
  const dopo = { ...s, data_contratto: '2026-10-01' };
  assert.match(nudo(lettera(dopo, valuta(dopo))), /art\. 1671 del codice civile/);
});

test('documenti: conformità solo per gli impianti, deposito entro 30 giorni, sanzioni', () => {
  const e = valuta({ caso: 'documenti', lavoro: 'caldaia', documento: 'conformita', data_consegna: '2026-12-01', esecutore: 'artigiano' });
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.scadenze.some((x) => x.data === '2026-12-31'));
  assert.match(nudo(lettera({ caso: 'documenti', documento: 'conformita' }, e)), /d\.m\. 22 gennaio 2008, n\. 37/);
  assert.equal(valuta({ caso: 'documenti', lavoro: 'finiture', documento: 'conformita' }).verdetto.tono, 'forse');
});

test('detrazione: errore proprio, niente lettera alla ditta', () => {
  const e = valuta({ caso: 'detrazione', causa_bonus: 'mie', esecutore: 'impresa' });
  assert.equal(e.verdetto.tono, 'no');
  assert.equal(lettera({ caso: 'detrazione', causa_bonus: 'mie' }, e), '');
  assert.equal(e.mediazione, null);
  assert.match(valuta({ caso: 'detrazione', causa_bonus: 'carte', importo_bonus: 9000, esecutore: 'impresa' }).verdetto.titolo, /9\.000 euro/);
});

test('strada: giudice per valore, mediazione obbligatoria solo per il contratto d\'opera', () => {
  const g = (costo) => giudice({ caso: 'vizi', costo_rimedio: costo });
  assert.match(g(1100).testo, /senza avvocato/);
  assert.doesNotMatch(g(1100.01).testo, /senza avvocato/);
  assert.equal(g(10000).chi, 'giudice_pace');
  assert.equal(g(10000.01).chi, 'tribunale');
  assert.equal(g(undefined).chi, 'valore');
  assert.equal(mediazione({ esecutore: 'artigiano' }).obbligatoria, 'si');
  assert.equal(mediazione({ esecutore: 'impresa' }).obbligatoria, 'forse');
  assert.equal(mediazione({ esecutore: 'venditore', consumatore: true, caso: 'vizi', costo_rimedio: 5000 }).obbligatoria, 'no');
  assert.equal(mediazione({ esecutore: 'venditore', consumatore: false, caso: 'vizi', costo_rimedio: 5000 }).obbligatoria, 'negoziazione');
});

test('piano dei pagamenti: le rate fanno sempre il prezzo, al centesimo', () => {
  for (const prezzo of [24000, 9999.99, 1000.01, 17]) {
    const p = pianoPagamenti({ prezzo, acconto_percento: 15, trattenuta_percento: 7 });
    assert.equal(Math.round(p.righe.reduce((a, x) => a + x.importo, 0) * 100), Math.round(prezzo * 100));
  }
  assert.equal(pianoPagamenti({ prezzo: 1000, acconto_percento: 0, trattenuta_percento: 0 }).righe.length, 3);
  assert.ok(pianoPagamenti({ prezzo: 1000, acconto_percento: 95, trattenuta_percento: 10 }).errore);
  assert.equal(iso(pianoPagamenti({ data_inizio: '2027-01-18', giorni_lavori: 45 }).fine), '2027-03-04');
});

test('date e numeri: fine mese, formato italiano', () => {
  assert.equal(iso(aggiungiMesi('2024-02-29', 12)), '2025-02-28');
  assert.equal(num('1.234,50'), 1234.5);
  assert.equal(num('18.000'), 18000);
  assert.equal(num('-3'), null);
  assert.equal(num(''), null);
});

test('ogni caso dà verdetto, testo e fonti; ogni dato chiesto è una domanda visibile', () => {
  const perId = Object.fromEntries(DOMANDE.map((d) => [d.id, d]));
  assert.equal(valuta({}).verdetto.tono, 'dato');
  for (const [caso] of CASI) for (const esecutore of [undefined, 'impresa', 'artigiano', 'venditore', 'non_so']) {
    const s = { caso, ...(esecutore ? { esecutore } : {}) };
    const e = valuta(s);
    assert.ok(e.verdetto?.titolo && e.verdetto.testo, caso);
    assert.ok(e.fonti.length, caso);
    const t = testo(e);
    assert.doesNotMatch(t, /undefined|\bnull\b|NaN|\[object/, `${caso}: ${t}`);
    assert.doesNotMatch(nudo(lettera(s, e)), /undefined|\bnull\b|NaN|\[object/, caso);
    for (const v of [e.verdetto, ...e.voci]) if (v.dato) assert.ok(perId[v.dato] && (!perId[v.dato].visibile || perId[v.dato].visibile(s)), `${caso}: ${v.dato}`);
    if (caso !== 'prima' && !(caso === 'detrazione')) assert.ok(e.passi.length >= 3, caso);
  }
});

test('lettere: i dati personali sono protetti e i tipi scelti a mano funzionano', () => {
  const r = { caso: 'vizi', esecutore: 'impresa', lettera: 'vizi', nome: '<b>Rossi</b>', descrizione: 'crepa & perdita' };
  const h = lettera(r, valuta(r));
  assert.ok(h.includes('&lt;b&gt;Rossi') && h.includes('crepa &amp; perdita'));
  for (const t of Object.keys(TITOLI)) {
    assert.ok(DOMANDE.find((d) => d.id === 'lettera').opzioni.some(([o]) => o === t), t);
    assert.ok(lettera({ ...r, lettera: t }, valuta(r)).length > 300, t);
    assert.equal(tipoLettera({ lettera: t }), t);
  }
  assert.match(nudo(lettera({ caso: 'sparita' }, valuta({ caso: 'sparita' }))), /si intenderà senz'altro risoluto/);
});

test('domande: sezioni esistenti, id unici, segnaposto nei campi numerici', () => {
  assert.equal(new Set(DOMANDE.map((d) => d.id)).size, DOMANDE.length);
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.match(d.segnaposto || '', /^es\. /, d.id);
  }
});
