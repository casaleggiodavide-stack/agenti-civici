// Server MCP del Polpo civico, senza dipendenze: mette a disposizione di un
// assistente AI le stesse regole degli strumenti,
// così risponde con norme e scadenze verificate invece che a memoria.
// Questo file è il nucleo, uguale per tutti i trasporti: server.js lo espone
// su stdio (app desktop e riga di comando), http.js via internet (connettori
// remoti degli assistenti). Nessun dato viene salvato o registrato.

import { valuta as valutaPrestazioni, PRESTAZIONI } from '../mi-spetta/src/motore.js';
import { NOME_REGIONE } from '../mi-spetta/src/situazione.js';
import { DOMANDE as D_SPETTA, CONDIZIONI_18_21 } from '../mi-spetta/src/situazione.js';
import { valuta as valutaMulta } from '../faccio-ricorso/src/regole.js';
import { DOMANDE as D_MULTA } from '../faccio-ricorso/src/domande.js';
import { ricorsoPrefetto, ricorsoGiudiceDiPace } from '../faccio-ricorso/src/documento.js';
import { valuta as valutaAccesso } from '../chiedo-gli-atti/src/regole.js';
import { DOMANDE as D_ATTI } from '../chiedo-gli-atti/src/domande.js';
import { richiesta, riesame, ricorso, sostitutivo } from '../chiedo-gli-atti/src/documenti.js';
import { indicizza, cerca } from '../chiedo-gli-atti/src/enti.js';
import DATI_ENTI from '../chiedo-gli-atti/src/dati/enti.js';
import { valuta as valutaReclamo } from '../mi-rimborsano/src/regole.js';
import { DOMANDE as D_RECLAMI } from '../mi-rimborsano/src/domande.js';
import { lettera } from '../mi-rimborsano/src/documento.js';
import { readFileSync } from 'node:fs';
import { valuta as valutaGaranzia } from '../garanzia/src/regole.js';
import { DOMANDE as D_GAR } from '../garanzia/src/domande.js';
import { lettera as letteraGar, destinatario as destGar } from '../garanzia/src/documento.js';
import { valuta as valutaAttesa } from '../liste-attesa/src/regole.js';
import { DOMANDE as D_ATT } from '../liste-attesa/src/domande.js';
import { lettera as letteraAtt, destinatario as destAtt } from '../liste-attesa/src/documento.js';
import { valuta as valutaTruffa } from '../truffe/src/regole.js';
import { DOMANDE as D_TRU } from '../truffe/src/domande.js';
import { sitiPubblici } from '../truffe/src/segnali.js';
import { indicizza as indicizzaRaccolta, cerca as cercaRaccolta, scheda as schedaRaccolta, testo as testoRaccolta, DIRITTI as DIRITTI_RACCOLTA } from '../raccolta/src/regole.js';
import DATI_RACCOLTA from '../raccolta/src/dati/raccolta.js';
import { controlli as controlliBilancio, ripartizione, entrate as entrateBilancio, FONTI as FONTI_BILANCIO } from '../bilancio-comune/src/spiegazioni.js';
import { INDICATORI, livello, PAROLE_LIVELLO, procedure, FONTI as FONTI_APPALTI } from '../appalti/src/indicatori.js';
import { cercaIn } from '../comune/schede.js';
import { cerca as cercaPratica, trova as trovaPratica } from '../navigatore/src/cerca.js';
import { PRATICHE } from '../navigatore/src/pratiche.js';
import { valuta as valutaSegnalazione } from '../segnalazioni/src/regole.js';
import { DOMANDE as D_SEGN } from '../segnalazioni/src/domande.js';
import { documento as docSegnalazione } from '../segnalazioni/src/documento.js';
import { valuta as valutaReclamoPa } from '../reclami-pa/src/regole.js';
import { DOMANDE as D_RECPA } from '../reclami-pa/src/domande.js';
import { lettera as letteraPa, destinatario as destinatarioPa } from '../reclami-pa/src/documento.js';
import { aggiungiStrumenti, SCHEDE_STRUMENTI } from './strumenti.js';
import { aggiungiDicembre, SCHEDE_DICEMBRE } from './strumenti-dicembre.js';
import { aggiungiVenti, SCHEDE_VENTI } from './strumenti-venti.js';
import { aggiungiNatale, SCHEDE_NATALE } from './strumenti-natale.js';
import { TOOL_SCHEDA, rispostaScheda } from './scheda.js';
import { PERSONALI } from '../comune/campi.js';
import RACCOLTE, { LETTO as LETTO_FIRME, SERIE as SERIE_FIRME } from '../raccolte-firme/dati/raccolte.js';
import { stima as stimaFirme, LIVELLI as LIVELLI_FIRME, dettaglio as dettaglioFirme, FONTI as FONTI_FIRME } from '../raccolte-firme/src/stima.js';

export const INFO = { name: 'agenti-civici', title: 'Polpo civico', version: '0.13.0' };
const AVVERTENZA = 'Stima informativa basata su norme pubbliche verificate all\'11/10/2026: non è un parere legale. Decide sempre l\'ente o il giudice competente.';

let indiceEnti = null;
const enti = () => (indiceEnti ||= indicizza(DATI_ENTI));

// Dati delle persone che non si chiedono all'assistente: nei documenti restano campi tra [ ] da completare a mano.
const NON_CHIEDERE = new Set([...PERSONALI, 'paziente', 'fiduciario_nome', 'fiduciario_recapito']);

/** Dalle domande di uno strumento allo schema JSON degli argomenti (senza i dati personali). */
function schema(domande, extra = {}) {
  const properties = {};
  for (const d of domande) {
    if (!d.id || NON_CHIEDERE.has(d.id)) continue;
    let p;
    if (d.tipo === 'numero' || d.tipo === 'euro') p = { type: 'number' };
    else if (d.tipo === 'si_no') p = { type: 'boolean' };
    else if ((d.tipo === 'scelta' || d.tipo === 'elenco') && Array.isArray(d.opzioni)) p = { type: 'string', enum: d.opzioni.map((o) => (Array.isArray(o) ? o[0] : o)) };
    else if (d.tipo === 'data') p = { type: 'string', description: 'Data AAAA-MM-GG' };
    else if (d.tipo === 'figli') p = { type: 'array', items: { type: 'object', properties: { nascita: { type: 'string', description: 'AAAA-MM' }, disabile: { type: 'boolean' }, condizione: { type: 'string', enum: CONDIZIONI_18_21.map((c) => c[0]) } }, required: ['nascita'] } };
    else p = { type: 'string' };
    p.description = [p.description, d.etichetta, d.aiuto].filter(Boolean).join('. ');
    properties[d.id] = p;
  }
  return { type: 'object', properties: { ...properties, ...extra } };
}

/** Dall'HTML dei documenti a testo semplice; i campi da completare tra [ ]. */
function testo(html) {
  return html
    .replace(/<span class="campo-vuoto">([^<]*)<\/span>/g, '[$1]')
    .replace(/<br\s*\/?>/g, '\n').replace(/<\/p>/g, '\n\n').replace(/<li>/g, '- ').replace(/<\/li>/g, '\n')
    .replace(/<[^>]+>/g, '').replace(/&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ').replace(/\n /g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export const TOOLS = [
  {
    name: 'valuta_reclamo',
    description: 'Mi rimborsano?: dice se spetta un rimborso, un indennizzo o una compensazione per volo in ritardo o cancellato (Reg. 261/2004), bagaglio (Montreal), treno (Reg. 2021/782), bolletta (prescrizione di due anni, ARERA), telefono e internet (indennizzi AGCOM), addebito bancario non autorizzato (d.lgs. 11/2010). Restituisce verdetto, importo, controlli, scadenze, passi e la lettera di messa in mora da completare. Il campo caso è obbligatorio; aeroporti con codice IATA.',
    inputSchema: { ...schema(D_RECLAMI, { oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' } }), required: ['caso'] },
  },
  {
    name: 'valuta_prestazioni',
    description: 'Mi spetta: a quali bonus e prestazioni pubbliche italiane (INPS, Comuni, ARERA, fisco) ha diritto una persona, con importo, requisiti, dati mancanti, come fare domanda e fonte ufficiale. Tutti i campi sono facoltativi.',
    inputSchema: schema(D_SPETTA),
  },
  {
    name: 'valuta_multa',
    description: 'Faccio ricorso?: controlla una multa stradale italiana. Restituisce verdetto, motivi oggettivi trovati (notifica oltre 90 giorni, autovelox non omologato, taratura, tolleranza, strisce blu, ZTL…), scadenze, confronto dei costi, Prefettura competente con PEC, e se richiesto il testo del ricorso al Prefetto o al Giudice di Pace da completare.',
    inputSchema: schema(D_MULTA, { documento: { type: 'string', enum: ['nessuno', 'prefetto', 'gdp'], description: 'Se indicato, restituisce anche il testo del ricorso' }, oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG, se diversa da oggi' } }),
  },
  {
    name: 'cerca_ente',
    description: 'Chiedo gli atti: cerca un ente pubblico italiano nell\'Indice delle pubbliche amministrazioni (IndicePA) e ne restituisce nome, categoria, comune e PEC.',
    inputSchema: { type: 'object', properties: { testo: { type: 'string', description: 'Nome o parte del nome, anche sigle come ASL, INPS, ARPA' } }, required: ['testo'] },
  },
  {
    name: 'prepara_accesso_atti',
    description: 'Chiedo gli atti: sceglie il tipo di accesso (FOIA, accesso civico semplice, accesso documentale), controlla la richiesta, calcola le scadenze e prepara il documento (richiesta, riesame, ricorso al difensore civico o alla Commissione, potere sostitutivo). L\'ente si indica con ente_nome: viene cercato in IndicePA.',
    inputSchema: schema(D_ATTI, { ente_nome: { type: 'string', description: 'Nome dell\'ente, es. «Comune di Lecce»' }, documento: { type: 'string', enum: ['richiesta', 'riesame', 'ricorso', 'sostitutivo'] }, oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' } }),
  },
];

function rispostaPrestazioni(args) {
  const v = valutaPrestazioni(args || {});
  const righe = [`Valutazione al ${v.oggi}. Totale annuo stimato: ${v.totaleAnnuoStimato} euro.`];
  for (const r of v.risultati) {
    righe.push(`\n## ${r.nome} (${r.ente}): ${r.etichetta}`);
    if (r.importo?.testo) righe.push(`Importo: ${r.importo.testo}`);
    for (const q of r.requisiti) righe.push(`- [${q.ok === true ? 'sì' : q.ok === false ? 'no' : '?'}] ${q.testo}`);
    if (r.mancano.length) righe.push(`Dati mancanti: ${r.mancano.join(', ')}`);
    if (r.esito !== 'non_spetta' && r.come) righe.push(`Come fare: ${r.come.testo} ${r.come.link || ''}`);
    righe.push(`Fonte: ${r.fonti.map((f) => f.url).join(' ; ')}`);
  }
  righe.push('\n' + AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}

function rispostaMulta(args = {}) {
  const { documento, oggi, ...r } = args;
  const v = valutaMulta(r, oggi ? { oggi } : {});
  const righe = [`# ${v.verdetto.titolo}`, v.verdetto.testo];
  if (v.motivi.length) {
    righe.push('\n## Controlli');
    for (const m of v.motivi) righe.push(`- ${m.titolo}: ${m.esito}${m.forza ? ` (${m.forza})` : ''}. ${m.spiegazione}`);
  }
  if (v.scadenze.length) {
    righe.push('\n## Scadenze');
    for (const s of v.scadenze) righe.push(`- ${s.data}: ${s.titolo}${s.scaduta ? ' (scaduta)' : ''}. ${s.testo}`);
  }
  if (v.costi) {
    righe.push('\n## Costi');
    for (const c of v.costi.righe) righe.push(`- ${c.strada}: ${c.costo} €${c.seRespinto ? `; se respinto ${c.id === 'gdp' ? 'fino a' : 'almeno'} ${c.seRespinto} €` : ''}. ${c.nota}`);
  }
  if (v.destinatari.prefetto) righe.push(`\nPrefettura competente: ${v.destinatari.prefetto.nome}, PEC ${v.destinatari.prefetto.pec}, ${v.destinatari.prefetto.indirizzo}`);
  if (documento === 'prefetto' || documento === 'gdp') righe.push('\n## Testo del ricorso\n' + testo(documento === 'gdp' ? ricorsoGiudiceDiPace(r, v) : ricorsoPrefetto(r, v)));
  righe.push('\nFonti: ' + v.fonti.map((f) => f.url).join(' ; '));
  righe.push(AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}

function rispostaEnte({ testo: q } = {}) {
  const t = cerca(enti(), q || '', 8);
  return { content: [{ type: 'text', text: t.length ? t.map((e) => `- ${e.nome} (${e.categoria}${e.comune ? `, ${e.comune} ${e.prov}` : ''}): PEC ${e.pec}${e.sito ? `, sito ${e.sito}` : ''}`).join('\n') : 'Nessun ente trovato.' }], structuredContent: { enti: t } };
}

function rispostaAccesso(args = {}) {
  const { ente_nome: nomeEnte, documento = 'richiesta', oggi, ...r } = args;
  if (nomeEnte && !r.ente) r.ente = cerca(enti(), nomeEnte, 1)[0];
  const v = valutaAccesso(r, oggi ? { oggi } : {});
  const doc = { richiesta, riesame, ricorso, sostitutivo }[documento] || richiesta;
  const righe = [
    `# ${v.fase.titolo}`, v.fase.testo,
    `\nTipo di accesso: ${v.tipo.nome} (${v.tipo.norma}). ${v.tipo.perche}`,
    v.ente ? `Ente: ${v.ente.nome}, PEC ${v.ente.pec}. Destinatario: ${v.destinatario}.` : 'Ente non indicato o non trovato.',
    '\n## Controlli sulla richiesta', ...v.controlli.map((c) => `- [${c.livello}] ${c.testo}`),
    '\n## Come inviarla', ...v.invio.passi.map((p) => `- ${p}`),
  ];
  if (v.scadenze.length) righe.push('\n## Scadenze', ...v.scadenze.map((s) => `- ${s.data || '—'}: ${s.titolo}. ${s.testo}`));
  righe.push(`\n## Documento: ${documento}\n${testo(doc(r, v))}`);
  righe.push('\nFonti: ' + v.fonti.map((f) => f.url).join(' ; '), AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}

function rispostaReclamo(args = {}) {
  const { oggi, ...r } = args;
  const v = valutaReclamo(r, oggi ? { oggi } : {});
  const righe = [`# ${v.verdetto.titolo}`, v.verdetto.testo];
  if (v.importo) righe.push(`Importo: ${v.importo.testo}`);
  if (v.voci.length) righe.push('\n## Controlli', ...v.voci.map((x) => `- [${x.esito}] ${x.titolo}: ${x.spiegazione}`));
  if (v.scadenze.length) righe.push('\n## Scadenze', ...v.scadenze.map((s) => `- ${s.data}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  if (v.passi.length) righe.push('\n## Passi', ...v.passi.map((p) => `- ${p.titolo}: ${p.testo} ${p.link}`));
  if (v.documento) righe.push('\n## Lettera\n' + testo(lettera(r, v)));
  righe.push('\nFonti: ' + v.fonti.map((f) => f.url).join(' ; '));
  righe.push('Stima informativa basata su norme pubbliche verificate al 25/10/2026: non è un parere legale.');
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}

// ---------- search e fetch: le schede, per chi le vuole consultare ----------

const SITO = 'https://casaleggiodavide-stack.github.io/agenti-civici/';
const STRUMENTI_SCHEDE = [
  ['mi-spetta', 'Mi spetta', 'A quali bonus e prestazioni pubbliche hai diritto: 24 prestazioni nazionali e 67 misure regionali con le regole 2026, importi, requisiti, come chiederle e fonti. Strumento: valuta_prestazioni.'],
  ['faccio-ricorso', 'Faccio ricorso?', 'Controllo di una multa stradale: termini di notifica, autovelox e taratura, ZTL, strisce blu, costi del ricorso al Prefetto e al Giudice di Pace, PEC della Prefettura e ricorso da completare. Strumento: valuta_multa.'],
  ['chiedo-gli-atti', 'Chiedo gli atti', 'Accesso agli atti verso qualsiasi ente pubblico: FOIA, accesso civico semplice, accesso documentale; richiesta, riesame e ricorsi, scadenze, 23.705 enti con PEC da IndicePA. Strumenti: cerca_ente, prepara_accesso_atti.'],
  ['navigatore', 'Navigatore dei servizi', 'Cosa devo fare per…: schede verificate sulle fonti ufficiali per le pratiche più comuni (anagrafe e documenti, famiglia, stranieri, salute, scuola, lavoro, fisco, auto, casa), con passi, documenti, costi, tempi e scadenze. Strumento: trova_pratica.'],
  ['segnalazioni', 'Segnalazioni urbane', 'Buche, lampioni, rifiuti, veicoli abbandonati, barriere, perdite, scarichi: chi deve intervenire, con la PEC, e la segnalazione formale con sollecito. Strumento: prepara_segnalazione.'],
  ['reclami-pa', 'Reclami alla PA', 'Pratica ferma, preavviso di rigetto, disservizio, sanità, servizi digitali, privacy: titolare del potere sostitutivo, difensori civici regionali, termini e lettere. Strumento: reclamo_pa.'],
  ['bilancio-comune', 'Il bilancio del mio Comune', 'Bilancio dei Comuni italiani dai rendiconti ufficiali OpenBDAP: spesa per finalità e per abitante rispetto ai Comuni della stessa grandezza, entrate, avanzo o disavanzo, debito, pagamenti ai fornitori, parametri di deficitarietà. Strumento: bilancio_comune.'],
  ['appalti', 'Red flag sugli appalti', 'Segnali di rischio negli appalti di Comuni, ASL, Regioni e altri enti sui dati aperti ANAC del 2025: affidamenti diretti, gare con una sola offerta, concentrazione dei fornitori, frazionamenti sotto soglia. Strumento: appalti_ente.'],
  ['mi-rimborsano', 'Mi rimborsano?', 'Reclami e rimborsi: volo in ritardo o cancellato (Reg. 261/2004), bagaglio (Montreal), treno (Reg. 2021/782), bollette e prescrizione di due anni (ARERA), telefono e internet (indennizzi AGCOM), addebiti bancari non autorizzati (d.lgs. 11/2010). Strumento: valuta_reclamo.'],
];

STRUMENTI_SCHEDE.push(
  ['garanzia', 'Si è rotto o ci ho ripensato', 'Garanzia legale di due anni (12 mesi in più con la riparazione per i contratti dal 31/7/2026), obbligo di riparazione del fabbricante, recesso di 14 giorni dagli acquisti online e fuori dai negozi, rimborso entro 14 giorni: date calcolate e lettere, dal Codice del consumo vigente. Strumento: garanzia_recesso.'],
  ['liste-attesa', 'La visita nei tempi', 'Tempi massimi delle visite e degli esami per classe di priorità (U 72 ore, B 10 giorni, D 30/60, P 120) dal Piano nazionale liste d\'attesa 2026-2028, percorso di tutela a carico dell\'ASL con il solo ticket, richiesta all\'ASL pronta. Strumento: visita_nei_tempi.'],
  ['truffe', 'È una truffa?', 'Segnali di truffa in SMS, email, chat e telefonate: domini che imitano banche, Poste ed enti pubblici, siti oscurati dalla CONSOB, conto di sicurezza, codici, «ciao mamma»; cosa fare subito e scadenze per contestare alla banca (13 mesi) e per la querela (3 mesi). Strumento: e_una_truffa.'],
  ['raccolta', 'Chi raccoglie i rifiuti?', 'Per ogni Comune italiano il gestore della raccolta dei rifiuti (dalla Ricerca operatori di ARERA), il sito, il telefono, la pagina del calendario della raccolta e la PEC del Comune; i diritti di chi paga la TARI: calendario pubblico, 30 giorni di preavviso, numero verde, ingombranti gratis a domicilio. Strumento: raccolta_rifiuti.'],
);

STRUMENTI_SCHEDE.push(...SCHEDE_STRUMENTI, ...SCHEDE_DICEMBRE, ...SCHEDE_VENTI, ...SCHEDE_NATALE);

const SCHEDE = [
  ...STRUMENTI_SCHEDE.map(([slug, titolo, testo]) => ({ id: `strumento:${slug}`, title: titolo, text: testo, url: `${SITO}${slug}/`, metadata: { tipo: 'strumento' } })),
  ...PRESTAZIONI.map((p) => ({
    id: `prestazione:${p.id}`,
    title: p.nome,
    text: [p.sintesi, p.regione ? `Regione: ${NOME_REGIONE[p.regione]}.` : 'Misura nazionale.', p.finestra?.testo ? `Quando: ${p.finestra.testo}` : '', p.come?.testo ? `Come chiederla: ${p.come.testo} ${p.come.link || ''}` : '', 'Fonti: ' + p.fonti.map((f) => `${f.titolo} (${f.url})`).join('; '), `Verificata il ${p.verificato}. Per sapere se spetta usa valuta_prestazioni.`].filter(Boolean).join('\n'),
    url: p.fonti[0]?.url || `${SITO}mi-spetta/`,
    metadata: { tipo: 'prestazione', ente: p.ente, regione: p.regione ? NOME_REGIONE[p.regione] : null, verificato: p.verificato },
  })),
];
const PER_ID = Object.fromEntries(SCHEDE.map((x) => [x.id, x]));
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Ricerca semplice per parole: titolo pesa tre volte il testo. */
export function cercaSchede(query, quante = 10) {
  const parole = norm(query).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (!parole.length) return [];
  return SCHEDE.map((x) => {
    const t = norm(x.title);
    const c = norm(x.text);
    const punti = parole.reduce((n, w) => n + (t.includes(w) ? 3 : 0) + (c.includes(w) ? 1 : 0), 0);
    return { x, punti };
  }).filter((r) => r.punti > 0).sort((a, b) => b.punti - a.punti).slice(0, quante).map((r) => r.x);
}

function rispostaSearch({ query = '' } = {}) {
  const results = cercaSchede(query).map((x) => ({ id: x.id, title: x.title, url: x.url }));
  return { content: [{ type: 'text', text: JSON.stringify({ results }) }], structuredContent: { results } };
}

function rispostaFetch({ id = '' } = {}) {
  const x = PER_ID[id];
  if (!x) return { isError: true, content: [{ type: 'text', text: `Scheda non trovata: ${id}` }] };
  return { content: [{ type: 'text', text: JSON.stringify(x) }], structuredContent: x };
}

TOOLS.push(
  { name: 'search', title: 'Cerca nelle schede', description: 'Cerca tra le schede del Polpo civico: le prestazioni pubbliche nazionali e regionali di Mi spetta e gli strumenti (multe, accesso agli atti, reclami, pensione, IMU, bollette, affitto, condominio, lavoro, banca, eredità, sanità, disabilità, voto, rischi del territorio, scuole…). Restituisce id, titolo e link; poi usa fetch per leggere la scheda.', inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Parole da cercare, es. «nido Toscana» o «assegno sociale»' } }, required: ['query'] } },
  { name: 'fetch', title: 'Leggi una scheda', description: 'Legge per intero una scheda trovata con search: sintesi, Regione, quando e come chiederla, fonti ufficiali e data di verifica.', inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Id restituito da search, es. prestazione:toscana_nidi_gratis' } }, required: ['id'] } },
);
// ---------- Il bilancio del mio Comune e Red flag sugli appalti: schede precalcolate ----------

const json = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const memo = {};
const una = (k, f) => (memo[k] ??= f());

function rispostaBilancio({ comune = '', istat } = {}) {
  const { comuni } = una('comuni', () => json('../bilancio-comune/dati/comuni.json'));
  const c = istat ? comuni.find((x) => x.istat === istat) : cercaIn(comuni, comune, { testoDi: (x) => `${x.nome} ${x.sigla}`, nomeDi: (x) => x.nome, pesoDi: (x) => Math.log10((x.pop || 1) + 1) / 2, limite: 1 })[0];
  if (!c) return { isError: true, content: [{ type: 'text', text: `Comune non trovato: ${comune || istat}` }] };
  const s = una('b' + c.sigla, () => json(`../bilancio-comune/dati/p/${c.sigla}.json`))[c.istat];
  const conf = una('bconf', () => json('../bilancio-comune/dati/confronto.json'));
  const sim = conf.fasce[s.fascia];
  const eu = (n) => `${Math.round(n).toLocaleString('it-IT')} €`;
  const righe = [`# Comune di ${s.nome} (${s.provincia}, ${s.regione}): rendiconto ${s.anno}`, `Abitanti al 1/1/2025: ${s.pop}. Spesa impegnata: ${eu(s.spesa_tot)} (${eu(s.spesa_tot / s.pop)} per abitante; mediana dei Comuni ${s.fascia}: ${eu(sim.spesa_pc)}).`];
  righe.push('\n## Spesa per finalità (su 100 euro, per abitante, mediana Comuni simili)');
  for (const r of ripartizione(s, sim).righe) righe.push(`- ${r.nome}: ${r.su100}% · ${eu(r.pc)}/ab.${r.pcSimili ? ` · mediana ${eu(r.pcSimili)}` : ''}`);
  righe.push('\n## Entrate accertate');
  for (const r of entrateBilancio(s).righe) righe.push(`- ${r.nome}: ${r.su100}% · ${eu(r.pc)}/ab.`);
  righe.push('\n## Controlli sui conti');
  for (const k of controlliBilancio(s, sim)) righe.push(`- [${k.tono}] ${k.titolo}. ${k.testo} (${k.fonte.url})`);
  righe.push(`\nFonte: ${FONTI_BILANCIO.bdap.url}; popolazione ${FONTI_BILANCIO.istat.url}. Dati inviati dal Comune alla BDAP: il documento ufficiale è il rendiconto in Amministrazione trasparente.`);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: { scheda: s, mediane: sim } };
}

function rispostaAppalti({ ente = '', cf } = {}) {
  const ind = una('aind', () => json('../appalti/dati/indice.json'));
  const e = cf ? ind.enti.find((x) => x[1] === cf) : cercaIn(ind.enti, ente, { testoDi: (x) => `${x[6] ? 'comune ' : ''}${x[0]} ${x[2]} ${x[3]}`, nomeDi: (x) => x[0], pesoDi: (x) => (x[6] ? 3 : 0) + Math.log10(x[5] + 1), limite: 1 })[0];
  if (!e) return { isError: true, content: [{ type: 'text', text: `Ente non trovato (servono almeno 5 procedure nel ${ind.anno}): ${ente || cf}` }] };
  const s = una('a' + e[4], () => json(`../appalti/dati/p/${e[4]}.json`))[e[1]];
  const eu = (n) => `${Math.round(n).toLocaleString('it-IT')} €`;
  const righe = [`# ${e[6] ? 'Comune di ' : ''}${s.nome}: appalti pubblicati nel ${ind.anno}`, `${s.n} procedure, valore a base di gara ${eu(s.v)}. Confronto con: ${s.gruppo}.`, '\n## Come ha comprato'];
  for (const p of procedure(s)) righe.push(`- ${p.nome}: ${p.n} procedure, ${eu(p.v)} (${p.quota.toFixed(1)}%)`);
  righe.push('\n## Segnali di rischio (non sono illeciti: indicano procedure da guardare meglio)');
  for (const i of INDICATORI) {
    const v = s.ind[i.id];
    righe.push(`- ${i.nome} [${PAROLE_LIVELLO[livello(i.id, v)][0]}]: ${v ? i.misura(v) : 'troppi pochi casi'}${v?.mediana !== undefined ? `; mediana enti simili ${v.mediana}%` : ''}. Fonte del metodo: ${i.fonti.map((f) => FONTI_APPALTI[f].url).join(' ; ')}`);
  }
  if (s.fornitori?.length) righe.push('\n## Fornitori principali', ...s.fornitori.map((f) => `- ${f.nome}: ${f.n} contratti, ${eu(f.v)} (${f.quota}%)`));
  righe.push(`\nDati: ${FONTI_APPALTI.anac.url} (CC BY-SA 4.0). Per approfondire una gara: accesso civico agli atti con il CIG (prepara_accesso_atti).`);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: s };
}

TOOLS.push(
  { name: 'bilancio_comune', title: 'Il bilancio del mio Comune', description: 'Il bilancio di un Comune italiano dal rendiconto ufficiale più recente (OpenBDAP, di solito il 2025): spesa per finalità e per abitante confrontata con la mediana dei Comuni della stessa fascia di abitanti, entrate, avanzo o disavanzo, debito, tempestività dei pagamenti, parametri di deficitarietà, con le norme.', inputSchema: { type: 'object', properties: { comune: { type: 'string', description: 'Nome del Comune, es. «Lecce»' }, istat: { type: 'string', description: 'Codice ISTAT a 6 cifre, in alternativa' } } } },
  { name: 'appalti_ente', title: 'Red flag sugli appalti', description: 'Indicatori di rischio negli appalti di un ente pubblico italiano (Comune, ASL, Regione, università…) sulle procedure pubblicate nel 2025 secondo i dati aperti ANAC: affidamenti senza gara, gare con una sola offerta, peso del primo fornitore, affidamenti appena sotto soglia, cumuli allo stesso fornitore, tempi brevi, esclusioni; con confronto tra enti simili e metodi OCP/Cardinal/ANAC. Un segnale non è un illecito.', inputSchema: { type: 'object', properties: { ente: { type: 'string', description: 'Nome dell\'ente, es. «Comune di Napoli» o «ASL Napoli 1»' }, cf: { type: 'string', description: 'Codice fiscale dell\'ente, in alternativa' } } } },
);

function testoPratica(p) {
  return [
    `# ${p.titolo}`, p.chi, `Dove: ${p.dove}`,
    `Online: ${p.online.stato === 'si' ? 'sì' : p.online.stato}${p.online.url ? ` (${p.online.url})` : ''}${p.online.note ? `. ${p.online.note}` : ''}`,
    '\n## Passi', ...p.passi.map((x, i) => `${i + 1}. ${x}`),
    '\n## Cosa serve', ...p.documenti.map((x) => `- ${x}`),
    `\nCosto: ${p.costo || 'non indicato dalle fonti ufficiali'}`, `Tempi: ${p.tempi || 'non indicati dalle fonti ufficiali'}`,
    p.scadenze ? `Scadenze: ${p.scadenze}` : '',
    p.attenzione.length ? '\n## Attenzione\n' + p.attenzione.map((x) => `- ${x}`).join('\n') : '',
    '\nFonti: ' + [...p.fonti, ...p.norme].map((f) => `${f.titolo} (${f.url})`).join(' ; '),
    `Scheda verificata il ${p.verificato}: prima di muoversi controllare la pagina ufficiale.`,
  ].filter(Boolean).join('\n');
}

function rispostaPratica({ domanda = '', id } = {}) {
  const p = id ? trovaPratica(id) : cercaPratica(domanda, 1)[0]?.pratica;
  if (!p) {
    const altre = cercaPratica(domanda, 5).map((r) => r.pratica.titolo);
    return { content: [{ type: 'text', text: `Nessuna scheda verificata per «${domanda}». ${altre.length ? `Le più vicine: ${altre.join('; ')}.` : ''} Non improvvisare: indica l'ufficio competente e il sito ufficiale.` }], structuredContent: { trovata: false } };
  }
  const simili = cercaPratica(domanda, 4).map((r) => r.pratica).filter((x) => x.id !== p.id).map((x) => ({ id: x.id, titolo: x.titolo }));
  return { content: [{ type: 'text', text: testoPratica(p) + (simili.length ? `\n\nAltre schede vicine: ${simili.map((x) => `${x.titolo} (id ${x.id})`).join('; ')}` : '') }], structuredContent: { pratica: p, simili } };
}

function rispostaSegnalazione(args = {}) {
  const { comune, oggi, ...r } = args;
  if (comune && !r.ente) r.ente = cerca(enti(), `comune ${comune}`, 20).find((e) => e.cat === 'L6' && /^comune /i.test(e.nome));
  const v = valutaSegnalazione(r, { enti: enti().righe, oggi });
  const righe = [`# ${v.verdetto.titolo}`, v.verdetto.testo];
  if (v.telefoni.length) righe.push('\n## Telefoni', ...v.telefoni.map((t) => `- ${t.numero}: ${t.chi}. ${t.quando || ''}`));
  if (v.destinatari.length) righe.push('\n## A chi scrivere', ...v.destinatari.map((d) => `- [${d.ruolo}] ${d.nome}${d.pec ? `, PEC ${d.pec}` : ''}. ${d.perche || ''} ${d.dove || ''}`));
  if (v.voci.length) righe.push('\n## Controlli', ...v.voci.map((x) => `- [${x.esito}] ${x.titolo}: ${x.spiegazione}`));
  if (v.scadenze.length) righe.push('\n## Promemoria', ...v.scadenze.map((x) => `- ${x.data}: ${x.titolo}. ${x.testo}`));
  if (v.documento) righe.push(`\n## ${v.documento.tipo === 'sollecito' ? 'Sollecito' : 'Segnalazione'}\n` + testo(docSegnalazione(r, v)));
  righe.push('\nFonti: ' + v.fonti.map((f) => f.url).join(' ; '));
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}

function rispostaReclamoPa(args = {}) {
  const { ente_nome: nome, oggi, ...r } = args;
  if (nome && !r.ente) r.ente = cerca(enti(), nome, 1)[0];
  const v = valutaReclamoPa(r, { oggi });
  const righe = [`# ${v.verdetto.titolo}`, v.verdetto.testo];
  if (v.voci.length) righe.push('\n## Controlli', ...v.voci.map((x) => `- [${x.esito}] ${x.titolo}: ${x.spiegazione}`));
  if (v.scadenze.length) righe.push('\n## Scadenze', ...v.scadenze.map((x) => `- ${x.data}${x.scaduta ? ' (passata)' : ''}: ${x.titolo}. ${x.testo}`));
  if (v.passi.length) righe.push('\n## Passi', ...v.passi.map((x) => `- ${x.titolo}: ${x.testo}`));
  if (v.documento) { const d = destinatarioPa(r, v); righe.push(`\n## Lettera a ${d.nome || '[ente]'}${d.pec ? `, PEC ${d.pec}` : ''}\n` + testo(letteraPa(r, v))); }
  righe.push('\nFonti: ' + v.fonti.map((f) => f.url).join(' ; '), AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}

TOOLS.push(
  { name: 'prepara_segnalazione', title: 'Segnalazioni urbane', description: 'Segnalazioni urbane indipendenti: per una buca, un marciapiede, un lampione, rifiuti abbandonati, un veicolo abbandonato, alberi, barriere architettoniche, segnaletica, perdite d\'acqua, scarichi, amianto, rumore, edifici pubblici o animali dice chi deve intervenire (Comune, Provincia, ANAS, agenzia per l\'ambiente, ASL, gestori) con la PEC, i numeri da chiamare se c\'è pericolo, e prepara la segnalazione o il sollecito. Il Comune si indica con comune.', inputSchema: schema(D_SEGN, { comune: { type: 'string', description: 'Nome del Comune, es. «Lecce»' }, oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' } }) },
  { name: 'reclamo_pa', title: 'Reclami alla PA', description: 'Reclami alla PA e difensore civico: per una pratica ferma, un preavviso di rigetto, un disservizio, una prestazione sanitaria negata, un servizio digitale che non funziona o un problema di dati personali indica il passo giusto (sollecito, titolare del potere sostitutivo, difensore civico regionale, Garante, giudice), calcola i termini della legge 241/1990 e prepara la lettera. L\'ente si indica con ente_nome.', inputSchema: schema(D_RECPA, { ente_nome: { type: 'string', description: 'Nome dell\'ente, es. «Comune di Bari»' }, oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' } }) },
);

function rispostaFirme({ cerca: q = '', solo_attive: attive = true } = {}) {
  const parole = norm(q).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const lista = RACCOLTE.map((x) => ({ x, s: stimaFirme(x, { oggi: LETTO_FIRME, serie: SERIE_FIRME[x.id] }) }))
    .filter(({ x, s }) => (!attive || s.attiva) && parole.every((w) => norm(`${x.titolo} ${x.breve}`).includes(w)));
  const righe = [`# Raccolte firme ${attive ? 'in corso' : ''} (dati della piattaforma pubblica del Ministero della Giustizia, letti il ${LETTO_FIRME})`];
  for (const { x, s } of lista.slice(0, 40)) righe.push(`- ${x.titolo} (${x.tipo === 'referendum' ? 'referendum' : 'proposta di legge'}): ${x.firme.toLocaleString('it-IT')} firme online su ${x.quorum?.toLocaleString('it-IT')}${x.fine ? `, scadenza ${x.fine}` : ', senza scadenza indicata'}. Stima: ${LIVELLI_FIRME[s.livello][0]}${s.servono ? `; servono ${Math.round(s.servono)} firme al giorno, ritmo ${Math.round(s.ritmo || 0)}` : ''}. Firma: ${dettaglioFirme(x.id)}`);
  righe.push('\nLe firme su carta non sono comprese. Metodo: ritmo delle firme confrontato con quello necessario fino alla scadenza. Fonte: ' + FONTI_FIRME.piattaforma.url);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: { letto: LETTO_FIRME, raccolte: lista.map(({ x, s }) => ({ ...x, stima: s })) } };
}

TOOLS.push({ name: 'raccolte_firme', title: 'Raccolte firme in corso', description: 'Le raccolte firme online per proposte di legge di iniziativa popolare e referendum sulla piattaforma pubblica del Ministero della Giustizia: firme online, obiettivo, scadenza, stima della probabilità di arrivare all\'obiettivo e link per firmare. Filtra con cerca (parole del titolo).', inputSchema: { type: 'object', properties: { cerca: { type: 'string', description: 'Parole da cercare, es. «sanità»' }, solo_attive: { type: 'boolean', description: 'Solo quelle in corso (predefinito sì)' } } } });

TOOLS.push({ name: 'trova_pratica', title: 'Navigatore dei servizi', description: `Navigatore dei servizi pubblici: «cosa devo fare per…». Trova la scheda verificata sulle fonti ufficiali tra ${PRATICHE.length} pratiche (residenza, carta d'identità, passaporto, SPID, nascita, matrimonio, decesso e successione, permesso di soggiorno, cittadinanza, medico di base, scuola, ISEE, 730, NASpI, pensione, patente, passaggio di proprietà, affitto, invalidità…) e restituisce passi, documenti, costi, tempi, scadenze e fonti. Se non c'è una scheda lo dice.`, inputSchema: { type: 'object', properties: { domanda: { type: 'string', description: 'La domanda con parole del cittadino, es. «ho venduto la macchina»' }, id: { type: 'string', description: 'Id di una scheda già trovata, in alternativa' } } } });

function rigaDoc(v, righe) {
  if (v.voci?.length) righe.push('\n## Controlli', ...v.voci.map((x) => `- [${x.esito}] ${x.titolo}: ${x.spiegazione}`));
  if (v.scadenze?.length) righe.push('\n## Scadenze', ...v.scadenze.map((x) => `- ${x.data}${x.scaduta ? ' (passata)' : ''}: ${x.titolo}. ${x.testo}`));
  if (v.passi?.length) righe.push('\n## Passi', ...v.passi.map((x) => `- ${x.titolo}: ${x.testo}`));
}
function rispostaGaranzia({ oggi, ...r } = {}) {
  const v = valutaGaranzia(r, { oggi });
  const righe = [`# ${v.verdetto.titolo}`, v.verdetto.testo];
  rigaDoc(v, righe);
  if (v.documento) righe.push(`\n## Lettera${destGar(r, v) ? ` a ${destGar(r, v)}` : ''}\n` + testo(letteraGar(r, v)));
  righe.push('\nFonti: ' + v.fonti.map((f) => f.url).join(' ; '), AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}
function rispostaAttesa({ asl_nome: nome, oggi, ...r } = {}) {
  if (nome && !r.ente) r.ente = cerca(enti(), nome, 40).find((t) => ['L7', 'L8'].includes(t.cat));
  const v = valutaAttesa(r, { oggi });
  const righe = [v.urgente ? 'ATTENZIONE: se i sintomi peggiorano o la classe è U, prima il medico, la guardia medica o il 112/118.' : '', `# ${v.verdetto.titolo}`, v.verdetto.testo].filter(Boolean);
  rigaDoc(v, righe);
  if (v.documento) { const d = destAtt(r); righe.push(`\n## Richiesta a ${d.nome || '[ASL di residenza]'}${d.pec ? `, PEC ${d.pec}` : ''}\n` + testo(letteraAtt(r, v))); }
  righe.push('\nFonti: ' + v.fonti.map((f) => f.url).join(' ; '), AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}
let SITI_PA = null;
function rispostaTruffa({ oggi, ...r } = {}) {
  SITI_PA ||= sitiPubblici(DATI_ENTI);
  const v = valutaTruffa(r, { oggi, siti: SITI_PA });
  const righe = [`# ${v.verdetto.titolo}`, v.verdetto.testo];
  if (v.segnali.length) righe.push('\n## Segnali', ...v.segnali.map((x) => `- [${x.forza}] ${x.titolo}: ${x.testo}`));
  if (v.domini.length) righe.push('\n## Link letti (non aperti)', ...v.domini.map((d) => `- ${d.host}: ${d.nota || 'nessuna informazione'}`));
  if (v.azioni.length) righe.push('\n## Cosa fare subito', ...v.azioni.map((a) => `- ${a}`));
  if (v.scadenze.length) righe.push('\n## Scadenze', ...v.scadenze.map((x) => `- ${x.data}: ${x.titolo}. ${x.testo}`));
  righe.push('\nNon dire mai che un messaggio è sicuro. Fonti: ' + v.fonti.map((f) => f.url).join(' ; '), AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: v };
}

TOOLS.push(
  { name: 'garanzia_recesso', title: 'Si è rotto o ci ho ripensato', description: 'Garanzia legale e recesso dal Codice del consumo vigente: per un oggetto difettoso calcola la fine della garanzia del venditore (due anni, 12 mesi in più con la riparazione per i contratti dal 31/7/2026), la prescrizione e la presunzione del primo anno, e l\'obbligo di riparazione del fabbricante; per un acquisto online o fuori dai negozi calcola l\'ultimo giorno per recedere (14 giorni, 12 mesi in più senza informativa) e il termine del rimborso; prepara la lettera al venditore.', inputSchema: schema(D_GAR, { oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' } }) },
  { name: 'visita_nei_tempi', title: 'La visita nei tempi', description: 'Liste d\'attesa: dalla classe di priorità della ricetta (U, B, D, P) e dalla data del primo contatto con il CUP calcola il tempo massimo del Piano nazionale 2026-2028, il richiamo dalla prelista e la disdetta; se la data proposta è oltre il termine prepara la richiesta all\'ASL di attivare il percorso di tutela (DL 73/2024 art. 3), pagando solo il ticket. L\'ASL si indica con asl_nome.', inputSchema: schema(D_ATT, { asl_nome: { type: 'string', description: 'Nome dell\'azienda sanitaria, es. «ASL Bari»' }, oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' } }) },
  { name: 'e_una_truffa', title: 'È una truffa?', description: 'Controlla un messaggio sospetto (SMS, email, chat, telefonata): segnali di truffa con regole scritte, domini che imitano banche, Poste, corrieri ed enti pubblici, siti oscurati dalla CONSOB, richieste di codici o di spostare soldi; dice cosa fare subito e, se c\'è stato un pagamento, le scadenze per contestare alla banca e per la querela. Non dice mai che un messaggio è sicuro. Non mettere nel testo dati personali.', inputSchema: schema(D_TRU, { oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' } }) },
  { name: 'raccolta_rifiuti', title: 'Chi raccoglie i rifiuti?', description: 'Chi raccoglie i rifiuti in un Comune italiano (gestore della raccolta e trasporto secondo la Ricerca operatori di ARERA), con sito, telefono, pagina del calendario della raccolta trovata sul sito del gestore e PEC del Comune; e i diritti di chi paga la TARI secondo ARERA (TITR e TQRIF): calendario e orari pubblici, 30 giorni di preavviso per i cambi, numero verde gratuito, ritiro gratuito degli ingombranti almeno una volta al mese, tempi per i disservizi. Non conosce i giorni di raccolta: rimanda al calendario del gestore.', inputSchema: { type: 'object', properties: { comune: { type: 'string', description: 'Nome del Comune, es. «Treviso»' }, provincia: { type: 'string', description: 'Sigla della provincia, se ci sono Comuni con lo stesso nome, es. «LE»' } }, required: ['comune'] } },
);

const NUOVI = aggiungiStrumenti({ schema, testo, enti, cercaEnte: cerca });
const DICEMBRE = aggiungiDicembre({ schema });
const VENTI = aggiungiVenti({ schema });
const NATALE = aggiungiNatale({ schema });
TOOLS.push(...NUOVI.tools, ...DICEMBRE.tools, ...VENTI.tools, ...NATALE.tools, TOOL_SCHEDA);

const TITOLI = { valuta_reclamo: 'Mi rimborsano? Reclami e rimborsi', valuta_prestazioni: 'Mi spetta: bonus e prestazioni', valuta_multa: 'Faccio ricorso? Controllo della multa', cerca_ente: 'Cerca un ente pubblico', prepara_accesso_atti: 'Chiedo gli atti' };
for (const t of TOOLS) {
  t.title ||= TITOLI[t.name];
  t.annotations = { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
}

let indiceRaccolta = null;
function rispostaRaccolta({ comune = '', provincia = '' } = {}) {
  const idx = (indiceRaccolta ||= indicizzaRaccolta(DATI_RACCOLTA));
  const trovati = cercaRaccolta(idx, `${comune} ${provincia}`.trim(), 5);
  if (!trovati.length) return { content: [{ type: 'text', text: `Nessun Comune trovato per «${comune}». Controlla come è scritto o aggiungi la sigla della provincia.` }], isError: true };
  if (trovati.length > 1 && normalizzaNome(trovati[0].nome) === normalizzaNome(trovati[1].nome) && !provincia) {
    return { content: [{ type: 'text', text: `Ci sono più Comuni di nome ${trovati[0].nome}: ${trovati.filter((r) => normalizzaNome(r.nome) === normalizzaNome(trovati[0].nome)).map((r) => `${r.nome} (${r.sigla}, ${r.regione})`).join('; ')}. Indica la provincia.` }] };
  }
  const s = schedaRaccolta(idx, trovati[0]);
  const fonti = `Fonti: ${DATI_RACCOLTA.fonti.arera.titolo} (${DATI_RACCOLTA.fonti.arera.url}); ${DIRITTI_RACCOLTA.map((d) => d.fonte).filter((x, i, a) => a.indexOf(x) === i).join('; ')}. La pagina del calendario è trovata in automatico sul sito del gestore: va controllata.`;
  return { content: [{ type: 'text', text: `${testoRaccolta(s)}\n\n${fonti}\nStrumento: ${SITO}raccolta/` }], structuredContent: s };
}
const normalizzaNome = (t) => norm(t).replace(/[^a-z0-9]+/g, ' ').trim();

const GESTORI = { raccolta_rifiuti: rispostaRaccolta, garanzia_recesso: rispostaGaranzia, visita_nei_tempi: rispostaAttesa, e_una_truffa: rispostaTruffa, raccolte_firme: rispostaFirme, prepara_segnalazione: rispostaSegnalazione, reclamo_pa: rispostaReclamoPa, trova_pratica: rispostaPratica, bilancio_comune: rispostaBilancio, appalti_ente: rispostaAppalti, search: rispostaSearch, fetch: rispostaFetch, ...NUOVI.gestori, ...DICEMBRE.gestori, ...VENTI.gestori, ...NATALE.gestori, scheda_comune: rispostaScheda, valuta_reclamo: rispostaReclamo, valuta_prestazioni: rispostaPrestazioni, valuta_multa: rispostaMulta, cerca_ente: rispostaEnte, prepara_accesso_atti: rispostaAccesso };


export const ISTRUZIONI = [
  'Sono gli strumenti del Polpo, lo scrivano civico: come lo scrivano pubblico, leggono le carte del cittadino, fanno i conti e preparano la lettera giusta, che resta da firmare a lui. Quando citi un risultato puoi dire che viene dal Polpo civico.',
  'Strumenti civici italiani con regole verificate sulle fonti ufficiali: bonus e prestazioni nazionali e regionali (valuta_prestazioni), multe stradali (valuta_multa), accesso agli atti (cerca_ente, prepara_accesso_atti), reclami e rimborsi per voli, bagagli, treni, bollette, telefono e banche (valuta_reclamo), pratiche e servizi pubblici passo per passo (trova_pratica), segnalazioni di problemi in strada (prepara_segnalazione), reclami verso uffici pubblici e difensore civico (reclamo_pa), raccolte firme in corso (raccolte_firme), bilancio dei Comuni (bilancio_comune), segnali di rischio negli appalti (appalti_ente), garanzia e recesso (garanzia_recesso), liste d\'attesa (visita_nei_tempi), messaggi sospetti (e_una_truffa), raccolta dei rifiuti (raccolta_rifiuti), date della pensione (quando_pensione), IMU (calcola_imu), offerte di luce e gas (confronta_bollette), disdette (disdetta_contratto), affitto (affitto_casa), condominio (condominio), progetti del PNRR del Comune (progetti_pnrr_comune), IRPEF e dove vanno le tasse (dove_vanno_le_tasse), chi rappresenta un Comune (chi_mi_rappresenta), detrazioni per i lavori in casa (detrazioni_lavori_casa), disabilità (disabilita_diritti), cartelle e avvisi da pagare (cartella_esattoriale), sanità (diritti_sanita), eredità (eredita), voto (come_si_vota), lavoro (diritti_lavoro), banca (problemi_banca), rischi naturali del Comune (rischi_territorio), edifici scolastici (scuole_comune); la scheda di un Comune con il dato che conta da ogni strumento, per cominciare (scheda_comune); spese da detrarre nel 730 (detrazioni_730), stima dell\'ISEE (stima_isee), telefonate commerciali (basta_telefonate), incidente stradale (incidente_stradale), colf e badanti (costo_colf_badante), NASpI (calcola_naspi), comprare casa (comprare_casa_tasse), bollo e RC auto (bollo_rc_revisione), amministratore di sostegno (amministratore_sostegno), tasse e borse dell\'università (universita_tasse_borse), pensione di reversibilità (calcola_reversibilita), testamento (fare_testamento), infortunio sul lavoro (infortunio_lavoro), denuncia e querela (denuncia_querela), pignoramento (cosa_possono_pignorare), dati personali e GDPR (dati_personali), scadenze di carta d\'identità, passaporto e patente (scadenze_documenti), TARI (quanto_pago_tari), separazione e divorzio (separazione_divorzio), cambio di residenza (cambio_residenza), congedi per la nascita (calendario_nascita), mutuo (valuta_mutuo), permesso di soggiorno e cittadinanza (permesso_soggiorno_cittadinanza), partita IVA forfettaria (conti_partita_iva), patrocinio a spese dello Stato (patrocinio_spese_stato), permessi edilizi (titolo_edilizio), sovraindebitamento (valuta_debiti), fondare un\'associazione (fondare_associazione), liti con i vicini (liti_vicini), concorsi pubblici (concorsi_pubblici), busta paga dal lordo al netto (leggi_busta_paga), TFR e fondo pensione (tfr_o_fondo_pensione), malattia e visite fiscali (malattia_lavoro), genitore non autosufficiente e RSA (genitore_non_autosufficiente), iscrizioni a scuola e nido (iscrivere_figlio_scuola), SPID, CIE e PEC (identita_digitale), bolletta dell\'acqua (bolletta_acqua), crediti non pagati (valuta_credito), lavori fatti male (lavori_fatti_male), incidenti stradali del Comune (incidenti_stradali_comune); search e fetch per consultare le schede.',
  'Importi, soglie, termini e indirizzi vengono solo dai risultati degli strumenti: non usare la memoria per questi dati. Riporta sempre fonti e scadenze.',
  'Non chiedere e non trascrivere nome, codice fiscale, indirizzo o IBAN: i documenti restituiti hanno campi tra [ ] da completare a mano.',
  'Non sono pareri legali: decide sempre l\'ente o il giudice. Per i casi complessi indica un patronato, un CAF, un\'associazione di consumatori o un avvocato.',
].join(' ');

/** Gestisce un messaggio JSON-RPC; restituisce la risposta, o null per le notifiche. */
export function gestisci(msg) {
  const { id, method, params } = msg || {};
  const notifica = id === undefined || id === null;
  const risposta = (o) => (notifica ? null : { jsonrpc: '2.0', id, ...o });
  try {
    if (method === 'initialize') return risposta({ result: { protocolVersion: params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: INFO, instructions: ISTRUZIONI } });
    if (method === 'ping') return risposta({ result: {} });
    if (method === 'tools/list') return risposta({ result: { tools: TOOLS } });
    if (method === 'tools/call') {
      const g = GESTORI[params?.name];
      if (!g) return risposta({ error: { code: -32602, message: 'Strumento sconosciuto: ' + params?.name } });
      return risposta({ result: g(params.arguments || {}) });
    }
    if (method?.startsWith('notifications/')) return null;
    return risposta({ error: { code: -32601, message: 'Metodo non supportato: ' + method } });
  } catch (e) {
    return risposta({ error: { code: -32603, message: e.message } });
  }
}
