// I dieci strumenti aggiunti il 13/12/2026, per il server MCP: 730, ISEE, telefonate commerciali,
// incidente stradale, colf e badanti, NASpI, comprare casa, auto, amministratore di sostegno, università.
// Ogni tool chiama la funzione principale dello strumento e il suo testo(esito): niente regole copiate.
// Le lettere restano nella pagina dello strumento (il link è nella risposta), con i campi da completare.

import { DOMANDE as D_730 } from '../dichiarazione/src/domande.js';
import { calcola as calcola730, testo as t730 } from '../dichiarazione/src/regole.js';
import { DOMANDE as D_ISEE } from '../isee/src/domande.js';
import { valutaIsee, testo as tIsee } from '../isee/src/regole.js';
import { DOMANDE as D_TEL } from '../telemarketing/src/domande.js';
import { valutaTelemarketing, testo as tTel } from '../telemarketing/src/regole.js';
import { DOMANDE as D_INC } from '../incidente/src/domande.js';
import { valutaIncidente, testo as tInc } from '../incidente/src/regole.js';
import { DOMANDE as D_COLF } from '../colf-badanti/src/domande.js';
import { calcolaCosto, testo as tColf } from '../colf-badanti/src/regole.js';
import { DOMANDE as D_NASPI } from '../naspi/src/domande.js';
import { valutaNaspi, testo as tNaspi } from '../naspi/src/regole.js';
import { DOMANDE as D_CASA } from '../comprare-casa/src/domande.js';
import { valutaAcquisto, testo as tCasa } from '../comprare-casa/src/regole.js';
import { DOMANDE as D_AUTO } from '../auto/src/domande.js';
import { valuta as valutaAuto, testo as tAuto } from '../auto/src/regole.js';
import { DOMANDE as D_ADS } from '../amministratore-sostegno/src/domande.js';
import { valutaSostegno, testo as tAds } from '../amministratore-sostegno/src/regole.js';
import { DOMANDE as D_UNI } from '../universita/src/domande.js';
import { valutaUniversita, testo as tUni } from '../universita/src/regole.js';

const SITO = 'https://casaleggiodavide-stack.github.io/agenti-civici/';
const AVVERTENZA = 'Informazioni basate su norme e dati pubblici verificati a dicembre 2026: non è un parere legale né una consulenza fiscale. Decide sempre l\'ente, il giudice o il professionista competente.';
const OGGI = { oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG, se diversa da oggi' } };

// [nome tool, titolo, cartella, domande, calcolo(args), testo, descrizione]
const ELENCO = [
  ['detrazioni_730', 'Il 730 senza perdere soldi', 'dichiarazione', D_730, (a) => calcola730(a), t730,
    'Le spese detraibili e deducibili della dichiarazione 2027 (redditi 2026) che si dimenticano più spesso: spese mediche oltre 129,11 euro, veterinario, scuola, università, nido, sport e musica dei figli, affitto, interessi del mutuo, assicurazioni, funerali, badante e colf, fondo pensione, donazioni, trasporti. Per ogni voce percentuale, tetto, pagamento tracciabile e documenti; stima della detrazione con i limiti oltre 75.000, 120.000 e 200.000 euro di reddito; scadenze del 730 e del Redditi. Importi in euro per anno.'],
  ['stima_isee', 'Il mio ISEE: stima e cosa cambia', 'isee', D_ISEE, (a) => valutaIsee(a, { oggi: a.oggi }), tIsee,
    'Stima dell\'ISEE ordinario e di quello per le prestazioni familiari (legge 199/2025) passo per passo: redditi, patrimonio mobiliare e immobiliare, titoli di Stato esclusi fino a 50.000 euro, casa di abitazione, scala di equivalenza. Dice quando conviene l\'ISEE corrente, cosa fare con difformità e omissioni, le scadenze, e quali aiuti di Mi spetta cambiano con la soglia. Non sostituisce la DSU.'],
  ['basta_telefonate', 'Basta telefonate e pubblicità', 'telemarketing', D_TEL, (a) => valutaTelemarketing(a, { oggi: a.oggi }), tTel,
    'Telefonate commerciali, chiamate registrate, SMS, email e posta indesiderata: iscrizione al Registro pubblico delle opposizioni (anche cellulari) con i 15 giorni per gli operatori, richiesta all\'azienda secondo il GDPR (origine del numero, opposizione, cancellazione, revoca del consenso) con il termine di un mese, reclamo gratuito al Garante privacy, divieto per luce e gas, numeri nascosti e spoofing secondo le delibere AGCOM. Se chiedono codici o soldi rimanda a e_una_truffa.'],
  ['incidente_stradale', 'Incidente stradale e assicurazione', 'incidente', D_INC, (a) => valutaIncidente(a, { oggi: a.oggi }), tInc,
    'Dopo un incidente stradale: cosa fare subito, quale procedura di risarcimento vale (diretto, ordinario, passeggero, veicolo estero, Fondo di garanzia vittime della strada), i 30, 60 o 90 giorni entro cui l\'assicurazione deve fare l\'offerta, i due anni di prescrizione, reclamo all\'assicurazione e all\'IVASS, Arbitro Assicurativo (operativo dal 15/1/2026), negoziazione assistita. Per le lesioni gravi indica un avvocato o un\'associazione.'],
  ['costo_colf_badante', 'Colf, badanti e baby sitter', 'colf-badanti', D_COLF, (a) => calcolaCosto(a, { oggi: a.oggi }), tColf,
    'Quanto costa un lavoratore domestico: minimi 2026 del contratto collettivo per livello, convivente o a ore, vitto e alloggio, contributi INPS e Cassa Colf 2026, tredicesima, TFR, ferie, preavviso, scadenze trimestrali dei contributi, deduzione e detrazione, prestazione universale per gli over 80.'],
  ['calcola_naspi', 'NASpI: quanto e per quanto', 'naspi', D_NASPI, (a) => valutaNaspi(a, { oggi: a.oggi }), tNaspi,
    'Indennità di disoccupazione NASpI (e DIS-COLL): requisiti (13 settimane in 4 anni, vincolo dopo le dimissioni dal 2025), importo con soglia e massimale INPS 2026, riduzione del 3% mese per mese dal sesto (ottavo dai 55 anni), durata, ultimo giorno per la domanda (68 giorni), NASpI anticipata, lavori brevi e redditi compatibili, con il piano mese per mese.'],
  ['comprare_casa_tasse', 'Comprare casa: tasse e controlli', 'comprare-casa', D_CASA, (a) => valutaAcquisto(a, { oggi: a.oggi }), tCasa,
    'Imposte dell\'acquisto di una casa con e senza agevolazione prima casa, da privato (registro sul valore catastale con il prezzo-valore) o da impresa (IVA), requisiti e scadenze dell\'agevolazione, credito d\'imposta per il riacquisto, Fondo di garanzia prima casa Consap, detrazione degli interessi del mutuo, controlli da fare prima del rogito.'],
  ['bollo_rc_revisione', 'Bollo, RC e revisione dell\'auto', 'auto', D_AUTO, (a) => valutaAuto(a), tAuto,
    'Bollo auto per Regione (tariffe 2026 per kW e classe Euro, superbollo, esenzione 2027 fino a 80 kW, elettriche, auto storiche, scadenza e prescrizione), RC auto (classe di merito CU, legge Bersani e RC familiare, malus, 15 giorni di tolleranza) e scadenza della revisione. Non chiede la targa.'],
  ['amministratore_sostegno', 'Amministratore di sostegno', 'amministratore-sostegno', D_ADS, (a) => valutaSostegno(a, { oggi: a.oggi }), tAds,
    'Quando serve l\'amministrazione di sostegno per una persona che non riesce più a curare i propri interessi, chi può chiederla, il giudice tutelare competente, costi, tempi, poteri, rendiconto e autorizzazioni. Il ricorso già scritto è nella pagina dello strumento, con i campi da completare.'],
  ['universita_tasse_borse', 'Università: tasse e borse di studio', 'universita', D_UNI, (a) => valutaUniversita(a, { oggi: a.oggi }), tUni,
    'Tasse di un\'università statale (no tax area fino a 22.000 euro di ISEE e tetti di legge), tassa regionale, borsa di studio 2026/27 con le soglie ISEE e ISPE e gli importi per fuori sede, pendolari e in sede, requisiti di merito, ente regionale del diritto allo studio con bando e scadenze, esclusione o revoca della borsa e termini per ricorrere, detrazioni per tasse e affitto.'],
];

/** I dieci tool: schema() viene dal nucleo, per avere gli stessi argomenti dei questionari. */
export function aggiungiDicembre({ schema }) {
  const tools = [], gestori = {};
  for (const [nome, titolo, cartella, domande, calcolo, testo, descrizione] of ELENCO) {
    tools.push({ name: nome, title: titolo, description: descrizione, inputSchema: schema(domande, OGGI) });
    gestori[nome] = (args = {}) => {
      const esito = calcolo(args || {});
      const u = [...new Set((Array.isArray(esito?.fonti) ? esito.fonti : Object.values(esito?.fonti || {})).map((f) => (typeof f === 'string' ? f : f?.url)).filter((x) => /^https?:/.test(x || '')))];
      const righe = [testo(esito)];
      if (u.length && !righe[0].includes(u[0])) righe.push(`\nFonti: ${u.join(' ; ')}`);
      righe.push(`Strumento, con le lettere da completare: ${SITO}${cartella}/`, AVVERTENZA);
      return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: esito };
    };
  }
  return { tools, gestori };
}

export const SCHEDE_DICEMBRE = ELENCO.map(([nome, titolo, cartella, , , , descrizione]) => [cartella, titolo, `${descrizione} Strumento: ${nome}.`]);
