// Le domande di «Liti con i vicini». Compaiono solo quelle che servono per il problema scelto.
// I dati per le lettere (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo.

import { CASI, PIANTE } from './regole.js';
import PROVINCE from './dati/province.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Il problema' },
  { id: 'fatti', titolo: 'I fatti e le misure', aiuto: 'Le misure in metri: un metro da muratore basta. Se non sai un dato, lascialo vuoto: te lo dico io se serve.' },
  { id: 'seguito', titolo: 'Cosa hai già fatto', aiuto: 'Serve per dirti il passo successivo e calcolare le scadenze.' },
  { id: 'lettera', titolo: 'La lettera', aiuto: 'Scegli il documento: lo trovi pronto a destra, da completare.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const caso = (...c) => (r) => c.includes(r.problema);
const e = (f, g) => (r) => f(r) && g(r);

export const DOMANDE = [
  { id: 'problema', sezione: 'cosa', tipo: 'scelta', etichetta: 'Che problema hai con il vicino?', opzioni: CASI },
  { id: 'condominio', sezione: 'cosa', tipo: 'si_no', etichetta: 'Abitate nello stesso condominio?', aiuto: 'Per le parti comuni, l\'assemblea e le spese c\'è lo strumento sul condominio.', visibile: (r) => !!r.problema && !['costruzioni', 'confini'].includes(r.problema) },
  { id: 'provincia', sezione: 'cosa', tipo: 'elenco', etichetta: 'In quale provincia si trova la casa?', aiuto: 'Serve per gli organismi di mediazione della tua zona.', opzioni: PROVINCE },

  // rumori
  { id: 'fonte_rumore', sezione: 'fatti', tipo: 'scelta', etichetta: 'Da dove viene il rumore?', visibile: caso('rumori'), opzioni: [
    ['casa', 'Dalla vita in casa: passi, musica, TV, feste, elettrodomestici'],
    ['lavori', 'Da lavori o da un cantiere'],
    ['attivita', 'Da un\'attività: bar, locale, negozio, laboratorio'],
    ['impianto', 'Da un impianto: condizionatore, pompa di calore, caldaia'],
  ] },
  { id: 'orario_rumore', sezione: 'fatti', tipo: 'scelta', etichetta: 'Quando disturba?', visibile: caso('rumori'), opzioni: [['notte', 'Soprattutto di notte'], ['giorno', 'Di giorno'], ['sempre', 'Di giorno e di notte']] },

  // odori
  { id: 'fonte_odore', sezione: 'fatti', tipo: 'scelta', etichetta: 'Da dove vengono fumo o odori?', visibile: caso('odori'), opzioni: [
    ['barbecue', 'Barbecue o griglia'],
    ['camino', 'Camino, stufa, canna fumaria'],
    ['attivita', 'Un\'attività: ristorante, laboratorio, allevamento'],
    ['rifiuti', 'Rifiuti, letame, compost'],
    ['fumo_sigaretta', 'Fumo di sigaretta da un balcone o una finestra'],
  ] },

  // alberi
  { id: 'problema_albero', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa non va con l\'albero o la siepe?', visibile: caso('alberi'), opzioni: [
    ['distanza', 'È piantato troppo vicino al confine'],
    ['rami', 'I rami sporgono sul mio terreno'],
    ['radici', 'Le radici entrano nel mio terreno'],
    ['frutti_foglie', 'Cadono frutti o foglie da me'],
    ['pericolo', 'Rischia di cadere o di fare danni'],
  ] },
  { id: 'tipo_pianta', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che pianta è?', visibile: e(caso('alberi'), (r) => !r.problema_albero || r.problema_albero === 'distanza'), opzioni: PIANTE },
  { id: 'distanza_pianta', sezione: 'fatti', tipo: 'numero', passo: '0.01', etichetta: 'A quanti metri dal confine è la base del tronco?', segnaposto: 'es. 1,20', aiuto: 'Dalla linea del confine alla base esterna del tronco.', visibile: e(caso('alberi'), (r) => !r.problema_albero || r.problema_albero === 'distanza') },
  { id: 'muro_confine', sezione: 'fatti', tipo: 'si_no', etichetta: 'Sul confine c\'è un muro divisorio?', visibile: e(caso('alberi'), (r) => !r.problema_albero || r.problema_albero === 'distanza') },
  { id: 'oltre_muro', sezione: 'fatti', tipo: 'si_no', etichetta: 'La pianta è più alta del muro?', visibile: e(caso('alberi'), (r) => r.muro_confine === true && (!r.problema_albero || r.problema_albero === 'distanza')) },
  { id: 'regole_locali', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Il regolamento del Comune o gli usi locali fissano distanze diverse?', aiuto: 'Se non lo sai rispondi «Non so»: lo chiedi all\'ufficio tecnico del Comune.', visibile: e(caso('alberi'), (r) => !r.problema_albero || r.problema_albero === 'distanza') },
  { id: 'anni_pianta', sezione: 'fatti', tipo: 'numero', etichetta: 'Da quanti anni c\'è la pianta?', segnaposto: 'es. 12', aiuto: 'Dopo 20 anni il vicino può aver acquistato il diritto di tenerla lì.', visibile: e(caso('alberi'), (r) => !r.problema_albero || r.problema_albero === 'distanza') },

  // costruzioni
  { id: 'distanza_costruzione', sezione: 'fatti', tipo: 'numero', passo: '0.01', etichetta: 'A quanti metri è la costruzione del vicino dalla tua?', segnaposto: 'es. 2,40', aiuto: 'Tra le due costruzioni, non dal confine. Scrivi 0 se sono attaccate.', visibile: caso('costruzioni') },
  { id: 'lavori_stato', sezione: 'fatti', tipo: 'scelta', etichetta: 'I lavori sono finiti?', visibile: caso('costruzioni'), opzioni: [['in_corso', 'No, sono in corso'], ['finiti', 'Sì, sono finiti']] },
  { id: 'data_inizio_lavori', sezione: 'fatti', tipo: 'data', etichetta: 'Quando sono iniziati i lavori?', visibile: e(caso('costruzioni'), (r) => r.lavori_stato === 'in_corso') },
  { id: 'anni_costruzione', sezione: 'fatti', tipo: 'numero', etichetta: 'Da quanti anni c\'è la costruzione?', segnaposto: 'es. 6', visibile: e(caso('costruzioni'), (r) => r.lavori_stato === 'finiti') },

  // vedute
  { id: 'tipo_apertura', sezione: 'fatti', tipo: 'scelta', etichetta: 'Di che apertura si tratta?', visibile: caso('vedute'), opzioni: [
    ['veduta_diretta', 'Una finestra, un balcone o una terrazza da cui si guarda di fronte verso di me'],
    ['veduta_laterale', 'Una finestra da cui si guarda di lato o di sbieco verso di me'],
    ['luce', 'Un\'apertura che fa passare solo luce e aria'],
    ['costruzione_davanti', 'Il vicino costruisce davanti alla mia finestra'],
  ] },
  { id: 'distanza_apertura', sezione: 'fatti', tipo: 'numero', passo: '0.01', etichetta: 'Quanti metri ci sono?', segnaposto: 'es. 1,10', aiuto: 'Veduta di fronte: dal confine al muro o al bordo esterno del balcone. Veduta di lato: dal lato più vicino della finestra. Costruzione davanti: dalla tua finestra.', visibile: e(caso('vedute'), (r) => r.tipo_apertura && r.tipo_apertura !== 'luce') },
  { id: 'via_pubblica', sezione: 'fatti', tipo: 'si_no', etichetta: 'Tra le due proprietà passa una via pubblica?', visibile: e(caso('vedute'), (r) => r.tipo_apertura === 'veduta_diretta') },
  { id: 'piano_luce', sezione: 'fatti', tipo: 'scelta', etichetta: 'A che piano è la luce?', visibile: e(caso('vedute'), (r) => r.tipo_apertura === 'luce'), opzioni: [['terreno', 'Piano terreno'], ['superiore', 'Piano superiore']] },
  { id: 'altezza_luce', sezione: 'fatti', tipo: 'numero', passo: '0.01', etichetta: 'A che altezza dal pavimento è il lato inferiore?', segnaposto: 'es. 1,80', visibile: e(caso('vedute'), (r) => r.tipo_apertura === 'luce') },
  { id: 'grata', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Ha un\'inferriata con una grata fissa di metallo?', visibile: e(caso('vedute'), (r) => r.tipo_apertura === 'luce') },
  { id: 'anni_apertura', sezione: 'fatti', tipo: 'numero', etichetta: 'Da quanti anni c\'è l\'apertura?', segnaposto: 'es. 25', visibile: e(caso('vedute'), (r) => ['veduta_diretta', 'veduta_laterale'].includes(r.tipo_apertura)) },

  // infiltrazioni
  { id: 'provenienza', sezione: 'fatti', tipo: 'scelta', etichetta: 'Da dove arriva l\'acqua?', visibile: caso('infiltrazioni'), opzioni: [
    ['piano_sopra', 'Dall\'appartamento di sopra o accanto (tubi, bagno, impianti suoi)'],
    ['parti_comuni', 'Da parti comuni: tetto, lastrico, facciata, colonne'],
    ['terreno', 'Dal terreno del vicino, più in alto'],
    ['tetto_vicino', 'Dal tetto o dalle grondaie del vicino'],
  ] },
  { id: 'data_danno', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai visto il danno per la prima volta?', visibile: caso('infiltrazioni') },
  { id: 'importo_danno', sezione: 'fatti', tipo: 'euro', etichetta: 'Quanto costa riparare il danno, più o meno?', segnaposto: 'es. 2.500', aiuto: 'Dal preventivo di un tecnico. Serve per sapere quale giudice decide.', visibile: caso('infiltrazioni') },
  { id: 'urgenza', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il danno sta peggiorando o c\'è un pericolo?', visibile: caso('infiltrazioni') },

  // animali
  { id: 'problema_animale', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che problema dà l\'animale?', visibile: caso('animali'), opzioni: [
    ['abbaia', 'Abbaia o fa rumore, anche di notte'],
    ['deiezioni', 'Sporca: escrementi, pipì'],
    ['odori_animali', 'Odori'],
    ['aggressivo', 'È aggressivo'],
    ['danni', 'Ha fatto un danno a me o alle mie cose'],
  ] },
  { id: 'importo_danno_animale', sezione: 'fatti', tipo: 'euro', etichetta: 'A quanto ammonta il danno?', segnaposto: 'es. 800', visibile: e(caso('animali'), (r) => ['aggressivo', 'danni'].includes(r.problema_animale)) },

  // telecamere
  { id: 'inquadra', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa inquadra la telecamera del vicino?', visibile: caso('telecamere'), opzioni: [
    ['casa_tua', 'Casa mia, il mio giardino, le mie finestre'],
    ['comuni', 'Il cortile, le scale o altre parti comuni'],
    ['strada', 'La strada o il marciapiede'],
  ] },

  // confini
  { id: 'problema_confine', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa succede col confine o col passaggio?', visibile: caso('confini'), opzioni: [
    ['incerto', 'Non è chiaro dove passa il confine'],
    ['termini', 'I segni del confine sono spariti'],
    ['occupato', 'Il vicino ha occupato una parte del mio terreno'],
    ['passaggio_chiuso', 'Mi hanno chiuso un passaggio che usavo'],
    ['passaggio_serve', 'Non ho accesso alla strada e mi serve un passaggio'],
    ['passaggio_aggravato', 'Il passaggio viene usato più del dovuto o ostacolato'],
  ] },
  { id: 'anni_uso', sezione: 'fatti', tipo: 'numero', etichetta: 'Da quanti anni usi il passaggio?', segnaposto: 'es. 22', visibile: e(caso('confini'), (r) => ['passaggio_chiuso', 'passaggio_aggravato'].includes(r.problema_confine)) },
  { id: 'opere_visibili', sezione: 'fatti', tipo: 'si_no', etichetta: 'Ci sono opere visibili per il passaggio (un viottolo, un cancello, una strada)?', visibile: e(caso('confini'), (r) => ['passaggio_chiuso', 'passaggio_aggravato'].includes(r.problema_confine)) },

  // parcheggio
  { id: 'dove_parcheggio', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dove parcheggia?', visibile: caso('parcheggio'), opzioni: [
    ['passo_carrabile', 'Davanti al mio passo carrabile, sulla strada'],
    ['cortile_comune', 'Nel cortile comune'],
    ['cortile_tuo', 'Nel mio cortile o sul mio terreno'],
    ['passaggio', 'In un passaggio su cui ho il diritto di passare'],
  ] },

  // data del fatto, per le azioni a tempo
  { id: 'data_fatto', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è successo (o da quando succede)?', visibile: (r) => (r.problema === 'confini' && ['passaggio_chiuso', 'occupato'].includes(r.problema_confine)) || (r.problema === 'parcheggio' && r.dove_parcheggio === 'cortile_tuo') || (r.problema === 'animali' && ['aggressivo', 'danni'].includes(r.problema_animale)) },

  // seguito
  { id: 'fatto', sezione: 'seguito', tipo: 'scelta', etichetta: 'Fin dove sei arrivato?', visibile: (r) => !!r.problema, opzioni: [
    ['niente', 'Non ho ancora fatto niente'],
    ['parlato', 'Ho parlato con il vicino'],
    ['lettera', 'Gli ho scritto una lettera'],
    ['diffida', 'Gli ho mandato una diffida'],
    ['esposto', 'Ho fatto un esposto'],
    ['mediazione', 'Ho depositato la domanda di mediazione'],
    ['mediazione_fallita', 'La mediazione è finita senza accordo'],
  ] },
  { id: 'data_diffida', sezione: 'seguito', tipo: 'data', etichetta: 'Quando ha ricevuto la diffida?', visibile: (r) => r.fatto === 'diffida' },
  { id: 'termine_giorni', sezione: 'seguito', tipo: 'numero', etichetta: 'Quanti giorni gli hai dato (o vuoi dargli) per rimediare?', segnaposto: 'es. 15', visibile: (r) => r.fatto === 'diffida' || r.lettera === 'diffida' },
  { id: 'data_mediazione', sezione: 'seguito', tipo: 'data', etichetta: 'Quando hai depositato la domanda di mediazione?', visibile: (r) => ['mediazione', 'mediazione_fallita'].includes(r.fatto) },

  // lettera
  { id: 'lettera', sezione: 'lettera', tipo: 'scelta', etichetta: 'Quale documento ti serve?', visibile: (r) => !!r.problema, opzioni: [
    ['cortese', 'Una lettera cortese al vicino'],
    ['diffida', 'Una diffida formale'],
    ['esposto', 'Un esposto al Comune o alla polizia locale'],
    ['mediazione', 'La traccia della domanda di mediazione'],
  ] },
  { id: 'descrizione', sezione: 'lettera', tipo: 'area', etichetta: 'Racconta i fatti in poche righe', segnaposto: 'es. Da settembre il cane abbaia ogni notte tra mezzanotte e le tre', visibile: (r) => !!r.lettera },
  { id: 'richiesta', sezione: 'lettera', tipo: 'area', etichetta: 'Cosa chiedi?', segnaposto: 'es. Di tenere il cane in casa di notte', visibile: (r) => !!r.lettera },

  // dati personali: solo nel browser
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo nome e cognome', visibile: (r) => !!r.lettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', visibile: (r) => !!r.lettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Email, PEC o telefono per la risposta', visibile: (r) => !!r.lettera },
  { id: 'vicino_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome del vicino', visibile: (r) => ['cortese', 'diffida', 'mediazione'].includes(r.lettera) },
  { id: 'vicino_indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo del vicino', visibile: (r) => ['cortese', 'diffida', 'mediazione'].includes(r.lettera) },
  { id: 'comune_esposto', sezione: 'tuoi', tipo: 'testo', etichetta: 'Comune a cui mandi l\'esposto', segnaposto: 'es. Comune di Pavia', visibile: (r) => r.lettera === 'esposto' },
  { id: 'organismo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Organismo di mediazione scelto', aiuto: 'Lo trovi nell\'elenco a destra, se hai scelto la provincia.', visibile: (r) => r.lettera === 'mediazione' },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo della firma', visibile: (r) => !!r.lettera },
];
