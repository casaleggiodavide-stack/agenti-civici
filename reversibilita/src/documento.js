// La lettera di sollecito all'INPS quando la domanda di pensione ai superstiti supera i tempi
// del regolamento INPS. I campi mancanti restano evidenziati, da completare. La lettera è di chi
// la firma: non porta il nome del sito.

import { esc } from './comune/interfaccia.js';
import { lungo, ilGiorno } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(lungo(s)) : vuoto(t || 'data'));

/** L'oggetto della lettera. */
export function oggetto(r, e) {
  const tipo = e?.tipo === 'indiretta' ? 'pensione indiretta' : 'pensione di reversibilità';
  return `Sollecito della domanda di ${tipo}${r.protocollo ? ` (protocollo n. ${r.protocollo})` : ''}`;
}

/** La lettera in HTML, pronta da completare e firmare; '' se non serve (termine non passato o INPS già decisa). */
export function sollecito(r, e) {
  if (!e?.lettera || !e.termine) return '';
  const tipo = e.tipo === 'indiretta' ? 'pensione indiretta' : 'pensione di reversibilità';
  const silenzio = e.termine.silenzio_passato
    ? '<p>Faccio presente che sono trascorsi anche 120 giorni dalla presentazione della domanda senza alcuna decisione (art. 7 della legge 533/1973) e mi riservo di presentare ricorso.</p>'
    : '';
  return `<p class="destra">All'INPS, ${v(r.sede_inps, 'sede INPS e PEC')}<br>Al titolare del potere sostitutivo</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, e))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${vuoto('codice fiscale')}, ha presentato in data ${giorno(r.data_domanda, 'data della domanda')} domanda di ${tipo}${r.protocollo ? `, protocollo n. ${esc(r.protocollo)}` : `, protocollo n. ${vuoto('numero di protocollo')}`}, in qualità di superstite di ${v(r.nome_defunto, 'nome e cognome della persona mancata')}, deceduto/a in data ${giorno(r.data_decesso, 'data della morte')}.</p>
    <p>Il regolamento dell'Istituto sui termini dei procedimenti (legge 241/1990, art. 2) fissa in ${e.termine.giorni} giorni dal ricevimento della domanda completa il termine per il provvedimento, scaduto ${esc(ilGiorno(e.termine.data))}. A oggi non ho ricevuto alcuna decisione né richieste di documenti.</p>
    <p>Chiedo pertanto la conclusione del procedimento e la liquidazione della pensione con decorrenza dal ${e.decorrenza ? esc(lungo(e.decorrenza)) : vuoto('primo giorno del mese dopo la morte')}, con gli interessi legali dovuti dalla scadenza del termine ai sensi dell'art. 16, comma 6, della legge 412/1991. Se il responsabile non provvede, chiedo l'intervento del titolare del potere sostitutivo ai sensi dell'art. 2, commi 9-bis e 9-ter, della legge 241/1990.</p>
    ${silenzio}
    <p>Chiedo inoltre di indicarmi il responsabile del procedimento e di comunicarmi eventuali documenti mancanti.</p>
    <p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p>
    <p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
    <p><small>Allegati: copia della ricevuta della domanda; copia di un documento d'identità.</small></p>`;
}

/** La lista dei documenti per la domanda, in HTML da stampare. */
export function promemoria(e) {
  if (!e?.documenti?.length) return '';
  return `<h3>Documenti per la domanda di ${e.tipo === 'indiretta' ? 'pensione indiretta' : 'pensione di reversibilità'}</h3>
    <p>Da preparare prima di fare la domanda online o di andare al patronato. Il patronato ti dice se nel tuo caso serve altro.</p>
    <ol>${e.documenti.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
    ${e.decorrenza ? `<p>La pensione decorre dal ${esc(lungo(e.decorrenza))}.${e.scadenze.some((s) => s.tipo === 'termine' && !s.scaduta) ? ` Fai la domanda prima del ${esc(lungo(e.prescrizione.limite))} per non perdere nessun mese.` : ''}</p>` : ''}`;
}
