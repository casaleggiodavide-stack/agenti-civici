import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { distanzaAlberi, distanzaCostruzioni, distanzaAperture, usucapione, mediazione, giudice, valutaVicini, testo, riquadroPerTe, num, aggiungiMesi, VERIFICATO, FONTI, CASI } from '../src/regole.js';
import { DOMANDE } from '../src/domande.js';
import { lettera } from '../src/documento.js';
import PROVINCE from '../src/dati/province.js';

const OGGI = '2026-12-13';
const R = FONTI.regole;

test('alberi: le cinque distanze dell\'art. 892 c.c.', () => {
  const casi = { alto_fusto: 3, non_alto_fusto: 1.5, siepe_bassa: 0.5, siepe_ceduo: 1, siepe_robinia: 2 };
  for (const [tipo, metri] of Object.entries(casi)) {
    assert.equal(distanzaAlberi({ tipo_pianta: tipo }).minima, metri, tipo);
    assert.equal(distanzaAlberi({ tipo_pianta: tipo, distanza_pianta: metri }).rispettata, true, `${tipo} al limite`);
    assert.equal(distanzaAlberi({ tipo_pianta: tipo, distanza_pianta: metri - 0.01 }).rispettata, false, `${tipo} un centimetro sotto`);
  }
});

test('alberi: cipresso a 1,20 m mancano 1,80 m; con la virgola il numero si legge', () => {
  const m = distanzaAlberi({ tipo_pianta: 'alto_fusto', distanza_pianta: '1,20' });
  assert.equal(m.misurata, 1.2);
  assert.equal(m.manca, 1.8);
  assert.equal(num('1,20'), 1.2);
  assert.equal(num('2.500'), 2500);
});

test('alberi: muro divisorio, regolamento locale e dati mancanti', () => {
  assert.equal(distanzaAlberi({ tipo_pianta: 'alto_fusto', distanza_pianta: 0.5, muro_confine: true, oltre_muro: false }).rispettata, true);
  assert.equal(distanzaAlberi({ tipo_pianta: 'alto_fusto', distanza_pianta: 0.5, muro_confine: true, oltre_muro: true }).rispettata, false);
  const loc = distanzaAlberi({ tipo_pianta: 'alto_fusto', distanza_pianta: 0.5, regole_locali: true });
  assert.equal(loc.rispettata, null);
  assert.equal(loc.motivo, 'locali');
  assert.equal(distanzaAlberi({ distanza_pianta: 1 }).motivo, 'tipo');
  const e = valutaVicini({ problema: 'alberi', problema_albero: 'distanza', tipo_pianta: 'alto_fusto', regole_locali: true }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'dato');
});

test('usucapione: 20 anni esatti bastano, 19 no', () => {
  assert.deepEqual(usucapione(20), { anni: 20, soglia: 20, passati: true, mancano: 0 });
  assert.equal(usucapione(19).passati, false);
  assert.equal(usucapione(19).mancano, 1);
  assert.equal(usucapione(''), null);
  const e = valutaVicini({ problema: 'alberi', problema_albero: 'distanza', tipo_pianta: 'alto_fusto', distanza_pianta: 1, anni_pianta: 25 }, { oggi: OGGI });
  assert.ok(e.voci.some((v) => /da 25 anni/.test(v.titolo) && v.esito === 'forse'));
});

test('costruzioni: 3 metri, aderenza e denuncia di nuova opera entro un anno', () => {
  assert.equal(distanzaCostruzioni({ distanza_costruzione: 3 }).rispettata, true);
  assert.equal(distanzaCostruzioni({ distanza_costruzione: 2.4 }).manca, 0.6);
  assert.equal(distanzaCostruzioni({ distanza_costruzione: 0 }).aderenza, true);
  const e = valutaVicini({ problema: 'costruzioni', distanza_costruzione: 2, lavori_stato: 'in_corso', data_inizio_lavori: '2026-02-28' }, { oggi: OGGI });
  const s = e.scadenze.find((x) => /nuova opera/.test(x.titolo));
  assert.equal(s.data, '2027-02-28');
  assert.equal(s.scaduta, false);
  // l'anno è passato: la scadenza risulta passata
  const vecchio = valutaVicini({ problema: 'costruzioni', distanza_costruzione: 2, lavori_stato: 'in_corso', data_inizio_lavori: '2025-11-01' }, { oggi: OGGI });
  assert.equal(vecchio.scadenze.find((x) => /nuova opera/.test(x.titolo)).scaduta, true);
});

test('vedute: 1,5 m dirette, 0,75 m laterali, 3 m per costruire davanti, via pubblica', () => {
  assert.equal(distanzaAperture({ tipo_apertura: 'veduta_diretta', distanza_apertura: 1.49 }).rispettata, false);
  assert.equal(distanzaAperture({ tipo_apertura: 'veduta_diretta', distanza_apertura: 1.5 }).rispettata, true);
  assert.equal(distanzaAperture({ tipo_apertura: 'veduta_laterale', distanza_apertura: 0.75 }).rispettata, true);
  assert.equal(distanzaAperture({ tipo_apertura: 'veduta_laterale', distanza_apertura: 0.7 }).manca, 0.05);
  assert.equal(distanzaAperture({ tipo_apertura: 'costruzione_davanti', distanza_apertura: 2 }).manca, 1);
  assert.equal(distanzaAperture({ tipo_apertura: 'veduta_diretta', distanza_apertura: 0.2, via_pubblica: true }).rispettata, true);
});

test('luci: altezza dal pavimento e grata (art. 901 c.c.)', () => {
  const a = distanzaAperture({ tipo_apertura: 'luce', piano_luce: 'terreno', altezza_luce: 2, grata: true });
  assert.equal(a.rispettata, false);
  assert.match(a.mancano[0], /2,5 metri/);
  assert.equal(distanzaAperture({ tipo_apertura: 'luce', piano_luce: 'superiore', altezza_luce: 2, grata: true }).rispettata, true);
  assert.equal(distanzaAperture({ tipo_apertura: 'luce', piano_luce: 'superiore', altezza_luce: 2, grata: false }).rispettata, false);
  assert.equal(distanzaAperture({ tipo_apertura: 'luce', piano_luce: 'superiore', altezza_luce: 2, grata: 'non_so' }).rispettata, null);
});

test('mediazione: obbligatoria per diritti reali, non per possesso, passo carrabile e privacy', () => {
  assert.equal(mediazione({ problema: 'alberi' }).obbligatoria, 'si');
  assert.equal(mediazione({ problema: 'vedute' }).obbligatoria, 'si');
  assert.equal(mediazione({ problema: 'confini', problema_confine: 'incerto' }).obbligatoria, 'si');
  assert.equal(mediazione({ problema: 'confini', problema_confine: 'passaggio_chiuso' }).obbligatoria, 'no');
  assert.equal(mediazione({ problema: 'parcheggio', dove_parcheggio: 'passo_carrabile' }).obbligatoria, 'no');
  assert.equal(mediazione({ problema: 'telecamere' }).obbligatoria, 'no');
  assert.equal(mediazione({ problema: 'infiltrazioni', provenienza: 'parti_comuni' }).obbligatoria, 'si');
  assert.equal(mediazione({ problema: 'infiltrazioni', provenienza: 'piano_sopra' }).obbligatoria, 'forse');
  assert.equal(mediazione({ problema: 'rumori' }).obbligatoria, 'forse');
  assert.match(mediazione({ problema: 'alberi' }).fonti[0].titolo, /28\/2010, art\. 5/);
});

test('giudice: di pace per alberi e immissioni, per valore nei danni, tribunale per costruzioni', () => {
  assert.equal(giudice({ problema: 'alberi', problema_albero: 'distanza' }).chi, 'giudice_pace');
  assert.equal(giudice({ problema: 'rumori', fonte_rumore: 'casa' }).chi, 'giudice_pace');
  assert.equal(giudice({ problema: 'costruzioni' }).chi, 'tribunale');
  assert.equal(giudice({ problema: 'confini', problema_confine: 'termini' }).chi, 'giudice_pace');
  assert.equal(giudice({ problema: 'infiltrazioni', importo_danno: 10000 }).chi, 'giudice_pace');
  assert.equal(giudice({ problema: 'infiltrazioni', importo_danno: 10000.01 }).chi, 'tribunale');
  assert.equal(giudice({ problema: 'infiltrazioni' }).chi, 'valore');
  assert.match(giudice({ problema: 'infiltrazioni', importo_danno: 900 }).testo, /senza avvocato/);
  assert.doesNotMatch(giudice({ problema: 'infiltrazioni', importo_danno: 1200 }).testo, /senza avvocato/);
  assert.equal(giudice({ problema: 'animali', problema_animale: 'danni', importo_danno_animale: 800 }).chi, 'giudice_pace');
  assert.equal(giudice({ problema: 'parcheggio', dove_parcheggio: 'passo_carrabile' }).chi, 'polizia');
});

test('scadenze: prescrizione 5 anni, possesso 1 anno, termine della diffida, mediazione 40 giorni e 6 mesi', () => {
  const i = valutaVicini({ problema: 'infiltrazioni', provenienza: 'piano_sopra', data_danno: '2026-11-03' }, { oggi: OGGI });
  assert.equal(i.scadenze[0].data, '2031-11-03');
  const c = valutaVicini({ problema: 'confini', problema_confine: 'passaggio_chiuso', data_fatto: '2026-10-05' }, { oggi: OGGI });
  assert.equal(c.scadenze[0].data, '2027-10-05');
  const d = valutaVicini({ problema: 'alberi', fatto: 'diffida', data_diffida: '2026-12-01', termine_giorni: 15 }, { oggi: OGGI });
  assert.equal(d.scadenze[0].data, '2026-12-16');
  assert.equal(d.scadenze[0].giorniMancanti, 3);
  const m = valutaVicini({ problema: 'alberi', fatto: 'mediazione', data_mediazione: '2026-12-10' }, { oggi: OGGI });
  assert.deepEqual(m.scadenze.map((x) => x.data), ['2027-01-19', '2027-06-10']);
  assert.equal(aggiungiMesi('2026-08-31', 6).toISOString().slice(0, 10), '2027-02-28');
});

test('passi: dalla chiacchierata al giudice, con il prossimo passo', () => {
  const e = valutaVicini({ problema: 'rumori', fonte_rumore: 'casa', fatto: 'lettera' }, { oggi: OGGI });
  const ids = e.passi.map((p) => p.id);
  assert.deepEqual(ids, ['parlato', 'lettera', 'diffida', 'esposto', 'mediazione', 'giudice']);
  assert.equal(e.passi.find((p) => p.prossimo).id, 'diffida');
  assert.ok(e.lettere.includes('esposto'));
  const f = valutaVicini({ problema: 'alberi', fatto: 'mediazione_fallita' }, { oggi: OGGI });
  assert.equal(f.passi.find((p) => p.prossimo).id, 'giudice');
  const pc = valutaVicini({ problema: 'parcheggio', dove_parcheggio: 'passo_carrabile' }, { oggi: OGGI });
  assert.ok(!pc.passi.some((p) => p.id === 'mediazione'));
});

test('rimandi: condominio, privacy, permessi edilizi', () => {
  assert.ok(valutaVicini({ problema: 'telecamere', inquadra: 'casa_tua' }).rimandi.some((r) => r.href === '../privacy/'));
  assert.ok(valutaVicini({ problema: 'infiltrazioni', provenienza: 'parti_comuni' }).rimandi.some((r) => r.href === '../condominio/'));
  assert.ok(valutaVicini({ problema: 'rumori', condominio: true }).rimandi.some((r) => r.href === '../condominio/'));
  assert.ok(valutaVicini({ problema: 'costruzioni' }).rimandi.some((r) => r.href === '../permessi-edilizi/'));
});

test('ogni problema dà un verdetto, la legge con le fonti e un testo semplice', () => {
  for (const [p] of CASI) {
    const e = valutaVicini({ problema: p }, { oggi: OGGI });
    assert.ok(e.verdetto?.titolo, p);
    assert.ok(e.legge.length >= 2, p);
    assert.ok(e.fonti.every((f) => /^https:\/\//.test(f.url)), p);
    const t = testo(e);
    assert.ok(t.includes(e.verdetto.titolo), p);
    assert.doesNotMatch(t, /undefined|null|NaN/, p);
  }
  assert.equal(valutaVicini({}).verdetto.tono, 'dato');
});

test('lettere: le quattro, con i campi da completare e senza giudizi', () => {
  for (const l of ['cortese', 'diffida', 'esposto', 'mediazione']) {
    const r = { problema: 'animali', problema_animale: 'abbaia', lettera: l, descrizione: 'Il cane abbaia di notte.', richiesta: 'tenerlo in casa la notte', termine_giorni: 15 };
    const html = lettera(r, valutaVicini(r));
    assert.ok(html.length > 200, l);
    assert.match(html, /campo-vuoto/, l);
    assert.doesNotMatch(html, /maleducat|incivil|prepotent/i, l);
  }
  const d = lettera({ problema: 'alberi', problema_albero: 'distanza', lettera: 'diffida', termine_giorni: 30 });
  assert.match(d, /30 giorni/);
  assert.match(d, /art\. 892/);
  const m = lettera({ problema: 'alberi', lettera: 'mediazione' }, valutaVicini({ problema: 'alberi' }));
  assert.match(m, /condizione di procedibilità/);
  assert.equal(lettera({ problema: 'alberi' }), '');
});

test('domande: id unici, opzioni valide, segnaposto nei numeri', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE) {
    if (['numero', 'euro'].includes(d.tipo)) assert.match(d.segnaposto || '', /^es\. /, d.id);
    if (['scelta', 'elenco'].includes(d.tipo)) assert.ok(d.opzioni.length > 0, d.id);
  }
  assert.equal(PROVINCE.length, 110);
});

test('fonti: data di verifica, ogni regola con titolo e indirizzo ufficiale, misure del codice', () => {
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, r] of Object.entries(R)) {
    assert.ok(r.testo && r.norma?.titolo, id);
    assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|www\.garanteprivacy\.it|mediazione\.giustizia\.it)\//, id);
  }
  assert.equal(R.costruzioni_distanza.metri, 3);
  assert.equal(R.vedute_dirette.metri, 1.5);
  assert.equal(R.vedute_laterali.metri, 0.75);
  assert.equal(R.usucapione.anni, 20);
  assert.equal(R.gdp_valore.euro, 10000);
  assert.equal(R.gdp_da_soli.euro, 1100);
  // fonti.js è generato da fonti.json: devono coincidere
  const j = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(j.regole.length, Object.keys(R).length);
});

test('dati preparati: organismi di mediazione per provincia, coerenti con l\'indice', () => {
  const dir = new URL('../dati/organismi/', import.meta.url);
  assert.ok(existsSync(dir), 'manca vicini/dati/organismi: lancia scripts/vicini-dati.py');
  const indice = JSON.parse(readFileSync(new URL('indice.json', dir), 'utf8'));
  assert.match(indice.letto_il, /^\d{4}-\d{2}-\d{2}$/);
  const sigle = new Set(PROVINCE.map(([s]) => s));
  const file = readdirSync(dir).filter((f) => /^[A-Z]{2}\.json$/.test(f));
  assert.ok(file.length >= 100, `province con sedi: ${file.length}`);
  for (const f of file) {
    const d = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    assert.equal(d.sigla, f.slice(0, 2));
    assert.ok(sigle.has(d.sigla), `sigla sconosciuta ${d.sigla}`);
    assert.equal(indice.province[d.sigla].sedi, d.sedi.length);
    for (const s of d.sedi) assert.ok(s.num > 0 && s.nome && s.comune, JSON.stringify(s));
  }
  // grandi città: almeno una sede
  for (const s of ['RM', 'MI', 'NA', 'TO']) assert.ok(indice.province[s]?.sedi > 0, s);
  const q = riquadroPerTe({ sigla: 'MI', nome: 'Milano' }, indice);
  assert.match(q.titolo, /sedi? di organismi di mediazione/);
  assert.equal(q.azioni[0].ancora, 'provincia=MI');
  assert.equal(riquadroPerTe({ sigla: 'ZZ' }, indice), null);
});
