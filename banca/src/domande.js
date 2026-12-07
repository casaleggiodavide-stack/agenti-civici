// Le domande di «Problemi con la banca». Compaiono solo quelle che servono
// per la situazione scelta. I dati personali (sezione «tuoi») restano nel browser.

import { CASI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'La situazione' },
  { id: 'fatti', titolo: 'I fatti', aiuto: 'Le date le trovi nelle ricevute delle PEC o delle raccomandate, negli estratti conto e nelle lettere della banca.' },
  { id: 'numeri', titolo: 'I numeri', aiuto: 'Importi e ISEE: li trovi nell\'estratto conto, nel contratto o nell\'attestazione ISEE.' },
  { id: 'seguito', titolo: 'Cosa hai già fatto', aiuto: 'Serve per calcolare le scadenze del passo successivo.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const mutuo = (t) => (r) => r.caso === 'mutuo' && r.tema_mutuo === t;
const lettera = (r) => Boolean(r.caso) && r.caso !== 'addebiti';

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa ti serve?', opzioni: CASI },

  // 1. reclamo e ABF
  { id: 'servizio', sezione: 'fatti', tipo: 'scelta', etichetta: 'Su cosa è il problema?', visibile: caso('reclamo'), opzioni: [['pagamenti', 'Bonifici, carte, prelievi, addebiti diretti'], ['altro', 'Conto, mutuo, prestito, garanzie, segnalazioni, altri servizi bancari'], ['investimenti', 'Titoli, fondi, consulenza sugli investimenti']] },
  { id: 'data_fatti', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è successo?', aiuto: 'La data dell\'operazione o del comportamento che contesti, anche approssimativa.', visibile: (r) => r.caso === 'reclamo' && r.servizio !== 'investimenti' },
  { id: 'importo_richiesto', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 250,00', etichetta: 'Quanto chiedi alla banca? (facoltativo)', aiuto: 'Lascia vuoto se chiedi solo un documento o una correzione.', visibile: caso('reclamo') },
  { id: 'giudice', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già portato la questione davanti a un giudice o a un conciliatore?', visibile: (r) => r.caso === 'reclamo' && r.servizio !== 'investimenti' },
  { id: 'descrizione', sezione: 'fatti', tipo: 'area', etichetta: 'Cosa è successo, in poche righe (per la lettera)', segnaposto: 'es. il 3 settembre la banca mi ha addebitato 45 euro di spese non previste dal contratto…', visibile: (r) => ['reclamo', 'modifiche'].includes(r.caso) },
  { id: 'data_reclamo', sezione: 'seguito', tipo: 'data', etichetta: 'Quando la banca ha ricevuto il tuo reclamo?', aiuto: 'Se non l\'hai ancora fatto lascia vuoto: la lettera è qui.', visibile: (r) => r.caso === 'reclamo' && r.servizio !== 'investimenti' },
  { id: 'risposta', sezione: 'seguito', tipo: 'scelta', etichetta: 'La banca ha risposto?', visibile: (r) => r.caso === 'reclamo' && Boolean(r.data_reclamo), opzioni: [['no', 'No, non ancora'], ['interlocutoria', 'Solo una risposta provvisoria che rinvia'], ['insoddisfacente', 'Sì, ma la risposta non mi soddisfa'], ['soddisfacente', 'Sì, mi ha dato ragione']] },

  // 2. conto di base
  { id: 'soggiorno_ue', sezione: 'fatti', tipo: 'si_no', etichetta: 'Vivi legalmente in Italia o in un altro Paese dell\'Unione europea?', aiuto: 'Valgono anche il permesso di soggiorno, la richiesta di asilo, l\'essere senza fissa dimora.', visibile: caso('conto_base') },
  { id: 'altro_conto', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già in Italia un conto con carta e bonifici?', visibile: caso('conto_base') },
  { id: 'chiudo_vecchio', sezione: 'fatti', tipo: 'si_no', etichetta: 'Lo trasferisci sul conto di base, o la tua banca ti ha detto che lo chiude?', visibile: (r) => r.caso === 'conto_base' && r.altro_conto === true },
  { id: 'isee', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 12.000', etichetta: 'Il tuo ISEE (facoltativo)', aiuto: 'Il valore scritto sull\'attestazione ISEE in corso di validità.', visibile: caso('conto_base') },
  { id: 'pensionato', sezione: 'fatti', tipo: 'si_no', etichetta: 'Prendi una pensione?', visibile: caso('conto_base') },
  { id: 'pensione_lorda', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 14.000', etichetta: 'Pensione lorda annua (tutte le pensioni insieme)', aiuto: 'La trovi nella Certificazione Unica o nel cedolino di gennaio: l\'importo lordo, prima delle tasse.', visibile: (r) => r.caso === 'conto_base' && r.pensionato === true },
  { id: 'data_richiesta_conto', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già chiesto il conto? Quando?', visibile: caso('conto_base') },
  { id: 'esito_richiesta', sezione: 'seguito', tipo: 'scelta', etichetta: 'Com\'è andata?', visibile: (r) => r.caso === 'conto_base' && Boolean(r.data_richiesta_conto), opzioni: [['nessuna_risposta', 'Nessuna risposta'], ['rifiutato', 'Rifiutato, con un motivo scritto'], ['rifiutato_senza_motivi', 'Rifiutato a voce o senza motivi'], ['aperto', 'Aperto']] },

  // 3. trasferimento
  { id: 'data_autorizzazione', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai firmato l\'autorizzazione al trasferimento alla nuova banca?', aiuto: 'Conta il giorno in cui la nuova banca l\'ha ricevuta completa. Se non l\'hai ancora fatto lascia vuoto.', visibile: caso('trasferimento') },
  { id: 'completato', sezione: 'seguito', tipo: 'si_no', etichetta: 'Il trasferimento è concluso?', visibile: (r) => r.caso === 'trasferimento' && Boolean(r.data_autorizzazione) },
  { id: 'data_completamento', sezione: 'seguito', tipo: 'data', etichetta: 'Quando si è concluso?', aiuto: 'Il giorno in cui saldo e servizi sono arrivati sul nuovo conto.', visibile: (r) => r.caso === 'trasferimento' && r.completato === true },
  { id: 'saldo', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 2.500,00', etichetta: 'Quanto c\'era sul vecchio conto quando hai chiesto il trasferimento?', visibile: (r) => r.caso === 'trasferimento' && Boolean(r.data_autorizzazione) },
  { id: 'banca_ritardo', sezione: 'seguito', tipo: 'scelta', etichetta: 'Chi ha causato il ritardo?', visibile: (r) => r.caso === 'trasferimento' && Boolean(r.data_autorizzazione), opzioni: [['vecchia', 'La vecchia banca'], ['nuova', 'La nuova banca'], ['non_so', 'Non lo so']] },
  { id: 'spese_trasferimento', sezione: 'seguito', tipo: 'si_no', etichetta: 'Ti hanno addebitato spese per il trasferimento?', visibile: caso('trasferimento') },

  // 4. mutuo
  { id: 'tema_mutuo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa vuoi fare?', visibile: caso('mutuo'), opzioni: [['surroga', 'Portare il mutuo in un\'altra banca (surroga)'], ['estinzione', 'Chiuderlo in anticipo, tutto o in parte'], ['sospensione', 'Sospendere le rate perché sono in difficoltà']] },
  // surroga
  { id: 'persona', sezione: 'fatti', tipo: 'scelta', etichetta: 'Il mutuo è intestato a', visibile: mutuo('surroga'), opzioni: [['fisica', 'Una o più persone'], ['microimpresa', 'Una microimpresa (meno di 10 addetti e fino a 2 milioni di fatturato)'], ['altro', 'Un\'altra impresa o società']] },
  { id: 'data_richiesta_surroga', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai chiesto alla nuova banca di avviare la surroga?', visibile: mutuo('surroga') },
  { id: 'surroga_fatta', sezione: 'seguito', tipo: 'si_no', etichetta: 'La surroga è stata firmata?', visibile: (r) => mutuo('surroga')(r) && Boolean(r.data_richiesta_surroga) },
  { id: 'data_surroga', sezione: 'seguito', tipo: 'data', etichetta: 'Quando?', visibile: (r) => mutuo('surroga')(r) && r.surroga_fatta === true },
  { id: 'valore_finanziamento', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 120.000', etichetta: 'Valore del finanziamento da trasferire', aiuto: 'Il debito residuo indicato nella surroga.', visibile: (r) => mutuo('surroga')(r) && Boolean(r.data_richiesta_surroga) },
  { id: 'colpa', sezione: 'seguito', tipo: 'scelta', etichetta: 'Chi ha causato il ritardo?', visibile: (r) => mutuo('surroga')(r) && Boolean(r.data_richiesta_surroga), opzioni: [['vecchia', 'La vecchia banca (per esempio non ha mandato il conteggio)'], ['nuova', 'La nuova banca'], ['non_so', 'Non lo so']] },
  { id: 'costi_surroga', sezione: 'seguito', tipo: 'si_no', etichetta: 'Ti hanno chiesto penali, commissioni o spese per la surroga?', visibile: mutuo('surroga') },
  // estinzione
  { id: 'scopo_mutuo', sezione: 'fatti', tipo: 'scelta', etichetta: 'A cosa è servito il mutuo?', visibile: mutuo('estinzione'), opzioni: [['casa', 'Comprare o ristrutturare una casa'], ['attivita', 'Comprare o ristrutturare i locali della mia attività'], ['altro', 'Altro (liquidità, auto, consolidamento)']] },
  { id: 'persona_fisica', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il mutuo è intestato a una o più persone (non a una società)?', visibile: mutuo('estinzione') },
  { id: 'prima_2007', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il mutuo è stato firmato prima del 2007?', visibile: mutuo('estinzione') },
  { id: 'penale_chiesta', sezione: 'seguito', tipo: 'si_no', etichetta: 'La banca ti chiede una penale o un compenso per l\'estinzione?', visibile: mutuo('estinzione') },
  // sospensione
  { id: 'prima_casa', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il mutuo è servito a comprare la casa dove vivi?', visibile: mutuo('sospensione') },
  { id: 'ammortamento_anno', sezione: 'fatti', tipo: 'si_no', etichetta: 'Paghi le rate da almeno un anno?', visibile: mutuo('sospensione') },
  { id: 'ritardo_90', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai rate non pagate da più di 90 giorni di fila?', visibile: mutuo('sospensione') },
  { id: 'evento', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa ti è successo?', visibile: mutuo('sospensione'), opzioni: [['fine_lavoro', 'Ho perso il lavoro dipendente (a tempo indeterminato o determinato)'], ['fine_parasubordinato', 'È finito il mio contratto di collaborazione, agenzia o rappresentanza'], ['sospensione_lavoro', 'Sono sospeso dal lavoro (per esempio cassa integrazione)'], ['riduzione_orario', 'Mi hanno ridotto l\'orario di almeno il 20%'], ['salute', 'Morte di un intestatario, handicap grave o invalidità almeno all\'80%'], ['altro', 'Altro']] },
  { id: 'giorni_evento', sezione: 'numeri', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'Per quanti giorni lavorativi consecutivi?', aiuto: 'Lo dice la dichiarazione del datore di lavoro o la domanda di cassa integrazione.', visibile: (r) => mutuo('sospensione')(r) && ['sospensione_lavoro', 'riduzione_orario'].includes(r.evento) },
  { id: 'importo_mutuo', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 150.000', etichetta: 'Importo del mutuo quando è stato concesso', visibile: mutuo('sospensione') },
  { id: 'isee_mutuo', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 25.000', etichetta: 'Il tuo ISEE', visibile: mutuo('sospensione') },
  { id: 'mesi_gia_sospesi', sezione: 'numeri', tipo: 'numero', segnaposto: 'es. 6', etichetta: 'Mesi di sospensione già ottenuti su questo mutuo (se ce ne sono)', visibile: mutuo('sospensione') },

  // 5. modifiche unilaterali
  { id: 'contratto_tipo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che contratto è?', visibile: caso('modifiche'), opzioni: [['indeterminato', 'Conto corrente, carta, deposito (senza scadenza)'], ['durata', 'Mutuo o prestito (con una scadenza)']] },
  { id: 'cosa_cambia', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa cambia?', visibile: caso('modifiche'), opzioni: [['tassi', 'Il tasso d\'interesse'], ['spese', 'Canone, commissioni o spese'], ['altro', 'Altre condizioni'], ['indice', 'Il tasso segue un indice previsto dal contratto (per esempio l\'Euribor)']] },
  { id: 'consumatore', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il contratto è per uso personale o familiare (non per un\'attività)?', visibile: (r) => r.caso === 'modifiche' || r.caso === 'segnalazione' },
  { id: 'data_ricevuta', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai ricevuto la comunicazione?', visibile: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },
  { id: 'data_applicazione', sezione: 'fatti', tipo: 'data', etichetta: 'Da quando si applica la modifica?', visibile: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },
  { id: 'formula', sezione: 'fatti', tipo: 'si_no', etichetta: 'C\'è la scritta evidenziata «Proposta di modifica unilaterale del contratto»?', visibile: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },
  { id: 'clausola', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Il contratto prevede che la banca possa cambiare le condizioni?', aiuto: 'Di solito è una clausola che hai firmato a parte. Se non lo sai, scegli «Non so».', visibile: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },
  { id: 'motivo', sezione: 'fatti', tipo: 'si_no', etichetta: 'La lettera spiega il motivo della modifica?', visibile: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },
  { id: 'recedere', sezione: 'seguito', tipo: 'si_no', etichetta: 'Vuoi chiudere il rapporto?', visibile: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },

  // 7. segnalazioni
  { id: 'archivio', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dove risulti segnalato?', visibile: caso('segnalazione'), opzioni: [['cr', 'Centrale dei rischi della Banca d\'Italia'], ['sic', 'Un archivio privato: CRIF, Experian, CTC'], ['non_so', 'Non lo so: mi hanno negato un prestito']] },
  { id: 'preavviso', sezione: 'fatti', tipo: 'scelta', etichetta: 'Ti hanno avvisato prima della segnalazione?', visibile: caso('segnalazione'), opzioni: [['si', 'Sì'], ['no', 'No'], ['non_so', 'Non lo so']] },
  { id: 'data_preavviso', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è stato spedito il preavviso?', visibile: (r) => r.caso === 'segnalazione' && r.preavviso === 'si' },
  { id: 'pagato', sezione: 'fatti', tipo: 'scelta', etichetta: 'Hai pagato il debito?', visibile: caso('segnalazione'), opzioni: [['si_breve', 'Sì, il ritardo era di una o due rate'], ['si_lungo', 'Sì, ma il ritardo era di più di due rate'], ['no', 'No, non ancora']] },
  { id: 'data_regolarizzazione', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai pagato?', visibile: (r) => r.caso === 'segnalazione' && ['si_breve', 'si_lungo'].includes(r.pagato) },
  { id: 'data_scadenza_contratto', sezione: 'fatti', tipo: 'data', etichetta: 'Quando scade (o scadeva) il contratto di finanziamento?', visibile: (r) => r.caso === 'segnalazione' && r.pagato === 'no' },
  { id: 'errore', sezione: 'fatti', tipo: 'si_no', etichetta: 'I dati segnalati sono sbagliati?', aiuto: 'Per esempio un debito già pagato, un importo diverso, un finanziamento che non è tuo.', visibile: caso('segnalazione') },
  { id: 'data_richiesta_dati', sezione: 'seguito', tipo: 'data', etichetta: 'Hai già chiesto i tuoi dati o la correzione? Quando?', visibile: caso('segnalazione') },

  // dati per la lettera
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', segnaposto: 'es. via Roma 10, 70121 Bari', visibile: lettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'banca', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome della banca (o della società)', visibile: lettera },
  { id: 'pec_banca', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o indirizzo dell\'ufficio reclami', aiuto: 'Lo trovi sul sito della banca, alla voce «Reclami», o nel foglio informativo.', visibile: lettera },
  { id: 'rapporto', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero del conto o del contratto (facoltativo)', visibile: lettera },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
