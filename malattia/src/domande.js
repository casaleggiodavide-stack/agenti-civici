// Le domande di «Malattia: visite fiscali e stipendio». Compaiono solo quelle che servono al tema scelto.
// I dati per le lettere (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo.
// Non si chiede mai la diagnosi.

import { TEMI, CHI, CATEGORIE, ANZIANITA, ESENZIONI, MOTIVI, FINESTRE, DOVE, TIPI } from './regole.js';

export const SEZIONI = [
  { id: 'caso', titolo: 'Che cosa ti serve', aiuto: 'Due risposte e vedi subito cosa fare oggi.' },
  { id: 'malattia', titolo: 'La malattia e il certificato' },
  { id: 'visita', titolo: 'La visita fiscale' },
  { id: 'soldi', titolo: 'Quanto prendi', aiuto: 'Servono per la stima. Usa le cifre lorde della busta paga.' },
  { id: 'comporto', titolo: 'I giorni di posto conservato', aiuto: 'È il «comporto». Il limite è nel contratto collettivo, alla voce «malattia» o «conservazione del posto».' },
  { id: 'grave', titolo: 'Le tutele per le malattie serie', aiuto: 'Non scrivere la diagnosi: bastano il tipo e la percentuale del verbale.' },
  { id: 'altro', titolo: 'Il tuo caso' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const pronto = (r) => Boolean(r.tema && r.chi);
const tema = (r, ...t) => pronto(r) && t.includes(r.tema);
const soldi = (r) => tema(r, 'adesso', 'grave') || (tema(r, 'visita') && Number(r.assenze) > 0);
const inps = (r) => r.chi === 'privato' || r.chi === 'cessato';
const paga = (r) => soldi(r) && (inps(r) || r.chi === 'domestico') && r.categoria !== 'industria';
const dip = (r) => ['privato', 'pubblico', 'domestico'].includes(r.chi);
const conta = (r) => dip(r) && (tema(r, 'comporto') || tema(r, 'grave'));
const limite = (r) => conta(r) && r.chi !== 'domestico' && !(r.chi === 'pubblico' && r.funzioni_centrali === true);

export const DOMANDE = [
  { id: 'tema', sezione: 'caso', tipo: 'scelta', etichetta: 'Che cosa ti serve?', opzioni: TEMI },
  { id: 'chi', sezione: 'caso', tipo: 'scelta', etichetta: 'Che lavoro fai?', opzioni: CHI },
  { id: 'categoria', sezione: 'caso', tipo: 'scelta', etichetta: 'In quale gruppo rientri?', aiuto: 'Gli apprendisti seguono le regole del loro settore.', opzioni: CATEGORIE, visibile: (r) => inps(r) && tema(r, 'adesso', 'visita', 'grave', 'comporto', 'estero', 'rifiuto') },
  { id: 'contratto', sezione: 'caso', tipo: 'scelta', etichetta: 'Che contratto hai (o avevi)?', opzioni: [['indeterminato', 'A tempo indeterminato'], ['termine', 'A termine o stagionale']], visibile: (r) => inps(r) && soldi(r) && r.categoria !== 'industria' },
  { id: 'fine_contratto', sezione: 'caso', tipo: 'data', etichetta: 'Quando finisce il contratto?', visibile: (r) => r.chi === 'privato' && r.contratto === 'termine' && paga(r) },
  { id: 'fine_lavoro', sezione: 'caso', tipo: 'data', etichetta: 'Quando è finito il lavoro?', visibile: (r) => r.chi === 'cessato' && soldi(r) && r.contratto !== 'termine' },
  { id: 'anzianita', sezione: 'caso', tipo: 'scelta', etichetta: 'Da quanto lavori per quella famiglia?', opzioni: ANZIANITA, visibile: (r) => r.chi === 'domestico' && tema(r, 'adesso', 'visita', 'grave', 'comporto') },
  { id: 'funzioni_centrali', sezione: 'caso', tipo: 'si_no', etichetta: 'Lavori in un ministero, un\'agenzia fiscale o un ente come INPS e INAIL?', aiuto: 'È il comparto «Funzioni centrali»: ne conosco i limiti. Per Comuni, sanità e scuola scrivi il limite del tuo contratto.', visibile: (r) => r.chi === 'pubblico' && conta(r) },

  { id: 'data_inizio', sezione: 'malattia', tipo: 'data', etichetta: 'Qual è il primo giorno di malattia?', visibile: (r) => pronto(r) && r.tema !== 'figlio' && r.chi !== 'autonomo' },
  { id: 'certificato_tipo', sezione: 'malattia', tipo: 'scelta', etichetta: 'Hai il certificato?', opzioni: [['telematico', 'Sì, il medico l\'ha mandato online'], ['cartaceo', 'Sì, ma su carta'], ['nessuno', 'Non ancora']], visibile: (r) => tema(r, 'adesso', 'ferie', 'grave') && r.chi !== 'autonomo' },
  { id: 'data_certificato', sezione: 'malattia', tipo: 'data', etichetta: 'In che giorno il medico ha fatto il certificato?', aiuto: 'È la data di rilascio. Se è un giorno diverso dal primo di malattia, cambia da quando sei coperto.', visibile: (r) => (tema(r, 'adesso', 'ferie', 'grave') && Boolean(r.certificato_tipo) && r.certificato_tipo !== 'nessuno') || (tema(r, 'estero') && r.chi !== 'autonomo') },
  { id: 'fine_prognosi', sezione: 'malattia', tipo: 'data', etichetta: 'Qual è l\'ultimo giorno scritto sul certificato?', visibile: (r) => tema(r, 'adesso', 'visita', 'comporto', 'grave', 'ferie') && r.chi !== 'autonomo' },
  { id: 'ricaduta', sezione: 'malattia', tipo: 'si_no', etichetta: 'È una ricaduta della stessa malattia entro 30 giorni?', aiuto: 'Lo deve segnare il medico sul certificato.', visibile: (r) => tema(r, 'adesso') && inps(r) && r.categoria !== 'industria' },
  { id: 'giorni_precedenti', sezione: 'malattia', tipo: 'numero', segnaposto: 'es. 8', etichetta: 'Quanti giorni era durata la prima volta?', visibile: (r) => r.ricaduta === true && tema(r, 'adesso') },
  { id: 'ricovero', sezione: 'malattia', tipo: 'si_no', etichetta: 'Sei stato ricoverato?', visibile: (r) => tema(r, 'adesso', 'grave') && r.chi !== 'autonomo' && r.chi !== 'domestico' && r.categoria !== 'industria' },
  { id: 'ricovero_dal', sezione: 'malattia', tipo: 'data', etichetta: 'Primo giorno di ricovero', visibile: (r) => r.ricovero === true && (inps(r) || r.chi === 'separata') },
  { id: 'ricovero_al', sezione: 'malattia', tipo: 'data', etichetta: 'Giorno delle dimissioni', aiuto: 'Se sei ancora in ospedale, lascia vuoto.', visibile: (r) => r.ricovero === true && (inps(r) || r.chi === 'separata') },
  { id: 'familiari_carico', sezione: 'malattia', tipo: 'si_no', etichetta: 'Hai familiari a carico?', aiuto: 'Senza familiari a carico, durante il ricovero l\'INPS paga meno.', visibile: (r) => r.ricovero === true && inps(r) },

  { id: 'esenzione', sezione: 'visita', tipo: 'scelta', etichetta: 'La malattia dipende da una di queste situazioni?', aiuto: 'Servono per sapere se sei esente dagli orari. Il medico deve segnarlo sul certificato.', opzioni: ESENZIONI, visibile: (r) => tema(r, 'adesso', 'visita', 'grave') && ['privato', 'pubblico', 'separata', 'cessato'].includes(r.chi) },
  { id: 'assenze', sezione: 'visita', tipo: 'elenco', etichetta: 'Quante volte non ti hanno trovato, in questa malattia?', opzioni: [['0', 'Mai: voglio solo sapere le regole'], ['1', 'Una volta'], ['2', 'Due volte'], ['3', 'Tre volte o più']], visibile: (r) => tema(r, 'visita') && r.chi !== 'autonomo' },
  { id: 'data_visita', sezione: 'visita', tipo: 'data', etichetta: 'In che giorno è venuto il medico (l\'ultima volta)?', visibile: (r) => tema(r, 'visita') && Number(r.assenze) > 0 },
  { id: 'motivo', sezione: 'visita', tipo: 'scelta', etichetta: 'Perché non ti ha trovato?', opzioni: MOTIVI, visibile: (r) => tema(r, 'visita') && Number(r.assenze) > 0 },
  { id: 'prova', sezione: 'visita', tipo: 'si_no', etichetta: 'Hai un documento che lo prova, con data e ora?', visibile: (r) => tema(r, 'visita') && Number(r.assenze) > 0 && ['medica', 'familiare', 'forza'].includes(r.motivo) },
  { id: 'data_ambulatorio', sezione: 'visita', tipo: 'data', etichetta: 'Ti hanno dato un appuntamento in ambulatorio? Quando?', aiuto: 'È scritto nell\'avviso che ha lasciato il medico.', visibile: (r) => tema(r, 'visita') && Number(r.assenze) > 0 },

  { id: 'paga_mensile', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 1.650', etichetta: 'Retribuzione lorda mensile', aiuto: 'La trovi in busta paga, senza straordinari occasionali.', visibile: paga },
  { id: 'mensilita', sezione: 'soldi', tipo: 'elenco', etichetta: 'Quante mensilità hai?', opzioni: [['12', '12'], ['13', '13, con la tredicesima'], ['14', '14, con la quattordicesima']], visibile: (r) => paga(r) && inps(r) },
  { id: 'giorni_anno', sezione: 'soldi', tipo: 'numero', segnaposto: 'es. 12', etichetta: 'Quanti giorni di malattia avevi già fatto quest\'anno?', aiuto: 'Prima di questa malattia, dal 1° gennaio.', visibile: (r) => soldi(r) && (inps(r) || r.chi === 'domestico' || r.chi === 'separata') && r.categoria !== 'industria' },
  { id: 'giorni_lavorati', sezione: 'soldi', tipo: 'numero', segnaposto: 'es. 210', etichetta: 'Quanti giorni hai lavorato nei 12 mesi prima della malattia?', aiuto: 'Conta i giorni coperti dal contratto o dalla collaborazione.', visibile: (r) => soldi(r) && ((r.chi === 'privato' && r.contratto === 'termine' && r.categoria !== 'industria') || r.chi === 'separata') },
  { id: 'integrazione', sezione: 'soldi', tipo: 'numero', segnaposto: 'es. 100', etichetta: 'Fino a che percentuale della paga integra il datore? (facoltativo)', aiuto: 'È scritta nel contratto collettivo, alla voce «malattia». Se non la sai, lascia vuoto.', visibile: (r) => paga(r) && r.chi === 'privato' },
  { id: 'accessorio_mese', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 180', etichetta: 'Indennità fisse e salario accessorio al mese, lordi', aiuto: 'Le voci del cedolino oltre allo stipendio base: si perdono nei primi dieci giorni di malattia.', visibile: (r) => soldi(r) && r.chi === 'pubblico' && r.ricovero !== true },
  { id: 'mesi_contributi', sezione: 'soldi', tipo: 'numero', segnaposto: 'es. 8', etichetta: 'Quanti mesi di contributi alla Gestione separata hai negli ultimi 12?', visibile: (r) => soldi(r) && r.chi === 'separata' },
  { id: 'reddito_alto', sezione: 'soldi', tipo: 'si_no', etichetta: 'L\'anno scorso il tuo reddito in Gestione separata superava 84.424,90 euro?', aiuto: 'È il limite per le malattie del 2026.', visibile: (r) => soldi(r) && r.chi === 'separata' },
  { id: 'terapie_100', sezione: 'soldi', tipo: 'si_no', etichetta: 'La malattia dipende da terapie oncologiche o da una grave patologia cronica che ti impedisce del tutto di lavorare?', visibile: (r) => soldi(r) && r.chi === 'separata' },

  { id: 'comporto_limite', sezione: 'comporto', tipo: 'numero', segnaposto: 'es. 180', etichetta: 'Quanti giorni di posto conservato dà il tuo contratto?', aiuto: 'Se sono mesi, moltiplica per 30. Se non lo sai, lascia vuoto: c\'è la lettera per chiederlo al datore.', visibile: limite },
  { id: 'comporto_finestra', sezione: 'comporto', tipo: 'scelta', etichetta: 'In quale periodo si contano?', opzioni: FINESTRE, visibile: (r) => limite(r) && Number(r.comporto_limite) > 0 },
  { id: 'comporto_fatti', sezione: 'comporto', tipo: 'numero', segnaposto: 'es. 95', etichetta: 'Quanti giorni di malattia hai fatto in quel periodo, prima di questa?', aiuto: 'Conta i giorni di calendario dei certificati, sabati e domeniche compresi. Li trovi sul sito INPS.', visibile: (r) => conta(r) && r.comporto_finestra !== 'evento' && (r.chi === 'domestico' || r.funzioni_centrali === true || Number(r.comporto_limite) > 0) },
  { id: 'comporto_esclusi', sezione: 'comporto', tipo: 'numero', segnaposto: 'es. 10', etichetta: 'Quanti di questi giorni il tuo contratto non conta?', aiuto: 'Spesso ricoveri, terapie salvavita, infortuni sul lavoro. Se non lo sai, lascia vuoto.', visibile: (r) => conta(r) && (r.chi === 'domestico' || r.funzioni_centrali === true || Number(r.comporto_limite) > 0) },
  { id: 'disabilita', sezione: 'comporto', tipo: 'si_no', etichetta: 'Hai una disabilità riconosciuta o una malattia di lunga durata che ti limita?', visibile: (r) => tema(r, 'comporto') && dip(r) },

  { id: 'malattia_tipo', sezione: 'grave', tipo: 'scelta', etichetta: 'Che tipo di malattia è?', opzioni: TIPI, visibile: (r) => tema(r, 'grave') || (tema(r, 'comporto') && r.chi === 'domestico') },
  { id: 'invalidita', sezione: 'grave', tipo: 'numero', segnaposto: 'es. 75', etichetta: 'Che percentuale di invalidità civile hai?', aiuto: 'È scritta nel verbale. Se non hai un verbale, lascia vuoto.', visibile: (r) => tema(r, 'grave') || (tema(r, 'comporto') && r.disabilita === true) },

  { id: 'estero_dove', sezione: 'altro', tipo: 'scelta', etichetta: 'In quale Paese ti sei ammalato?', opzioni: DOVE, visibile: (r) => tema(r, 'estero') && r.chi !== 'autonomo' },
  { id: 'figlio_eta', sezione: 'altro', tipo: 'numero', segnaposto: 'es. 6', etichetta: 'Quanti anni ha tuo figlio?', visibile: (r) => tema(r, 'figlio') },
  { id: 'data_rifiuto', sezione: 'altro', tipo: 'data', etichetta: 'In che giorno hai ricevuto il no dell\'INPS?', visibile: (r) => tema(r, 'rifiuto') && (inps(r) || r.chi === 'separata') && r.categoria !== 'industria' },
  { id: 'data_ricorso', sezione: 'altro', tipo: 'data', etichetta: 'Hai già fatto ricorso all\'INPS? In che giorno?', aiuto: 'Se non l\'hai ancora fatto, lascia vuoto.', visibile: (r) => tema(r, 'rifiuto') && (inps(r) || r.chi === 'separata') && r.categoria !== 'industria' },

  ...[
    { id: 'nome', tipo: 'testo', etichetta: 'Nome e cognome' },
    { id: 'recapito', tipo: 'testo', etichetta: 'Indirizzo, PEC o email dove ricevere la risposta' },
    { id: 'datore', tipo: 'testo', etichetta: 'Datore di lavoro e indirizzo o PEC', segnaposto: 'es. il nome dell\'azienda e la PEC' },
    { id: 'sede_inps', tipo: 'testo', etichetta: 'Sede INPS e la sua PEC', segnaposto: 'es. INPS, sede di Bergamo', aiuto: 'Serve per la giustificazione e il ricorso. La trovi su inps.it, «Sedi e contatti».', solo: ['visita', 'rifiuto'] },
    { id: 'protocollo', tipo: 'testo', etichetta: 'Numero di protocollo del certificato (PUC)' },
    { id: 'contratto_nome', tipo: 'testo', etichetta: 'Contratto collettivo', segnaposto: 'es. CCNL Terziario', solo: ['comporto', 'grave'] },
    { id: 'indirizzo_rep', tipo: 'testo', etichetta: 'Indirizzo dove sei durante la malattia', solo: ['visita', 'ferie'] },
    { id: 'ferie_dal', tipo: 'data', etichetta: 'Primo giorno di ferie', solo: ['ferie'] },
    { id: 'ferie_al', tipo: 'data', etichetta: 'Ultimo giorno di ferie previsto', solo: ['ferie'] },
    { id: 'spiegazione', tipo: 'area', etichetta: 'Spiega i fatti con parole tue', segnaposto: 'es. alle 10.30 ero al pronto soccorso, come risulta dal verbale', solo: ['visita', 'rifiuto'] },
    { id: 'luogo_firma', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bergamo' },
  ].map(({ solo, ...d }) => ({ ...d, sezione: 'tuoi', visibile: (r) => lettere(r) && (!solo || solo.includes(r.tema)) })),
];

function lettere(r) {
  if (!pronto(r)) return false;
  if (r.tema === 'visita') return Number(r.assenze) > 0;
  if (r.tema === 'rifiuto') return (inps(r) || r.chi === 'separata') && r.categoria !== 'industria';
  return ['comporto', 'grave', 'ferie'].includes(r.tema) && dip(r);
}
