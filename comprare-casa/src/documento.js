// I testi pronti di «Comprare casa: tasse e controlli»: la richiesta dei documenti al venditore
// e il promemoria per il notaio. Nessun dato personale: i nomi restano tra parentesi quadre,
// li scrivi tu. Le lettere non portano il nome del sito: sono tue.

import { CONTROLLI, euro } from './regole.js';

export const TITOLI = {
  venditore: 'Richiesta dei documenti al venditore',
  notaio: 'Promemoria per il notaio',
};

/** Oggetto della lettera. */
export function oggetto(tipo) {
  return tipo === 'venditore' ? 'Documenti della casa prima del preliminare e del rogito' : 'Acquisto della casa: dichiarazioni e richieste per il rogito';
}

/**
 * La richiesta dei documenti al venditore (o all'agenzia), con i controlli prima del rogito.
 * @param {object} r risposte del questionario (servono solo prima_casa e caparra)
 */
export function letteraVenditore(r = {}) {
  const righe = [
    '[Luogo e data]',
    '',
    'Alla cortese attenzione di [nome del venditore o dell\'agenzia]',
    '',
    `Oggetto: ${oggetto('venditore')} di [indirizzo della casa]`,
    '',
    'Gentile [nome],',
    'prima di firmare [il preliminare / il rogito] per la casa in oggetto vi chiedo copia dei seguenti documenti:',
    '',
    '1. titolo edilizio (licenza, concessione o permesso di costruire) ed eventuali condoni, sanatorie e pratiche successive (CILA, SCIA);',
    '2. segnalazione certificata di agibilità o certificato di abitabilità;',
    '3. visura e planimetria catastale aggiornate, con la conferma che la planimetria corrisponde allo stato attuale;',
    '4. attestato di prestazione energetica (APE) in corso di validità;',
    '5. dichiarazioni di conformità degli impianti (elettrico, gas, riscaldamento), se ci sono;',
    '6. dichiarazione dell\'amministratore di condominio sulle spese ordinarie pagate e da pagare dell\'anno in corso e di quello precedente, sulle spese straordinarie già deliberate e sulle eventuali liti in corso, con il regolamento di condominio;',
    '7. indicazione di eventuali ipoteche, pignoramenti o altri vincoli sulla casa e, se c\'è un mutuo, come verrà estinto al rogito.',
    '',
  ];
  if (Number(r.caparra) > 0) righe.push('Vi chiedo inoltre di indicare nel preliminare se la caparra è confirmatoria o penitenziale e chi provvede alla registrazione entro 30 giorni.', '');
  righe.push('Grazie per la collaborazione.', '', '[Nome e cognome]', '[Recapito]');
  return righe.join('\n');
}

/**
 * Il promemoria per il notaio, dall'esito di valutaAcquisto.
 * @param {object} e esito
 */
export function promemoriaNotaio(e) {
  const righe = [`Oggetto: ${oggetto('notaio')}`, ''];
  if (e?.agevolazione) {
    righe.push('Chiedo l\'agevolazione prima casa. Nel rogito dichiaro:');
    righe.push('- che la casa è nel Comune dove ho (o porterò entro 18 mesi) la residenza, o dove lavoro;');
    const cambio = e.requisiti?.some((x) => x.id === 'agevolata' && x.esito === 'forse');
    righe.push(`- di non avere, da solo o in comunione con il coniuge, un'altra casa nello stesso Comune${cambio ? ' (senza contare quella comprata con le agevolazioni che vendo entro due anni)' : ''};`);
    righe.push(cambio ? '- di avere una casa comprata con le agevolazioni, che vendo entro due anni dal rogito (nota II-bis, comma 4-bis).' : '- di non avere in Italia case comprate con le agevolazioni prima casa.');
    righe.push('');
  }
  if (e?.scelto?.regime === 'registro') righe.push('Chiedo che le imposte siano calcolate sul valore catastale (prezzo-valore, legge 266/2005, art. 1, comma 497), con l\'indicazione del prezzo effettivo e la riduzione del 30% degli onorari.', '');
  if (e?.credito && e.credito.esito !== 'no') righe.push(`Ho venduto una casa comprata con le agevolazioni: chiedo che nel rogito risulti il credito d'imposta${e.credito.importo ? ` (${euro(e.credito.importo)})` : ''} e come lo uso.`, '');
  if (e?.mutuo?.sostitutiva) righe.push(`Per il mutuo: imposta sostitutiva ${e.agevolazione ? 'dello 0,25% con la dichiarazione prima casa nell\'atto di mutuo' : 'del 2%'}.`, '');
  righe.push('Vi chiedo di verificare prima del rogito:');
  for (const c of CONTROLLI) righe.push(`- ${c.titolo}`);
  righe.push('', 'Vi chiedo infine un preventivo scritto con onorario, spese e imposte, separati.', '', '[Nome e cognome]');
  return righe.join('\n');
}
