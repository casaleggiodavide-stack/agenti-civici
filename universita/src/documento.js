// La lettera di «Università: tasse e borse di studio»: la richiesta di riesame (o di proroga
// e rateizzazione) all'ente per il diritto allo studio. I campi mancanti restano evidenziati.
// Nessun dato lascia il dispositivo: la lettera la firma e la manda la persona.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { ANNO, enteDi, entiDi, requisitoCrediti, fmtEur } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));

const TITOLI = {
  riesame: `Richiesta di riesame in autotutela - borsa di studio a.a. ${ANNO}`,
  proroga: `Revoca della borsa di studio del primo anno a.a. ${ANNO}: richiesta di differimento del termine e di restituzione rateale`,
};

export function oggetto(r, esito) {
  const t = TITOLI[esito.documento?.tipo] || 'Comunicazione';
  return `${t}${r.matricola ? ` - matricola/domanda ${r.matricola}` : ''}`;
}

/** L'ente destinatario: quello scelto (o l'unico della Regione), con la PEC scritta dalla persona. */
export function destinatario(r) {
  const e = enteDi(r.ente) || (entiDi(r.area).length === 1 ? entiDi(r.area)[0] : null);
  return { nome: e?.ente || null, pec: r.pec_ente || null };
}

const MOTIVI = {
  merito: (r) => {
    const req = requisitoCrediti(r.corso, Number(r.anno));
    return `alla data del 10 agosto risultano registrati ${v(r.cfu_totali, 'numero di crediti')} crediti${req ? `, a fronte dei ${req} richiesti per il ${esc(String(r.anno))}° anno dall'art. 5 del D.M. 1320/2021` : ''}${r.bonus_usato || r.bonus_residuo ? ', oltre al bonus disponibile (art. 5, comma 7)' : ''}, come risulta dal libretto allegato`;
  },
  isee: (r) => `l'ISEE per le prestazioni universitarie del nucleo è pari a ${r.isee ? esc(fmtEur(Number(r.isee))) : vuoto('ISEE')}${r.ispe ? ` e l'ISPE a ${esc(fmtEur(Number(r.ispe)))}` : ''}, entro le soglie del bando, come risulta dall'attestazione allegata`,
  documenti: () => `la documentazione richiesta è stata ${vuoto('presentata il … / è allegata alla presente')}`,
  scadenza: () => `la domanda è stata presentata il ${vuoto('data')} come risulta dalla ricevuta allegata; ${vuoto('eventuale problema del portale o della PEC')}`,
  altro: () => vuoto('descrivi l\'errore che hai trovato, con date e documenti'),
};

export function lettera(r, esito) {
  const d = esito.documento;
  if (!d) return '';
  const dest = destinatario(r);
  const T = `<p class="destra">Spett.le ${dest.nome ? esc(dest.nome) : vuoto('nome dell\'ente per il diritto allo studio')}<br>PEC: ${dest.pec ? esc(dest.pec) : vuoto('PEC dell\'ente')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, esito))}</p>`;
  const chi = `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${vuoto('codice fiscale')}, iscritto/a a ${v(r.ateneo, 'università e corso')}${r.anno ? `, ${esc(String(r.anno))}° anno` : ''}, ${r.matricola ? `matricola o domanda n. ${esc(r.matricola)}, ` : ''}recapito per le comunicazioni ${v(r.recapito, 'PEC o email')},`;
  const firma = `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
  const quando = `${r.data_esito ? `comunicato/pubblicato il ${giorno(r.data_esito)}` : `comunicato/pubblicato il ${vuoto('data')}`}`;

  if (d.tipo === 'proroga') {
    return `${T}
      <p>${chi}</p>
      <p>premesso che con provvedimento ${quando} codesto Ente ha disposto la revoca della borsa di studio a.a. ${esc(ANNO)} per il mancato conseguimento di 20 crediti entro il 30 novembre (D.M. 1320/2021, art. 5, comma 4), e che alla data indicata risultano ${v(r.cfu_30nov, 'numero di crediti')} crediti;</p>
      <p>considerato che ${vuoto('spiega il motivo eccezionale: malattia, problemi familiari, esami sostenuti ma non ancora registrati, appelli non disponibili…')};</p>
      <p>CHIEDE</p>
      <p>1. il differimento del termine per il conseguimento dei crediti, che l'art. 5, comma 4, del D.M. 1320/2021 consente all'Ente nei casi eccezionali fino a 90 giorni, e la conseguente sospensione della revoca;</p>
      <p>2. in subordine, la restituzione delle somme in rate mensili sostenibili, secondo le procedure di recupero anche rateale previste dalla stessa norma, e l'indicazione dell'importo esatto da restituire;</p>
      <p>3. una risposta scritta motivata.</p>
      <p>Allegati: ${vuoto('documento d\'identità; libretto con le date degli esami; documentazione del motivo')}.</p>
      ${firma}`;
  }

  const motivo = r.esito_tipo === 'revoca'
    ? `alla data del 30 novembre risultano conseguiti ${v(r.cfu_30nov, 'numero di crediti')} crediti, pari o superiori ai 20 richiesti dall'art. 5, comma 4, del D.M. 1320/2021, come risulta dal libretto allegato`
    : r.esito_tipo === 'importo'
      ? `la condizione dello/a scrivente è quella di studente/ssa ${r.abitazione === 'fuori_sede' ? 'fuori sede: alloggia a titolo oneroso nei pressi della sede del corso per almeno dieci mesi (d.P.C.M. 9 aprile 2001, art. 4, comma 8), con il contratto registrato allegato' : vuoto('fuori sede / pendolare: spiega perché')}`
      : (MOTIVI[r.motivo] || MOTIVI.altro)(r);
  const atto = r.esito_tipo === 'revoca' ? 'la revoca della borsa di studio' : r.esito_tipo === 'importo' ? 'l\'importo della borsa di studio e la condizione abitativa attribuita' : 'l\'esclusione dalla graduatoria della borsa di studio';
  return `${T}
    <p>${chi}</p>
    <p>premesso che con provvedimento ${quando} codesto Ente ha disposto ${atto} a.a. ${esc(ANNO)}${r.motivo && r.esito_tipo === 'escluso' ? ' per il motivo indicato nella graduatoria' : ''};</p>
    <p>rilevato che ${motivo};</p>
    <p>CHIEDE</p>
    <p>il riesame in autotutela del provvedimento e la sua correzione, con ${r.esito_tipo === 'importo' ? 'il ricalcolo dell\'importo spettante' : 'l\'inserimento tra gli aventi diritto (idonei) e l\'attribuzione dei benefici previsti dal bando, compreso l\'esonero dalle tasse e dalla tassa regionale (d.lgs. 68/2012, art. 9, comma 2; legge 549/1995, art. 3, comma 22)'}.</p>
    <p>Chiede inoltre di conoscere il nome del responsabile del procedimento e di ricevere una risposta scritta e motivata. Resta salva ogni altra tutela, anche davanti al giudice amministrativo.</p>
    <p>Allegati: ${vuoto('documento d\'identità; libretto o attestazione ISEE; contratto o ricevute; copia della comunicazione ricevuta')}.</p>
    ${firma}`;
}
