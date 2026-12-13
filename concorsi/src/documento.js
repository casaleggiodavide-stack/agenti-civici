// Le lettere di «Concorsi pubblici»: la richiesta di accesso agli atti del concorso e la
// richiesta di correzione del punteggio dei titoli. I campi mancanti restano evidenziati, da
// completare. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const num = (n, t) => (n === undefined || n === null || n === '' ? vuoto(t) : esc(Number(n).toLocaleString('it-IT', { maximumFractionDigits: 2 })));

export const TITOLI_DOC = {
  accesso: 'Istanza di accesso agli atti del concorso',
  correzione: 'Richiesta di riesame e correzione del punteggio attribuito ai titoli',
};

export const oggetto = (tipo, r) => `${TITOLI_DOC[tipo]}${r.concorso ? ` - ${r.concorso}` : ''}`;
export const destinatario = (r) => ({ nome: r.ente || null, pec: r.pec_ente || null });

const testa = (tipo, r) => `<p class="destra">Spett.le ${v(r.ente, 'ente che ha bandito il concorso')}<br>Ufficio concorsi / Ufficio personale<br>PEC: ${v(r.pec_ente, 'PEC dell\'ente')}</p>
  <p class="oggetto">Oggetto: ${esc(TITOLI_DOC[tipo])} «${v(r.concorso, 'titolo o codice del concorso')}»</p>`;
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, candidato/a al concorso indicato in oggetto, con recapito ${v(r.recapito, 'PEC o email')},`;
const firma = (r) => `<p>${vuoto('luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
  <p class="piccolo">Allegato: copia di un documento d'identità (non serve se la richiesta è firmata digitalmente o mandata dalla propria PEC).</p>`;

const MOTIVO = {
  voto_prova: 'verificare la correttezza della valutazione della propria prova e il rispetto dei criteri fissati dalla commissione',
  titoli: 'verificare la correttezza del punteggio attribuito ai titoli dichiarati nella domanda',
  esclusione: 'conoscere le ragioni dell\'esclusione dal concorso e valutare la tutela dei propri interessi',
  graduatoria: 'verificare la correttezza della propria collocazione in graduatoria e dell\'applicazione di preferenze e riserve',
};

export function letteraAccesso(r) {
  const motivo = MOTIVO[r.problema] || MOTIVO.voto_prova;
  return `${testa('accesso', r)}
    <p>${chi(r)}</p>
    <p>visti gli articoli 22 e seguenti della legge 7 agosto 1990, n. 241, e l'articolo 12 del D.P.R. 9 maggio 1994, n. 487,</p>
    <p>CHIEDE</p>
    <p>di prendere visione e di ottenere copia, anche in formato digitale all'indirizzo sopra indicato, dei seguenti documenti:</p>
    <ol>
      <li>i propri elaborati e le proprie prove, compresi il foglio delle risposte e la griglia di correzione, se la prova era a risposta multipla;</li>
      <li>le schede o i giudizi di valutazione della propria prova, con i punteggi parziali;</li>
      <li>i verbali della commissione esaminatrice, in particolare quello della prima riunione con i criteri e le modalità di valutazione delle prove e dei titoli;</li>
      <li>la scheda di valutazione dei titoli dichiarati nella domanda;</li>
      ${r.problema === 'graduatoria' ? '<li>gli atti relativi all\'applicazione dei titoli di preferenza e delle riserve;</li>' : ''}
      <li>${vuoto('altri atti, per esempio gli elaborati dei candidati che ti precedono in graduatoria (facoltativo)')}.</li>
    </ol>
    <p>La richiesta è motivata dall'interesse diretto, concreto e attuale a ${esc(motivo)}${r.data_conoscenza ? `, a seguito della comunicazione o pubblicazione del ${giorno(r.data_conoscenza)}` : ''}.</p>
    <p>Per gli atti che riguardano altri candidati, si ricorda che le comunicazioni ai controinteressati si intendono assolte con un avviso pubblicato sul Portale inPA (art. 12, comma 3, D.P.R. 487/1994).</p>
    <p>Si chiede risposta entro trenta giorni, come previsto dall'articolo 25, comma 4, della legge 241/1990.</p>
    ${firma(r)}`;
}

export function letteraCorrezione(r) {
  return `${testa('correzione', r)}
    <p>${chi(r)}</p>
    <p>PREMESSO</p>
    <ul>
      <li>che nella domanda di partecipazione e nel curriculum registrato sul Portale inPA ha dichiarato i titoli valutabili secondo il bando;</li>
      <li>che ${r.data_conoscenza ? `il ${giorno(r.data_conoscenza)} ` : ''}ha appreso che gli sono stati attribuiti ${num(r.punti_attribuiti, 'punti dati')} punti per i titoli;</li>
      <li>che, secondo la tabella di valutazione dei titoli prevista dal bando (${vuoto('articolo o punto del bando')}), gli spetterebbero ${num(r.punti_attesi, 'punti attesi')} punti;</li>
    </ul>
    <p>in particolare: ${r.titolo_contestato ? esc(r.titolo_contestato) : vuoto('quale titolo non è stato valutato o è stato valutato meno, e dove lo avevi dichiarato')}.</p>
    <p>CHIEDE</p>
    <p>che la commissione riesamini la valutazione dei titoli e, verificato quanto sopra, corregga il punteggio e la conseguente posizione in graduatoria, dandone comunicazione all'indirizzo indicato.</p>
    <p>Allega: ${vuoto('copia della domanda o del curriculum inPA e dei documenti sul titolo')}.</p>
    <p>Resta salva ogni altra tutela nei termini di legge.</p>
    ${firma(r)}`;
}

export function lettera(tipo, r) {
  if (tipo === 'accesso') return letteraAccesso(r);
  if (tipo === 'correzione') return letteraCorrezione(r);
  return '';
}
