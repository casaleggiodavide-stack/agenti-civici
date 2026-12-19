// I venti strumenti aggiunti la sera del 13/12/2026, per il server MCP: reversibilità, testamento,
// infortunio, denuncia, pignoramento, dati personali, documenti, TARI, separazione, residenza, nascita,
// mutuo, permesso di soggiorno, partita IVA, patrocinio, permessi edilizi, debiti, associazione,
// vicini, concorsi. Ogni tool chiama la funzione principale dello strumento e il suo testo(esito):
// niente regole copiate. Le lettere restano nella pagina dello strumento (il link è nella risposta).
// Per gli strumenti che dipendono dal Comune il tool riceve solo il codice ISTAT, mai un indirizzo.

import { readFileSync } from 'node:fs';
import { DOMANDE as D_REV } from '../reversibilita/src/domande.js';
import { valutaReversibilita, testo as tRev } from '../reversibilita/src/regole.js';
import { DOMANDE as D_TEST } from '../testamento/src/domande.js';
import { valutaTestamento, testo as tTest } from '../testamento/src/regole.js';
import { DOMANDE as D_INF } from '../infortunio/src/domande.js';
import { valutaInfortunio, testo as tInf } from '../infortunio/src/regole.js';
import { DOMANDE as D_DEN } from '../denuncia/src/domande.js';
import { valutaDenuncia, testo as tDen } from '../denuncia/src/regole.js';
import { DOMANDE as D_PIG } from '../pignoramento/src/domande.js';
import { valutaPignoramento, testo as tPig } from '../pignoramento/src/regole.js';
import { DOMANDE as D_PRIV } from '../privacy/src/domande.js';
import { valutaPrivacy, testo as tPriv } from '../privacy/src/regole.js';
import { DOMANDE as D_DOC } from '../documenti/src/domande.js';
import { valutaDocumenti, comuneDaRiga as comuneDoc, testo as tDoc } from '../documenti/src/regole.js';
import { DOMANDE as D_TARI } from '../tari/src/domande.js';
import { valutaTari, schedaComune, testo as tTari } from '../tari/src/regole.js';
import { DOMANDE as D_SEP } from '../separazione/src/domande.js';
import { valutaSeparazione, testo as tSep } from '../separazione/src/regole.js';
import { DOMANDE as D_RES } from '../residenza/src/domande.js';
import { cambioResidenza, comuneDaRiga as comuneRes, testo as tRes } from '../residenza/src/regole.js';
import { DOMANDE as D_NAS } from '../nascita/src/domande.js';
import { valutaNascita, testo as tNas } from '../nascita/src/regole.js';
import { DOMANDE as D_MUT } from '../mutuo/src/domande.js';
import { valutaMutuo, testo as tMut } from '../mutuo/src/regole.js';
import { DOMANDE as D_SOG } from '../soggiorno/src/domande.js';
import { valutaSoggiorno, testo as tSog } from '../soggiorno/src/regole.js';
import { DOMANDE as D_PIVA } from '../partita-iva/src/domande.js';
import { calcola as calcolaPiva, testo as tPiva } from '../partita-iva/src/regole.js';
import { voce as voceAteco, gruppoUnico } from '../partita-iva/src/ateco.js';
import { DOMANDE as D_PAT } from '../patrocinio/src/domande.js';
import { valutaPatrocinio, testo as tPat } from '../patrocinio/src/regole.js';
import { DOMANDE as D_EDI } from '../permessi-edilizi/src/domande.js';
import { valutaPermesso, testo as tEdi } from '../permessi-edilizi/src/regole.js';
import { DOMANDE as D_DEB } from '../debiti/src/domande.js';
import { valutaDebiti, testo as tDeb } from '../debiti/src/regole.js';
import { DOMANDE as D_ASS } from '../associazione/src/domande.js';
import { valutaAssociazione, comuneDa as comuneAss, testo as tAss } from '../associazione/src/regole.js';
import DATI_ASS from '../associazione/src/dati/comuni.js';
import { DOMANDE as D_VIC } from '../vicini/src/domande.js';
import { valutaVicini, testo as tVic } from '../vicini/src/regole.js';
import * as CONCORSI from '../concorsi/src/regole.js';
import { DOMANDE as D_CON } from '../concorsi/src/domande.js';

const SITO = 'https://casaleggiodavide-stack.github.io/agenti-civici/';
const AVVERTENZA = 'Informazioni basate su norme e dati pubblici verificati a dicembre 2026: non è un parere legale né una consulenza fiscale. Decide sempre l\'ente, il giudice o il professionista competente.';
const OGGI = { oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG, se diversa da oggi' } };
const ISTAT = { istat: { type: 'string', description: 'Codice ISTAT del Comune, 6 cifre (es. 015146 per Milano)' } };

const json = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const cache = {};
const una = (k, f) => (cache[k] ??= f());
const riga = (file, istat) => (istat ? una(file, () => json(file)).comuni.find((r) => r[0] === String(istat)) : null);

function comuneTari(istat) {
  const r = riga('../tari/dati/comuni.json', istat);
  if (!r) return null;
  const [cod, nome, sigla, regione] = r;
  let p = {};
  try { p = una(`tari-${sigla}`, () => json(`../tari/dati/p/${sigla}.json`)); } catch { p = {}; }
  return schedaComune({ istat: cod, nome, sigla, regione }, p[cod] || null, una('tari-confronto', () => json('../tari/dati/confronto.json')));
}

function partitaIva(a) {
  const r = { ...a };
  if (!r.gruppo && r.ateco) {
    const v = voceAteco(una('ateco', () => json('../partita-iva/dati/ateco.json')).voci, String(r.ateco));
    const g = gruppoUnico(v);
    if (g) r.gruppo = g;
  }
  return calcolaPiva(r, { oggi: a.oggi });
}

const senza = (domande, ...id) => domande.filter((d) => !id.includes(d.id));
const principale = (mod) => Object.entries(mod).find(([k, f]) => typeof f === 'function' && /^valuta/.test(k))?.[1];

// [nome tool, titolo, cartella, domande, calcolo(args), testo, descrizione, schema in più]
const ELENCO = [
  ['calcola_reversibilita', 'Pensione di reversibilità', 'reversibilita', D_REV, (a) => valutaReversibilita(a, { oggi: a.oggi }), tRev,
    'Pensione ai superstiti (reversibilità o indiretta): chi ha diritto tra coniuge, unito civilmente, ex coniuge con assegno, figli, genitori, fratelli; percentuali di legge (60, 80, 100%), importo lordo stimato, taglio per i redditi del superstite (Tabella F della legge 335/1995 con il trattamento minimo 2026), decorrenza, termini INPS e prescrizione dei ratei.'],
  ['fare_testamento', 'Fare testamento', 'testamento', D_TEST, (a) => valutaTestamento(a), tTest,
    'Dalla famiglia di chi vuole fare testamento: quote di legittima e quota disponibile (artt. 536-552 c.c.) confrontate con la successione senza testamento, esempio in euro su patrimonio e donazioni, se un lascito sta nel limite, forme del testamento e cosa rende nullo un olografo, conviventi, polizze vita, conti cointestati.'],
  ['infortunio_lavoro', 'Infortunio sul lavoro e malattia professionale', 'infortunio', D_INF, (a) => valutaInfortunio(a, { oggi: a.oggi }), tInf,
    'Infortunio sul lavoro, in itinere o malattia professionale: copertura INAIL per dipendenti, collaboratori, colf e badanti, studenti; avviso al datore e denuncia entro 2 giorni (5 per la malattia), indennità per i giorni a casa stimata (60% fino al 90° giorno, poi 75%), danno biologico (franchigia sotto il 6%, capitale, rendita dal 16%), opposizione in 60 giorni, revisione, prescrizione di 3 anni.'],
  ['denuncia_querela', 'Denuncia e querela', 'denuncia', D_DEN, (a) => valutaDenuncia(a, { oggi: a.oggi }), tDen,
    'Per chi ha subito un reato (furto, truffa, minacce, aggressione, danneggiamento, diffamazione, violazione di domicilio, stalking, violenza): se si procede d\'ufficio o a querela, entro quando presentarla (3, 6 o 12 mesi, con la data), dove, cosa scrivere, opposizione all\'archiviazione, diritti della persona offesa. Per violenza e stalking: 112 e 1522.'],
  ['cosa_possono_pignorare', 'Cosa possono pignorarmi', 'pignoramento', D_PIG, (a) => valutaPignoramento(a, { oggi: a.oggi }), tPig,
    'Quanto può pignorare un creditore privato, l\'Agenzia delle Entrate-Riscossione o chi aspetta il mantenimento su stipendio, pensione (minimo vitale 2026), conto corrente, casa, auto e beni in casa; quanto resta in euro, termini di precetto e opposizioni, conversione del pignoramento.'],
  ['dati_personali', 'I miei dati personali', 'privacy', D_PRIV, (a) => valutaPrivacy(a, { oggi: a.oggi }), tPriv,
    'Diritti sui propri dati personali (GDPR artt. 15-22): accesso, rettifica, cancellazione, opposizione, limitazione, portabilità, deindicizzazione dai motori di ricerca, telecamere del vicino, dati sanitari, violazioni di dati, foto di minori; a chi scrivere, un mese per la risposta (tre con la proroga), reclamo al Garante o ricorso al giudice.'],
  ['scadenze_documenti', 'Carta d\'identità, passaporto e patente', 'documenti', senza(D_DOC, 'nascita'),
    (a) => valutaDocumenti({ ...a, comune: comuneDoc(riga('../documenti/dati/comuni.json', a.istat)) }, { oggi: a.oggi }), tDoc,
    'Quando scadono carta d\'identità elettronica, passaporto e patente (anche al compleanno), da quando si rinnovano, costi esatti (CIE 16,79 euro più i diritti del Comune, passaporto 116,20 euro, patente), la carta di carta dopo il 3 agosto 2026, smarrimento e furto, viaggi dei minori e assenso dei genitori. Chiede l\'età, non la data di nascita.', ISTAT],
  ['quanto_pago_tari', 'Quanto pago di TARI', 'tari', D_TARI, (a) => valutaTari(a, { oggi: a.oggi, comune: comuneTari(a.istat) }), tTari,
    'TARI: il costo del servizio rifiuti per abitante del Comune (ISPRA 2024) accanto alla mediana dei Comuni simili, la stima della tassa solo con le tariffe della delibera, riduzioni, bonus sociale rifiuti ARERA, errori su metri quadri e occupanti, scadenze di ricorso, rimborso e cessazione.', ISTAT],
  ['separazione_divorzio', 'Separazione e divorzio', 'separazione', D_SEP, (a) => valutaSeparazione(a, { oggi: a.oggi }), tSep,
    'Per coppie sposate, unite civilmente o conviventi: le strade possibili (Comune, negoziazione assistita, tribunale), da quando si può chiedere il divorzio (6 o 12 mesi), costi certi con la fonte, criteri per figli, casa familiare e assegni senza cifre inventate. Se c\'è violenza indica il 1522.'],
  ['cambio_residenza', 'Cambio di residenza: chi avvisare', 'residenza', D_RES,
    (a) => cambioResidenza({ ...a, partenza: comuneRes(riga('../residenza/dati/comuni.json', a.istat_partenza)), arrivo: comuneRes(riga('../residenza/dati/comuni.json', a.istat_arrivo)) }, { oggi: a.oggi }), tRes,
    'Per chi trasloca: dichiarazione di residenza entro 20 giorni con la PEC dell\'anagrafe del Comune di arrivo, silenzio-assenso a 45 giorni, chi viene avvisato da solo (Agenzia delle Entrate, Motorizzazione, tessera elettorale) e chi va avvisato a mano (TARI entro 90 giorni, medico, utenze, banca, datore di lavoro, scuola), effetti su IMU, mutuo e addizionali.',
    { istat_partenza: { type: 'string', description: 'Codice ISTAT del Comune da cui parti' }, istat_arrivo: { type: 'string', description: 'Codice ISTAT del Comune in cui vai ad abitare' } }],
  ['calendario_nascita', 'Aspetto un bambino: congedi e aiuti', 'nascita', D_NAS, (a) => valutaNascita(a, { oggi: a.oggi }), tNas,
    'Dalla data presunta del parto (o dall\'ingresso in famiglia per adozione e affido) e dal lavoro dei genitori: congedo di maternità con flessibilità, paternità obbligatoria, congedo parentale fino ai 14 anni con i mesi all\'80%, riposi per allattamento, divieto di licenziamento, indennità stimate, domande INPS con le date, rinvio a Mi spetta per assegno unico e bonus.'],
  ['valuta_mutuo', 'Il mio mutuo', 'mutuo', D_MUT, (a) => valutaMutuo(a, { oggi: a.oggi }), tMut,
    'Mutuo casa: rata e piano di ammortamento, risparmio con la surroga a un tasso indicato da chi chiede, estinzione anticipata senza penali, rimborso della polizza, sospensione delle rate con il Fondo di solidarietà prima casa, TAEG confrontato con il tasso soglia dell\'usura del trimestre della firma (Banca d\'Italia), reclamo.'],
  ['permesso_soggiorno_cittadinanza', 'Permesso di soggiorno e cittadinanza', 'soggiorno', D_SOG, (a) => valutaSoggiorno(a, { oggi: a.oggi }), tSog,
    'Per cittadini stranieri in Italia: rinnovo del permesso (almeno 90 giorni prima), costi del kit postale, ricevuta, permesso UE di lungo periodo, reddito per il ricongiungimento familiare, da quando chiedere la cittadinanza per residenza o matrimonio (L. 91/1992 vigente), tempi, sollecito alla Prefettura della provincia.'],
  ['conti_partita_iva', 'Aprire la partita IVA: quanto pago', 'partita-iva', D_PIVA, partitaIva, tPiva,
    'Regime forfettario per una partita IVA individuale: reddito con il coefficiente del gruppo ATECO, imposta sostitutiva al 5% o al 15%, contributi INPS 2026 (gestione separata, artigiani, commercianti), netto, cause di esclusione, soglia di 85.000 euro, confronto con l\'IRPEF ordinaria, calendario di saldo e acconti.',
    { ateco: { type: 'string', description: 'Codice ATECO 2025 a sei cifre (es. 62.10.00), in alternativa al gruppo' } }],
  ['patrocinio_spese_stato', 'L\'avvocato pagato dallo Stato', 'patrocinio', D_PAT, (a) => valutaPatrocinio(a, { oggi: a.oggi }), tPat,
    'Patrocinio a spese dello Stato: reddito della famiglia confrontato con la soglia vigente (13.659,64 euro, più 1.032,91 per familiare nel penale), casi ammessi senza limiti di reddito, esclusioni, dove presentare l\'istanza (Consiglio dell\'ordine del Comune, giudice, commissioni di TAR e Corte tributaria).', ISTAT],
  ['titolo_edilizio', 'Che permesso serve per i lavori', 'permessi-edilizi', D_EDI, (a) => valutaPermesso(a), tEdi,
    'Che titolo edilizio serve per un lavoro in casa (attività libera, CILA, SCIA, permesso di costruire) secondo il d.P.R. 380/2001 con il «Salva casa», autorizzazione paesaggistica o della Soprintendenza, tempi del Comune, sanzioni, stato legittimo. I diritti di segreteria li fissa il Comune.'],
  ['valuta_debiti', 'Troppi debiti: come uscirne', 'debiti', D_DEB, (a) => valutaDebiti(a, { oggi: a.oggi }), tDeb,
    'Sovraindebitamento: conti del mese, le quattro strade del Codice della crisi (ristrutturazione dei debiti del consumatore, concordato minore, liquidazione controllata, esdebitazione dell\'incapiente) con cosa succede a casa e stipendio, il tribunale del circondario, il TAEG confrontato con il tasso soglia dell\'usura.', ISTAT],
  ['fondare_associazione', 'Fondare un\'associazione', 'associazione', D_ASS, (a) => valutaAssociazione(a, { oggi: a.oggi, comune: comuneAss(DATI_ASS, a.istat) }), tAss,
    'Per chi vuole fondare un comitato, un\'associazione non riconosciuta, un\'APS, un\'ODV o un\'associazione sportiva: quale forma serve, requisiti, iscrizione al RUNTS, costi per partire, regime fiscale, responsabilità per i debiti. Le bozze di atto costitutivo e statuto sono nella pagina.', ISTAT],
  ['liti_vicini', 'Liti con i vicini', 'vicini', D_VIC, (a) => valutaVicini(a, { oggi: a.oggi }), tVic,
    'Liti tra vicini: rumori e immissioni, alberi e siepi, costruzioni, vedute e luci, infiltrazioni, animali, telecamere, confini e passaggi, parcheggio. Distanze in metri dal codice civile, scadenze, se la mediazione è obbligatoria, chi decide (giudice di pace o tribunale).'],
  ['concorsi_pubblici', 'Concorsi pubblici', 'concorsi', D_CON, (a) => principale(CONCORSI)(a, { oggi: a.oggi }), CONCORSI.testo,
    'Concorsi pubblici: requisiti per partecipare, iscrizione a inPA, titoli di preferenza e riserve, accesso agli atti della propria prova, graduatoria e scorrimento, ricorso al TAR (60 giorni) o straordinario al Presidente della Repubblica (120 giorni) con le date calcolate.'],
];

/** Da un elenco di voci ai tool: schema() viene dal nucleo, per avere gli stessi argomenti dei questionari. */
export function daElenco(elenco, { schema }) {
  const tools = [], gestori = {};
  for (const [nome, titolo, cartella, domande, calcolo, testo, descrizione, extra = {}] of elenco) {
    tools.push({ name: nome, title: titolo, description: descrizione, inputSchema: schema(domande, { ...extra, ...OGGI }) });
    gestori[nome] = (args = {}) => {
      const esito = calcolo(args || {});
      const u = [...new Set((Array.isArray(esito?.fonti) ? esito.fonti : Object.values(esito?.fonti || {})).map((f) => (typeof f === 'string' ? f : f?.url)).filter((x) => /^https?:/.test(x || '')))];
      const righe = [testo(esito)];
      if (u.length && !righe[0].includes(u[0])) righe.push(`\nFonti: ${u.slice(0, 12).join(' ; ')}`);
      righe.push(`Strumento, con le lettere da completare: ${SITO}${cartella}/`, AVVERTENZA);
      return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: esito };
    };
  }
  return { tools, gestori };
}

export const schedeDa = (elenco) => elenco.map(([nome, titolo, cartella, , , , descrizione]) => [cartella, titolo, `${descrizione} Strumento: ${nome}.`]);
export const aggiungiVenti = ({ schema }) => daElenco(ELENCO, { schema });
export const SCHEDE_VENTI = schedeDa(ELENCO);
