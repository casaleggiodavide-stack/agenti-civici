// I dieci strumenti aggiunti il 19/12/2026, per il server MCP: busta paga, fondo pensione, malattia, RSA,
// iscrizioni a scuola, identità digitale, bolletta dell'acqua, crediti, lavori fatti male, strade.
// Ogni tool chiama la funzione principale dello strumento e il suo testo(esito): niente regole copiate.
// I campi liberi (nomi, indirizzi, descrizioni) non sono argomenti: restano nella pagina dello strumento.

import { readFileSync } from 'node:fs';
import { daElenco, schedeDa } from './strumenti-venti.js';
import { DOMANDE as D_BUSTA } from '../busta-paga/src/domande.js';
import { valutaBusta, preparaComune, testo as tBusta } from '../busta-paga/src/regole.js';
import { DOMANDE as D_TFR } from '../fondo-pensione/src/domande.js';
import { valutaTfr, testo as tTfr } from '../fondo-pensione/src/regole.js';
import { DOMANDE as D_MAL } from '../malattia/src/domande.js';
import { valutaMalattia, testo as tMal } from '../malattia/src/regole.js';
import { DOMANDE as D_RSA } from '../rsa/src/domande.js';
import { valutaAssistenza, testo as tRsa } from '../rsa/src/regole.js';
import { DOMANDE as D_ISC } from '../iscrizioni/src/domande.js';
import { valutaIscrizione, testo as tIsc } from '../iscrizioni/src/regole.js';
import { DOMANDE as D_ID } from '../identita-digitale/src/domande.js';
import { valutaIdentita, testo as tId } from '../identita-digitale/src/regole.js';
import { DOMANDE as D_ACQ } from '../acqua/src/domande.js';
import { valutaAcqua, schedaComune as schedaAcqua, testo as tAcq } from '../acqua/src/regole.js';
import { DOMANDE as D_CRE } from '../crediti/src/domande.js';
import { valutaCredito, testo as tCre } from '../crediti/src/regole.js';
import { DOMANDE as D_LAV } from '../lavori-fatti-male/src/domande.js';
import { valutaLavori, testo as tLav } from '../lavori-fatti-male/src/regole.js';
import { indicizza, stradeComune, testo as tStrade } from '../strade/src/regole.js';

const ISTAT = { istat: { type: 'string', description: 'Codice ISTAT del Comune, 6 cifre (es. 015146 per Milano)' } };
const json = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const cache = {};
const una = (k, f) => (cache[k] ??= f());
const riga = (strumento, istat) => (istat ? una(strumento, () => json(`../${strumento}/dati/comuni.json`)).comuni.find((r) => r[0] === String(istat)) : null);
/** Solo scelte, numeri, date e sì/no: i campi scritti a mano restano nella pagina. */
const chiuse = (domande) => domande.filter((d) => d.tipo !== 'testo' && d.tipo !== 'area');

function comuneTasse(istat) {
  const r = riga('tasse', istat);
  if (!r) return null;
  const scheda = una(`tasse-${r[2]}`, () => json(`../tasse/dati/p/${r[2]}.json`))[r[0]] || null;
  return preparaComune(una('tasse-stato', () => json('../tasse/dati/stato.json')), r, scheda);
}
function comuneAcqua(istat) {
  const r = riga('acqua', istat);
  return r ? schedaAcqua(r, una('acqua-confronto', () => json('../acqua/dati/confronto.json'))) : null;
}
function iscrizione({ mese_nascita: mese, ...a }) {
  const r = riga('iscrizioni', a.istat);
  const s = { ...a, ...(/^\d{4}-\d{2}$/.test(mese || '') ? { nascita: `${mese}-15` } : {}) };
  return valutaIscrizione(s, { oggi: a.oggi, comune: r ? { istat: r[0], nome: r[1], sigla: r[2], regione: r[3], scuole: r[4] } : null });
}
/** Gli incidenti del Comune. Esportata: la usano anche i test. */
export function strade({ istat } = {}) {
  const comuni = una('strade-comuni', () => json('../strade/dati/comuni.json')), confronto = una('strade-confronto', () => json('../strade/dati/confronto.json'));
  const r = comuni.comuni.find((c) => c.includes(String(istat || '')));
  const sigla = r ? indicizza(comuni, confronto).righe.find((x) => x.istat === String(istat))?.sigla : null;
  const province = sigla ? { [sigla]: una(`strade-${sigla}`, () => json(`../strade/dati/p/${sigla}.json`)) } : {};
  return stradeComune(indicizza(comuni, confronto, province), istat);
}

// [nome tool, titolo, cartella, domande, calcolo(args), testo, descrizione, schema in più]
const ELENCO = [
  ['leggi_busta_paga', 'Leggo la mia busta paga', 'busta-paga', chiuse(D_BUSTA), (a) => valutaBusta(a, { comune: comuneTasse(a.istat) }), tBusta,
    'Dal lordo al netto della busta paga 2026, voce per voce: contributi INPS, IRPEF, detrazioni, taglio del cuneo, trattamento integrativo, addizionali del Comune, rateo del TFR; quanto resta di un aumento lordo; controllo delle voci di una busta con le possibili spiegazioni delle differenze.', ISTAT],
  ['tfr_o_fondo_pensione', 'TFR: in azienda o nel fondo pensione', 'fondo-pensione', chiuse(D_TFR), (a) => valutaTfr(a, { oggi: a.oggi }), tTfr,
    'Scelta sul TFR: entro quando decidere e cosa succede con il silenzio (regole dal 1° luglio 2026), confronto in euro tra TFR in azienda e fondo con le ipotesi di chi chiede, costi e rendimenti medi COVIP, contributo del datore, anticipi, riscatti, RITA, trasferimento. Non consiglia fondi e non è consulenza finanziaria.'],
  ['malattia_lavoro', 'Malattia: visite fiscali e stipendio', 'malattia', chiuse(D_MAL), (a) => valutaMalattia(a, { oggi: a.oggi }), tMal,
    'Lavoratore malato: certificato, orari ed esenzioni delle visite fiscali, assenza da giustificare, stima dell\'indennità (INPS, pubblico, colf, Gestione separata), conto del periodo di comporto, congedo e permessi della legge 106/2025, malattia in ferie, del figlio, all\'estero.'],
  ['genitore_non_autosufficiente', 'Un genitore non autosufficiente: casa o RSA', 'rsa', chiuse(D_RSA), (a) => valutaAssistenza(a, { oggi: a.oggi }), tRsa,
    'Anziano non autosufficiente: da dove si comincia (Punto unico di accesso, valutazione), aiuti a casa, accompagnamento, Prestazione universale, quota sanitaria e quota sociale della retta RSA, integrazione del Comune con l\'ISEE sociosanitario, richieste di soldi ai figli, detrazioni.'],
  ['iscrivere_figlio_scuola', 'Iscrivere i figli a scuola e al nido', 'iscrizioni', chiuse(D_ISC), iscrizione, tIsc,
    'Iscrizione a nido, infanzia, primaria, medie e superiori per il 2027/28: a quale scuola in base al mese di nascita o alla classe, anticipo, finestra delle domande, scuola piena, alunni stranieri, disabilità, vaccini, nulla osta, contributo volontario, tasse scolastiche, bonus nido 2026.',
    { ...ISTAT, mese_nascita: { type: 'string', description: 'Mese di nascita del figlio, AAAA-MM (basta il mese, non il giorno)' } }],
  ['identita_digitale', 'SPID, CIE e PEC: quale mi serve', 'identita-digitale', chiuse(D_ID), (a) => valutaIdentita(a, { oggi: a.oggi }), tId,
    'Quale identità digitale serve (SPID, carta d\'identità elettronica, CNS, IT-Wallet, PEC, domicilio digitale, firma), come averla o recuperarla, gestori SPID a confronto, deleghe per aiutare un familiare, minori, SPID attivato da altri, ufficio che non accetta SPID o CIE.'],
  ['bolletta_acqua', 'La bolletta dell\'acqua', 'acqua', chiuse(D_ACQ), (a) => valutaAcqua(a, { oggi: a.oggi, comune: comuneAcqua(a.istat) }), tAcq,
    'Bolletta dell\'acqua con le regole ARERA: consumo normale o anomalo, perdita nascosta, consumi vecchi prescritti in due anni, morosità e limitazione, rate, bonus sociale idrico, depurazione non dovuta, indennizzi automatici per i ritardi del gestore, conciliazione; perdite di rete e gestori del Comune.', ISTAT],
  ['valuta_credito', 'Mi devono dei soldi', 'crediti', chiuse(D_CRE), (a) => valutaCredito(a, { oggi: a.oggi }), tCre,
    'Credito non pagato (prestito, fattura, caparra, vendita, lavoro occasionale, sentenza): prescrizione con le interruzioni, interessi legali e di mora, prove, strada e costi (messa in mora, mediazione, giudice di pace, decreto ingiuntivo, esecuzione), crediti verso la pubblica amministrazione.'],
  ['lavori_fatti_male', 'Ditte e artigiani: lavori fatti male', 'lavori-fatti-male', chiuse(D_LAV), (a) => valutaLavori(a, { oggi: a.oggi }), tLav,
    'Lavori in casa andati male: termini per denunciare difetti (60 o 8 giorni, 10 anni per i gravi difetti), ritardi e cantiere fermo, acconto e ditta sparita, prezzo salito rispetto al preventivo, dichiarazione di conformità, recesso, mediazione e giudice; lista di controllo prima di firmare.'],
  ['incidenti_stradali_comune', 'Le strade del mio Comune sono sicure?', 'strade', [], strade, tStrade,
    'Incidenti stradali con lesioni di un Comune (ISTAT): incidenti, morti e feriti per anno, confronto prudente con la mediana dei Comuni simili, tendenza, strade urbane ed extraurbane, proventi delle multe e come la legge chiede di spenderli.', ISTAT],
];

export const aggiungiNatale = ({ schema }) => daElenco(ELENCO, { schema });
export const SCHEDE_NATALE = schedeDa(ELENCO);
