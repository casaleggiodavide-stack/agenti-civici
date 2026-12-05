import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  indicizza, cerca, provinciaDi, leggiZona, zonaSismica, frane, alluvioni, relazione, confronti, valori, vulcani,
  rischiComune, testo, pc, riquadro, FONTI, VERIFICATO, ZONE_SISMICHE,
} from '../src/regole.js';
import { PIANI, ZONE } from '../src/dati/vulcani.js';

const qui = new URL('../dati/', import.meta.url);
const leggi = (f) => JSON.parse(readFileSync(new URL(f, qui), 'utf-8'));
const COMUNI = leggi('comuni.json');
const CONFRONTO = leggi('confronto.json');
const conProvince = (...sigle) => indicizza(COMUNI, CONFRONTO, Object.fromEntries(sigle.map((s) => [s, leggi(`p/${s}.json`)])));
const istatDi = (nome, sigla) => COMUNI.comuni.find((c) => c[1] === nome && c[2] === sigla)?.[0];

// ---------- regole pure ----------

test('zona sismica: legge i codici della fonte, anche con sottozone e territori divisi', () => {
  assert.deepEqual(leggiZona('1').zone, [1]);
  const roma = leggiZona('2A-3A-3B');
  assert.deepEqual(roma.zone, [2, 3]);
  assert.equal(roma.piuAlta, 2);
  assert.equal(roma.divisa, true);
  assert.equal(roma.sottozone, true);
  assert.equal(leggiZona('3S').piuAlta, 3);
  assert.equal(leggiZona('1b').piuAlta, 1);
  assert.equal(leggiZona(''), null);
  assert.equal(leggiZona('5'), null, 'non esiste la zona 5');
  assert.equal(leggiZona('2-X'), null);
});

test('zona sismica: testo della Protezione Civile, accelerazione e «serve un dato» se manca', () => {
  const z1 = zonaSismica('1', 'Abruzzo', { 1: 150, 2: 120, 3: 30 });
  assert.equal(z1.stato, 'ok');
  assert.equal(z1.titolo, 'Zona sismica 1');
  assert.ok(z1.righe.includes(ZONE_SISMICHE[1].testo));
  assert.match(z1.righe.join(' '), /tra 0,25 e 0,35 g/);
  assert.deepEqual(z1.regione, { totale: 300, perZona: { 1: 150, 2: 120, 3: 30 }, stessa: 150 });
  const divisa = zonaSismica('2A-3A-3B', 'Lazio', { '2A-3A-3B': 1, '3A': 5 });
  assert.match(divisa.righe[0], /più zone: 2A, 3A, 3B/);
  assert.equal(divisa.regione.perZona[2], 1);
  assert.match(divisa.righe.join(' '), /sottozone stabilite dalla Regione Lazio/);
  const manca = zonaSismica(undefined);
  assert.equal(manca.stato, 'serve-dato');
  assert.match(manca.testo, /^Serve un dato/);
});

test('frane: classi separate, somma P3+P4 e percentuali sul totale', () => {
  const f = frane({ pop: [1000, 10, 40, 100, 50, 0], fam: [400, 4, 16, 40, 20, 0], ed: [300, 3, 12, 30, 15, 0], im: [50, 0, 1, 2, 3, 0], bc: [10, 0, 1, 0, 0, 0] });
  assert.equal(f.stato, 'ok');
  assert.equal(f.nessuna, false);
  const pop = f.righe[0];
  assert.equal(pop.p3p4.n, 50);
  assert.equal(pop.p3p4.pc, 5);
  assert.equal(pop.classi[2].n, 100);
  assert.match(f.sintesi, /50 abitanti \(5% dei residenti\)/);
  assert.equal(frane(null).stato, 'serve-dato');
  assert.equal(frane({ pop: [500, 0, 0, 0, 0, 0], ed: [100, 0, 0, 0, 0, 0] }).nessuna, true);
});

test('alluvioni: tre scenari del d.lgs. 49/2010, non sommati; sintesi sullo scenario P2', () => {
  const a = alluvioni({ pop: [2000, 100, 1500, 1900], ed: [400, 20, 300, 380] });
  assert.equal(a.stato, 'ok');
  assert.deepEqual(a.scenari.map((s) => s[0]), ['P3', 'P2', 'P1']);
  assert.match(a.scenari[0][2], /20 e 50 anni/);
  assert.match(a.scenari[1][2], /100 e 200 anni/);
  assert.equal(a.righe[0].classi[1].pc, 75);
  assert.match(a.sintesi, /1\.500 abitanti \(75% dei residenti\)/);
  assert.equal(a.righe[0].p3p4, undefined, 'per le alluvioni niente somme fra scenari');
  assert.equal(alluvioni(undefined).stato, 'serve-dato');
  assert.ok(alluvioni({ pop: [10, 0, 0, 0] }).fonti.includes(FONTI.alluvioni));
});

test('confronto con la mediana: a una cifra decimale, mai un giudizio', () => {
  assert.equal(relazione(5.04, 5), 'uguale');
  assert.equal(relazione(5.2, 5), 'più alta');
  assert.equal(relazione(0, 0.3), 'più bassa');
  assert.equal(relazione(null, 2), null);
  assert.equal(relazione(3, undefined), null);
  assert.equal(pc(0.02), 'meno di 0,1%');
  assert.equal(pc(0), '0%');
  assert.equal(pc(12.345), '12,3%');
  const v = valori({ f: { pop: [100, 1, 2, 0, 0, 0], ed: [50, 0, 5, 0, 0, 0] }, a: { pop: [200, 10, 50, 80], ed: [0, 0, 0, 0] } });
  assert.equal(v.pop_fr, 3);
  assert.equal(v.ed_fr, 10);
  assert.equal(v.pop_idr, 25);
  assert.equal(v.ed_idr, undefined, 'senza totale non si calcola la quota');
  const k = confronti({ f: { pop: [100, 1, 2, 0, 0, 0] }, fa: 0 }, { regioni: { '01': { pop_fr: 1 } }, fasce: ['fino a 100 m'], fasce_mediane: { 0: { pop_fr: 3 } } }, '01');
  assert.equal(k.righe[0].regione.relazione, 'più alta');
  assert.equal(k.righe[0].simili.relazione, 'uguale');
  assert.equal(k.righe[0].simili.fascia, 'fino a 100 m');
  assert.equal(confronti({}, null, '01').stato, 'serve-dato');
});

test('vulcani: solo le delimitazioni ufficiali per Comune, con l\'atto', () => {
  const ercolano = vulcani('063064');
  assert.equal(ercolano.length, 1);
  assert.equal(ercolano[0].id, 'vesuvio');
  assert.equal(ercolano[0].intero, true);
  assert.match(ercolano[0].atto, /14 febbraio 2014/);
  const napoli = vulcani('063049').map((v) => v.id);
  assert.deepEqual(napoli, ['vesuvio', 'flegrei'], 'Napoli è in due zone rosse, con quartieri diversi');
  assert.equal(vulcani('063049')[0].intero, false);
  assert.deepEqual(vulcani('083041').map((v) => v.tipo), ['piano-isola', 'piano-isola'], 'Lipari: piani per le isole di Vulcano e Stromboli');
  assert.deepEqual(vulcani('087015'), [], 'Catania: nessuna delimitazione ufficiale per Comune sull\'Etna');
  const vesuvio = Object.values(ZONE).filter((z) => z.some(([p]) => p === 'vesuvio')).length;
  assert.equal(vesuvio, 25, 'la zona rossa del Vesuvio conta 25 Comuni, in tutto o in parte');
  for (const p of Object.values(PIANI)) assert.match(p.url, /^https:\/\/rischi\.protezionecivile\.gov\.it\//);
});

test('fonti: ogni norma e pagina con URL ufficiale; data di verifica', () => {
  assert.match(VERIFICATO, /^\d{4}-\d{2}-\d{2}$/);
  for (const f of Object.values(FONTI)) {
    assert.ok(f.titolo.length > 10, f.titolo);
    assert.match(f.url, /^https:\/\/(www\.normattiva\.it|rischi\.protezionecivile\.gov\.it|www\.isprambiente\.gov\.it|www\.it-alert\.it|iononrischio\.protezionecivile\.it|www\.agenziaentrate\.gov\.it)\//, f.titolo);
  }
  const verificate = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf-8'));
  const ids = new Set(verificate.regole.map((r) => r.id));
  for (const k of Object.keys(FONTI)) assert.ok(ids.has(k), `${k} manca in dati/fonti.json`);
});

// ---------- esempi veri sui dati preparati ----------

test('Comune in zona 1: L\'Aquila', () => {
  const istat = istatDi("L'Aquila", 'AQ');
  const e = rischiComune(conProvince('AQ'), istat);
  assert.equal(e.sismica.stato, 'ok');
  assert.equal(e.sismica.piuAlta, 1);
  assert.ok(e.sismica.regione.stessa > 100, 'in Abruzzo più di 100 Comuni in zona 1');
  assert.equal(e.frane.stato, 'ok');
  assert.equal(e.vulcani.length, 0);
  assert.match(testo(e), /Zona sismica 1/);
  assert.match(testo(e), /Nessuna zona rossa|non è in una zona rossa/);
});

test('Comune con forte pericolosità idraulica: Ferrara, quasi tutti gli abitanti nello scenario P2', () => {
  const e = rischiComune(conProvince('FE'), istatDi('Ferrara', 'FE'));
  assert.equal(e.alluvioni.stato, 'ok');
  assert.ok(e.alluvioni.righe[0].classi[1].pc > 95);
  const r = e.confronto.righe.find((x) => x.id === 'pop_idr');
  assert.equal(r.simili.relazione, 'più alta');
  assert.equal(r.simili.fascia, 'fino a 100 m');
  assert.match(testo(e), /scenario di pericolosità media \(P2/);
  const dati = testo(e).split('Cosa fare.')[0];
  assert.doesNotMatch(dati, /grave|allarm|preoccup|disastr|peggior|migliore/i, 'nessun aggettivo allarmante né giudizio nei dati');
});

test('Comune senza aree a pericolosità: Cinisello Balsamo', () => {
  const e = rischiComune(conProvince('MI'), istatDi('Cinisello Balsamo', 'MI'));
  assert.equal(e.frane.nessuna, true);
  assert.equal(e.alluvioni.nessuna, true);
  assert.match(e.frane.sintesi, /non ci sono abitanti/);
  assert.match(e.alluvioni.sintesi, /in nessuno dei tre scenari/);
  assert.equal(e.confronto.righe.find((x) => x.id === 'pop_idr').valore, 0);
});

test('zona rossa e territorio diviso: Pozzuoli (Campi Flegrei, IT-alert attivo) e Roma (2A, 3A, 3B)', () => {
  const p = rischiComune(conProvince('NA'), istatDi('Pozzuoli', 'NA'));
  assert.equal(p.vulcani[0].id, 'flegrei');
  assert.match(p.cosaFare.find((x) => x.id === 'allerte').testo, /IT-alert è attivo per il rischio vulcanico \(Campi Flegrei\)/);
  assert.ok(p.cosaFare[2].elenchi.some((l) => l.titolo === 'Vulcani'));
  const r = rischiComune(conProvince('RM'), istatDi('Roma', 'RM'));
  assert.equal(r.sismica.etichetta, 'zone 2A, 3A, 3B');
  assert.equal(r.sismica.piuAlta, 2);
});

test('cosa fare: piano comunale con le norme, richiesta da copiare, sismabonus solo come rimando con l\'avvertenza 2027', () => {
  const e = rischiComune(conProvince('AQ'), istatDi("L'Aquila", 'AQ'));
  const [piano, allerte, comportamenti, casa] = e.cosaFare;
  assert.ok(piano.fonti.includes(FONTI.pcArt12) && piano.fonti.includes(FONTI.pcArt18) && piano.fonti.includes(FONTI.accesso));
  assert.match(piano.richiesta, /piano comunale di protezione civile vigente del Comune di L'Aquila/);
  assert.match(allerte.testo, /13 febbraio 2024/);
  assert.equal(comportamenti.elenchi.length, 2, 'senza zona rossa: terremoto e alluvione');
  assert.match(casa.testo, /legge di bilancio 2027/);
  assert.doesNotMatch(casa.testo, /\d+ ?%/, 'nessuna aliquota: solo rimando alla guida');
});

test('codici sbagliati, province non caricate e Comuni nati da fusioni recenti', () => {
  assert.match(rischiComune(conProvince(), '999999').errore, /Non trovo/);
  const senza = rischiComune(indicizza(COMUNI, CONFRONTO, {}), istatDi('Ferrara', 'FE'));
  assert.equal(senza.sigla, 'FE');
  assert.match(testo(senza), /Servono i dati della provincia FE/);
  const fuso = istatDi('Castegnero Nanto', 'VI');
  if (fuso) {
    const e = rischiComune(conProvince('VI'), fuso);
    assert.equal(e.sismica.stato, 'serve-dato');
    assert.equal(e.frane.stato, 'serve-dato');
    assert.match(testo(e), /Serve un dato/);
  }
});

test('ricerca: per nome, con la sigla per gli omonimi, e file di provincia', () => {
  const idx = indicizza(COMUNI, CONFRONTO);
  assert.equal(cerca(idx, "l'aquila")[0].nome, "L'Aquila");
  assert.ok(cerca(idx, 'aquila').some((r) => r.nome === "L'Aquila"));
  assert.equal(cerca(idx, 'Castro LE')[0].sigla, 'LE');
  assert.deepEqual(cerca(idx, '   '), []);
  assert.equal(provinciaDi(idx, istatDi('Ferrara', 'FE')), 'FE');
  assert.equal(provinciaDi(idx, '000000'), null);
});

test('riquadro per «Per te»: gruppo «comune», link con #istat=, nessun giudizio', () => {
  const e = rischiComune(conProvince('NA'), istatDi('Pozzuoli', 'NA'));
  const r = riquadro(e);
  assert.equal(r.gruppo, 'comune');
  assert.equal(r.azioni[0].strumento, 'rischi');
  assert.equal(r.azioni[0].ancora, `istat=${e.comune.istat}`);
  assert.equal(r.titolo, 'Zona sismica 2');
  assert.match(r.testo, /^In questa zona forti terremoti sono possibili/);
  assert.match(r.testo, /Zona rossa dei Campi Flegrei/);
  assert.equal(riquadro({ errore: 'x' }), null);
});

// ---------- i dati preparati ----------

test('dati preparati: ogni Comune ha il suo file di provincia; totali nazionali come nei rapporti ISPRA', () => {
  const file = new Set(readdirSync(new URL('p/', qui)).map((f) => f.replace('.json', '')));
  let frP3P4 = 0, idrP2 = 0, conZona = 0, conFrane = 0;
  const zone = new Set();
  for (const [istat, nome, sigla] of COMUNI.comuni) {
    assert.ok(file.has(sigla), `manca p/${sigla}.json`);
    const c = leggi(`p/${sigla}.json`)[istat];
    assert.ok(c && c.n === nome, `${istat} ${nome}`);
    if (c.z) { conZona++; zone.add(leggiZona(c.z)?.piuAlta); }
    if (c.f) { conFrane++; frP3P4 += (c.f.pop[1] || 0) + (c.f.pop[2] || 0); }
    if (c.a) idrP2 += c.a.pop[2] || 0;
  }
  assert.ok(COMUNI.comuni.length > 7800);
  assert.ok(conZona / COMUNI.comuni.length > 0.99, 'zona sismica per quasi tutti');
  assert.ok(conFrane / COMUNI.comuni.length > 0.99);
  assert.deepEqual([...zone].sort(), [1, 2, 3, 4]);
  // Rapporto ISPRA 2024: 1,28 milioni di abitanti in P3+P4; 6,8 milioni nello scenario P2 (i Comuni fusi dopo il 2020 mancano)
  assert.ok(frP3P4 > 1_250_000 && frP3P4 < 1_300_000, `frane P3+P4: ${frP3P4}`);
  assert.ok(idrP2 > 6_700_000 && idrP2 < 6_850_000, `alluvioni P2: ${idrP2}`);
  assert.equal(CONFRONTO.fasce.length, 5);
  assert.ok(CONFRONTO.fasce_mediane['0'].pop_idr > CONFRONTO.fasce_mediane['3'].pop_idr, 'in pianura più aree allagabili che in montagna');
  assert.ok(CONFRONTO.fasce_mediane['3'].pop_fr > CONFRONTO.fasce_mediane['0'].pop_fr, 'in montagna più aree a pericolosità da frana');
  for (const f of Object.values(CONFRONTO.fonti)) assert.equal(f.licenza, 'CC BY 4.0');
});
