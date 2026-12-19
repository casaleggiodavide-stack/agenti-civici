import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../src/regole.js';
import { gioca, mossaGiusta } from './giocatori.js';

const semi = Array.from({ length: 60 }, (_, i) => `prova${i}`);
/** Porta la partita all'inizio di un certo scenario, con i preparativi voluti. */
function allo(id, { fatti = [], calma = false } = {}) {
  for (let i = 0; ; i++) {
    const p = G.preparaPartita(`cerca${i}`), k = p.turni.findIndex((t) => t.id === id);
    if (k < 0) continue;
    return G.avanti({ ...G.nuovoStato(p, calma), fase: 'attesa', turno: k - 1, fatti });
  }
}
const passi = (s, n) => { for (let i = 0; i < n && s.fase === 'scenario'; i++) s = G.passo(s); return s; };
const metti = (s, persona, altro) => ({ ...s, persone: s.persone.map((p) => (p.id === persona ? { ...p, ...altro } : p)) });
const senzaIdee = (s) => ({ ...s, idee: [] });

test('ogni cosa, idea e preparativo rimanda a una regola vera con la fonte ufficiale', () => {
  for (const [id, r] of Object.entries(G.REGOLE)) {
    assert.ok(['si', 'no'].includes(r.verso) && r.testo.length > 12 && G.RISCHI[r.rischio], id);
    assert.ok(G.FONTI[r.fonte], `${id}: fonte`);
  }
  for (const f of Object.values(G.FONTI)) assert.match(f.url, /^https:\/\/([a-z-]+\.)*(protezionecivile\.gov\.it|it-alert\.it|112\.gov\.it|comune\.ravenna\.it)\//);
  for (const p of G.PREPARATIVI) assert.equal(G.REGOLE[p.regola].verso, 'si');
  for (const [id, S] of Object.entries(G.SCENARI)) {
    for (const c of S.cose) { assert.equal(G.REGOLE[c.regola].rischio, id); assert.equal(c.effetto === 'ok', G.REGOLE[c.regola].verso === 'si', `${id}/${c.id}`); }
    for (const i of S.idee) { assert.equal(G.REGOLE[i.regola].rischio, id); assert.equal(i.buona, i.effetto === 'ok'); if (i.buona) assert.equal(G.REGOLE[i.regola].verso, 'si', `${id}/${i.id}`); if (i.cosa) assert.ok(S.cose.some((c) => c.id === i.cosa)); }
  }
});

test('tutte le regole sono usate dal gioco o spiegate nella pagina', () => {
  const usate = new Set([...G.PREPARATIVI.map((p) => p.regola), ...Object.values(G.SCENARI).flatMap((S) => [...S.cose, ...S.idee].map((x) => x.regola))]);
  const regole = readFileSync(new URL('../src/regole.js', import.meta.url), 'utf8');
  for (const id of Object.keys(G.REGOLE)) assert.ok(usate.has(id) || regole.includes(`'${id}'`), `${id} non serve a niente`);
});

test('testi: niente nomi di disastri veri, niente partiti, niente feriti', () => {
  const tutto = ['../src/scenari.js', '../src/regole.js', '../web/gioco.js', '../web/scena.js', '../index.html'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/L'Aquila|Amatrice|Irpinia|Vajont|Sarno|Genova|Valencia|\bmort[oie]\b|\bferit[oaie]\b|piovra|alberiperilfuturo|Movimento 5|partito politico/i.test(tutto));
  const pagina = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(pagina.includes('valgono le indicazioni delle autorità') && pagina.includes('href="../../rischi/"'));
});

test('partita ripetibile: stesso seme, stessi scenari; semi diversi, partite diverse', () => {
  assert.deepEqual(G.preparaPartita('a'), G.preparaPartita('a'));
  assert.ok(new Set(semi.map((x) => G.preparaPartita(x).turni.map((t) => t.id).join())).size > 20);
  const visti = new Set();
  for (const x of semi) {
    const t = G.preparaPartita(x).turni; assert.equal(new Set(t.map((k) => k.id)).size, G.TURNI); t.forEach((k) => visti.add(k.id));
    assert.equal(t.filter((k) => G.SCENARI[k.id].uscita).length, 2, 'due emergenze in cui si esce, due in cui si resta');
    assert.ok(!G.SCENARI[t[0].id].uscita);
  }
  assert.equal(visti.size, 7);
});

test('in tempo di pace: un lavoro per volta, il tempo non basta per tutto', () => {
  let s = G.nuovoStato(G.preparaPartita('pace'));
  const tutti = G.PREPARATIVI.map((p) => p.id);
  while (s.fase === 'pace') { for (const id of tutti) s = G.comanda(s, ['r', id]) || s; s = G.passo(s); }
  assert.equal(s.fatti.length, 6); assert.equal(s.punti, 6 * G.PUNTI.preparativo);
  assert.equal(G.comanda(s, ['r', 'kit']), null);
});

test('comanda non cambia lo stato di partenza e rifiuta l\'impossibile', () => {
  const s = allo('alluvione'), prima = JSON.stringify(s);
  assert.ok(G.comanda(s, ['o', 'gas', '-'])); G.passo(s);
  assert.equal(JSON.stringify(s), prima);
  for (const c of [null, [], ['x'], ['o', 'inventata', '-'], ['p', 'nessuno', '2S'], ['p', 'marta', 'luna'], ['f', 'marta'], ['r', 'kit'], ['o', 'gas', 'leo']]) assert.equal(G.comanda(s, c), null, JSON.stringify(c));
});

test('alluvione: chi resta in cantina o esce viene soccorso, chi sale è al sicuro', () => {
  let s = metti(senzaIdee(allo('alluvione')), 'marta', { nodo: '0L' });
  s = metti(metti(s, 'leo', { nodo: '2S' }), 'ada', { nodo: 'strada' });
  s = passi(s, 90);
  const ev = s.conto.errori;
  assert.ok(ev.includes('all-sali') && ev.includes('all-ponte'));
  assert.ok(!s.persone.find((p) => p.id === 'leo').aiutata); assert.ok(['marta', 'ada'].every((id) => s.persone.find((p) => p.id === id).aiutata)); assert.equal(s.vite, G.VITE - s.soccorsi);
});

test('alluvione: la luce si stacca solo all\'asciutto', () => {
  let s = metti(senzaIdee(allo('alluvione')), 'marta', { nodo: '1R' });
  const presto = passi(G.comanda(s, ['o', 'luce', 'marta']), 30);
  assert.ok(presto.fatte.luce);
  s = passi(s, 135); const c = G.cose(s).find((x) => x.id === 'luce'); assert.ok(c.tardi);
  const dopo = G.comanda(s, ['o', 'luce', '-']); assert.ok(dopo.eventi[0].tono === 'no' && !dopo.fatte.luce);
});

test('terremoto: al riparo non succede niente, al centro della stanza interviene il Polpo; finita la scossa si esce', () => {
  let s = senzaIdee(allo('terremoto'));
  s.persone.forEach((p, i) => { p.nodo = ['2L', '3L', '2R', '3R'][i]; });
  let bene = s; for (const [c, p] of [['tavolo', 'marta'], ['letto', 'leo'], ['trave', 'ada']]) bene = G.comanda(bene, ['o', c, p]);
  while (G.inScossa(bene) && bene.fase === 'scenario') bene = G.passo(bene);
  assert.deepEqual(bene.persone.filter((p) => p.aiutata && p.id !== 'gino').map((p) => p.id), []);
  assert.ok(!G.cose(bene).some((c) => c.riparo) && G.cose(bene).some((c) => c.id === 'rubinetti'));
  const male = passi(s, 80); assert.ok(male.soccorsi >= 3 && male.conto.errori.includes('ter-centro'));
});

test('terremoto: finché trema il soccorso non porta fuori nessuno', () => {
  let s = senzaIdee(allo('terremoto'));
  while (G.inScossa(s) && s.fase === 'scenario') { s = G.passo(s); assert.ok(s.persone.every((p) => p.nodo !== 'attesa')); }
});

test('frana e incendio: arrivano dappertutto tranne che all\'area di attesa, e una reazione pronta basta', () => {
  for (const id of ['frana', 'incendio']) {
    assert.ok(passi({ ...senzaIdee(allo(id)), vite: 99 }, 400).conto.soccorsi >= 3);
    let s = senzaIdee(allo(id)); s = passi(s, 20);
    for (const p of s.persone) s = G.comanda(s, ['p', p.id, 'attesa']) || s;
    s = passi(s, 500); assert.equal(s.riassunti.at(-1).soccorsi, 0, id); assert.equal(s.riassunti.at(-1).salvi, s.persone.length);
  }
});

test('caldo: all\'aperto ci si scalda più che in casa, bere rinfresca', () => {
  let s = senzaIdee(allo('caldo')); s = metti(metti(s, 'marta', { nodo: 'strada', caldo: 30 }), 'leo', { nodo: '2S', caldo: 30 });
  s = passi(s, 40); const c = (id) => s.persone.find((p) => p.id === id).caldo;
  assert.ok(c('marta') > c('leo') + 10);
  const prima = c('marta'); s = passi(G.comanda(s, ['o', 'acqua', 'marta']), 60); assert.ok(c('marta') < prima);
});

test('idee: fermare le sbagliate dà punti, fermare le buone ne toglie, lasciar fare le buone premia', () => {
  let sbagliata = 0, buona = 0;
  for (const x of semi.slice(0, 20)) {
    let s = G.avanti({ ...G.nuovoStato(G.preparaPartita(x)), fase: 'attesa', punti: 100 });
    while (s.fase === 'scenario' && !s.persone.some((p) => p.compito?.tipo === 'idea')) s = G.passo(s);
    const p = s.persone.find((k) => k.compito); if (!p) continue;
    const i = G.scenario(s).idee.find((k) => k.id === p.compito.id), f = G.comanda(s, ['f', p.id]);
    if (i.buona) { buona++; assert.equal(f.punti, s.punti + G.PUNTI.fermataBuona); } else { sbagliata++; assert.equal(f.punti, s.punti + G.PUNTI.fermata); assert.equal(f.fermate, 1); }
    assert.equal(f.persone.find((k) => k.id === p.id).compito, null);
  }
  assert.ok(sbagliata > 5 && buona > 0);
});

test('i preparativi servono davvero', () => {
  const a = passi(senzaIdee(allo('alluvione')), 60), b = passi(senzaIdee(allo('alluvione', { fatti: ['tombino'] })), 60);
  assert.ok(G.acqua(b, 0) < G.acqua(a, 0));
  assert.ok(!allo('alluvione', { fatti: ['cantina'] }).idee.includes('bottiglie'));
  assert.deepEqual(G.crolli(allo('terremoto', { fatti: ['mobili'] }), '2R'), []);
  assert.ok(allo('blackout', { fatti: ['kit'] }).fatte.torcia);
  const arriva = (fatti) => { let s = metti(senzaIdee(allo('frana', { fatti })), 'ada', { nodo: '1R' }); s = G.comanda(s, ['p', 'ada', 'attesa']); let n = 0; while (s.persone.find((p) => p.id === 'ada').nodo !== 'attesa' && n < 300) { s = G.passo(s); n++; } return n; };
  assert.ok(arriva(['attesa']) < arriva([]) && arriva(['attesa', 'assistenza']) < arriva(['attesa']));
});

test('con «più tempo» il pericolo avanza più piano', () => {
  const a = passi(senzaIdee(allo('alluvione')), 60), b = passi(senzaIdee(allo('alluvione', { calma: true })), 60);
  assert.ok(G.acqua(b, 0) < G.acqua(a, 0) && G.durata(b) > G.durata(a));
});

test('punteggio rifà gli stessi punti della partita', () => {
  for (const tipo of ['bravo', 'medio', 'caso']) for (const x of semi.slice(0, 15)) for (const calma of [false, true]) {
    const { s, partita } = gioca(x, tipo, calma), json = JSON.stringify(partita);
    assert.ok(json.length < 10000);
    assert.equal(G.punteggio(JSON.parse(json), x), s.punti);
  }
});

test('punteggio rifiuta le partite impossibili', () => {
  const { partita } = gioca('finta', 'bravo'), copia = () => structuredClone(partita);
  const no = (f, seme = 'finta') => { const p = copia(); const q = f(p) ?? p; assert.throws(() => G.punteggio(q, seme)); };
  assert.throws(() => G.punteggio(null, 'finta')); no(() => ({})); no(() => ({ fasi: 'x' })); no((p) => { p.fasi.pop(); }); no((p) => { p.fasi.push([]); });
  no((p) => { p.fasi[1].push([99999, 'f', 'marta']); }); no((p) => { p.fasi[1].unshift([0, 'f', 'marta']); }); no((p) => { p.fasi[1][0][0] = 1.5; });
  no((p) => { p.fasi[0].push([0, 'r', 'kit'], [0, 'r', 'kit']); }); no((p) => { p.calma = 'si'; }); no((p) => p, ''); no((p) => { p.fasi[1] = Array(500).fill([0, 'f', 'ada']); });
});

test('una partita perfetta e una pessima; i tre giocatori si separano', () => {
  const mediana = (tipo) => semi.map((x) => gioca(x, tipo).s.punti).sort((a, b) => a - b)[30];
  const b = mediana('bravo'), m = mediana('medio'), c = mediana('caso');
  assert.ok(b > m + 200 && m > c + 200, `${b} ${m} ${c}`);
  const migliore = Math.max(...semi.map((x) => gioca(x, 'bravo').s.punti)); assert.ok(migliore >= G.TITOLI.at(-1)[0], 'ultimo titolo raggiungibile');
  let s = G.nuovoStato(G.preparaPartita('pessima')); // nessuna mossa: i salvagenti finiscono
  while (!G.finita(s)) s = s.fase === 'attesa' ? G.avanti(s) : G.passo(s);
  assert.ok(s.punti < G.TITOLI[2][0] && s.soccorsi >= 3);
});

test('medaglie: tutte raggiungibili, e i nomi ci sono', () => {
  const viste = new Set(semi.flatMap((x) => G.medaglieGuadagnate(gioca(x, 'bravo').s)));
  assert.deepEqual([...viste].sort(), Object.keys(G.MEDAGLIE).sort());
  assert.match(G.testoCondivisione(gioca('x', 'bravo').s), /Polpo civico/);
  assert.equal(mossaGiusta(G.nuovoStato(G.preparaPartita('x'))), null);
});
