import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { GIOCHI, DISCIPLINE, SOLO_PRIMO_INVIO, FUORI_GARA, MASSIMO, voto, puntiPer, medaglia, totale, prossima, lunedi, edizione, settimana, daBrowser, cartellino, linkCompagnia, leggiCartellino,
  totaleDaVoti, classifica, titoloGenerale, TITOLI as GENERALI, testoCondivisione } from '../ottiadi.js';
import { archivio, rigaOttiadi, passaggio } from '../premi.js';

const radice = new URL('../../', import.meta.url);
const finto = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const tutti = (f) => Object.fromEntries(GIOCHI.map((g, i) => [g.id, f(g, i)]));

test('ogni gioco del sito è in gara o fra quelli fuori gara, con le soglie dei loro titoli, e ogni braccio ha almeno un gioco', async () => {
  const cartelle = readdirSync(radice).filter((d) => d !== 'comune' && existsSync(new URL(`${d}/src/`, radice)));
  assert.deepEqual([...GIOCHI.map((g) => g.id), ...FUORI_GARA].sort(), cartelle.sort());
  for (const g of GIOCHI) {
    const { TITOLI } = await import(`../../${g.id}/src/regole.js`);
    assert.deepEqual(g.soglie, TITOLI.map(([p]) => p), g.id);
  }
  assert.deepEqual([...new Set(GIOCHI.map((g) => g.braccio))].sort(), DISCIPLINE.map((_, i) => i));
  const py = readFileSync(new URL('../scripts/giochi.py', radice), 'utf8'), casa = readFileSync(new URL('../scripts/casa-polpo.py', radice), 'utf8');
  for (const g of GIOCHI) {
    assert.match(py, new RegExp(`\\('${g.id}', '${g.nome.replace(/[?]/g, '\\?')}', .*, ${g.braccio}\\),`), g.id);
    assert.ok(casa.includes(`('giochi/${g.id}/', '${g.nome}'`), g.id);
  }
  DISCIPLINE.forEach((d) => assert.ok(casa.includes(`'${d.mestiere}'`), d.mestiere));
  assert.ok([...SOLO_PRIMO_INVIO].every((id) => GIOCHI.some((g) => g.id === id)));
});

test('il voto: zero, metà, cento, sempre crescente e mai oltre', () => {
  assert.equal(voto('truffa', 0), 0);
  assert.equal(voto('truffa', 1), 1);
  assert.equal(voto('truffa', 80), 25);
  assert.equal(voto('truffa', 150), 50);
  assert.equal(voto('truffa', 259), 99);
  assert.equal(voto('truffa', 260), 100);
  assert.equal(voto('contatore', 99999), 100);
  assert.equal(voto('sconosciuto', 500), 0);
  assert.equal(voto('truffa', NaN), 0);
  for (const g of GIOCHI) {
    let prima = 0;
    for (let p = 0; p <= g.soglie.at(-1) + 5; p++) { const v = voto(g.id, p); assert.ok(Number.isInteger(v) && v >= prima && v <= 100); prima = v; }
    assert.equal(prima, 100);
    for (const v of [50, 75, 100]) { const p = puntiPer(g.id, v); assert.ok(voto(g.id, p) >= v && voto(g.id, p - 1) < v, `${g.id} ${v}`); }
  }
  assert.equal(medaglia(49), null); assert.equal(medaglia(50).id, 'bronzo'); assert.equal(medaglia(75).id, 'argento'); assert.equal(medaglia(99).id, 'argento'); assert.equal(medaglia(100).id, 'oro');
});

test('il totale: somma dei voti, giro completo, medaglie, discipline', () => {
  const vuoto = totale({});
  assert.equal(vuoto.punti, 0); assert.equal(vuoto.giocati, 0); assert.equal(vuoto.completo, false); assert.equal(vuoto.titolo, GENERALI[0][1]);
  const pieno = totale(tutti((g) => g.soglie.at(-1)));
  assert.equal(pieno.punti, MASSIMO); assert.equal(pieno.completo, true); assert.equal(pieno.medaglie.oro, GIOCHI.length); assert.equal(pieno.titolo, GENERALI.at(-1)[1]);
  assert.equal(pieno.discipline.reduce((n, d) => n + d.massimo, 0), MASSIMO);
  const uno = totale({ truffa: 150, carrello: 0 });
  assert.equal(uno.punti, 50); assert.equal(uno.giocati, 2, 'un gioco finito a zero è giocato'); assert.equal(uno.discipline[3].punti, 50);
  assert.equal(titoloGenerale(MASSIMO - 1), GENERALI.at(-2)[1]);
});

test('la prossima prova: una disciplina mai toccata, poi i giochi mancanti, poi il più debole', () => {
  assert.equal(prossima(totale({})).braccio, 0);
  assert.equal(prossima(totale({ contatore: 10 })).braccio, 1);
  const unoPerBraccio = totale({ contatore: 1, scadenze: 1, labirinto: 1, truffa: 1, sindaco: 1, 'piu-o-meno': 1, spoglio: 1, allerta: 1 });
  assert.ok(!unoPerBraccio.giochi.find((g) => g.id === prossima(unoPerBraccio).id).giocato);
  const t = totale(tutti((g) => (g.id === 'spoglio' ? 5 : g.soglie.at(-1))));
  assert.equal(prossima(t).id, 'spoglio');
  assert.equal(prossima(totale(tutti((g) => g.soglie.at(-1)))), null);
});

test('le edizioni vanno da lunedì a domenica', () => {
  assert.equal(lunedi('2026-12-14'), '2026-12-14'); assert.equal(lunedi('2026-12-20'), '2026-12-14'); assert.equal(lunedi('2027-01-01'), '2026-12-28');
  assert.deepEqual(edizione('2026-12-19'), { numero: 1, da: '2026-12-14', a: '2026-12-20', restano: 2 });
  assert.equal(edizione('2026-12-21').numero, 2); assert.equal(edizione('2027-03-29').numero, 16, 'il cambio dell\'ora non sposta le settimane');
});

test('la settimana: la migliore sfida del giorno di ogni disciplina', () => {
  const s = settimana([
    { gioco: 'truffa', giorno: '2026-12-14', punti: 150 }, { gioco: 'carrello', giorno: '2026-12-16', punti: 190 }, // stessa disciplina: vale la migliore
    { gioco: 'spoglio', giorno: '2026-12-20', punti: 950 }, { gioco: 'spoglio', giorno: '2026-12-21', punti: 950 }, { gioco: 'contatore', giorno: '2026-12-13', punti: 3800 },
  ], '2026-12-14');
  assert.equal(s.punti, 75 + 100); assert.equal(s.discipline, 2); assert.equal(s.prove[3].gioco, 'carrello'); assert.equal(s.massimo, 800);
});

test('dal browser: record vecchi e nuovi, sfide del giorno salvate con le regole della classifica', () => {
  const d = finto();
  d.setItem('polpo-truffa-record', '150');
  d.setItem('polpo-gioco-carrello', JSON.stringify({ record: 60, partite: 1, giorno: { data: '2026-12-15', record: 60 } }));
  d.setItem('polpo-gioco-sindaco', 'rotto');
  const a = archivio('spoglio', d);
  a.partita(300, '2026-12-16', true); a.partita(900, '2026-12-16', true); a.partita(950, '2026-12-17', false);
  const b = archivio('differenzia', d);
  b.partita(100, '2026-12-16', true); b.partita(400, '2026-12-16', true);
  const x = daBrowser(d);
  assert.deepEqual(x.record, { truffa: 150, carrello: 60, spoglio: 950, differenzia: 400 });
  const g = (id) => x.giornate.filter((y) => y.gioco === id);
  assert.deepEqual(g('carrello'), [{ gioco: 'carrello', giorno: '2026-12-15', punti: 60 }]);
  assert.deepEqual(g('spoglio').map((y) => y.punti), [300], 'nei giochi a risposte conta la prima partita del giorno');
  assert.deepEqual(g('differenzia').map((y) => y.punti), [400]);
  for (let i = 1; i <= 30; i++) b.partita(10, `2027-01-${String(i).padStart(2, '0')}`, true);
  assert.equal(Object.keys(b.leggi().giorni).length, 21);
  assert.deepEqual(daBrowser(null), { record: {}, giornate: [] });
});

test('il cartellino: solo nome inventato e voti, si rilegge, e i trucchi non passano', () => {
  const t = totale({ truffa: 150, spoglio: 0 });
  const link = linkCompagnia('https://esempio.it/giochi/palio/#x', [3, 4, 27], t);
  assert.match(link, /^https:\/\/esempio\.it\/giochi\/palio\/#palio=1_3\.4\.27_x\.50\./);
  const c = leggiCartellino(new URL(link).hash);
  assert.deepEqual(c.nome, [3, 4, 27]);
  const r = totaleDaVoti(c.voti);
  assert.equal(r.punti, 50); assert.equal(r.giocati, 2);
  assert.equal(leggiCartellino('#ottiadi=1_3.4.27_101'), null);
  assert.deepEqual(leggiCartellino('#palio=1_3.4.27_10.20'), leggiCartellino('#ottiadi=1_3.4.27_10.20'), 'i cartellini con il nome vecchio si leggono ancora');
  assert.equal(leggiCartellino('#ottiadi=1_3.4.27_<b>'), null);
  assert.equal(leggiCartellino('#altro'), null); assert.equal(leggiCartellino(''), null);
  assert.equal(totaleDaVoti(leggiCartellino('#ottiadi=1_3.4.27_10.20').voti).giocati, 2, 'un cartellino fatto quando i giochi erano meno si legge ancora');
  assert.ok(cartellino([0, 0, 1], totale(tutti(() => 9999))).length < 120);
});

test('posizioni a pari merito e testi', () => {
  assert.deepEqual(classifica([{ punti: 5, giocati: 1 }, { punti: 9, giocati: 1 }, { punti: 9, giocati: 3 }]).map((r) => [r.posizione, r.giocati]), [[1, 3], [1, 1], [3, 1]]);
  assert.match(testoCondivisione(totale({ truffa: 260 })), /100 punti su 1\.600, 1 gioco su 16, 1 🥇/);
  const prima = totale({}), dopo = totale({ truffa: 150 });
  assert.match(rigaOttiadi('truffa', 150, prima, dopo), /vale <b>50<\/b> su 100 \(bronzo\).*<b>50<\/b> su 1\.600, <b>\+50<\/b>/);
  assert.match(rigaOttiadi('truffa', 150, totale(Object.fromEntries(GIOCHI.slice(1).filter((g) => g.id !== 'truffa').map((g) => [g.id, 0]))), totale(tutti(() => 0))), /./);
  assert.equal(rigaOttiadi('prova', 10, prima, dopo), '');
});

test('niente parole riservate: il nome è nostro', () => {
  // L'art. 5-bis del DL 16/2020 riserva le espressioni dei Giochi olimpici al CIO e al CONI.
  for (const f of ['comune/ottiadi.js', 'comune/premi.js', 'comune/classifica.js', 'palio/index.html', 'palio/web/ottiadi.js', 'index.html']) {
    if (existsSync(new URL(f, radice))) assert.ok(!/olimpi|olympi/i.test(readFileSync(new URL(f, radice), 'utf8')), f);
  }
});

test('di prossimo in prossimo si fa il giro di tutti i giochi, prima le otto braccia, senza mai tornare sullo stesso', () => {
  for (const { id: inizio } of GIOCHI) {
    const record = {}, visti = [];
    let qui = inizio;
    for (let i = 0; i < GIOCHI.length; i++) { record[qui] = 1; visti.push(qui); if (i < GIOCHI.length - 1) qui = prossima(totale(record), qui).id; }
    assert.equal(new Set(visti).size, GIOCHI.length, `da ${inizio}`);
    assert.equal(new Set(visti.slice(0, 8).map((x) => GIOCHI.find((g) => g.id === x).braccio)).size, 8, `da ${inizio}: prima una prova per braccio`);
  }
  // saltare senza giocare porta comunque avanti, e prima o poi a tutte le braccia
  let qui = 'contatore'; const saltati = new Set([qui]);
  for (let i = 0; i < 8; i++) { const p = prossima(totale({}), qui); assert.notEqual(p.id, qui); qui = p.id; saltati.add(qui); }
  assert.ok(saltati.size >= 8);
});

test('il passaggio: gioco nuovo, gioco da migliorare, niente più da fare', () => {
  assert.deepEqual(passaggio('contatore', totale({ contatore: 10 })), { testo: 'Prossimo gioco: Entro quando?', href: '../scadenze/' });
  const quasi = totale(tutti((g) => (g.id === 'spoglio' ? 5 : g.soglie.at(-1))));
  assert.deepEqual(passaggio('truffa', quasi), { testo: 'Migliora: Notte di spoglio', href: '../spoglio/' });
  assert.equal(passaggio('spoglio', quasi).href, '../palio/', 'dal solo gioco da migliorare si va alla classifica');
  assert.equal(passaggio('truffa', totale(tutti((g) => g.soglie.at(-1)))).href, '../palio/');
});

test('le prove di oggi: tre giochi diversi al giorno, tutti a turno, e la serie dei giorni fatti', async () => {
  const { GIRO, giroDelGiorno, statoGiro, filaDelGiro } = await import('../ottiadi.js');
  const { rigaGiro, setteGiorni, prossimoTitolo, passaggio: passa } = await import('../premi.js');
  assert.deepEqual([...GIRO].sort(), GIOCHI.map((g) => g.id).sort(), 'ogni gioco del Palio è nel giro, una volta');
  const visti = new Map();
  for (let k = 0; k < 16; k++) {
    const giorno = new Date(Date.UTC(2026, 11, 20 + k, 12)).toISOString().slice(0, 10), tre = giroDelGiorno(giorno);
    assert.equal(new Set(tre.map((g) => g.id)).size, 3, `${giorno}: tre prove diverse`);
    for (const g of tre) visti.set(g.id, (visti.get(g.id) || 0) + 1);
  }
  assert.equal(visti.size, 16); assert.ok([...visti.values()].every((n) => n === 3), 'in sedici giorni ogni gioco torna tre volte');
  assert.deepEqual(giroDelGiorno('2026-12-25'), giroDelGiorno('2026-12-25'), 'uguale per tutti');
  assert.equal(giroDelGiorno('2026-12-01').length, 3, 'anche prima della prima edizione');

  const oggi = '2026-12-25', ieri = '2026-12-24', laltro = '2026-12-23';
  const fatte = (giorno, quante = 3) => giroDelGiorno(giorno).slice(0, quante).map((g) => ({ gioco: g.id, giorno, punti: 10 }));
  let s = statoGiro([], oggi);
  assert.equal(s.fatte, 0); assert.equal(s.prossima.id, giroDelGiorno(oggi)[0].id); assert.equal(filaDelGiro([], oggi), 0);
  s = statoGiro(fatte(oggi, 2), oggi);
  assert.equal(s.fatte, 2); assert.equal(s.completo, false); assert.equal(s.prossima.id, giroDelGiorno(oggi)[2].id);
  assert.equal(statoGiro(fatte(oggi), oggi).completo, true);
  assert.equal(filaDelGiro([...fatte(ieri), ...fatte(laltro)], oggi), 2, 'oggi non ancora fatto: la serie è quella fino a ieri');
  assert.equal(filaDelGiro([...fatte(oggi), ...fatte(ieri), ...fatte(laltro)], oggi), 3);
  assert.equal(filaDelGiro([...fatte(oggi), ...fatte(laltro)], oggi), 1, 'un giorno saltato spezza la serie');
  assert.equal(filaDelGiro([...fatte(ieri, 2)], oggi), 0);

  assert.match(rigaGiro(statoGiro(fatte(oggi, 1), oggi), 0), /Le prove di oggi: 1 su 3/);
  assert.match(rigaGiro(statoGiro(fatte(oggi), oggi), 3, '../', true), /fatte!.*3 giorni di fila/);
  const t = totale({});
  assert.match(passa('nessuno', t, statoGiro(fatte(oggi, 1), oggi)).testo, /^Prova di oggi: /);
  assert.equal(passa(giroDelGiorno(oggi)[2].id, t, statoGiro(fatte(oggi, 2), oggi)).testo.startsWith('Prova di oggi'), false, 'non rimanda al gioco in cui sei');
  assert.match(setteGiorni({ giorni: { [ieri]: 5 }, giorno: { data: oggi, record: 9 } }, oggi), /2 su 7/);
  assert.match(setteGiorni({ giorni: { [ieri]: 5 } }, oggi), /oggi ti aspetta/);
  assert.deepEqual(prossimoTitolo(120, [[0, 'A'], [100, 'B'], [300, 'C']]), { nome: 'C', mancano: 180 });
  assert.equal(prossimoTitolo(300, [[0, 'A'], [100, 'B'], [300, 'C']]), null);
});

test('la raccolta: si riempie di partita in partita, conta solo quello che esiste ancora', async () => {
  const { rigaRaccolta } = await import('../premi.js');
  const m = new Map(), deposito = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const a = archivio('prova-raccolta', deposito);
  assert.deepEqual(a.raccogli(['a', 'b', 'a']), { nuove: 2, prese: 2 });
  assert.deepEqual(a.raccogli(['b', 'c']), { nuove: 1, prese: 3 });
  assert.deepEqual(a.raccogli([]), { nuove: 0, prese: 3 });
  assert.deepEqual(a.leggi().raccolta, ['a', 'b', 'c']);
  assert.match(rigaRaccolta({ prese: 3, totale: 10, cosa: 'messaggi riconosciuti', nuove: 1 }), /3 su 10 messaggi riconosciuti\..*\+1/);
  assert.match(rigaRaccolta({ prese: 12, totale: 10, cosa: 'cose' }), /10 su 10 cose\. Raccolta completa!/);
});
