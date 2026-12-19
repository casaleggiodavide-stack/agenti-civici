// Le domande di «Leggo la mia busta paga». Compaiono solo quelle che servono.
// Il Comune si sceglie con una ricerca a parte (web/app.js). Le risposte restano nel browser.

import { AZIENDE, MESI, P } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Che cosa vuoi sapere' },
  { id: 'contratto', titolo: 'Il tuo contratto', aiuto: 'Lo trovi nella lettera di assunzione o nella parte alta della busta paga.' },
  { id: 'aumento', titolo: 'L\'aumento' },
  { id: 'busta', titolo: 'Che cosa leggi in busta', aiuto: 'Servono solo mese, lordo e netto. Ogni voce in più rende il controllo più preciso. Scrivi le trattenute senza il segno meno.' },
  { id: 'comune', titolo: 'Dove abiti', aiuto: 'Conta la residenza al 1° gennaio: decide le addizionali regionale e comunale.', sempre: true },
  { id: 'famiglia', titolo: 'Famiglia e fondo pensione', aiuto: 'A carico vuol dire con un reddito fino a 2.840,51 euro l\'anno (4.000 per i figli fino a 24 anni).' },
  { id: 'tuoi', titolo: 'Per la lettera', aiuto: 'Facoltativi. Restano sul tuo dispositivo.' },
];

const caso = (...c) => (r) => c.includes(r.caso || 'netto');
const controllo = caso('controllo');
const aumento = caso('aumento');
const privato = (r) => r.rapporto !== 'pubblico';

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Da dove partiamo?', opzioni: [['netto', 'Dal lordo al netto: quanto prendo?'], ['controllo', 'Ho la busta davanti: controlliamo se torna'], ['aumento', 'Mi danno un aumento: quanto mi resta?']] },

  { id: 'periodo', sezione: 'contratto', tipo: 'scelta', etichetta: 'La paga lorda che conosci è', opzioni: [['mese', 'Al mese'], ['anno', 'All\'anno (la RAL)']] },
  { id: 'lordo', sezione: 'contratto', tipo: 'euro', segnaposto: 'es. 1.850 al mese o 25.900 l\'anno', etichetta: 'Paga lorda fissa', aiuto: 'Senza straordinari e premi. In busta è la somma di paga base, contingenza, scatti e superminimo.' },
  { id: 'mensilita', sezione: 'contratto', tipo: 'scelta', etichetta: 'Quante mensilità?', aiuto: '13 con la tredicesima, 14 se il contratto prevede anche la quattordicesima.', opzioni: [['12', '12'], ['13', '13'], ['14', '14'], ['15', '15']] },
  { id: 'rapporto', sezione: 'contratto', tipo: 'scelta', etichetta: 'Dove lavori?', opzioni: [['privato', 'Nel privato'], ['pubblico', 'Nel pubblico']] },
  { id: 'apprendista', sezione: 'contratto', tipo: 'si_no', etichetta: 'Sei apprendista?', visibile: privato },
  { id: 'azienda', sezione: 'contratto', tipo: 'elenco', etichetta: 'Che azienda è?', aiuto: 'Cambia di poco i contributi. Se hai la busta davanti, la percentuale è scritta accanto alla riga dei contributi.', opzioni: AZIENDE, visibile: privato },
  { id: 'aliquota_vista', sezione: 'contratto', tipo: 'numero', passo: '0.001', segnaposto: 'es. 9,49', etichetta: 'Percentuale totale dei contributi in busta', aiuto: 'Se ci sono più righe (IVS, FIS, CIGS) somma le percentuali.', visibile: (r) => privato(r) && r.azienda === 'vista' },
  { id: 'ente', sezione: 'contratto', tipo: 'scelta', etichetta: 'Quale amministrazione?', opzioni: [['stato', 'Stato, scuola, università'], ['enti', 'Comune, Regione, sanità, altri enti']], visibile: (r) => r.rapporto === 'pubblico' },
  { id: 'tfs', sezione: 'contratto', tipo: 'si_no', etichetta: 'In busta c\'è la trattenuta per il TFS (buonuscita, Opera di previdenza o premio di servizio)?', aiuto: 'Di solito ce l\'ha chi è di ruolo da prima del 2001.', visibile: (r) => r.rapporto === 'pubblico' },
  { id: 'nuovo_iscritto', sezione: 'contratto', tipo: 'si_no', etichetta: 'Hai versato i primi contributi dal 1996 in poi?', aiuto: `Oltre ${P.contributi.massimale.toLocaleString('it-IT')} euro l'anno cambia la parte su cui si pagano i contributi.`, visibile: (r) => (r.periodo === 'anno' ? r.lordo : (r.lordo || 0) * Number(r.mensilita || 13)) > P.contributi.massimale },
  { id: 'part_time', sezione: 'contratto', tipo: 'si_no', etichetta: 'Sei part-time?' },
  { id: 'lordo_pieno', sezione: 'contratto', tipo: 'si_no', etichetta: 'La paga lorda che hai scritto è quella del tempo pieno?', aiuto: 'Se è già la tua, ridotta per il part-time, rispondi no.', visibile: (r) => r.part_time === true },
  { id: 'percentuale', sezione: 'contratto', tipo: 'numero', passo: '0.01', segnaposto: 'es. 62,5', etichetta: 'Percentuale di part-time', aiuto: '25 ore su 40 sono il 62,5%.', visibile: (r) => r.part_time === true && r.lordo_pieno === true },
  { id: 'tutto_anno', sezione: 'contratto', tipo: 'si_no', etichetta: 'Lavori lì per tutto l\'anno, da gennaio a dicembre?' },
  { id: 'mesi', sezione: 'contratto', tipo: 'numero', passo: '0.5', segnaposto: 'es. 7', etichetta: 'Quanti mesi in quest\'anno?', visibile: (r) => r.tutto_anno === false },
  { id: 'a_termine', sezione: 'contratto', tipo: 'si_no', etichetta: 'È un contratto a termine?', visibile: (r) => r.tutto_anno === false },

  { id: 'aumento', sezione: 'aumento', tipo: 'euro', segnaposto: 'es. 120', etichetta: 'Aumento lordo', visibile: aumento },
  { id: 'aumento_periodo', sezione: 'aumento', tipo: 'scelta', etichetta: 'È al mese o all\'anno?', opzioni: [['mese', 'Al mese'], ['anno', 'All\'anno']], visibile: aumento },
  { id: 'rinnovo', sezione: 'aumento', tipo: 'si_no', etichetta: 'È l\'aumento di un rinnovo del contratto collettivo firmato dal 2024 al 2026?', aiuto: 'Nel 2026 questi aumenti possono essere tassati al 5% invece che a scaglioni.', visibile: (r) => aumento(r) && privato(r) },
  { id: 'reddito_2025_ok', sezione: 'aumento', tipo: 'si_no', etichetta: 'Nel 2025 il tuo reddito da lavoro dipendente è stato fino a 33.000 euro?', aiuto: 'Guarda il primo importo della Certificazione Unica 2026.', visibile: (r) => aumento(r) && privato(r) && r.rinnovo === true },

  { id: 'b_mese', sezione: 'busta', tipo: 'elenco', etichetta: 'Mese della busta', opzioni: MESI.map((m, i) => [String(i + 1), m]), visibile: controllo },
  { id: 'b_anno', sezione: 'busta', tipo: 'numero', segnaposto: `es. ${P.anno}`, etichetta: 'Anno della busta', visibile: controllo },
  { id: 'b_lordo', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 1.980,50', etichetta: 'Totale competenze (il lordo del mese)', aiuto: 'Con straordinari e indennità, senza rimborsi spese e somme esenti.', visibile: controllo },
  { id: 'b_netto', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 1.561,00', etichetta: 'Netto a pagare', visibile: controllo },
  { id: 'b_con_aggiuntiva', sezione: 'busta', tipo: 'si_no', etichetta: 'Il totale comprende la tredicesima o la quattordicesima?', visibile: controllo },
  { id: 'b_aggiuntiva', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 1.850', etichetta: 'Quanto vale, lorda', visibile: (r) => controllo(r) && r.b_con_aggiuntiva === true },
  { id: 'b_contributi', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 187,95', etichetta: 'Contributi trattenuti', aiuto: 'La somma di IVS, FIS, CIGS e simili.', visibile: controllo },
  { id: 'b_imponibile', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 1.792,55', etichetta: 'Imponibile fiscale del mese', visibile: controllo },
  { id: 'b_irpef_lorda', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 412,29', etichetta: 'IRPEF lorda', visibile: controllo },
  { id: 'b_detrazioni', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 268,40', etichetta: 'Detrazioni, tutte insieme', aiuto: 'Lavoro dipendente, familiari, ulteriore detrazione.', visibile: controllo },
  { id: 'b_irpef', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 143,89', etichetta: 'IRPEF trattenuta (netta)', visibile: controllo },
  { id: 'b_bonus', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 76,00', etichetta: 'Trattamento integrativo e somma del taglio del cuneo', aiuto: 'Scrivi 0 se non ci sono.', visibile: controllo },
  { id: 'b_addizionali', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 41,20', etichetta: 'Addizionali regionale e comunale', aiuto: 'Saldo dell\'anno prima e acconto, sommati. 0 se non ci sono.', visibile: controllo },
  { id: 'b_altre', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 18,50', etichetta: 'Altre trattenute', aiuto: 'Sindacato, cessione del quinto, anticipi, mensa, fondo sanitario, conguagli e 730 a debito.', visibile: controllo },
  { id: 'b_esenti', sezione: 'busta', tipo: 'euro', segnaposto: 'es. 60,00', etichetta: 'Rimborsi e altre somme non tassate', aiuto: 'Trasferte, rimborsi spese, welfare in denaro, 730 a credito.', visibile: controllo },
  { id: 'data_pagamento', sezione: 'busta', tipo: 'data', etichetta: 'Quando ti hanno pagato questo stipendio?', aiuto: 'Serve per dirti fino a quando puoi chiedere le differenze.', visibile: controllo },

  { id: 'aliquota_comunale', sezione: 'comune', tipo: 'numero', passo: '0.01', segnaposto: 'es. 0,8', etichetta: 'Aliquota dell\'addizionale comunale, in percentuale', aiuto: 'Per il tuo Comune non si legge in automatico: la trovi nella delibera o sul sito del Dipartimento delle Finanze.', visibile: (r) => r._serve_aliquota === true },

  { id: 'coniuge_carico', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Hai il coniuge a carico?' },
  { id: 'figli21', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Figli a carico da 21 a 29 anni, o più grandi con disabilità', aiuto: 'Per i più piccoli c\'è l\'assegno unico, che paga l\'INPS fuori dalla busta.' },
  { id: 'quota_figli', sezione: 'famiglia', tipo: 'scelta', etichetta: 'La detrazione per i figli', opzioni: [['50', 'È divisa a metà con l\'altro genitore'], ['100', 'È tutta mia']], visibile: (r) => r.figli21 > 0 },
  { id: 'ascendenti', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 0', etichetta: 'Genitori o nonni a carico che vivono con te' },
  { id: 'mamma3', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Sei madre di tre o più figli, con l\'ultimo sotto i 18 anni e un contratto a tempo indeterminato?', aiuto: 'Fino al 31 dicembre 2026 non paghi i contributi per la pensione, entro 3.000 euro l\'anno.' },
  { id: 'fondo_pensione', sezione: 'famiglia', tipo: 'euro', segnaposto: 'es. 28,00', etichetta: 'Quanto versi tu al fondo pensione, al mese', aiuto: 'Solo la parte trattenuta a te in busta, non il TFR.' },

  { id: 'lettera', sezione: 'tuoi', tipo: 'scelta', etichetta: 'Che lettera ti serve?', opzioni: [['chiarimenti', 'Chiedo chiarimenti'], ['correzione', 'Chiedo la correzione e le differenze'], ['consegna', 'Non mi danno la busta paga']], visibile: controllo },
  { id: 'errore', sezione: 'tuoi', tipo: 'area', segnaposto: 'es. mancano 6 ore di straordinario del 12 e 13 novembre', etichetta: 'Che cosa non torna, con parole tue', visibile: (r) => controllo(r) && r.lettera !== 'consegna' },
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: controllo },
  { id: 'mansione', sezione: 'tuoi', tipo: 'testo', segnaposto: 'es. commessa, quarto livello', etichetta: 'Mansione e livello', visibile: controllo },
  { id: 'datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Datore di lavoro', visibile: controllo },
  { id: 'sede_datore', sezione: 'tuoi', tipo: 'testo', segnaposto: 'es. via Roma 1, Bari', etichetta: 'Sede del datore', visibile: controllo },
  { id: 'pec_datore', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC del datore', aiuto: 'Per le aziende è su www.inipec.gov.it.', visibile: controllo },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email per la risposta', visibile: controllo },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', segnaposto: 'es. Bari', etichetta: 'Luogo in cui firmi', visibile: controllo },
];
