// Denuncia e querela: procedibilità reato per reato, termini, archiviazione, violenza, traccia, fonti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaDenuncia, procedibilita, termineQuerela, termineOpposizione, contestoViolenza, aggiungiMesi, testo, FONTI, VERIFICATO, FATTI } from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { traccia, oggetto } from '../src/documento.js';

const OGGI = { oggi: '2026-12-13' };
const p = (r) => procedibilita({ persona: 'adulto', ...r });
const v = (r) => valutaDenuncia({ persona: 'adulto', ...r }, OGGI);

test('senza il fatto serve un dato; ogni fatto dà un esito con fonti https', () => {
  assert.equal(v({}).verdetto.tono, 'dato');
  for (const [fatto] of FATTI) {
    const e = v({ fatto, data_conoscenza: '2026-12-01' });
    assert.ok(e.verdetto.titolo, fatto);
    assert.ok(e.procedibilita.esito, fatto);
    assert.ok(e.fonti.length > 0 && e.fonti.every((f) => f.url.startsWith('https://')), fatto);
    assert.ok(testo(e).includes('non un parere legale'), fatto);
  }
});

test('furto: a querela in strada; d\'ufficio in casa, con strappo, con destrezza su telefono e carte (624-bis), rapina', () => {
  assert.equal(p({ fatto: 'furto', furto_modo: 'strada' }).esito, 'querela');
  assert.equal(p({ fatto: 'furto', furto_modo: 'altro' }).esito, 'querela');
  assert.equal(p({ fatto: 'furto', furto_modo: 'casa' }).esito, 'ufficio');
  assert.equal(p({ fatto: 'furto', furto_modo: 'strappo' }).reato, 'furto_casa');
  const b = p({ fatto: 'furto', furto_modo: 'borseggio' });
  assert.equal(b.esito, 'ufficio');
  assert.equal(b.cautela, true, 'solo contanti: torna la querela, quindi conviene presentarla');
  assert.equal(p({ fatto: 'furto', furto_modo: 'rapina' }).reato, 'rapina');
  assert.equal(p({ fatto: 'furto', furto_modo: 'strada', persona: 'incapace' }).esito, 'ufficio', 'persona incapace per età o infermità (art. 624)');
});

test('truffa (art. 640 dopo il d.l. 48/2025): querela anche online; d\'ufficio con il finto pericolo; frode informatica con soldi trasferiti', () => {
  assert.equal(p({ fatto: 'truffa', truffa_tipo: 'raggiro', truffa_pericolo: false, truffa_debolezza: false }).esito, 'querela');
  assert.equal(p({ fatto: 'truffa', truffa_tipo: 'raggiro', truffa_pericolo: true }).esito, 'ufficio');
  const deb = p({ fatto: 'truffa', truffa_tipo: 'raggiro', truffa_debolezza: true });
  assert.equal(deb.esito, 'ufficio');
  assert.equal(deb.cautela, true, 'la minorata difesa la valuta il pubblico ministero');
  assert.equal(p({ fatto: 'truffa', truffa_tipo: 'accesso', accesso_soldi: true }).reato, 'frode_informatica');
  assert.equal(p({ fatto: 'truffa', truffa_tipo: 'accesso', accesso_soldi: true }).esito, 'ufficio');
  assert.equal(p({ fatto: 'truffa', truffa_tipo: 'accesso', accesso_soldi: false, accesso_identita: false }).esito, 'querela');
});

test('minaccia, percosse e lesioni: querela; d\'ufficio con armi, prognosi oltre 40 giorni, sanitari al lavoro', () => {
  assert.equal(p({ fatto: 'minacce', minaccia_modo: false }).esito, 'querela');
  assert.equal(p({ fatto: 'minacce', minaccia_modo: true }).esito, 'ufficio');
  assert.equal(p({ fatto: 'aggressione', ferite: 'nessuna' }).reato, 'percosse');
  assert.equal(p({ fatto: 'aggressione', ferite: 'nessuna' }).esito, 'querela');
  assert.equal(p({ fatto: 'aggressione', ferite: 'nessuna', sanitario: true }).esito, 'ufficio');
  assert.equal(p({ fatto: 'aggressione', ferite: 'lievi', aggressione_armi: false, sanitario: false }).esito, 'querela');
  assert.equal(p({ fatto: 'aggressione', ferite: 'lievi', aggressione_armi: true }).esito, 'ufficio');
  assert.equal(p({ fatto: 'aggressione', ferite: 'gravi' }).esito, 'ufficio');
  assert.equal(p({ fatto: 'aggressione', ferite: 'non_so' }).esito, 'dipende');
  assert.equal(p({ fatto: 'aggressione', ferite: 'lievi', autore: 'partner', ammonito: true }).esito, 'ufficio', 'già ammonito nella violenza domestica (d.l. 93/2013)');
});

test('danneggiamento: auto in strada a querela, edificio pubblico d\'ufficio, cosa privata senza violenza non è reato', () => {
  assert.equal(p({ fatto: 'danneggiamento', danno_cosa: 'strada' }).esito, 'querela');
  assert.equal(p({ fatto: 'danneggiamento', danno_cosa: 'pubblica' }).esito, 'ufficio');
  assert.equal(p({ fatto: 'danneggiamento', danno_cosa: 'privata', danno_violenza: true }).esito, 'querela');
  const civ = v({ fatto: 'danneggiamento', danno_cosa: 'privata', danno_violenza: false, data_conoscenza: '2026-12-01' });
  assert.equal(civ.procedibilita.esito, 'non_reato');
  assert.equal(civ.termine, null);
  assert.equal(civ.documento, null, 'niente querela da scrivere');
  assert.match(civ.verdetto.titolo, /illecito civile/);
});

test('diffamazione e ingiuria; violazione di domicilio; molestia', () => {
  assert.equal(p({ fatto: 'diffamazione', diffamazione_tipo: 'altri' }).esito, 'querela');
  assert.equal(p({ fatto: 'diffamazione', diffamazione_tipo: 'a_me' }).esito, 'non_reato');
  assert.equal(p({ fatto: 'domicilio', domicilio_violenza: 'no' }).esito, 'querela');
  assert.equal(p({ fatto: 'domicilio', domicilio_violenza: 'persone' }).esito, 'ufficio');
  assert.equal(p({ fatto: 'domicilio', domicilio_violenza: 'cose', domicilio_furto: true }).reato, 'furto_casa');
  assert.equal(p({ fatto: 'molestie' }).esito, 'querela');
});

test('termini: tre mesi; sei per stalking e immagini intime (612-bis e 612-ter, testo vigente); dodici per la violenza sessuale', () => {
  assert.equal(p({ fatto: 'furto', furto_modo: 'strada' }).mesi, 3);
  assert.equal(p({ fatto: 'stalking' }).mesi, 6);
  assert.equal(p({ fatto: 'immagini' }).mesi, 6);
  assert.equal(p({ fatto: 'violenza_sessuale' }).mesi, 12);
  assert.equal(p({ fatto: 'violenza_sessuale' }).irrevocabile, true);
  assert.equal(p({ fatto: 'violenza_sessuale', persona: 'minore' }).esito, 'ufficio');
  assert.equal(p({ fatto: 'stalking', persona: 'disabile' }).esito, 'ufficio');
  assert.equal(p({ fatto: 'stalking', ammonito: true }).esito, 'ufficio', 'autore già ammonito (d.l. 11/2009, art. 8, c. 4)');
  assert.equal(p({ fatto: 'stalking', minacce_gravi: true }).irrevocabile, true);
  assert.equal(p({ fatto: 'violenza_famiglia' }).esito, 'ufficio');
  assert.equal(p({ fatto: 'violenza_famiglia' }).mesi, null);
});

test('date: dal giorno della notizia, calendario comune (art. 14 c.p.), anche a fine mese e con l\'anno bisestile', () => {
  assert.equal(termineQuerela({ data_conoscenza: '2026-03-10' }, 3, '2026-03-11').scadenza, '2026-06-10');
  assert.equal(termineQuerela({ data_conoscenza: '2026-11-30' }, 3, '2026-12-01').scadenza, '2027-02-28');
  assert.equal(termineQuerela({ data_conoscenza: '2027-11-30' }, 3, '2027-12-01').scadenza, '2028-02-29');
  assert.equal(termineQuerela({ data_conoscenza: '2026-12-13' }, 12, '2026-12-13').scadenza, '2027-12-13');
  assert.equal(termineQuerela({}, 3), null);
  assert.equal(aggiungiMesi('2026-08-31', 6).toISOString().slice(0, 10), '2027-02-28');
  const scaduto = v({ fatto: 'furto', furto_modo: 'strada', data_conoscenza: '2026-08-01' });
  assert.equal(scaduto.verdetto.tono, 'no');
  assert.match(scaduto.verdetto.titolo, /1° novembre 2026/);
  const ok = v({ fatto: 'furto', furto_modo: 'strada', data_conoscenza: '2026-12-10' });
  assert.match(ok.verdetto.titolo, /10 marzo 2027/);
});

test('opposizione all\'archiviazione: 20 giorni, 30 per la violenza alla persona e il furto in casa; slitta se festivo (artt. 408 e 172 c.p.p.)', () => {
  const base = { presentata: true, avviso: true };
  assert.equal(termineOpposizione({ ...base, fatto: 'truffa', truffa_tipo: 'raggiro', data_avviso: '2026-12-01' }, '2026-12-13').scadenza, '2026-12-21');
  assert.equal(termineOpposizione({ ...base, fatto: 'aggressione', ferite: 'lievi', data_avviso: '2026-12-01' }, '2026-12-13').scadenza, '2026-12-31');
  assert.equal(termineOpposizione({ ...base, fatto: 'furto', furto_modo: 'casa', data_avviso: '2026-12-01' }, '2026-12-13').giorni, 30);
  // 20 giorni dal 5/12/2026 = 25/12, Natale, poi 26/12 Santo Stefano, 27/12 domenica: lunedì 28
  assert.equal(termineOpposizione({ ...base, fatto: 'truffa', data_avviso: '2026-12-05' }, '2026-12-13').scadenza, '2026-12-28');
  assert.equal(termineOpposizione({ ...base, avviso: false, fatto: 'truffa', data_avviso: '2026-12-05' }), null);
  const e = v({ fatto: 'truffa', truffa_tipo: 'raggiro', ...base, data_presentazione: '2026-05-02', data_avviso: '2026-12-01' });
  assert.ok(e.scadenze.some((s) => s.tipo === 'opposizione' && s.data === '2026-12-21'));
  assert.ok(e.scadenze.some((s) => s.tipo === 'info' && s.data === '2026-11-02' && s.gia), 'dopo sei mesi si può chiedere a che punto è (art. 335 c. 3-ter)');
});

test('violenza e stalking: sezione in testa con 112 e 1522, ammonimento, Codice rosso, ordini di protezione', () => {
  assert.equal(contestoViolenza({ fatto: 'stalking' }), true);
  assert.equal(contestoViolenza({ fatto: 'aggressione', autore: 'partner' }), true);
  assert.equal(contestoViolenza({ fatto: 'aggressione', autore: 'sconosciuto' }), false);
  assert.equal(contestoViolenza({ fatto: 'furto', autore: 'famiglia' }), false);
  const e = v({ fatto: 'aggressione', ferite: 'lievi', autore: 'partner', data_conoscenza: '2026-12-12' });
  assert.ok(e.violenza && e.protezione);
  const titoli = e.protezione.passi.map((x) => x.titolo).join(' | ');
  for (const t of ['112', '1522', 'ammonimento', 'Codice rosso', 'protezione']) assert.match(titoli, new RegExp(t, 'i'));
  assert.match(testo(e), /^Se sei in pericolo chiama il 112/);
  assert.equal(v({ fatto: 'furto', furto_modo: 'strada' }).protezione, null);
});

test('traccia della querela: fatti, domicilio per le notifiche, richiesta di punizione e di avviso dell\'archiviazione; denuncia per i reati d\'ufficio', () => {
  const r = { persona: 'adulto', fatto: 'danneggiamento', danno_cosa: 'strada', data_conoscenza: '2026-12-10', autore: 'ignoto', nome: 'Anna Bianchi', racconto: 'Ho trovato l\'auto rigata.' };
  const e = valutaDenuncia(r, OGGI);
  const html = traccia(r, e);
  assert.match(html, /querela/);
  assert.match(html, /153-bis/);
  assert.match(html, /chiede che si proceda penalmente e che i responsabili siano puniti/);
  assert.match(html, /408, comma 2/);
  assert.match(html, /persone al momento sconosciute/i);
  assert.match(html, /10 dicembre 2026/);
  assert.match(html, /campo-vuoto/, 'i campi mancanti restano da completare');
  const uff = valutaDenuncia({ persona: 'adulto', fatto: 'violenza_famiglia', autore: 'partner' }, OGGI);
  assert.equal(uff.documento.tipo, 'denuncia');
  assert.match(traccia({}, uff), /presenta <b>denuncia<\/b>/);
  assert.match(traccia({}, uff), /90-ter/, 'nei casi di violenza chiede gli avvisi sulla scarcerazione');
  assert.equal(oggetto({}, uff), 'Denuncia - Maltrattamenti contro familiari e conviventi');
});

test('domande: id unici, opzioni valide, numeri e testi con segnaposto realistici', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (['scelta', 'elenco'].includes(d.tipo)) assert.ok(d.opzioni.length > 1, d.id);
    if (d.segnaposto) assert.match(d.segnaposto, /^es\. /, d.id);
  }
});

test('fonti preparate: generate da dati/fonti.json, verificate il 13/12/2026, ogni regola con norma e https', () => {
  const grezze = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, '2026-12-13');
  assert.equal(grezze.verificato_il, VERIFICATO);
  assert.equal(Object.keys(FONTI.regole).length, grezze.regole.length);
  for (const r of grezze.regole) {
    const x = FONTI.regole[r.id];
    assert.ok(x && x.testo === r.testo && x.norma.url.startsWith('https://'), r.id);
  }
  assert.equal(FONTI.regole.cp124.mesi, 3);
  assert.equal(FONTI.regole.stalking.mesi, 6);
  assert.equal(FONTI.regole.violenza_sessuale.mesi, 12);
  assert.equal(FONTI.regole.archiviazione.giorni, 20);
  assert.equal(FONTI.regole.archiviazione.giorni_violenza, 30);
  assert.ok(grezze.robots['normattiva.it'] && grezze.robots['pariopportunita.gov.it']);
});
