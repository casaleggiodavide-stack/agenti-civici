// Sanità: cartella clinica, FSE, medico e pediatra, reclamo, danno da cure, DAT, cure nell'UE.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaSanita, testo, terminiCartella, compleanno, eta, difensore, CASI, FONTI, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-05';
const v = (s) => valutaSanita(s, { oggi: OGGI });
const date = (e) => Object.fromEntries(e.scadenze.map((s) => [s.titolo, s.data]));
const haFonte = (e, id) => e.fonti.some((f) => f.id === id);

test('cartella clinica: 7 giorni per i documenti e 30 per le integrazioni, dalla richiesta', () => {
  assert.deepEqual(terminiCartella('2026-11-20'), { consegna: '2026-11-27', integrazioni: '2026-12-20' });
  assert.equal(terminiCartella(''), null);
  const e = v({ caso: 'cartella', chi: 'io', struttura: 'pubblica', data_richiesta: '2026-11-20', ricevuto: 'no' });
  assert.equal(e.verdetto.tono, 'no');
  assert.match(e.verdetto.titolo, /27 novembre 2026/);
  assert.deepEqual(e.documento, { tipo: 'cartella', sollecito: true });
  assert.equal(date(e)['Il silenzio vale come rifiuto dell\'accesso'], '2026-12-20', 'L. 241/1990 art. 25 c. 4');
  const inTempo = v({ caso: 'cartella', chi: 'io', struttura: 'privata', data_richiesta: '2026-12-01' });
  assert.equal(inTempo.verdetto.tono, 'dato', 'manca la risposta su «ricevuto», ma i 7 giorni non sono passati');
  assert.match(inTempo.verdetto.titolo, /8 dicembre 2026/);
  assert.ok(!inTempo.scadenze.some((s) => /silenzio/.test(s.titolo)), 'il silenzio-rigetto vale solo per gli enti pubblici');
});

test('cartella clinica: prima copia gratis (Corte UE C-307/22) e regole per eredi, terzi e minori', () => {
  const e = v({ caso: 'cartella', chi: 'io', struttura: 'privata' });
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.documento.tipo, 'cartella');
  assert.ok(haFonte(e, 'cgue_prima_copia') && haFonte(e, 'cartella_7_30'));
  assert.ok(haFonte(v({ caso: 'cartella', chi: 'erede' }), 'deceduti'));
  assert.ok(haFonte(v({ caso: 'cartella', chi: 'terzo' }), 'terzi_cartella'));
  assert.ok(haFonte(v({ caso: 'cartella', chi: 'genitore' }), 'minori_rappresentanza'));
  const html = lettera({ chi: 'erede', nome: 'Anna Rossi', formato: 'digitale' }, e);
  assert.match(html, /C-307\/22/);
  assert.match(html, /2-terdecies/);
  assert.match(html, /campo-vuoto/, 'i dati mancanti restano da completare');
  assert.match(oggetto({}, e), /art\. 4, comma 2, L\. 24\/2017/);
});

test('FSE: delega da accettare entro 30 giorni e valida al massimo 3 anni', () => {
  const e = v({ caso: 'fse', fse_cosa: 'delega', data_delega: '2026-11-28' });
  const d = date(e);
  assert.equal(d['Ultimo giorno per accettare la delega'], '2026-12-28');
  assert.equal(d['La delega scade: rinnovala se serve'], '2029-11-28');
  assert.match(e.verdetto.titolo, /fino a 3 persone/);
  assert.ok(haFonte(e, 'fse_delega'));
});

test('FSE: accesso del genitore fino ai 18 anni, documento mancante dopo 5 giorni, oscuramento', () => {
  const m = v({ caso: 'fse', fse_cosa: 'minore', data_nascita_figlio: '2010-02-28' });
  assert.equal(date(m)['Compie 18 anni: il tuo accesso al suo FSE si spegne'], '2028-02-28');
  assert.equal(v({ caso: 'fse', fse_cosa: 'minore', data_nascita_figlio: '2008-01-01' }).verdetto.tono, 'no');
  const manca = v({ caso: 'fse', fse_cosa: 'manca_documento', data_prestazione_fse: '2026-11-20' });
  assert.equal(manca.verdetto.tono, 'no');
  assert.equal(date(manca)['Ultimo giorno per inserire il documento nel FSE'], '2026-11-25');
  assert.equal(manca.documento.tipo, 'integrazione_fse');
  const osc = v({ caso: 'fse', fse_cosa: 'oscurare' });
  assert.equal(osc.documento.tipo, 'oscuramento');
  assert.ok(haFonte(osc, 'fse_maggior_tutela'));
  assert.equal(v({ caso: 'fse' }).verdetto.tono, 'dato');
});

test('età e compleanni: 29 febbraio, prima e dopo il compleanno', () => {
  assert.equal(compleanno('2008-02-29', 18).toISOString().slice(0, 10), '2026-02-28');
  assert.equal(eta('2012-12-06', OGGI), 13, 'il compleanno è domani');
  assert.equal(eta('2012-12-05', OGGI), 14);
  assert.equal(eta('2027-01-01', OGGI), null, 'data futura');
});

test('pediatra: fino a 6 anni obbligatorio, da 6 a 14 si sceglie, a 14 si passa al medico, fino a 16 con malattia cronica', () => {
  const piccolo = v({ caso: 'medico', per_chi: 'figlio', data_nascita_figlio: '2022-03-15' });
  assert.match(piccolo.verdetto.titolo, /15 marzo 2028 serve il pediatra/);
  const medio = v({ caso: 'medico', per_chi: 'figlio', data_nascita_figlio: '2016-01-10' });
  assert.match(medio.verdetto.titolo, /Puoi scegliere/);
  assert.equal(date(medio)['Compie 14 anni: la ASL toglie il pediatra'], '2030-01-10');
  const cronico = v({ caso: 'medico', per_chi: 'figlio', data_nascita_figlio: '2012-06-10', condizione_cronica: true });
  assert.equal(cronico.verdetto.tono, 'forse');
  assert.match(cronico.verdetto.titolo, /10 giugno 2028/);
  assert.equal(cronico.documento.tipo, 'prolungamento');
  const senza = v({ caso: 'medico', per_chi: 'figlio', data_nascita_figlio: '2012-06-10', condizione_cronica: false });
  assert.equal(senza.verdetto.tono, 'no');
  assert.equal(senza.documento, null);
});

test('medico di famiglia: revoca immediata, ricusazione dal sedicesimo giorno, scelta temporanea di un anno', () => {
  const cambio = v({ caso: 'medico', per_chi: 'io', azione: 'cambiare', dove_vivi: 'residente' });
  assert.equal(cambio.verdetto.tono, 'si');
  assert.ok(haFonte(cambio, 'mmg_revoca') && haFonte(cambio, 'mmg_massimale'));
  assert.equal(FONTI.regole.mmg_massimale.massimale, 1500);
  const ric = v({ caso: 'medico', per_chi: 'io', azione: 'ricusato', data_ricusazione: '2026-12-01' });
  assert.equal(date(ric)['Da oggi il medico non ti segue più'], '2026-12-17');
  assert.match(ric.verdetto.titolo, /16 dicembre 2026/);
  const fuori = v({ caso: 'medico', per_chi: 'io', azione: 'scegliere', dove_vivi: 'domicilio', data_scelta: '2026-03-31' });
  assert.equal(date(fuori)['Scade la scelta temporanea: chiedi la proroga'], '2027-03-31');
});

test('reclamo: 15 giorni per presentarlo, 15 per la risposta, poi il difensore civico della Regione', () => {
  const prima = v({ caso: 'reclamo', data_fatto: '2026-11-25', regione: 'Toscana' });
  assert.equal(prima.verdetto.tono, 'si');
  assert.match(prima.verdetto.titolo, /10 dicembre 2026/);
  assert.equal(prima.documento.tipo, 'reclamo');
  const tardi = v({ caso: 'reclamo', data_fatto: '2026-11-10' });
  assert.equal(tardi.verdetto.tono, 'forse', 'oltre i 15 giorni si può presentare lo stesso');
  const senza = v({ caso: 'reclamo', data_fatto: '2026-11-10', data_reclamo: '2026-11-12', risposta: 'no', regione: 'Toscana', giorni_carta: 30 });
  assert.equal(date(senza)['Il direttore generale deve rispondere (15 giorni di legge)'], '2026-11-27');
  assert.equal(date(senza)['Termine della Carta dei servizi (30 giorni)'], '2026-12-12');
  assert.equal(senza.verdetto.tono, 'forse', 'passati i 15 giorni di legge, non ancora i 30 della Carta');
  assert.equal(v({ caso: 'reclamo', data_reclamo: '2026-11-12', risposta: 'no', regione: 'Toscana' }).verdetto.tono, 'no', 'senza Carta vale il termine di legge');
  assert.equal(senza.documento.tipo, 'difensore');
  const dif = difensore('Toscana');
  assert.equal(destinatario({ regione: 'Toscana' }, senza).pec, dif.pec);
  assert.ok(v({ caso: 'reclamo', regione: 'Sicilia' }).voci.some((x) => x.esito === 'no' && /non in carica/.test(x.titolo)));
  assert.ok(v({ caso: 'reclamo', motivo_reclamo: 'tempi' }).rimandi.some((r) => r.strumento === 'liste-attesa'));
});

test('danno da cure: prescrizione prudente 5 e 10 anni, interruzione, conciliazione di 6 mesi e 90 giorni', () => {
  const e = v({ caso: 'danno', data_cure: '2020-03-01', cartella_avuta: false });
  const d = date(e);
  assert.equal(d['Per prudenza: 5 anni per agire verso il singolo professionista'], '2025-03-01');
  assert.equal(d['Per prudenza: 10 anni per agire verso la struttura'], '2030-03-01');
  assert.ok(e.voci.some((x) => x.esito === 'no' && /5 anni/.test(x.titolo)));
  assert.equal(e.documento.tipo, 'cartella', 'il primo passo è avere la cartella');
  assert.equal(e.sobrio, true);
  const mora = v({ caso: 'danno', data_cure: '2020-03-01', data_messa_in_mora: '2024-06-01' });
  assert.equal(date(mora)['Per prudenza: 5 anni per agire verso il singolo professionista'], '2029-06-01');
  const atp = v({ caso: 'danno', data_cure: '2025-05-01', procedura: 'atp', data_deposito_ricorso: '2026-01-15', cartella_avuta: true });
  assert.equal(date(atp)['Finiscono i 6 mesi della consulenza tecnica preventiva'], '2026-07-15');
  assert.equal(date(atp)['Ultimo giorno per iniziare la causa salvando gli effetti della domanda'], '2026-10-13');
  assert.equal(atp.verdetto.tono, 'no');
  assert.equal(atp.documento, null);
  assert.equal(v({ caso: 'danno', data_cure: '2010-01-01' }).verdetto.tono, 'no');
  assert.ok(haFonte(e, 'azione_diretta') && haFonte(e, 'conciliazione'));
});

test('DAT: solo maggiorenni, modulo con fiduciario e Banca dati; rifiuto di un trattamento', () => {
  assert.equal(v({ caso: 'dat', dat_cosa: 'redigere', maggiorenne: false }).verdetto.tono, 'no');
  const e = v({ caso: 'dat', dat_cosa: 'redigere', maggiorenne: true, modo_dat: 'comune' });
  assert.equal(e.documento.tipo, 'dat');
  assert.ok(haFonte(e, 'dat_forma') && haFonte(e, 'dat_banca_dati'));
  const html = lettera({ tr_nutrizione: 'rifiuto', fiduciario_nome: 'Marco Bianchi' }, e);
  assert.match(html, /Nutrizione artificiale: non acconsento/);
  assert.match(html, /Marco Bianchi/);
  assert.match(html, /Banca dati nazionale/);
  assert.match(html, /Esente da bollo/);
  assert.equal(destinatario({ modo_dat: 'notaio' }, e).nome, 'Notaio');
  const r = v({ caso: 'dat', dat_cosa: 'rifiutare' });
  assert.equal(r.documento.tipo, 'rifiuto');
  assert.ok(haFonte(r, 'terapia_dolore'));
});

test('cure nell\'UE: autorizzazione in 30 giorni (15 se urgente), istanza al DG in 15, rimborso 60 + 60', () => {
  const aut = v({ caso: 'estero', estero_cosa: 'programmata', ricovero_notte: true, data_domanda_aut: '2026-11-01' });
  assert.equal(date(aut)['La ASL deve rispondere (30 giorni)'], '2026-12-01');
  assert.equal(aut.verdetto.tono, 'no', 'la ASL è in ritardo');
  const urg = v({ caso: 'estero', estero_cosa: 'programmata', ricovero_notte: true, data_domanda_aut: '2026-11-01', urgente: true });
  assert.equal(date(urg)['La ASL deve rispondere (15 giorni)'], '2026-11-16');
  const neg = v({ caso: 'estero', estero_cosa: 'programmata', ricovero_notte: true, data_domanda_aut: '2026-11-01', esito_aut: 'negata', data_diniego: '2026-11-20' });
  assert.equal(date(neg)['Ultimo giorno per l\'istanza al direttore generale'], OGGI);
  assert.equal(neg.verdetto.tono, 'forse', 'oggi è l\'ultimo giorno utile');
  assert.equal(neg.documento.tipo, 'istanza_dg');
  const rimb = v({ caso: 'estero', estero_cosa: 'programmata', ricovero_notte: false, data_prestazione: '2026-11-03', data_domanda_rimborso: '2026-11-10' });
  assert.equal(date(rimb)['Ultimo giorno per chiedere il rimborso alla ASL'], '2027-01-02');
  assert.equal(date(rimb)['La ASL deve pagare il rimborso'], '2027-01-09');
  assert.equal(v({ caso: 'estero', estero_cosa: 'programmata', ricovero_notte: false, data_prestazione: '2026-11-03' }).documento.tipo, 'rimborso_estero');
  assert.ok(haFonte(v({ caso: 'estero', estero_cosa: 'viaggio' }), 'team'));
});

test('ticket e tempi d\'attesa: solo il rimando agli altri strumenti', () => {
  assert.deepEqual(v({ caso: 'ticket' }).rimandi.map((r) => r.strumento), ['mi-spetta']);
  assert.deepEqual(v({ caso: 'attesa' }).rimandi.map((r) => r.strumento), ['liste-attesa']);
  assert.equal(v({}).verdetto.tono, 'dato');
  assert.equal(CASI.length, 9);
});

test('testo(): esito in testo semplice con date, fonti e avvertenza', () => {
  const t = testo(v({ caso: 'cartella', chi: 'io', struttura: 'pubblica', data_richiesta: '2026-11-20', ricevuto: 'no' }));
  assert.match(t, /I 7 giorni sono finiti il 27 novembre 2026/);
  assert.match(t, /normattiva\.it/);
  assert.match(t, /non un parere medico o legale/);
  assert.equal(testo(null), '');
});

test('ogni «serve un dato» porta a una domanda che esiste', () => {
  const ids = new Set(DOMANDE.map((d) => d.id));
  const scenari = [
    { caso: 'cartella' }, { caso: 'cartella', chi: 'io', data_richiesta: '2026-12-01' }, { caso: 'fse' }, { caso: 'fse', fse_cosa: 'delega' },
    { caso: 'fse', fse_cosa: 'minore' }, { caso: 'fse', fse_cosa: 'manca_documento' }, { caso: 'medico' }, { caso: 'medico', per_chi: 'figlio' },
    { caso: 'medico', per_chi: 'figlio', data_nascita_figlio: '2012-06-10' }, { caso: 'medico', per_chi: 'io' }, { caso: 'medico', per_chi: 'io', azione: 'ricusato' },
    { caso: 'medico', per_chi: 'io', dove_vivi: 'domicilio' }, { caso: 'reclamo' }, { caso: 'reclamo', data_fatto: '2026-11-01', data_reclamo: '2026-11-02' },
    { caso: 'danno' }, { caso: 'danno', procedura: 'atp' }, { caso: 'dat' }, { caso: 'dat', dat_cosa: 'redigere' }, { caso: 'estero' },
    { caso: 'estero', estero_cosa: 'programmata' }, { caso: 'estero', estero_cosa: 'programmata', ricovero_notte: true, data_domanda_aut: '2026-11-01', esito_aut: 'negata' },
  ];
  for (const s of scenari) {
    const e = v(s);
    for (const x of e.voci.filter((y) => y.dato)) assert.ok(ids.has(x.dato), `${s.caso}: domanda «${x.dato}» inesistente`);
    for (const f of e.fonti) assert.ok(f.url && f.titolo, `${s.caso}: fonte incompleta`);
    if (e.documento) assert.ok(lettera(s, e).length > 200, `${s.caso}: lettera ${e.documento.tipo} vuota`);
  }
});

test('dati preparati: fonti ufficiali con data, 21 difensori civici, modulo allineato a fonti.json', () => {
  assert.match(VERIFICATO, /^2026-\d\d-\d\d$/);
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length, 'rilanciare scripts/sanita-dati.py');
  for (const r of json.regole) {
    assert.ok(/normattiva\.it|gazzettaufficiale\.it|eur-lex\.europa\.eu|garanteprivacy\.it|sisac\.info/.test(r.norma.url), `${r.id}: fonte non ufficiale`);
    assert.equal(FONTI.regole[r.id].testo, r.testo, `${r.id}: modulo non aggiornato`);
  }
  assert.equal(FONTI.difensori.length, 21);
  assert.ok(FONTI.difensori.filter((d) => d.esiste && d.pec).length >= 15);
  assert.match(FONTI.garante_privacy.pec, /@pec\.gpdp\.it$/);
  assert.equal(FONTI.regole.cartella_7_30.giorni, 7);
  assert.equal(FONTI.regole.rimborso_termini.giorni, 60);
  assert.ok(json.non_letti.some((x) => /salute\.gov\.it/.test(x.fonte)), 'annotato il sito non letto');
});

test('nessun dato personale nelle risposte che finiscono nell\'indirizzo: la pagina non scrive l\'ancora', () => {
  const app = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
  assert.ok(!/location\.hash\s*=|scriviAncora|history\.(push|replace)State/.test(app));
  assert.ok(!/montaFoto/.test(app), 'niente lettura delle foto di documenti sanitari');
});
