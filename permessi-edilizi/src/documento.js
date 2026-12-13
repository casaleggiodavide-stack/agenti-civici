// La richiesta di accesso agli atti edilizi all'ufficio tecnico del Comune, per ricostruire lo
// stato legittimo della casa (art. 9-bis, c. 1-bis, d.P.R. 380/2001; artt. 22 e 25, legge 241/1990).
// I campi mancanti restano evidenziati, da completare. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || String(x).trim() === '' ? vuoto(t) : esc(String(x)));

const RUOLI = {
  proprietario: 'proprietario (o comproprietario)',
  erede: 'erede del proprietario',
  acquirente: 'promissario acquirente, in forza di contratto preliminare o proposta accettata',
  inquilino: 'conduttore in locazione',
  tecnico: 'tecnico incaricato dal proprietario, come da delega allegata',
};
const MOTIVI = {
  lavori: 'ricostruire lo stato legittimo dell\'immobile ai sensi dell\'art. 9-bis, comma 1-bis, del d.P.R. 380/2001, necessario per progettare e presentare la pratica edilizia dei lavori che intendo eseguire',
  vendita: 'ricostruire lo stato legittimo dell\'immobile ai sensi dell\'art. 9-bis, comma 1-bis, del d.P.R. 380/2001, necessario per la compravendita',
  verifica: 'verificare la conformità dell\'immobile ai titoli edilizi e ricostruirne lo stato legittimo ai sensi dell\'art. 9-bis, comma 1-bis, del d.P.R. 380/2001',
};

export const oggetto = (r = {}) => `Richiesta di accesso agli atti edilizi - immobile in ${r.indirizzo_immobile || '...'}${r.comune_immobile ? `, ${r.comune_immobile}` : ''}`;

export const destinatario = (r = {}) => ({ nome: `Comune di ${r.comune_immobile || '...'} - Sportello unico per l'edilizia / Ufficio tecnico`, pec: r.pec_comune || null });

/** La lettera in HTML, con i campi da completare evidenziati. */
export function lettera(r = {}) {
  const ruolo = RUOLI[r.titolo_richiedente] ? esc(RUOLI[r.titolo_richiedente]) : vuoto('proprietario, erede, acquirente, inquilino o tecnico incaricato');
  const motivo = MOTIVI[r.motivo_atti] ? esc(MOTIVI[r.motivo_atti]) : vuoto('motivo della richiesta');
  return `<p class="destra">Al Comune di ${v(r.comune_immobile, 'Comune')}<br>Sportello unico per l'edilizia / Ufficio tecnico<br>PEC: ${v(r.pec_comune, 'PEC del Comune')}</p>
<p class="oggetto">Oggetto: Richiesta di accesso agli atti edilizi (artt. 22 e seguenti della legge 7 agosto 1990, n. 241)</p>
<p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, recapito per le comunicazioni ${v(r.recapito, 'PEC o email')}, in qualità di ${ruolo} dell'immobile sito in ${v(r.indirizzo_immobile, 'indirizzo')}, ${v(r.comune_immobile, 'Comune')}, identificato al catasto come ${v(r.catasto, 'foglio, particella, subalterno')},</p>
<p class="centro"><b>chiede</b></p>
<p>di prendere visione ed estrarre copia, anche in formato digitale, di tutti i titoli e i documenti edilizi relativi all'immobile e all'edificio di cui fa parte, e in particolare:</p>
<ul>
<li>licenze edilizie, concessioni edilizie, autorizzazioni, permessi di costruire, con gli elaborati grafici approvati;</li>
<li>denunce di inizio attività (DIA), segnalazioni certificate di inizio attività (SCIA), comunicazioni di inizio lavori (CIL e CILA) e relative varianti;</li>
<li>domande di condono edilizio e relativi provvedimenti, permessi o SCIA in sanatoria, accertamenti di conformità, sanzioni pagate;</li>
<li>certificati o segnalazioni di abitabilità o agibilità, collaudi e comunicazioni di fine lavori;</li>
<li>eventuali provvedimenti di sospensione, ordinanze o accertamenti di abusi.</li>
</ul>
<p>Pratiche o periodi di interesse: ${v(r.anni, 'anni o titoli che cerchi, se li conosci')}. Intestatari delle pratiche, se noti: ${v(r.intestatari, 'nomi dei proprietari di allora, se li conosci')}.</p>
<p>La richiesta è motivata dalla necessità di ${motivo}. Il sottoscritto ha quindi un interesse diretto, concreto e attuale, collegato ai documenti richiesti (art. 22, comma 1, lettera b, della legge 241/1990).</p>
<p>Chiede che la risposta sia inviata al recapito indicato, entro trenta giorni dalla ricezione (art. 25, comma 4, della legge 241/1990), comunicando gli eventuali costi di riproduzione e diritti di ricerca e visura previsti dal Comune.</p>
<p>Allega copia di un documento di identità${r.titolo_richiedente === 'tecnico' ? ' e la delega del proprietario' : r.titolo_richiedente === 'acquirente' ? ' e copia del preliminare o della proposta accettata' : ''}.</p>
<p>${v(r.luogo_firma, 'luogo')}, ${vuoto('data')}</p>
<p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
}
