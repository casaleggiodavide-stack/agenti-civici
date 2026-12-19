import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { META, TEMPO, CONFRONTI, QUOTE, MULTI, DECIMI } from '../src/dati.js';
import { TRUCCHI, NOMI_QUOTE, FINESTRE, LINEE_VERE, MONOTONE, TERNE, anniSpaziati, elencoSerie, indici, num, verita } from '../src/mazzo.js';
import { GRAFICI, VITE, PUNTI_LIVELLO, BONUS_PRIMO, BONUS_LAMPO, BONUS_SERIE, MEDAGLIE, TITOLI, preparaPartita, tocca, zone, livello, nuovoStato, segna, finita, punteggio, puntiGrafico, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { disegna, descrivi, passo } from '../src/disegno.js';

const SEMI = Array.from({ length: 300 }, (_, i) => `prova-${i}`);
const giusta = (g) => (g.trucco ? TRUCCHI[g.trucco].zone[0] : 'onesto');
/** Gioca una partita: scegli(g, k) restituisce [tocchi, rimasto]. */
function gioca(seme, scegli) {
  const p = preparaPartita(seme), mosse = [];
  let s = nuovoStato();
  for (let k = 0; !finita(s); k++) {
    const g = p.grafici[k], [tocchi, rimasto] = scegli(g, k);
    mosse.push([tocchi, rimasto]);
    s = segna(s, g, tocca(g, tocchi.at(-1), tocchi.slice(0, -1)).esito === 'giusto', tocchi.length, rimasto);
  }
  return { mosse, s };
}
const sbaglia = (g) => [g.trucco ? ['onesto'] : ['unita', 'fonte'], 0.5];

test('le serie: almeno 25, tutte con ente, codice, link ufficiale e anno', () => {
  const r = elencoSerie();
  assert.equal(r.length, META.serie);
  assert.ok(r.length >= 25);
  for (const x of r) {
    assert.ok(/^(Eurostat|ISTAT|Banca d'Italia)$/.test(x.fonte.ente), x.nome);
    assert.ok(/^https:\/\/(ec\.europa\.eu|demo\.istat\.it|www\.bancaditalia\.it)\//.test(x.fonte.url), x.fonte.url);
    assert.ok(x.fonte.codice && /\d{4}/.test(x.anni) && x.misura && !/undefined|NaN/.test(x.valori), x.nome);
  }
  for (const e of ['Eurostat', 'ISTAT', 'Banca d\'Italia']) assert.ok(r.some((x) => x.fonte.ente === e), e);
});

test('le serie nel tempo sono in ordine, positive e senza anni doppi', () => {
  for (const [k, s] of Object.entries(TEMPO)) s.punti.forEach(([y, v], i) => { assert.ok(v >= 0 && Number.isFinite(v), k); if (i) assert.ok(y > s.punti[i - 1][0], k); });
});

test('le torte fanno 100, le risposte multiple no, i dieci gruppi tornano con la media', () => {
  for (const [k, q] of Object.entries(QUOTE)) {
    const v = q.voci.map((x) => x[1]);
    assert.ok(Math.abs(v.reduce((a, b) => a + b) - 100) < 0.35, k);
    assert.ok(NOMI_QUOTE[k].controlla(v), `titolo onesto non più vero: ${k}`);
    for (const [x, y] of NOMI_QUOTE[k].coppie) assert.ok(v[y] / v[x] >= 1.3, `${k}: la fetta davanti non è più piccola`);
  }
  for (const [k, q] of Object.entries(MULTI)) assert.ok(q.voci.reduce((a, b) => a + b[1], 0) > 110, k);
  for (const [k, d] of Object.entries(DECIMI)) {
    assert.ok(Math.abs(d.gruppi.reduce((a, b) => a + b) / 10 / d.media - 1) < 0.02, k);
    assert.ok(d.mediana < d.media && d.gruppi.filter((g) => g > d.mediana).length === 5 && d.gruppi.filter((g) => g > d.media).length < 5, k);
  }
});

test('i titoli veri scritti a mano reggono sui dati', () => {
  const v = (s, y) => new Map(TEMPO[s].punti).get(y), primo = (s) => TEMPO[s].punti[0][1], ultimo = (s) => TEMPO[s].punti.at(-1)[1];
  assert.ok(v('notti', 2024) / v('notti', 2020) > 2 && v('notti', 2024) > Math.max(...TEMPO.notti.punti.filter(([y]) => y < 2024).map((x) => x[1])));
  assert.ok(v('treni', 2025) / v('treni', 2020) > 2 && Math.abs(v('treni', 2025) / v('treni', 2019) - 1) < 0.05);
  assert.ok(TEMPO.casalavoro.punti.every(([y, x]) => y === 2020 || y === 2021 || x < 6));
  assert.ok(v('diesel', 2017) === Math.max(...TEMPO.diesel.punti.map((x) => x[1])) && v('diesel', 2025) < v('diesel', 2013));
  assert.ok(v('benzina', 2025) < v('benzina', 2019) / 2 && v('benzina', 2025) < v('benzina', 2013));
  assert.ok(v('case', 2025) < v('case', 2010));
  assert.ok(v('rifiuti', 2014) < v('rifiuti', 2007) && ultimo('rifiuti') > primo('rifiuti'));
  assert.ok(v('nati', 2008) > v('nati', 1995) && v('nati', 2024) < v('nati', 1995));
  assert.ok(primo('internet') > 31 && primo('internet') < 36 && ultimo('internet') > 90);
  assert.ok(ultimo('rinnovabili') / primo('rinnovabili') > 3);
  assert.ok(ultimo('formaggio') / primo('formaggio') > 1.48 && ultimo('formaggio') / primo('formaggio') < 1.55);
  assert.ok(ultimo('abbandoni') < primo('abbandoni') / 3 && ultimo('discarica') < primo('discarica') / 4);
});

test('finestre, linee e anni spaziati indicano serie e anni che esistono', () => {
  for (const f of FINESTRE) { const y = TEMPO[f.s].punti.map((x) => x[0]); assert.ok(y.includes(f.da) && y.includes(f.a) && f.a - f.da + 1 < y.length * 0.65, f.s); }
  for (const l of LINEE_VERE) assert.ok(TEMPO[l.s]);
  assert.ok(MONOTONE.length >= 9);
  for (const s of MONOTONE) assert.equal(new Set(anniSpaziati(s).map((x) => x[0])).size, 4);
  for (const t of TERNE) assert.ok(!(t.includes('rinnovabili') && t.includes('elettricita')), 'lì il legame c\'è davvero');
});

test('la partita dipende solo dal seme', () => {
  assert.deepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-19'));
  assert.notDeepEqual(preparaPartita('2026-12-19').grafici.map((g) => g.titolo), preparaPartita('2026-12-20').grafici.map((g) => g.titolo));
});

test('ogni partita: 12 grafici, 3 o 4 onesti, mai il primo e mai due di fila, almeno 8 trucchi diversi', () => {
  let ripetute = 0;
  const visti = new Set();
  for (const seme of SEMI) {
    const { grafici } = preparaPartita(seme);
    assert.equal(grafici.length, GRAFICI);
    const onesti = grafici.filter((g) => !g.trucco).length;
    assert.ok(onesti >= 3 && onesti <= 4 && grafici[0].trucco, seme);
    grafici.forEach((g, i) => { assert.equal(g.livello, livello(i)); visti.add(g.trucco); if (i && !g.trucco) assert.ok(grafici[i - 1].trucco, `${seme}: due onesti di fila`); });
    assert.ok(new Set(grafici.map((g) => g.trucco).filter(Boolean)).size >= 8, seme);
    if (new Set(grafici.map((g) => g.serie)).size < GRAFICI) ripetute += 1;
  }
  assert.equal([...visti].filter(Boolean).length, Object.keys(TRUCCHI).length, 'un trucco non esce mai');
  assert.ok(ripetute < SEMI.length * 0.08, `serie ripetute in ${ripetute} partite`);
});

test('ogni grafico ha un trucco solo, e il trucco c\'è davvero', () => {
  for (const seme of SEMI) for (const g of preparaPartita(seme).grafici) {
    const v = (g.voci || []).map((x) => x[1]);
    if (g.trucco === 'asse' || g.trucco === 'unita') { assert.ok(g.min0 > 0 && g.min0 < Math.min(...v)); assert.ok((v[0] - g.min0) / (v[3] - g.min0) > 1.5 * (v[0] / v[3]), g.titolo); } else assert.ok(g.min0 === undefined);
    if (g.trucco === 'ordine') assert.ok(g.fila.some((x, i) => x !== i)); else assert.ok(!g.fila);
    if (g.trucco === 'spezzata') assert.ok(v[1] <= g.rottura.sotto && v[0] >= g.rottura.sopra && v[0] <= g.rottura.cima && v[0] / v[1] >= 4, g.vero);
    if (g.trucco === 'assoluti') { const t = g.voci.map((x) => x[3]); assert.ok(t.indexOf(Math.max(...t)) > 0); }
    if (g.tipo === 'linea' && !g.trucco) assert.ok(g.da === g.punti[0][0] && g.a === g.punti.at(-1)[0]);
    if (g.trucco === 'pittogramma') assert.ok(v[0] / v[1] >= 1.9);
    if (g.trucco === 'doppio') assert.ok(g.indici[1].at(-1) / g.indici[0].at(-1) > 1.3, g.vero);
    if (g.trucco === 'causa') { const f = g.indici.map((x) => x.at(-1)); assert.ok(Math.max(...f) / Math.min(...f) <= 1.36); }
    if (g.trucco) assert.notEqual(g.titolo, g.vero); else assert.equal(g.titolo, g.vero);
    assert.ok(/^Fonte: /.test(g.piede) && g.fonte.url && g.spiega.length > 20 && !/undefined|NaN/.test(g.titolo + g.vero + g.spiega + g.sotto + g.piede), g.titolo);
  }
});

test('i tocchi: giusto, quasi, a vuoto, perso; mai un tocco sbagliato senza una spiegazione', () => {
  for (const seme of SEMI.slice(0, 60)) for (const g of preparaPartita(seme).grafici) {
    const z = zone(g);
    assert.equal(tocca(g, giusta(g)).esito, 'giusto');
    assert.equal(tocca(g, '-').esito, 'perso');
    assert.equal(tocca(g, 'onesto').esito, g.trucco ? 'perso' : 'giusto');
    for (const x of z) { const r = tocca(g, x); assert.ok(r.testo.length > 10); if (!g.trucco) assert.notEqual(r.esito, 'giusto'); }
    const vuoti = z.filter((x) => tocca(g, x).esito === 'sbagliato');
    if (vuoti.length >= 2) { assert.equal(tocca(g, vuoti[1], [vuoti[0]]).esito, 'perso'); assert.ok(verita(g, vuoti[0])); }
    assert.throws(() => tocca(g, 'y9'), /sconosciuta/);
    assert.throws(() => tocca(g, 'titolo', ['titolo']), /già toccata/);
  }
});

test('punti, serie, vite restituite', () => {
  assert.equal(puntiGrafico(1, 0, 1, false), PUNTI_LIVELLO[0]);
  assert.equal(puntiGrafico(3, 0.9, 3, true), PUNTI_LIVELLO[2] + BONUS_PRIMO + BONUS_LAMPO + BONUS_SERIE);
  const g = { trucco: 'asse', livello: 1 };
  let s = segna(nuovoStato(), g, false, 2, 0);
  assert.equal(s.vite, VITE - 1);
  for (let i = 0; i < 5; i++) s = segna(s, g, true, 2, 0);
  assert.equal(s.vite, VITE); assert.equal(s.viteRese, 1);
  for (let i = 0; i < 3; i++) s = segna(s, g, false, 1, 0);
  assert.ok(finita(s));
});

test('partita perfetta e partita pessima: punteggio rifà gli stessi punti, medaglie e titoli si raggiungono', () => {
  const massimi = [];
  for (const seme of SEMI) {
    const bella = gioca(seme, (g) => [[giusta(g)], 0.8]), brutta = gioca(seme, sbaglia);
    assert.equal(punteggio({ mosse: bella.mosse }, seme), bella.s.punti);
    assert.equal(punteggio({ mosse: brutta.mosse }, seme), 0);
    assert.equal(brutta.mosse.length, VITE);
    assert.ok(JSON.stringify({ mosse: bella.mosse }).length < 2000);
    massimi.push(bella.s.punti);
    assert.deepEqual(medaglieGuadagnate(bella.s).sort(), Object.keys(MEDAGLIE).sort());
    assert.deepEqual(medaglieGuadagnate(brutta.s), ['prima']);
  }
  assert.ok(Math.min(...massimi) > TITOLI.at(-1)[0], 'l\'ultimo titolo non si raggiunge');
  assert.match(testoCondivisione(gioca('a', (g) => [[giusta(g)], 1]).s), /12 grafici su 12/);
});

test('punteggio rifiuta le mosse impossibili', () => {
  const ok = gioca('abc', (g) => [[giusta(g)], 0.5]).mosse, con = (f) => { const m = structuredClone(ok); f(m); return { mosse: m }; };
  for (const p of [null, {}, { mosse: [] }, { mosse: 'x' }]) assert.throws(() => punteggio(p, 'abc'));
  assert.throws(() => punteggio({ mosse: ok }, ''));
  assert.throws(() => punteggio(con((m) => m.pop()), 'abc'), /non finita/);
  assert.throws(() => punteggio(con((m) => m.push(m[0])), 'abc'));
  assert.throws(() => punteggio(con((m) => { m[0][1] = 1.2; }), 'abc'), /tempo/);
  assert.throws(() => punteggio(con((m) => { m[0][1] = NaN; }), 'abc'), /tempo/);
  assert.throws(() => punteggio(con((m) => { m[0][0] = ['boh']; }), 'abc'), /sconosciuta/);
  assert.throws(() => punteggio(con((m) => { m[0][0] = [...m[0][0], 'titolo']; }), 'abc'), /dopo la risposta/);
  assert.throws(() => punteggio(con((m) => { m[0][0] = ['-']; }), 'abc'), /tempo/);
  const trucco = preparaPartita('abc').grafici.findIndex((g) => g.trucco && g.trucco !== 'causa');
  assert.throws(() => punteggio(con((m) => { m[trucco][0] = ['titolo']; }), 'abc'), /senza risposta/);
  assert.throws(() => punteggio(con((m) => { m[trucco][0] = ['titolo', 'titolo']; }), 'abc'), /già toccata/);
});

test('il disegno: numeri validi a ogni passo e larghezza, zone larghe almeno 44 pixel, maniglia dentro il foglio', () => {
  for (const seme of SEMI.slice(0, 80)) for (const g of preparaPartita(seme).grafici) for (const L of [250, 590]) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    const d = disegna(g, t, L);
    assert.ok(!/NaN|undefined|Infinity/.test(d.svg), `${g.trucco} ${g.serie} t=${t}`);
    if (!t) for (const z of zone(g).filter( // le zone si toccano solo finché il trucco è in piedi
      (x) => !['titolo', 'unita', 'fonte'].includes(x))) { const [x, y, l, h] = d.zone[z]; assert.ok(l >= 43.9 && h >= 43.9 && x >= -0.1 && y >= -14 && x + l <= L + 1 && y + h <= d.alto + 12, `${g.trucco || g.tipo} ${z}: ${[x, y, l, h]}`); assert.ok(!/undefined|NaN/.test(descrivi(g, z))); }
    if (g.trucco) { const [x, y, dx, dy] = d.presa; assert.ok(Math.hypot(dx, dy) >= 50, `${g.trucco}: gesto troppo corto`); for (const [a, b] of [[x, y], [x + dx, y + dy]]) assert.ok(a >= -1 && a <= L + 1 && b >= 0 && b <= d.alto, `${g.trucco}: maniglia fuori ${a},${b}`); } else assert.ok(!d.presa);
  }
});

test('raddrizzato vuol dire dritto: l\'asse scende a zero e le torte tornano tonde', () => {
  for (const seme of SEMI.slice(0, 120)) for (const g of preparaPartita(seme).grafici) {
    if (g.trucco === 'asse' || g.trucco === 'unita') assert.match(disegna(g, 1, 400).svg, />0<\/text>/);
    if (g.trucco === 'torta3d') assert.ok(disegna(g, 0, 400).svg.includes('gb-bordo') && !disegna(g, 1, 400).svg.includes('gb-bordo'));
  }
  assert.equal(passo(100), 25); assert.equal(num(1234.5), '1.234,5'); assert.equal(indici(['auto', 'vita']).indici[0][0], 100);
});

test('neutro e senza nomi che non devono esserci', () => {
  const testo = ['../src/mazzo.js', '../src/regole.js', '../src/disegno.js', '../web/gioco.js', '../index.html'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/piovra|claude|anthropic|partito|governo|ministr|movimento 5|lega nord/i.test(testo));
});
