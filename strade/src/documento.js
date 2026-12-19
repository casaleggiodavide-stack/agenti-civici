// La lettera al sindaco per chiedere un intervento sulla strada, con i dati del Comune già inseriti.
// I campi mancanti restano evidenziati. Nessun riferimento al sito: la lettera è della persona che la firma.
import { esc } from './comune/interfaccia.js';
import { INTERVENTI, datiPerLettera } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x).trim()));
const frase = (t) => { const s = String(t || '').trim(); const t2 = s.charAt(0).toUpperCase() + s.slice(1); return t2 && !/[.!?]$/.test(t2) ? `${t2}.` : t2; };

export function oggetto(r, e) {
  const i = INTERVENTI[r.intervento];
  return `Richiesta di ${i ? i.oggetto : 'un intervento per la sicurezza stradale'}${r.luogo ? ` in ${String(r.luogo).trim()}` : ''}${e?.comune ? ` (${e.comune.nome})` : ''}`;
}

/** r: risposte; e: esito di stradeComune; pec: indirizzo del Comune da IndicePA, se trovato. */
export function lettera(r, e, pec = '') {
  const i = INTERVENTI[r.intervento];
  const com = e?.comune?.nome;
  const tanti = Number(r.firme) > 1;
  const dati = datiPerLettera(e);
  return `<p class="destra">Al Sindaco del Comune di ${v(com, 'nome del Comune')}<br>e al Comando di polizia locale<br>${pec ? `PEC: ${esc(pec)}` : `PEC: ${vuoto('indirizzo PEC')}`}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, e))}</p>
    <p>Io sottoscritto/a ${v(r.nome, 'nome e cognome')}, recapito ${v(r.recapito, 'PEC o email')}${tanti ? `, insieme ad altre persone che firmano (${esc(String(Number(r.firme)))} in tutto)` : ''}, presento questa istanza ai sensi dell'art. 8, comma 3, del d.lgs. 267/2000 e dello statuto comunale.</p>
    <p>Riguarda ${v(r.luogo, 'strada, incrocio o numero civico')}${r.vicino ? `, vicino a: ${esc(String(r.vicino).trim())}` : ''}. ${r.motivo ? esc(frase(r.motivo)) : vuoto('cosa succede in quel punto: fatti, orari, chi passa di lì')}</p>
    ${dati.length ? `<p>${dati.map(esc).join(' ')} (Fonte: ISTAT, rilevazione degli incidenti stradali con lesioni a persone.)</p>` : ''}
    <p>Chiedo pertanto di:</p>
    <ol>
      <li>${i ? esc(i.chiedo) : vuoto('l\'intervento che chiedi')};</li>
      <li>verificare sul posto la situazione e gli incidenti registrati in quel punto negli ultimi cinque anni, e comunicarmi l'esito;</li>
      <li>indicare se l'intervento può essere finanziato con i proventi delle sanzioni stradali, che gli artt. 142, comma 12-ter, e 208, comma 4, del d.lgs. 285/1992 destinano anche alla sicurezza delle strade;</li>
      <li>comunicarmi la decisione, con i motivi, i tempi previsti e il nome del responsabile;</li>
      <li>rilasciare la ricevuta prevista dall'art. 18-bis della legge 241/1990 e, se la strada non è del Comune, trasmettere la richiesta all'ente proprietario dandomene notizia.</li>
    </ol>
    <p>${v(r.luogo_firma, 'luogo')}, ${vuoto('data')}</p>
    <p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
}
