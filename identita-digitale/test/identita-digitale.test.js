import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaIdentita, tabellaGestori, ordinaGestori, canone, livelloCie, piuMesi, testo, FONTI, GESTORI, CESSATI, OBIETTIVI, VERIFICATO } from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, oggetto, TITOLI, DESTINATARI } from '../src/documento.js';

const oggi = { oggi: '2026-12-19' };
const v = (r) => valutaIdentita(r, oggi);

test('ogni obiettivo dà un verdetto, fonti con indirizzo e testo semplice', () => {
  for (const [o] of OBIETTIVI) {
    const e = v({ obiettivo: o });
    assert.ok(e.verdetto.titolo && e.verdetto.testo, o);
    for (const f of e.fonti) assert.match(f.url, /^https:\/\//, o);
    assert.ok(testo(e).includes(e.verdetto.titolo));
    assert.ok(!/undefined|null|NaN/.test(testo(e)), o);
  }
  assert.equal(v({}).verdetto.tono, 'dato');
  assert.equal(v({ obiettivo: 'inventato' }).obiettivo, null);
});

test('servizi: con la CIE e un cellulare semplice basta il livello 2 via SMS', () => {
  const e = v({ obiettivo: 'servizi', cie: true, spid: false, telefono: 'semplice' });
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.strumenti[0].id, 'cie');
  assert.match(e.verdetto.testo, /SMS/);
  assert.equal(e.gestori, false);
});

test('servizi: il livello della CIE dipende da telefono e lettore', () => {
  assert.equal(livelloCie({ telefono: 'nfc' }), 'tre');
  assert.equal(livelloCie({ telefono: 'no_nfc' }), 'due');
  assert.equal(livelloCie({ telefono: 'nessuno' }), 'nessuno');
  assert.equal(livelloCie({ telefono: 'nessuno', lettore: true }), 'tre');
  assert.equal(livelloCie({}), 'dato');
});

test('servizi: senza cellulare niente SPID, compaiono lettore e deleghe', () => {
  const e = v({ obiettivo: 'servizi', cie: false, documento: true, telefono: 'nessuno' });
  assert.equal(e.strumenti.find((s) => s.id === 'spid').esito, 'no');
  assert.ok(e.strumenti.some((s) => s.id === 'pgd'));
});

test('servizi: straniero con il solo permesso di soggiorno, prima la CIE', () => {
  const e = v({ obiettivo: 'servizi', dove: 'straniero', cie: false, documento: false, telefono: 'nfc' });
  assert.match(e.verdetto.titolo, /Prima la carta/);
  assert.equal(e.strumenti.find((s) => s.id === 'spid').esito, 'no');
  assert.ok(e.avvisi.some((a) => /eIDAS/.test(a)));
});

test('servizi: all\'estero consolato per la CIE e gestori con area estera per SPID', () => {
  const e = v({ obiettivo: 'servizi', dove: 'estero', cie: false, documento: true, spid: false, telefono: 'nfc' });
  assert.match(testo(e), /consolato/);
  assert.match(testo(e), /TIM id non li accetta/);
});

test('canone: Poste gratis da 75 anni e per chi vive all\'estero, 6 euro per gli altri', () => {
  const poste = GESTORI.find((g) => g.id === 'poste');
  assert.equal(canone(poste, { eta: 74 }), 6);
  assert.equal(canone(poste, { eta: 75 }), 0);
  assert.equal(canone(poste, { dove: 'estero' }), 0);
  assert.equal(canone(poste, {}), 6);
  assert.equal(canone(GESTORI.find((g) => g.id === 'lepida')), null);
  assert.match(v({ obiettivo: 'paga', gestore: 'poste', eta: 80 }).verdetto.titolo, /gratuito/);
  assert.equal(v({ obiettivo: 'paga', gestore: 'poste', eta: 58 }).verdetto.tono, 'forse');
});

test('tabella: ordine alfabetico, il canone che non si sa va sempre in fondo', () => {
  const t = tabellaGestori({ gestore: 'tim' });
  assert.equal(t.length, GESTORI.length);
  assert.deepEqual(t.map((g) => g.nome), [...t.map((g) => g.nome)].sort((a, b) => a.localeCompare(b, 'it')));
  assert.equal(t.filter((g) => g.mio).length, 1);
  for (const giu of [false, true]) {
    const o = ordinaGestori(t, 'canone_mio', giu).map((g) => g.canone_mio);
    const primo = o.indexOf(null);
    assert.ok(primo > 0 && o.slice(primo).every((x) => x === null), JSON.stringify(o));
    const noti = o.slice(0, primo);
    assert.deepEqual(noti, [...noti].sort((a, b) => (giu ? b - a : a - b)));
  }
});

test('clonato: 30 giorni dalla sospensione per la denuncia, un mese per la risposta sui dati', () => {
  const e = v({ obiettivo: 'clonato', clonato_cosa: 'attivato', data_sospensione: '2026-12-15', data_lettera: '2027-01-31' });
  assert.equal(e.subito, true);
  assert.deepEqual(e.scadenze.map((s) => s.data), ['2027-01-14', '2027-02-28']);
  assert.equal(e.scadenze[0].giorniMancanti, 26);
  assert.deepEqual(e.lettere, ['disconoscimento', 'reclamo']);
  assert.equal(v({ obiettivo: 'clonato', data_sospensione: '2026-11-01' }).scadenze[0].scaduta, true);
});

test('clonato: con la CIE rubata prima il blocco della carta, niente lettera al gestore SPID', () => {
  const e = v({ obiettivo: 'clonato', clonato_cosa: 'cie' });
  assert.match(e.verdetto.titolo, /800 098558/);
  assert.deepEqual(e.lettere, []);
});

test('più mesi: a fine mese vale l\'ultimo giorno', () => {
  assert.equal(piuMesi('2027-01-31', 1), '2027-02-28');
  assert.equal(piuMesi('2028-01-31', 1), '2028-02-29');
  assert.equal(piuMesi('2026-12-19', 1), '2027-01-19');
});

test('gestore che chiude: avviso 60 giorni prima; TeamSystem è già chiuso', () => {
  const e = v({ obiettivo: 'chiude', gestore: 'aruba', data_chiusura: '2027-03-31' });
  assert.equal(e.scadenze[0].data, '2027-03-31');
  assert.ok(e.avvisi.some((a) => a.includes('30 gennaio 2027')), e.avvisi.join('\n'));
  const t = v({ obiettivo: 'chiude', gestore: 'teamsystem' });
  assert.equal(t.verdetto.tono, 'no');
  assert.match(t.verdetto.titolo, /17 dicembre 2026/);
  assert.match(v({ obiettivo: 'paga', gestore: 'teamsystem' }).verdetto.titolo, /non funziona più/);
  assert.ok(!GESTORI.some((g) => CESSATI.some((c) => c.id === g.id)));
});

test('rifiuto: obbligo per le amministrazioni, dubbio per i servizi pubblici, nessun obbligo per i privati', () => {
  assert.equal(v({ obiettivo: 'rifiuto', ente_tipo: 'pa', accetta: 'solo_cie' }).verdetto.tono, 'si');
  assert.deepEqual(v({ obiettivo: 'rifiuto', ente_tipo: 'pa', accetta: 'solo_cie' }).lettere, ['difensore']);
  assert.equal(v({ obiettivo: 'rifiuto', ente_tipo: 'servizio', accetta: 'solo_spid' }).verdetto.tono, 'forse');
  const p = v({ obiettivo: 'rifiuto', ente_tipo: 'privato', accetta: 'solo_spid' });
  assert.equal(p.verdetto.tono, 'no');
  assert.deepEqual(p.lettere, []);
  assert.equal(v({ obiettivo: 'rifiuto' }).verdetto.tono, 'dato');
});

test('figlio: le soglie di 5, 14 e 18 anni', () => {
  const titolo = (n) => v({ obiettivo: 'figlio', eta_figlio: n }).verdetto;
  assert.equal(titolo(4).tono, 'no');
  assert.match(titolo(5).titolo, /solo per i servizi online della scuola/);
  assert.match(titolo(13).titolo, /solo per i servizi online della scuola/);
  assert.match(titolo(14).titolo, /anche per servizi diversi/);
  assert.match(titolo(17).titolo, /anche per servizi diversi/);
  assert.match(titolo(18).titolo, /da solo/);
  assert.equal(titolo(undefined).tono, 'dato');
});

test('INAD: sconsigliata a chi non guarda la casella', () => {
  assert.equal(v({ obiettivo: 'comunicare', scopo_pec: 'sempre', controllo_pec: false }).verdetto.tono, 'no');
  assert.equal(v({ obiettivo: 'comunicare', scopo_pec: 'sempre', controllo_pec: true }).verdetto.tono, 'si');
  assert.match(v({ obiettivo: 'comunicare', scopo_pec: 'una' }).verdetto.titolo, /senza iscriverla/);
});

test('aiutare: la videochiamata compare da 65 anni, il modulo AA09 se non può muoversi', () => {
  const t = (n, m) => testo(v({ obiettivo: 'aiutare', eta_aiutato: n, ha_identita: false, si_muove: m }));
  assert.match(t(65, true), /avendo almeno 65 anni/);
  assert.doesNotMatch(t(64, true), /avendo almeno 65 anni/);
  assert.match(t(82, false), /certificato del medico/);
});

test('codici: PUK senza contatti in Comune, con contatti dall\'app', () => {
  assert.match(v({ obiettivo: 'codici', perso: 'puk', contatti: false }).verdetto.titolo, /qualsiasi Comune/);
  assert.match(v({ obiettivo: 'codici', perso: 'puk', contatti: true }).verdetto.titolo, /48 ore/);
  assert.equal(v({ obiettivo: 'codici', perso: 'puk', contatti: 'non_so' }).verdetto.tono, 'forse');
});

test('lettere: i dati entrano con i caratteri protetti, i campi vuoti restano segnati', () => {
  for (const tipo of Object.keys(TITOLI)) {
    const h = lettera(tipo, { nome: '<b>Anna</b>', gestore: 'poste', ente: 'Comune di Prova' });
    assert.ok(h.includes('&lt;b&gt;Anna'), tipo);
    assert.ok(h.includes('campo-vuoto'), tipo);
    assert.ok(!/undefined|null|Polpo/.test(h), tipo);
    assert.ok(oggetto(tipo, {}) && DESTINATARI[tipo]);
  }
  assert.match(lettera('disconoscimento', { gestore: 'poste' }), /Poste Italiane S\.p\.A\./);
  assert.match(lettera('disconoscimento', { clonato_cosa: 'usato' }), /è stata usata da altri/);
  assert.match(lettera('difensore', { ente_tipo: 'pa', accetta: 'solo_spid' }), /64, commi 2-quater e 3-bis/);
  assert.match(lettera('reclamo', { motivo_reclamo: 'chiusura' }), /60 giorni/);
});

test('domande: id unici, sezioni esistenti, segnaposto nei numeri, nessun codice segreto chiesto', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (d.tipo === 'numero') assert.match(d.segnaposto, /^es\. \d/, d.id);
    if (['testo', 'area'].includes(d.tipo)) assert.doesNotMatch(d.etichetta, /PIN|PUK|password/i, d.id);
  }
});

test('dati: fonti e gestori completi, nello stesso stato di fonti.json', () => {
  const j = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(j.verificato_il, VERIFICATO);
  assert.equal(j.regole.length, Object.keys(FONTI).length);
  assert.deepEqual(j.gestori, GESTORI);
  assert.equal(GESTORI.length, 11);
  for (const g of GESTORI) {
    assert.match(g.letto, /^\d{4}-\d\d-\d\d$/);
    assert.ok(g.canone === null || (g.canone >= 0 && g.canone < 30), g.id);
    assert.ok([2, 3].includes(g.livelli) && g.canone_testo && g.riconoscimento && g.assistenza, g.id);
    const netto = g.canone_testo.match(/^(\d+),(\d\d) € \+ IVA/);
    if (netto) assert.ok(Math.abs(Number(`${netto[1]}.${netto[2]}`) * 1.22 - g.canone) < 0.011, g.id);
  }
});
