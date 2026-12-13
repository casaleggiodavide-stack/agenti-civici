// La traccia della dichiarazione di assenso del genitore che non può andare allo sportello,
// per il passaporto o per la carta d'identità valida per l'espatrio di un figlio minore
// (legge 1185/1967, art. 3, lettera a; d.P.R. 445/2000, art. 38, comma 3, per la copia del documento).
// I campi restano vuoti ed evidenziati: si completano a mano. Il documento è della persona:
// non porta il nome del sito. La Polizia di Stato ha anche un suo modello (link nell'esito).

import { esc } from './comune/interfaccia.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;

export const TITOLI = {
  passaporto: 'Assenso per il passaporto',
  carta: 'Assenso per la carta d\'identità valida per l\'espatrio',
};

const COSA = {
  passaporto: 'del passaporto',
  carta: 'della carta d\'identità valida per l\'espatrio',
};

export function oggetto(tipo) {
  return `Dichiarazione di assenso al rilascio ${COSA[tipo] || COSA.passaporto} a favore di figlio minore`;
}

/** La dichiarazione in HTML. tipo: 'passaporto' | 'carta'. eta: età del minore, se nota (sotto i 14 anni si aggiunge la richiesta dei nomi dei genitori). */
export function lettera(tipo = 'passaporto', { eta = null } = {}) {
  const cosa = COSA[tipo] || COSA.passaporto;
  const ufficio = tipo === 'carta' ? 'Al Sindaco del Comune di' : 'Alla Questura di';
  return `<p class="destra">${ufficio} ${vuoto('Comune o Questura')}<br>${tipo === 'carta' ? 'Ufficio anagrafe' : 'Ufficio passaporti'}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(tipo))} (art. 3, lettera a), legge 21 novembre 1967, n. 1185)</p>
    <p>Il/La sottoscritto/a ${vuoto('nome e cognome')}, nato/a a ${vuoto('luogo di nascita')} il ${vuoto('data di nascita')}, residente a ${vuoto('Comune e indirizzo')}, identificato/a con ${vuoto('tipo e numero del documento')} rilasciato da ${vuoto('ente')} il ${vuoto('data')},</p>
    <p>in qualità di genitore esercente la responsabilità genitoriale del/della minore ${vuoto('nome e cognome del minore')}, nato/a a ${vuoto('luogo di nascita')} il ${vuoto('data di nascita')},</p>
    <p class="centro"><b>dichiara</b></p>
    <p>di dare il proprio assenso al rilascio ${esc(cosa)} a favore del/della minore sopra indicato/a, richiesto dall'altro genitore ${vuoto('nome e cognome dell\'altro genitore')}.</p>
    ${eta === null || eta < 14 ? `<p>${vuoto('Facoltativo, per i minori di 14 anni')}: chiede che sul documento siano indicati i nomi dei genitori.</p>` : ''}
    <p>Allega la fotocopia fronte e retro del proprio documento d'identità in corso di validità, firmata in originale.</p>
    <p>${vuoto('luogo')}, ${vuoto('data')}</p>
    <p class="destra">${vuoto('firma leggibile')}</p>
    <p><small>Allegato: fotocopia fronte e retro del documento d'identità del dichiarante, firmata.</small></p>`;
}
