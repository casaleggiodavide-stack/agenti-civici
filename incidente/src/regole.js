// Regole di «Incidente stradale e assicurazione». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni termine, soglia e testo viene da incidente/dati/fonti.json
// (norme lette il 13/12/2026 su Normattiva, IVASS, Arbitro Assicurativo, Consap e UCI;
// vedi scripts/incidente-dati.py e l'elenco dei siti e dei robots.txt in fonti.json).
//
//   valutaIncidente(s, { oggi })   procedura, cosa fare subito, termini, prescrizione, reclamo,
//                                  Arbitro Assicurativo, negoziazione, lettere, fonti
//   proceduraDi(s)                 quale procedura vale: risarcimento diretto, ordinaria, passeggero,
//                                  UCI, estero, Fondo di garanzia
//   termineOfferta(s)              entro quando l'assicurazione deve fare l'offerta o dire di no
//   prescrizione(s)                i due anni, con le richieste scritte che li fanno ripartire
//   arbitro(s, proc, oggi)         se e fino a quando si può ricorrere all'Arbitro Assicurativo
//   testo(esito)                   l'esito in testo semplice (per il server MCP)
//
// Tool MCP proposto: incidente_stradale({ ruolo, altro_veicolo, dove, danni, colpa, due_veicoli, cai,
//   data_incidente, data_richiesta, risposta, data_integrazioni, data_controlli, importo_richiesto,
//   importo_offerto, offerta_accettata, data_accettazione, data_sollecito, data_reclamo, risposta_reclamo, oggi })
//   → testo(valutaIncidente(...))

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const RUOLI = [
  ['conducente', 'Guidavo un veicolo: auto, moto, scooter, furgone'],
  ['trasportato', 'Ero passeggero'],
  ['pedone', 'Ero a piedi, in bicicletta o in monopattino'],
];
export const ALTRI = [
  ['assicurato', 'Un veicolo con targa italiana, identificato e assicurato'],
  ['estero', 'Un veicolo con targa straniera'],
  ['non_assicurato', 'Un veicolo senza assicurazione'],
  ['non_identificato', 'Un veicolo che è scappato e non è stato identificato'],
  ['rubato', 'Un veicolo rubato o usato contro la volontà del proprietario'],
  ['liquidazione', 'Un veicolo assicurato con una compagnia in liquidazione'],
  ['nessuno', 'Nessun altro veicolo: una buca, un ostacolo, un animale'],
];
export const DANNI = [
  ['cose', 'Solo danni al veicolo o ad altre cose'],
  ['lievi', 'Ferite lievi: contusioni, colpo di frusta, guarigione in poche settimane'],
  ['gravi', 'Ferite gravi: ricovero, fratture, postumi importanti'],
  ['decesso', 'È morta una persona'],
];
export const COLPE = [['altro', 'Dell\'altro conducente'], ['mia', 'Mia'], ['entrambi', 'Di tutti e due'], ['non_so', 'Non lo so ancora']];
export const MODULI_CAI = [['entrambi', 'Sì, firmato da tutti e due i conducenti'], ['uno', 'Sì, ma firmato da uno solo'], ['no', 'No']];
export const RISPOSTE = [
  ['nessuna', 'Nessuna risposta'],
  ['offerta', 'Mi hanno fatto un\'offerta'],
  ['rifiuto', 'Hanno detto di no o contestano come è andata'],
  ['controlli', 'Mi hanno scritto che devono fare altri controlli'],
  ['integrazioni', 'Mi hanno chiesto altri documenti'],
  ['pagato', 'Mi hanno già pagato'],
];
export const RISPOSTE_RECLAMO = [['nessuna', 'Nessuna risposta'], ['insoddisfacente', 'Una risposta che non mi soddisfa'], ['soddisfacente', 'Mi hanno dato ragione']];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana: 2.500 €, 121,10 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';
const PERSONA = ['lievi', 'gravi', 'decesso'];

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };

/** Aggiunge mesi «secondo il calendario comune»: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}
/** «a» con l'articolo: «alla tua assicurazione», «all'UCI», «al mandatario». */
const a = (t) => t.replace(/^la /, 'alla ').replace(/^l'/, 'all\'').replace(/^il /, 'al ');

// ---------- la procedura ----------

const PROCEDURE = {
  diretto: { titolo: 'Risarcimento diretto: chiedi alla tua assicurazione', destinatario: 'la tua assicurazione, con copia all\'assicurazione dell\'altro veicolo', regole: ['diretto', 'diretto_causa'] },
  ordinaria: { titolo: 'Procedura ordinaria: chiedi all\'assicurazione del responsabile', destinatario: 'l\'assicurazione del veicolo responsabile', regole: ['ordinaria', 'azione_145'] },
  trasportato: { titolo: 'Da passeggero: chiedi all\'assicurazione del veicolo su cui eri', destinatario: 'l\'assicurazione del veicolo su cui viaggiavi', regole: ['trasportato'] },
  uci: { titolo: 'Targa straniera: chiedi all\'UCI', destinatario: 'l\'Ufficio centrale italiano (UCI)', regole: ['uci', 'uci_recapiti'] },
  estero: { titolo: 'Incidente all\'estero: chiedi al mandatario in Italia', destinatario: 'il mandatario in Italia dell\'assicurazione estera', regole: ['estero', 'centro_informazione', 'organismo_indennizzo'] },
  fondo: { titolo: 'Fondo di garanzia per le vittime della strada', destinatario: 'l\'impresa designata per la Regione dell\'incidente, con copia alla Consap', regole: ['fondo', 'fondo_azione', 'fondo_recapiti'] },
  fondo_no: { titolo: 'Il Fondo non copre i soli danni alle cose', destinatario: null, regole: ['fondo'] },
  colpa_mia: { titolo: 'Se la colpa è tua, la RC auto paga gli altri', destinatario: null, regole: ['responsabilita', 'denuncia', 'avviso_3_giorni'] },
  strada: { titolo: 'Nessun altro veicolo: non è un sinistro di RC auto', destinatario: null, regole: ['custodia'] },
};

/**
 * Quale procedura vale.
 * @returns {{ id, titolo, destinatario, regole, note: string[], mancano: string[] } | null}
 */
export function proceduraDi(s = {}) {
  const mancano = [];
  if (!s.ruolo) mancano.push('ruolo');
  if (!s.altro_veicolo) mancano.push('altro_veicolo');
  if (mancano.length) return { id: null, titolo: null, destinatario: null, regole: [], note: [], mancano };
  const note = [];
  const p = (id) => ({ id, ...PROCEDURE[id], note, mancano });
  const altro = s.altro_veicolo;
  if (s.dove === 'estero') return p('estero');
  if (s.ruolo === 'trasportato') {
    if (['non_identificato', 'non_assicurato', 'rubato', 'liquidazione'].includes(altro)) note.push('Se l\'assicurazione del veicolo su cui eri dice che è stato un caso fortuito, resta il Fondo di garanzia per le vittime della strada.');
    return p('trasportato');
  }
  if (altro === 'nessuno') return p('strada');
  if (['non_identificato', 'non_assicurato', 'rubato', 'liquidazione'].includes(altro)) {
    if (altro === 'non_identificato' && s.danni === 'cose') return p('fondo_no');
    return p('fondo');
  }
  if (altro === 'estero') return p('uci');
  if (s.ruolo === 'pedone') return p('ordinaria');
  if (s.colpa === 'mia') return p('colpa_mia');
  if (falso(s.due_veicoli)) { note.push('Con più di due veicoli coinvolti il risarcimento diretto non vale.'); return p('ordinaria'); }
  if (['gravi', 'decesso'].includes(s.danni)) { note.push('Le ferite gravi del conducente non rientrano nel risarcimento diretto, che copre solo le lesioni lievi (postumi fino al 9%).'); return p('ordinaria'); }
  if (s.due_veicoli === undefined || s.due_veicoli === null || s.due_veicoli === '') mancano.push('due_veicoli');
  return p('diretto');
}

// ---------- i termini ----------

/**
 * Entro quando l'assicurazione deve fare un'offerta motivata o dire perché non la fa.
 * Art. 148 c. 1-2 (30/60/90 giorni), c. 5 (integrazioni: si riparte), c. 2-bis (controlli antifrode: +30);
 * UCI e mandatario estero: tre mesi (artt. 125 c. 5-bis e 152 c. 5).
 * @returns {{ scadenza, inizio, giorni?, mesi?, regola, perche, controlli? } | null}
 */
export function termineOfferta(s = {}, proc = proceduraDi(s)) {
  const dr = data(s.data_richiesta);
  if (!dr || !proc?.id || ['fondo', 'fondo_no', 'colpa_mia', 'strada'].includes(proc.id)) return null;
  if (proc.id === 'uci' || proc.id === 'estero') {
    const r = proc.id === 'uci' ? R.uci : R.estero;
    return { inizio: iso(dr), mesi: r.mesi, scadenza: iso(aggiungiMesi(dr, r.mesi)), regola: proc.id, perche: `${r.mesi} mesi dalla richiesta` };
  }
  const persona = PERSONA.includes(s.danni);
  const cai = s.cai === 'entrambi' && !persona && proc.id !== 'trasportato';
  const giorni = persona ? R.offerta_lesioni.giorni : cai ? R.offerta_cose.giorni_cai : R.offerta_cose.giorni;
  const di = data(s.data_integrazioni);
  const inizio = s.risposta === 'integrazioni' && di && di >= dr ? di : dr;
  const out = {
    inizio: iso(inizio), giorni, scadenza: iso(aggiungiGiorni(inizio, giorni)),
    regola: persona ? 'offerta_lesioni' : 'offerta_cose',
    perche: persona ? `${giorni} giorni per le ferite` : cai ? `${giorni} giorni: constatazione amichevole firmata da entrambi` : `${giorni} giorni per i soli danni a cose`,
    integrazioni: inizio !== dr,
  };
  const dc = data(s.data_controlli);
  if (s.risposta === 'controlli' && dc) out.controlli = iso(aggiungiGiorni(dc, R.antifrode.giorni));
  return out;
}

/** Da quando si può iniziare la causa (art. 145; per il Fondo art. 287). */
export function termineAzione(s = {}, proc = proceduraDi(s)) {
  const dr = data(s.data_richiesta);
  if (!dr || !proc?.id || ['fondo_no', 'colpa_mia', 'strada', 'estero', 'uci'].includes(proc.id)) return null;
  if (proc.id === 'fondo') {
    return s.altro_veicolo === 'liquidazione'
      ? { data: iso(aggiungiMesi(dr, R.fondo_azione.mesi_liquidazione)), regola: 'fondo_azione', perche: `${R.fondo_azione.mesi_liquidazione} mesi dalla richiesta` }
      : { data: iso(aggiungiGiorni(dr, R.fondo_azione.giorni)), regola: 'fondo_azione', perche: `${R.fondo_azione.giorni} giorni dalla richiesta` };
  }
  const persona = PERSONA.includes(s.danni);
  const g = persona ? R.azione_145.giorni_persona : R.azione_145.giorni;
  return { data: iso(aggiungiGiorni(dr, g)), regola: 'azione_145', perche: `${g} giorni dalla richiesta` };
}

/**
 * Prescrizione: due anni dall'incidente (art. 2947 c. 2 c.c.). Ogni richiesta scritta arrivata prima
 * della scadenza la interrompe e fa ripartire due anni (artt. 2943 c. 4 e 2945 c. 1). Una richiesta
 * arrivata dopo non fa rivivere un diritto già prescritto.
 * @returns {{ scadenza, da, interruzioni: string[], persa: boolean } | null}
 */
export function prescrizione(s = {}) {
  const di = data(s.data_incidente);
  if (!di) return null;
  const mesi = R.prescrizione.anni * 12;
  let scad = aggiungiMesi(di, mesi), da = 'incidente';
  const usate = [];
  const atti = [['richiesta', s.data_richiesta], ['sollecito', s.data_sollecito]]
    .map(([k, d]) => [k, data(d)]).filter(([, d]) => d && d >= di).sort((a, b) => a[1] - b[1]);
  let persa = false;
  for (const [k, d] of atti) {
    if (d > scad) { persa = true; break; }
    scad = aggiungiMesi(d, mesi); da = k; usate.push(iso(d));
  }
  return { scadenza: iso(scad), da, interruzioni: usate, persa };
}

/**
 * Arbitro Assicurativo: presupposti, valore, tempi.
 * @returns {{ stato: 'si'|'no'|'forse'|'dopo_reclamo'|'aspetta'|'non_serve', motivi: string[], fineRisposta?, fineRicorso?, contestato? }}
 */
export function arbitro(s = {}, proc = proceduraDi(s), oggiData = oggiDi()) {
  const oggi = data(oggiData);
  const motivi = [];
  if (!proc?.id || ['colpa_mia', 'strada', 'fondo_no'].includes(proc.id)) return { stato: 'non_serve', motivi };
  if (proc.id === 'fondo') return { stato: 'no', motivi: [R.aas_esclusi.testo] };
  if (proc.id === 'estero' || proc.id === 'uci') motivi.push('Con un\'assicurazione estera l\'Arbitro decide solo se l\'impresa aderisce: verificalo sul sito dell\'AAS («Individua il destinatario del tuo ricorso»).');
  const richiesto = pos(s.importo_richiesto), offerto = pos(s.importo_offerto);
  const contestato = richiesto !== null ? (s.risposta === 'offerta' && offerto !== null ? Math.max(0, richiesto - offerto) : richiesto) : null;
  const limite = R.aas_valore.euro;
  if (contestato !== null && contestato > limite) return { stato: 'no', motivi: [`Contesti ${fmtEur(contestato)}: oltre i ${fmtEur(limite)} che l'Arbitro può decidere per chi ha subito il danno.`], contestato };
  if (oggi < data(R.aas.dal)) return { stato: 'no', motivi: ['L\'Arbitro Assicurativo funziona dal 15 gennaio 2026.'], contestato };
  const dr = data(s.data_reclamo);
  if (!dr) return { stato: 'dopo_reclamo', motivi: [...motivi, R.aas_presupposti.testo], contestato };
  if (s.risposta_reclamo === 'soddisfacente') return { stato: 'non_serve', motivi: ['L\'assicurazione ti ha dato ragione nella risposta al reclamo.'], contestato };
  const P = R.aas_presupposti;
  if (dr < data(P.transitorio_dal)) return { stato: 'no', motivi: ['Il reclamo è anteriore al 15 gennaio 2025: per l\'Arbitro serve un reclamo più recente, ma sulla stessa questione non se ne può fare un altro per riaprire il termine.'], contestato };
  const di = data(s.data_incidente);
  if (di && di < aggiungiMesi(dr, -12 * P.anni)) return { stato: 'no', motivi: [`L'incidente è di più di ${P.anni} anni prima del reclamo.`], contestato };
  const fineRisposta = aggiungiGiorni(dr, R.reclamo_impresa.giorni);
  let fineRicorso = aggiungiMesi(dr, P.mesi);
  const transitorio = data(P.transitorio_fino);
  if (fineRicorso < transitorio) fineRicorso = transitorio;
  const base = { fineRisposta: iso(fineRisposta), fineRicorso: iso(fineRicorso), contestato };
  if (oggi > fineRicorso) return { stato: 'no', motivi: [`Il termine per il ricorso è finito il ${lungo(fineRicorso)}.`], ...base };
  if (s.risposta_reclamo === 'insoddisfacente' || oggi > fineRisposta) return { stato: contestato === null ? 'forse' : 'si', motivi, ...base };
  return { stato: 'aspetta', motivi, ...base };
}

// ---------- cosa fare subito ----------

/** I passi dei primi giorni, con la scadenza dei tre giorni per l'avviso. */
export function subito(s = {}) {
  const lista = [];
  const conducente = s.ruolo === 'conducente' || !s.ruolo;
  lista.push({ titolo: 'Metti in sicurezza te e gli altri', testo: 'Fermati, accendi le luci di emergenza e, se puoi, sposta le persone fuori dalla carreggiata. Se ci sono solo danni alle cose, non intralciare il traffico; prima fai qualche foto della posizione dei veicoli.', fonte: fonte('fermarsi') });
  lista.push({ titolo: 'Se c\'è un ferito, chiama il 112', testo: 'Il numero unico per le emergenze. Chi è coinvolto deve fermarsi e prestare assistenza ai feriti.', fonte: fonte('fermarsi') });
  if (conducente) lista.push({ titolo: 'Scambiate i dati', testo: 'Nome, targa, assicurazione e numero di polizza dell\'altro conducente; con una targa straniera anche la carta verde.', fonte: fonte('fermarsi') });
  if (conducente && s.altro_veicolo !== 'nessuno') lista.push({ titolo: 'Compilate la constatazione amichevole (CAI)', testo: `${R.cai.testo} Con le firme di tutti e due l'offerta per i soli danni a cose arriva in ${R.offerta_cose.giorni_cai} giorni invece di ${R.offerta_cose.giorni}. Se non siete d'accordo, non firmare: descrivi i fatti nella denuncia.`, fonte: fonte('cai') });
  lista.push({ titolo: 'Foto e testimoni', testo: `Fotografa i danni, le targhe, la strada e la segnaletica. Chiedi nome e telefono a chi ha visto. ${R.testimoni.testo}`, fonte: fonte('testimoni') });
  if (s.altro_veicolo === 'non_identificato' || s.altro_veicolo === 'non_assicurato' || PERSONA.includes(s.danni)) lista.push({ titolo: 'Chiama polizia, carabinieri o vigili', testo: 'Con un veicolo scappato o senza assicurazione, o con dei feriti, il verbale delle autorità è la prova più forte. Annota il comando intervenuto.', fonte: null });
  if (PERSONA.includes(s.danni)) lista.push({ titolo: 'Fatti visitare e conserva i certificati', testo: 'Pronto soccorso, visite, ricevute delle spese: servono per la richiesta e il certificato di guarigione fa partire i 90 giorni.', fonte: fonte('offerta_lesioni') });
  if (conducente) lista.push({ titolo: `Avvisa la tua assicurazione entro ${R.avviso_3_giorni.giorni} giorni`, testo: `${R.avviso_3_giorni.testo} ${R.denuncia.testo}`, fonte: fonte('avviso_3_giorni') });
  lista.push({ titolo: 'Non riparare prima della perizia', testo: R.riparazione.testo, fonte: fonte('riparazione') });
  const di = data(s.data_incidente);
  const avviso = di && conducente ? iso(aggiungiGiorni(di, R.avviso_3_giorni.giorni)) : null;
  return { passi: lista, avviso };
}

// ---------- la valutazione completa ----------

function nuovoEsito() {
  return { procedura: null, verdetto: null, subito: null, voci: [], scadenze: [], passi: [], fonti: [], lettere: [], termini: {}, avvocato: false };
}

/**
 * Valuta un incidente stradale.
 * @param {object} s  risposte (vedi src/domande.js): ruolo, altro_veicolo, dove, danni, colpa, due_veicoli, cai,
 *   data_incidente, data_richiesta, risposta, data_integrazioni, data_controlli, importo_richiesto, importo_offerto,
 *   offerta_accettata, data_accettazione, data_sollecito, data_reclamo, risposta_reclamo, denuncia_fatta
 * @param {{ oggi?: string }} opz
 */
export function valutaIncidente(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito();
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione });
  const scad = (d, titolo, testo, tipo = 'scadenza') => { const x = data(d); if (x) e.scadenze.push({ data: iso(x), titolo, testo, tipo, scaduta: x < oggi && tipo !== 'info', gia: x < oggi && tipo === 'info', giorniMancanti: Math.max(0, giorniTra(oggi, x)) }); };
  const usa = (...ids) => e.fonti.push(...ids.map(fonte));

  const proc = proceduraDi(s);
  e.procedura = proc.id ? { id: proc.id, titolo: proc.titolo, destinatario: proc.destinatario, testo: proc.regole.map((id) => R[id].testo).join(' '), note: proc.note } : null;
  usa(...proc.regole);

  // cosa fare subito: sempre, in evidenza nei primi giorni
  const sb = subito(s);
  const di = data(s.data_incidente);
  e.subito = { passi: sb.passi, inEvidenza: !di || giorniTra(di, oggi) <= R.avviso_3_giorni.giorni + 4 };
  if (sb.avviso && !vero(s.denuncia_fatta) && !s.data_richiesta) scad(sb.avviso, 'Avvisa la tua assicurazione', `${R.avviso_3_giorni.testo}`, 'avviso');
  usa('fermarsi', 'avviso_3_giorni', 'denuncia');

  if (!di) voce('dato', 'Quando è successo?', 'Dalla data dell\'incidente contiamo i tre giorni per l\'avviso e i due anni della prescrizione.', 'data_incidente');
  if (di && di > oggi) voce('dato', 'La data dell\'incidente è nel futuro', 'Controlla la data.', 'data_incidente');
  for (const m of proc.mancano) {
    if (m === 'ruolo') voce('dato', 'Come eri coinvolto?', 'Conducente, passeggero o pedone: cambia a chi chiedere il risarcimento.', 'ruolo');
    if (m === 'altro_veicolo') voce('dato', 'Quale altro veicolo?', 'Identificato e assicurato, con targa straniera, scappato o senza assicurazione: cambia la procedura.', 'altro_veicolo');
    if (m === 'due_veicoli') voce('dato', 'Erano coinvolti solo due veicoli?', 'Il risarcimento diretto vale solo tra due veicoli a motore.', 'due_veicoli');
  }
  if (!s.danni && proc.id) voce('dato', 'Che danni ci sono?', 'Con ferite i termini sono di 90 giorni e servono documenti medici.', 'danni');
  for (const n of proc.note || []) voce('forse', 'Da sapere', n);

  // prescrizione
  const pr = prescrizione(s);
  if (pr) {
    e.termini.prescrizione = pr;
    usa('prescrizione', 'interruzione');
    if (PERSONA.includes(s.danni)) { usa('prescrizione_reato'); }
    scad(pr.scadenza, 'Ultimo giorno prima della prescrizione', `${R.prescrizione.testo} ${pr.da === 'incidente' ? 'Contati dal giorno dell\'incidente.' : `Ripartiti dalla ${pr.da === 'richiesta' ? 'richiesta' : 'lettera di sollecito'} arrivata all'assicurazione.`} Una richiesta scritta prima di questa data li fa ripartire.`, 'prescrizione');
    if (pr.persa) voce('no', 'Una lettera è arrivata dopo i due anni', 'Una richiesta arrivata quando la prescrizione era già compiuta non la interrompe. Se ci sono ferite, il termine può essere più lungo: chiedi a un avvocato.');
  }

  // casi senza risarcimento RC auto
  if (proc.id === 'strada') {
    e.verdetto = { tono: 'forse', titolo: proc.titolo, testo: `${R.custodia.testo} Questo strumento non prepara la richiesta all'ente che gestisce la strada. Se avevi una polizza facoltativa (kasko, infortuni del conducente, cristalli), leggi le sue condizioni.` };
    return chiudi(e);
  }
  if (proc.id === 'colpa_mia') {
    e.verdetto = { tono: 'no', titolo: proc.titolo, testo: `La tua RC auto risarcisce i danni che hai causato agli altri, non i tuoi. ${R.responsabilita.testo} Avvisa comunque la tua assicurazione entro ${R.avviso_3_giorni.giorni} giorni: ${R.avviso_omesso.testo.split('. ')[0]}.` };
    voce('forse', 'Le tue garanzie facoltative', 'I danni al tuo veicolo e le tue ferite li copre solo una polizza facoltativa, se l\'hai: kasko, collisione, infortuni del conducente. Leggi le condizioni: per le liti con la tua compagnia su queste polizze serve la mediazione o l\'Arbitro Assicurativo.');
    usa('avviso_omesso', 'mediazione');
    if (s.colpa === 'mia' && s.cai !== 'entrambi') voce('forse', 'Se non sei sicuro', `${R.responsabilita.testo.split('. ')[1]} Se pensi che anche l'altro abbia colpa, indicalo nella denuncia.`);
    return chiudi(e);
  }
  if (proc.id === 'fondo_no') {
    e.verdetto = { tono: 'no', titolo: proc.titolo, testo: `${R.fondo.testo} Se avevi una kasko o una polizza atti vandalici, leggi le sue condizioni.` };
    return chiudi(e);
  }
  if (!proc.id) {
    e.verdetto = { tono: 'dato', titolo: 'Rispondi a due domande per sapere a chi chiedere il risarcimento', testo: 'Come eri coinvolto e quale altro veicolo c\'era. Intanto, se l\'incidente è appena successo, ecco cosa fare subito.' };
    return chiudi(e);
  }

  // colpa condivisa o incerta
  if (s.ruolo === 'conducente' && ['entrambi', 'non_so'].includes(s.colpa)) {
    voce('forse', s.colpa === 'entrambi' ? 'Colpa di tutti e due: risarcimento in proporzione' : 'Colpa da stabilire', `${R.responsabilita.testo} L'assicurazione risarcisce la parte di danno che non dipende da te.`);
    usa('responsabilita');
  }
  if (s.ruolo === 'conducente' && s.cai === 'entrambi') { voce('si', 'Constatazione amichevole firmata da tutti e due', R.cai.testo); usa('cai'); }
  if (s.ruolo === 'conducente' && s.cai === 'uno') voce('forse', 'Constatazione firmata da uno solo', `Vale come denuncia, ma senza le due firme non c'è la presunzione dell'art. 143${s.danni === 'cose' ? ` e l'offerta arriva in ${R.offerta_cose.giorni} giorni invece di ${R.offerta_cose.giorni_cai}` : ''}.`);
  if (s.danni === 'cose' && vero(s.testimoni)) { voce('forse', 'Indica subito i testimoni', R.testimoni.testo); usa('testimoni'); }
  if (proc.id === 'fondo' && s.altro_veicolo === 'rubato') { voce('forse', 'Veicolo rubato', R.fondo_rubato.testo); usa('fondo_rubato'); }
  if (proc.id === 'fondo' && s.altro_veicolo === 'non_identificato' && PERSONA.includes(s.danni)) voce('forse', 'Danni al veicolo', `Con un veicolo non identificato i danni alle cose sono risarciti solo se le ferite sono gravi, per la parte oltre ${fmtEur(R.fondo.euro)}.`);
  if (proc.id === 'fondo' && s.altro_veicolo === 'non_assicurato') voce('si', 'Anche i danni alle cose', 'Con un veicolo non assicurato il Fondo risarcisce i danni alla persona e alle cose.');

  // ferite gravi o decesso: serve una persona
  if (['gravi', 'decesso'].includes(s.danni)) {
    e.avvocato = true;
    voce('forse', 'Fatti assistere', 'Con ferite gravi o un decesso la valutazione del danno alla persona è complessa: rivolgiti a un avvocato o a un\'associazione di vittime della strada o di consumatori. Qui trovi i termini e la prima lettera, non un parere.');
  }

  // termini dell'offerta
  const to = termineOfferta(s, proc);
  const ta = termineAzione(s, proc);
  e.termini.offerta = to; e.termini.azione = ta;
  const dr = data(s.data_richiesta);
  if (dr) {
    if (to) {
      usa(to.regola === 'offerta_lesioni' || to.regola === 'offerta_cose' ? to.regola : to.regola === 'uci' ? 'uci' : 'estero');
      if (to.integrazioni) { voce('si', 'Hai mandato i documenti in più', R.integrazioni.testo); usa('integrazioni'); }
      if (s.risposta !== 'pagato' && s.risposta !== 'offerta') scad(to.scadenza, proc.id === 'uci' ? 'L\'UCI deve fare l\'offerta o dire di no' : proc.id === 'estero' ? 'L\'assicurazione estera deve rispondere' : 'L\'assicurazione deve fare l\'offerta o dire di no', `${to.perche}${to.integrazioni ? ', contati dai documenti in più' : ''}.`, 'offerta');
      if (to.controlli) { scad(to.controlli, 'Decisione finale dopo i controlli', R.antifrode.testo, 'offerta'); usa('antifrode'); }
      if (proc.id === 'estero') scad(aggiungiMesi(dr, R.organismo_indennizzo.mesi), 'Se non rispondono: Organismo di indennizzo', R.organismo_indennizzo.testo.split('. ')[0] + '.', 'info');
    }
    if (ta) { scad(ta.data, 'Si può iniziare la causa', `${ta.perche}. Prima serve la negoziazione assistita con un avvocato, o il ricorso all'Arbitro Assicurativo.`, 'info'); usa(ta.regola); }
    if (s.danni === 'cose' && to && s.risposta !== 'pagato') { voce('forse', 'La perizia', `${R.accertamenti.testo} ${R.riparazione.testo.split('. ').slice(0, 2).join('. ')}.`); usa('accertamenti', 'riparazione'); }
  } else if (proc.id !== 'fondo') {
    voce('dato', 'Hai già mandato la richiesta di risarcimento?', 'Dalla data in cui l\'assicurazione la riceve partono i giorni per l\'offerta.', 'data_richiesta');
  }

  // verdetto
  const fine = to ? data(to.scadenza) : null;
  const prossimaPrescr = pr ? data(pr.scadenza) : null;
  if (pr && prossimaPrescr < oggi) {
    e.verdetto = { tono: PERSONA.includes(s.danni) ? 'forse' : 'no', titolo: `I due anni sono finiti il ${lungo(prossimaPrescr)}`, testo: `${R.prescrizione.testo} ${PERSONA.includes(s.danni) ? R.prescrizione_reato.testo.split('. ')[0] + ': chiedi subito a un avvocato.' : 'Se l\'assicurazione ha riconosciuto per iscritto il tuo diritto, o se c\'è stata un\'altra richiesta scritta che non hai indicato, la prescrizione può essere stata interrotta.'}` };
  } else if (!dr) {
    e.verdetto = { tono: 'si', titolo: 'Il primo passo: la richiesta di risarcimento', testo: `Mandala ${a(proc.destinatario)}, con raccomandata con ricevuta di ritorno o PEC.${pr ? ` Hai tempo fino al ${lungo(prossimaPrescr)} per non perdere il diritto, ma prima la mandi, prima ${proc.id === 'fondo' ? 'parte la liquidazione' : 'corrono i giorni per l\'offerta'}.` : ''}` };
    e.lettere.push('richiesta');
  } else if (s.risposta === 'pagato') {
    e.verdetto = { tono: 'si', titolo: 'Ti hanno pagato', testo: `Se la somma ti sembra bassa e l'hai incassata come acconto, puoi ancora chiedere la differenza entro la prescrizione. ${R.accesso_atti.testo}` };
    usa('accesso_atti');
  } else if (s.risposta === 'offerta') {
    usa('pagamento');
    const off = pos(s.importo_offerto), ric = pos(s.importo_richiesto);
    if (s.offerta_accettata === 'si') {
      const dpag = data(s.data_accettazione) ? aggiungiGiorni(data(s.data_accettazione), R.pagamento.giorni) : null;
      if (dpag) scad(dpag, 'L\'assicurazione deve pagare', `${R.pagamento.giorni} giorni da quando ha ricevuto il tuo sì.`, 'offerta');
      e.verdetto = { tono: 'si', titolo: dpag ? `Devono pagarti entro il ${lungo(dpag)}` : `Devono pagarti entro ${R.pagamento.giorni} giorni dal tuo sì`, testo: R.pagamento.testo };
      if (dpag && dpag < oggi) { voce('no', 'Pagamento in ritardo', 'Manda un sollecito scritto: vale anche come messa in mora.'); e.lettere.push('sollecito'); }
    } else {
      e.verdetto = { tono: 'forse', titolo: off !== null && ric !== null ? `Offerta di ${fmtEur(off)} su ${fmtEur(ric)} chiesti` : 'Hai ricevuto un\'offerta', testo: `${R.pagamento.testo} Se non ti basta, puoi incassarla come acconto, chiedere spiegazioni e la differenza per iscritto, poi fare reclamo e, se serve, rivolgerti all'Arbitro Assicurativo o a un avvocato per la negoziazione assistita.` };
      e.lettere.push('sollecito', 'reclamo');
    }
  } else if (s.risposta === 'rifiuto') {
    e.verdetto = { tono: 'forse', titolo: 'Ti hanno detto di no', testo: 'Il rifiuto deve essere motivato. Rispondi per iscritto contestando i motivi e chiedendo il risarcimento: la lettera vale anche come messa in mora e fa ripartire la prescrizione. Poi reclamo, Arbitro Assicurativo o negoziazione assistita con un avvocato.' };
    e.lettere.push('sollecito', 'reclamo');
  } else if (s.risposta === 'controlli' && to?.controlli) {
    const fc = data(to.controlli);
    e.verdetto = fc < oggi
      ? { tono: 'si', titolo: `La decisione finale andava comunicata entro il ${lungo(fc)}`, testo: `${R.antifrode.testo} Manda un sollecito e, se non arriva risposta, un reclamo.` }
      : { tono: 'forse', titolo: `Decisione finale entro il ${lungo(fc)}`, testo: R.antifrode.testo };
    e.lettere.push('sollecito', 'reclamo');
  } else if (fine && fine < oggi) {
    e.verdetto = { tono: 'si', titolo: `Il termine per l'offerta è finito il ${lungo(fine)}`, testo: `L'assicurazione doveva fare un'offerta motivata o spiegare perché non la fa (${to.perche}). Manda un sollecito che vale come messa in mora, poi un reclamo all'ufficio reclami.` };
    e.lettere.push('sollecito', 'reclamo');
  } else if (fine) {
    e.verdetto = { tono: 'si', titolo: `L'assicurazione ha tempo fino al ${lungo(fine)}`, testo: `Per fare un'offerta motivata o spiegare perché non la fa (${to.perche}${to.integrazioni ? ', contati da quando ha ricevuto i documenti in più' : ''}).${s.risposta === 'integrazioni' && !to.integrazioni ? ' Indica quando le hai mandato i documenti in più: i giorni ripartono da lì.' : ''}` };
  } else if (proc.id === 'fondo') {
    e.verdetto = { tono: 'si', titolo: 'Richiesta al Fondo mandata', testo: `${R.fondo_azione.testo}` };
    e.lettere.push('sollecito');
  } else {
    e.verdetto = { tono: 'dato', titolo: proc.titolo, testo: 'Indica come ha risposto l\'assicurazione.' };
  }
  if (s.risposta === 'integrazioni' && !s.data_integrazioni) voce('dato', 'Quando hai mandato i documenti?', R.integrazioni.testo, 'data_integrazioni');
  if (s.risposta === 'controlli' && !s.data_controlli) voce('dato', 'Quando ti hanno scritto dei controlli?', R.antifrode.testo, 'data_controlli');

  // reclamo, IVASS, Arbitro, negoziazione: solo dopo la richiesta
  if (dr && s.risposta !== 'pagato' && !(s.risposta === 'offerta' && s.offerta_accettata === 'si')) {
    const aa = arbitro(s, proc, oggi);
    e.termini.arbitro = aa;
    usa('reclamo_impresa', 'reclamo_ivass', 'ivass_recapiti');
    const drc = data(s.data_reclamo);
    if (drc && s.risposta_reclamo !== 'soddisfacente') {
      const f45 = aggiungiGiorni(drc, R.reclamo_impresa.giorni);
      if (s.risposta_reclamo !== 'insoddisfacente') scad(f45, 'L\'ufficio reclami deve risponderti', `${R.reclamo_impresa.giorni} giorni dal reclamo.`, 'reclamo');
      if (s.risposta_reclamo === 'insoddisfacente' || f45 < oggi) {
        voce('si', 'Puoi fare reclamo all\'IVASS', R.reclamo_ivass.testo);
        if (!e.lettere.includes('ivass')) e.lettere.push('ivass');
      }
    }
    if (proc.id === 'fondo') voce('no', 'Arbitro Assicurativo: non per il Fondo', R.aas_esclusi.testo.split('. ')[0] + '.');
    if (proc.id !== 'fondo') {
      usa('aas', 'aas_presupposti', 'aas_valore', 'aas_esclusi');
      if (aa.stato === 'si' || aa.stato === 'forse') {
        voce(aa.stato, aa.contestato !== null && aa.contestato !== undefined ? `Arbitro Assicurativo: contesti ${fmtEur(aa.contestato)}, entro il limite` : 'Arbitro Assicurativo: indica quanto contesti', `${R.aas_valore.testo} ${R.aas.testo} Puoi ricorrere fino al ${lungo(data(aa.fineRicorso))}.${aa.motivi.length ? ' ' + aa.motivi.join(' ') : ''}`, aa.stato === 'forse' ? 'importo_richiesto' : undefined);
      } else if (aa.stato === 'aspetta') {
        voce('forse', 'Arbitro Assicurativo: prima aspetta la risposta al reclamo', `Fino al ${lungo(data(aa.fineRisposta))}. Poi puoi ricorrere fino al ${lungo(data(aa.fineRicorso))}. ${R.aas_valore.testo}`);
      } else if (aa.stato === 'dopo_reclamo') {
        voce('forse', 'Arbitro Assicurativo: serve prima il reclamo', `${aa.motivi.join(' ')} ${R.aas_valore.testo}`);
        if (!e.lettere.includes('reclamo')) e.lettere.push('reclamo');
      } else if (aa.stato === 'no') {
        voce('no', 'Arbitro Assicurativo: non in questo caso', aa.motivi.join(' '));
      }
      if (aa.fineRicorso && (aa.stato === 'si' || aa.stato === 'forse' || aa.stato === 'aspetta')) scad(aa.fineRicorso, 'Ultimo giorno per ricorrere all\'Arbitro Assicurativo', 'Dodici mesi dal primo reclamo; per i reclami dal 15 gennaio 2025, almeno fino al 15 gennaio 2027.', 'reclamo');
    }
    // negoziazione assistita e mediazione
    usa('negoziazione', 'negoziazione_tempi', 'negoziazione_piccole', 'mediazione');
    const ric = pos(s.importo_richiesto);
    voce('forse', 'Prima di una causa: negoziazione assistita', `${R.negoziazione.testo}${ric !== null && ric <= R.negoziazione_piccole.euro ? ` ${R.negoziazione_piccole.testo}` : ''} ${R.negoziazione_tempi.testo}`);
    voce('si', 'Niente mediazione obbligatoria per l\'incidente', R.mediazione.testo);
  }

  // passi in ordine
  if (!dr) {
    e.passi.push(
      { titolo: 'Prepara la richiesta di risarcimento', testo: proc.id === 'fondo' ? `Descrivi l'incidente e i danni e allega il verbale delle autorità${PERSONA.includes(s.danni) ? ', i certificati medici e le ricevute delle spese' : ''}. ${R.fondo_azione.testo}` : PERSONA.includes(s.danni) ? R.offerta_lesioni.testo : `${R.offerta_cose.testo.split('. ')[0]}. ${s.danni === 'cose' ? R.testimoni.testo.split('. ')[0] + '.' : ''}` },
      { titolo: 'Mandala con raccomandata con ricevuta di ritorno o PEC', testo: proc.id === 'diretto' ? R.diretto_causa.testo.split('. ').slice(1).join('. ') : proc.id === 'fondo' ? R.fondo_recapiti.testo : proc.id === 'uci' ? R.uci_recapiti.testo : 'Conserva la ricevuta: da lì partono i giorni per l\'offerta e si interrompe la prescrizione.' },
    );
    usa('offerta_cose', 'offerta_lesioni', 'interruzione');
  }
  if (proc.id === 'estero') e.passi.push({ titolo: 'Trova il mandatario in Italia', testo: R.centro_informazione.testo });
  if (dr && s.risposta !== 'pagato') {
    e.passi.push(
      { titolo: 'Sollecito e messa in mora', testo: `${R.mora.testo} ${R.interruzione.testo}` },
      { titolo: 'Reclamo all\'ufficio reclami', testo: R.reclamo_impresa.testo },
      { titolo: 'Reclamo all\'IVASS', testo: `${R.reclamo_ivass.testo} ${R.ivass_recapiti.testo}` },
      proc.id === 'fondo' ? { titolo: 'La causa', testo: `${R.fondo_azione.testo} Prima serve la negoziazione assistita con un avvocato.` } : { titolo: 'Arbitro Assicurativo o negoziazione assistita', testo: `${R.aas_valore.testo} ${R.negoziazione.testo}` },
    );
    usa('mora', 'interruzione');
  }
  if (!e.lettere.includes('richiesta')) e.lettere.push('richiesta');
  return chiudi(e);
}

function chiudi(e) {
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  if (e.verdetto?.tono === 'si' && e.voci.some((v) => v.esito === 'dato' && ['ruolo', 'altro_veicolo'].includes(v.dato))) e.verdetto = { ...e.verdetto, tono: 'dato' };
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaIncidente in testo semplice, per il server MCP e l'assistente. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.procedura) righe.push(`Procedura: ${esito.procedura.titolo}.${esito.procedura.destinatario ? ` A chi scrivere: ${esito.procedura.destinatario}.` : ''}`);
  if (esito.subito?.inEvidenza) {
    righe.push('Subito:');
    esito.subito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.scadenze?.length) {
    righe.push('Date:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(data(s.data))}: ${s.titolo}${s.scaduta ? ' (passata)' : s.gia ? ' (già possibile)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.lettere?.length) righe.push(`Lettere pronte nello strumento: ${esito.lettere.join(', ')}.`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(data(VERIFICATO))}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale. Con ferite gravi rivolgiti a un avvocato o a un\'associazione.');
  return righe.join('\n');
}
