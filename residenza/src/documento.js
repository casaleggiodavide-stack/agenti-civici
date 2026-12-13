// I documenti di «Cambio di residenza: chi avvisare»: la lettera per comunicare il nuovo indirizzo
// (generica, da adattare a banca, assicurazione, fornitori) e la lista da stampare.
// I campi mancanti restano evidenziati. Le lettere sono del cittadino: non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t = 'data') => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));

export const oggetto = (r) => `Comunicazione del nuovo indirizzo di residenza${r.riferimento ? ` (${r.riferimento})` : ''}`;

/** La lettera in HTML, pronta da completare e firmare. r = risposte, e = esito di cambioResidenza. */
export function lettera(r = {}, e = {}) {
  const dal = r.data_dichiarazione || r.data_trasloco;
  return `<p class="destra">Spett.le ${v(r.destinatario, 'banca, assicurazione o fornitore')}<br>${vuoto('indirizzo, PEC o email del servizio clienti')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, titolare del rapporto ${v(r.riferimento, 'numero di conto, polizza, contratto o codice cliente')},</p>
    <p>comunica di aver trasferito la propria residenza dal ${giorno(dal, 'data del trasferimento')}${e.arrivo && e.tipo === 'altro_comune' ? ` nel Comune di ${esc(e.arrivo.nome)}` : ''}:</p>
    <p>indirizzo precedente: ${v(r.residenza, 'indirizzo vecchio')}<br>nuovo indirizzo: ${v(r.indirizzo, 'indirizzo nuovo, con CAP e Comune')}</p>
    <p>Chiede di aggiornare i propri dati e di inviare da ora in poi ogni comunicazione al nuovo indirizzo${r.recapito ? ` o al recapito ${esc(r.recapito)}` : ''}, e di confermare per iscritto l'avvenuto aggiornamento.</p>
    <p>${vuoto('luogo')}, ${vuoto('data')}</p>
    <p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
    <p><small>Allegato: copia di un documento d'identità.</small></p>`;
}

const SEGNO = { si: 'Da fare', no: 'Urgente', forse: 'Da controllare', dato: 'Manca un dato', info: 'Da sapere' };

/** La lista da stampare: le scadenze e, per gruppo, le voci con una casella da spuntare. */
export function lista(e = {}) {
  const testa = `<p class="oggetto">Cambio di residenza: la lista${e.arrivo ? ` (${e.tipo === 'altro_comune' && e.partenza ? `da ${esc(e.partenza.nome)} a ${esc(e.arrivo.nome)}` : esc(e.arrivo.nome)})` : ''}</p>
    ${e.data_trasloco ? `<p>Trasloco: ${giorno(e.data_trasloco)}</p>` : ''}`;
  const scad = (e.scadenze || []).length
    ? `<p><b>Scadenze</b></p><ol>${e.scadenze.map((s) => `<li>☐ <b>${giorno(s.data)}</b>: ${esc(s.titolo)}. ${esc(s.testo)}</li>`).join('')}</ol>`
    : '';
  const gruppi = (e.gruppi || []).map((g) => `<p><b>${esc(g.titolo)}</b></p><ol>${g.voci.map((x) => `<li>☐ ${esc(x.titolo)} <small>(${SEGNO[x.esito] || ''})</small><br><small>${esc(x.testo)}</small></li>`).join('')}</ol>`).join('');
  return `${testa}${scad}${gruppi}<p><small>Regole verificate il ${giorno(e.verificato)}. Decide l'ufficio anagrafe del Comune.</small></p>`;
}
