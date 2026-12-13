// Le domande di «Che permesso serve per i lavori». Compaiono solo quelle che servono per il
// lavoro scelto. I dati per la lettera (sezione «lettera») restano nel browser.

import { INTERVENTI, USI, REGIONI } from './regole.js';

export const SEZIONI = [
  { id: 'lavoro', titolo: 'Il lavoro' },
  { id: 'dettagli', titolo: 'Com\'è fatto il lavoro', aiuto: 'Il titolo cambia con questi dettagli. Se non lo sai, scegli «Non so»: te lo dirò.' },
  { id: 'dove', titolo: 'Dove si trova la casa', aiuto: 'Zona del piano regolatore e vincoli li trovi nel certificato di destinazione urbanistica, nel piano paesaggistico regionale o chiedendo all\'ufficio tecnico del Comune.' },
  { id: 'stato', titolo: 'A che punto sei', aiuto: 'Con le date calcolo i termini del Comune e le scadenze.' },
  { id: 'misure', titolo: 'Una misura non torna? (facoltativo)', aiuto: 'Le tolleranze costruttive del «Salva casa»: se la misura reale è entro la tolleranza, non è una violazione.' },
  { id: 'lettera', titolo: 'La richiesta degli atti all\'ufficio tecnico', aiuto: 'Servono a ricostruire lo stato legittimo della casa. Questi dati restano su questo dispositivo e riempiono solo la lettera.' },
];

const per = (...ids) => (r) => ids.includes(r.intervento);
const vincolato = (r) => r.vincolo_paesaggio === 'decreto' || r.vincolo_paesaggio === 'legge';

const TUTTE = [
  { id: 'intervento', sezione: 'lavoro', tipo: 'elenco', etichetta: 'Che lavoro vuoi fare (o hai fatto)?', opzioni: INTERVENTI.map((i) => [i.id, `${i.gruppo}: ${i.etichetta}`]) },

  { id: 'finiture_dove', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Dove?', visibile: per('finiture'), opzioni: [['interno', 'Dentro casa'], ['esterno_uguale', 'Sulla facciata, con gli stessi colori e materiali'], ['esterno_diverso', 'Sulla facciata, cambiando colori o materiali']] },
  { id: 'bagno_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Cosa fai?', visibile: per('bagno'), opzioni: [['rifare', 'Rifaccio bagno o cucina dove sono già: sanitari, piastrelle, impianti'], ['nuovo', 'Creo un bagno nuovo o lo sposto in un\'altra stanza']] },
  { id: 'finestre_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Cosa cambi?', visibile: per('finestre'), opzioni: [['uguali', 'Sostituisco gli infissi: stesse misure, forma, colore e materiale'], ['diverse', 'Sostituisco gli infissi con colore, materiale o disegno diversi, stesse misure'], ['aperture', 'Apro, allargo o sposto finestre o porte verso l\'esterno']] },
  { id: 'cappotto_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Che isolamento?', visibile: per('cappotto'), opzioni: [['uguale', 'Cappotto esterno, la facciata resta com\'è (stessi colori e finiture)'], ['diversa', 'Cappotto esterno che cambia l\'aspetto della facciata'], ['interno', 'Isolamento dall\'interno']] },
  { id: 'tetto_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Cosa fai al tetto?', visibile: per('tetto'), opzioni: [['uguale', 'Rifaccio tegole e isolamento con gli stessi materiali e la stessa forma'], ['materiali', 'Cambio i materiali del manto, stessa forma'], ['struttura', 'Rifaccio travi o solaio del tetto, stessa forma e altezza'], ['alzare', 'Alzo il tetto o creo nuovo volume (per esempio per abitare il sottotetto)']] },
  { id: 'pannelli_posa', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Come li metti?', visibile: per('fotovoltaico'), opzioni: [['integrati', 'Sul tetto inclinato, con la stessa inclinazione della falda, senza sporgere'], ['sopraelevati', 'Sul tetto piano o con un\'inclinazione diversa (su supporti)'], ['terra', 'A terra, vicino alla casa']] },
  { id: 'veranda_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Come la chiudi?', visibile: per('veranda'), opzioni: [['vepa', 'Vetrate panoramiche amovibili e tutte trasparenti (VEPA), che si aprono'], ['fissa', 'Veranda con infissi fissi: diventa una stanza o un ripostiglio chiuso']] },
  { id: 'pergola_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Che cosa?', visibile: per('pergola'), opzioni: [['tenda', 'Tenda da sole, pergotenda o pergola bioclimatica con telo o lamelle mobili'], ['pergolato', 'Pergolato leggero e piccolo, non fissato stabilmente al suolo'], ['fissa', 'Copertura fissa (tegole, pannelli, policarbonato), anche se aperta sui lati']] },
  { id: 'piscina_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Che piscina?', visibile: per('piscina'), opzioni: [['smontabile', 'Smontabile, fuori terra, che tolgo a fine stagione'], ['fissa', 'Interrata, o fuori terra fissa tutto l\'anno']] },
  { id: 'recinzione_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Che recinzione?', visibile: per('recinzione'), opzioni: [['rifare', 'Rifaccio uguale una recinzione o un cancello che c\'è già'], ['leggera', 'Nuova rete, staccionata o divisorio senza muro'], ['muro', 'Nuovo muro di cinta o cancellata su muretto']] },
  { id: 'barriere_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Che lavoro?', visibile: per('barriere'), opzioni: [['interne', 'Servoscala, rampa, bagno accessibile o ascensore interno senza toccare le strutture'], ['ascensore_strutture', 'Ascensore interno che taglia solai o muri portanti'], ['esterno', 'Ascensore esterno o un manufatto che cambia la sagoma dell\'edificio']] },
  { id: 'strutture', sezione: 'dettagli', tipo: 'si_no', nonSo: true, etichetta: 'Il lavoro tocca muri portanti, solai o altre strutture dell\'edificio?', visibile: (r) => ['tramezzi', 'frazionamento'].includes(r.intervento) || (r.intervento === 'bagno' && r.bagno_tipo === 'nuovo') || (r.intervento === 'barriere' && r.barriere_tipo === 'esterno') },
  { id: 'pertinenza_nc', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Come la tratta il piano regolatore del Comune?', aiuto: 'Lo dicono le norme tecniche del piano; conta anche se il volume supera il 20% di quello della casa.', visibile: (r) => r.intervento === 'tettoia' || (r.intervento === 'piscina' && r.piscina_tipo === 'fissa') || (r.intervento === 'pergola' && r.pergola_tipo === 'fissa'), opzioni: [['no', 'Come pertinenza (non nuova costruzione), sotto il 20% del volume della casa'], ['si', 'Come nuova costruzione, o supera il 20% del volume della casa'], ['non_so', 'Non lo so']] },
  { id: 'uso_da', sezione: 'dettagli', tipo: 'elenco', etichetta: 'Uso di oggi (quello dei titoli edilizi)', visibile: per('cambio_uso'), opzioni: USI },
  { id: 'uso_a', sezione: 'dettagli', tipo: 'elenco', etichetta: 'Uso nuovo', visibile: per('cambio_uso'), opzioni: USI },
  { id: 'opere_uso', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Servono lavori?', visibile: per('cambio_uso'), opzioni: [['nessuna', 'Nessuno, o solo lavori liberi (tinteggiare, arredare)'], ['leggere', 'Lavori interni che non toccano le strutture'], ['pesanti', 'Lavori su strutture o facciata']] },
  { id: 'zona_abc', sezione: 'dettagli', tipo: 'si_no', nonSo: true, etichetta: 'La casa è in zona A, B o C del piano regolatore?', aiuto: 'A = centro storico, B = città già costruita, C = zone di espansione residenziale. Non lo sono, per esempio, le zone agricole e industriali.', visibile: (r) => r.intervento === 'cambio_uso' && r.uso_da && r.uso_a && r.uso_da !== r.uso_a && r.uso_da !== 'rurale' && r.uso_a !== 'rurale' },
  { id: 'piano_terra', sezione: 'dettagli', tipo: 'si_no', nonSo: true, etichetta: 'L\'unità è al piano terra (primo piano fuori terra) o seminterrata?', visibile: (r) => r.intervento === 'cambio_uso' && r.zona_abc === true && r.uso_da !== r.uso_a },

  { id: 'centro_storico', sezione: 'dove', tipo: 'si_no', nonSo: true, etichetta: 'La casa è nel centro storico (zona A del piano regolatore)?', visibile: (r) => Boolean(r.intervento) },
  { id: 'vincolo_paesaggio', sezione: 'dove', tipo: 'scelta', etichetta: 'C\'è un vincolo paesaggistico?', visibile: (r) => Boolean(r.intervento), opzioni: [['no', 'No'], ['decreto', 'Sì, con decreto: villa, giardino, centro storico, panorama (art. 136)'], ['legge', 'Sì, per legge: costa, lago, fiume, montagna, bosco, parco (art. 142)'], ['non_so', 'Non lo so']] },
  { id: 'visibile', sezione: 'dove', tipo: 'si_no', nonSo: true, etichetta: 'Si vede dalla strada o da altri spazi pubblici?', visibile: (r) => vincolato(r) && (r.intervento === 'condizionatore' || (r.intervento === 'fotovoltaico' && r.pannelli_posa === 'sopraelevati') || (r.intervento === 'barriere' && r.barriere_tipo === 'esterno')) },
  { id: 'superficie_mq', sezione: 'dove', tipo: 'numero', segnaposto: 'es. 18', etichetta: 'Superficie coperta, in metri quadrati', visibile: (r) => vincolato(r) && (r.intervento === 'tettoia' || (r.intervento === 'pergola' && r.pergola_tipo === 'fissa')) },
  { id: 'volume_esistente', sezione: 'dove', tipo: 'numero', segnaposto: 'es. 450', etichetta: 'Volume della casa oggi, in metri cubi', visibile: (r) => vincolato(r) && (r.intervento === 'ampliamento' || (r.intervento === 'tetto' && r.tetto_tipo === 'alzare')) },
  { id: 'volume_nuovo', sezione: 'dove', tipo: 'numero', segnaposto: 'es. 40', etichetta: 'Volume che aggiungi, in metri cubi', visibile: (r) => vincolato(r) && (r.intervento === 'ampliamento' || (r.intervento === 'tetto' && r.tetto_tipo === 'alzare')) },
  { id: 'vincolo_culturale', sezione: 'dove', tipo: 'si_no', nonSo: true, etichetta: 'L\'edificio è un bene culturale tutelato dalla Soprintendenza?', aiuto: 'C\'è un decreto di interesse culturale sull\'edificio (non basta che sia in centro storico).', visibile: (r) => Boolean(r.intervento) },
  { id: 'condominio', sezione: 'dove', tipo: 'si_no', etichetta: 'È in un condominio?', visibile: (r) => Boolean(r.intervento) },
  { id: 'regione', sezione: 'dove', tipo: 'elenco', etichetta: 'In quale Regione?', aiuto: 'Le Regioni possono cambiare alcuni titoli; quelle a statuto speciale hanno leggi proprie.', visibile: (r) => Boolean(r.intervento), opzioni: REGIONI.map((x) => [x, x]) },

  { id: 'stato_lavori', sezione: 'stato', tipo: 'scelta', etichetta: 'I lavori…', visibile: (r) => Boolean(r.intervento), opzioni: [['da_fare', 'Devo ancora iniziarli'], ['in_corso', 'Sono in corso, senza pratica'], ['finiti', 'Sono già finiti, senza pratica']] },
  { id: 'data_presentazione', sezione: 'stato', tipo: 'data', etichetta: 'Quando presenti (o hai presentato) la pratica al Comune? (facoltativa)', visibile: (r) => Boolean(r.intervento) && r.stato_lavori !== 'finiti' },
  { id: 'data_domanda_paesaggio', sezione: 'stato', tipo: 'data', etichetta: 'Quando hai chiesto l\'autorizzazione paesaggistica o della Soprintendenza? (facoltativa)', visibile: (r) => vincolato(r) || r.vincolo_culturale === true },
  { id: 'data_fine_lavori', sezione: 'stato', tipo: 'data', etichetta: 'Quando finiscono (o sono finiti) i lavori? (facoltativa)', visibile: (r) => ['ampliamento', 'veranda', 'frazionamento', 'cambio_uso'].includes(r.intervento) || (r.intervento === 'tetto' && r.tetto_tipo === 'alzare') },

  { id: 'superficie_utile', sezione: 'misure', tipo: 'numero', segnaposto: 'es. 85', passo: '0.01', etichetta: 'Superficie utile dell\'unità nel titolo edilizio, in metri quadrati' },
  { id: 'prima_2024', sezione: 'misure', tipo: 'si_no', etichetta: 'Il lavoro che ha creato la differenza è stato fatto entro il 24 maggio 2024?' },
  { id: 'misura_titolo', sezione: 'misure', tipo: 'numero', segnaposto: 'es. 2.70', passo: '0.01', etichetta: 'La misura nel titolo edilizio (altezza, distanza, lato…)' },
  { id: 'misura_reale', sezione: 'misure', tipo: 'numero', segnaposto: 'es. 2.62', passo: '0.01', etichetta: 'La stessa misura com\'è davvero, nella stessa unità' },

  { id: 'motivo_atti', sezione: 'lettera', tipo: 'scelta', etichetta: 'Perché chiedi gli atti?', opzioni: [['lavori', 'Devo fare dei lavori'], ['vendita', 'Devo vendere o comprare la casa'], ['verifica', 'Voglio verificare che la casa sia in regola']] },
  { id: 'titolo_richiedente', sezione: 'lettera', tipo: 'scelta', etichetta: 'Chi sei rispetto alla casa?', opzioni: [['proprietario', 'Proprietario o comproprietario'], ['erede', 'Erede'], ['acquirente', 'Futuro acquirente, con un preliminare o una proposta accettata'], ['inquilino', 'Inquilino'], ['tecnico', 'Tecnico incaricato dal proprietario']] },
  { id: 'comune_immobile', sezione: 'lettera', tipo: 'testo', etichetta: 'Comune in cui si trova la casa', segnaposto: 'es. Perugia' },
  { id: 'indirizzo_immobile', sezione: 'lettera', tipo: 'testo', etichetta: 'Indirizzo della casa', segnaposto: 'es. via Mazzini 12, interno 3' },
  { id: 'catasto', sezione: 'lettera', tipo: 'testo', etichetta: 'Dati catastali', segnaposto: 'es. foglio 21, particella 345, subalterno 7' },
  { id: 'anni', sezione: 'lettera', tipo: 'testo', etichetta: 'Anni o titoli che cerchi (facoltativo)', segnaposto: 'es. licenza edilizia del 1968 e condono del 1986' },
  { id: 'intestatari', sezione: 'lettera', tipo: 'testo', etichetta: 'Chi era proprietario quando sono stati fatti i lavori (facoltativo)', aiuto: 'Gli archivi sono spesso ordinati per nome del richiedente: aiuta a trovare le pratiche.' },
  { id: 'nome', sezione: 'lettera', tipo: 'testo', etichetta: 'Nome e cognome' },
  { id: 'recapito', sezione: 'lettera', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta' },
  { id: 'pec_comune', sezione: 'lettera', tipo: 'testo', etichetta: 'PEC del Comune (ufficio tecnico o protocollo)', aiuto: 'La trovi con lo strumento «Chiedo gli atti» o sul sito del Comune.' },
  { id: 'luogo_firma', sezione: 'lettera', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Perugia' },
  { id: 'data_richiesta_atti', sezione: 'lettera', tipo: 'data', etichetta: 'Quando hai mandato la richiesta? (facoltativa, per la scadenza dei 30 giorni)' },
];

// Tolleranze e lettera compaiono quando c'è un lavoro scelto.
export const DOMANDE = TUTTE.map((d) => (['misure', 'lettera'].includes(d.sezione) && !d.visibile ? { ...d, visibile: (r) => Boolean(r.intervento) } : d));

/** Dalle risposte del questionario ai dati della tolleranza. */
export function datiTolleranza(r = {}) {
  return { superficie_utile: r.superficie_utile, prima_2024: r.prima_2024, misura_titolo: r.misura_titolo, misura_reale: r.misura_reale, vincolato: r.vincolo_culturale === true || r.vincolo_paesaggio === 'decreto' || r.vincolo_paesaggio === 'legge' };
}
