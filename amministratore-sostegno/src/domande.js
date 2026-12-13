// Le domande di «Amministratore di sostegno». Compaiono solo quelle che servono.
// Il Comune si sceglie con la ricerca (web/app.js) e finisce in risposte.comune = { istat, nome, sigla }.
// I dati personali (sezione «tuoi») restano sul dispositivo e servono solo a riempire i documenti.

import { CHI, CONDIZIONI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Cosa ti serve' },
  { id: 'persona', titolo: 'La persona da aiutare', aiuto: 'Rispondi pensando a come sta oggi.' },
  { id: 'bisogni', titolo: 'Cosa c\'è da fare per lei', aiuto: 'Segna tutto quello che serve: diventano i poteri da chiedere nel ricorso.' },
  { id: 'gia', titolo: 'Cosa c\'è già' },
  { id: 'dove', titolo: 'Dove vive', sempre: true, aiuto: 'Conta il Comune di residenza o quello dove vive stabilmente (per esempio una struttura): da qui trovo il tribunale.' },
  { id: 'ricorso', titolo: 'Per il ricorso' },
  { id: 'date', titolo: 'Date' },
  { id: 'tuoi', titolo: 'I dati per i documenti', aiuto: 'Restano su questo dispositivo e servono solo a riempire il ricorso e le lettere. Quello che lasci vuoto resta tra parentesi quadre, da completare a mano.' },
];

const nomina = (r) => ['nomina', 'capire'].includes(r.obiettivo);
const nonDesigna = (r) => r.obiettivo !== 'designare';
const SI_NO_NS = [['generale', 'Sì, una procura generale'], ['speciale', 'Sì, una procura per atti precisi'], ['no', 'No'], ['non_so', 'Non lo so']];

/** Dalle risposte del questionario alla situazione per valutaSostegno. */
export function situazione(r = {}) {
  const s = { ...r };
  if (r.comune && typeof r.comune === 'object') s.istat = r.comune.istat;
  if (r.si_sposta === 'non_so') delete s.si_sposta;
  return s;
}

export const DOMANDE = [
  { id: 'obiettivo', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa ti serve?', opzioni: [['capire', 'Capire se serve'], ['nomina', 'Chiedere la nomina al giudice'], ['designare', 'Scegliere oggi chi mi aiuterà domani'], ['in_corso', 'Sono già amministratore: conti e autorizzazioni'], ['revoca', 'Cambiare l\'amministratore o chiudere']] },
  { id: 'chi', sezione: 'cosa', tipo: 'elenco', etichetta: 'Chi sei rispetto alla persona da aiutare?', aiuto: 'Il ricorso lo possono presentare la persona, i familiari stretti, il convivente e il pubblico ministero.', opzioni: Object.entries(CHI) },

  { id: 'eta', sezione: 'persona', tipo: 'numero', segnaposto: 'es. 84', etichetta: 'Quanti anni ha?', visibile: nonDesigna },
  { id: 'condizione', sezione: 'persona', tipo: 'elenco', etichetta: 'Cosa le rende difficile badare a sé?', opzioni: Object.entries(CONDIZIONI), visibile: nomina },
  { id: 'capisce', sezione: 'persona', tipo: 'scelta', etichetta: 'Capisce quello che firma?', aiuto: 'Se capisce e può firmare, a volte basta una procura.', opzioni: [['si', 'Sì, ma fatica a gestire le cose'], ['a_volte', 'Solo a momenti'], ['no', 'No, o non può più esprimersi']], visibile: nomina },
  { id: 'interdetto', sezione: 'persona', tipo: 'si_no', etichetta: 'È già interdetta o inabilitata da un tribunale?', visibile: nomina },
  { id: 'invalidita', sezione: 'persona', tipo: 'si_no', etichetta: 'Ha un verbale di invalidità civile o di handicap (legge 104)?', visibile: nomina },

  { id: 'pensione_conti', sezione: 'bisogni', tipo: 'si_no', etichetta: 'Riscuotere la pensione, pagare le spese, gestire il conto', visibile: nomina },
  { id: 'firma_banca', sezione: 'bisogni', tipo: 'si_no', etichetta: 'La banca o le Poste chiedono una firma che non può più dare', visibile: nomina },
  { id: 'pratiche', sezione: 'bisogni', tipo: 'si_no', etichetta: 'Pratiche con INPS, Comune, ASL (invalidità, accompagnamento, ISEE)', visibile: nomina },
  { id: 'cure', sezione: 'bisogni', tipo: 'si_no', etichetta: 'Decidere su cure, ricoveri o una struttura di assistenza', visibile: nomina },
  { id: 'casa', sezione: 'bisogni', tipo: 'si_no', etichetta: 'Vendere o affittare la casa o altri beni importanti', visibile: nomina },
  { id: 'eredita', sezione: 'bisogni', tipo: 'si_no', etichetta: 'Accettare o rinunciare a un\'eredità', visibile: nomina },
  { id: 'rischi', sezione: 'bisogni', tipo: 'si_no', etichetta: 'Proteggerla da spese eccessive, debiti o raggiri', visibile: nomina },

  { id: 'procura', sezione: 'gia', tipo: 'scelta', etichetta: 'Ha già firmato una procura a qualcuno?', opzioni: SI_NO_NS, visibile: nomina },
  { id: 'cointestato', sezione: 'gia', tipo: 'si_no', etichetta: 'Ha un conto cointestato con un familiare?', visibile: nomina },
  { id: 'dat', sezione: 'gia', tipo: 'si_no', etichetta: 'Ha fatto le DAT (testamento biologico) con un fiduciario?', visibile: (r) => nomina(r) && r.cure === true },
  { id: 'designato', sezione: 'gia', tipo: 'si_no', etichetta: 'Ha già scelto dal notaio il suo amministratore di sostegno?', visibile: nomina },
  { id: 'servizi_seguono', sezione: 'gia', tipo: 'si_no', etichetta: 'La seguono i servizi sociali o un servizio sanitario (CPS, SerD, assistenza domiciliare)?', visibile: (r) => nomina(r) && r.chi !== 'servizi' },

  { id: 'proposto', sezione: 'ricorso', tipo: 'scelta', etichetta: 'Chi proponi come amministratore?', aiuto: 'Decide il giudice, guardando solo agli interessi della persona.', opzioni: [['ricorrente', 'Me'], ['familiare', 'Un altro familiare'], ['designato', 'La persona che lei ha scelto dal notaio'], ['giudice', 'Lascio scegliere al giudice']], visibile: (r) => nomina(r) && !['altro', 'affine_lontano'].includes(r.chi) },
  { id: 'urgente', sezione: 'ricorso', tipo: 'si_no', etichetta: 'C\'è un\'urgenza (un atto da firmare a breve, un ricovero, soldi a rischio)?', visibile: nomina },
  { id: 'si_sposta', sezione: 'ricorso', tipo: 'si_no', etichetta: 'La persona può venire in tribunale per l\'udienza?', aiuto: 'Se non può, il giudice va da lei.', visibile: nomina },
  { id: 'contrasti', sezione: 'ricorso', tipo: 'si_no', etichetta: 'In famiglia non siete d\'accordo su chi o su cosa fare?', visibile: nomina },

  { id: 'data_ricorso', sezione: 'date', tipo: 'data', etichetta: 'Se hai già depositato il ricorso: in che giorno?', visibile: nomina },
  { id: 'data_comunicazione', sezione: 'date', tipo: 'data', etichetta: 'Se ti hanno già comunicato il decreto: in che giorno?', aiuto: 'Da qui partono i 10 giorni per il reclamo.', visibile: (r) => ['nomina', 'capire', 'in_corso', 'revoca'].includes(r.obiettivo) },
  { id: 'data_nomina', sezione: 'date', tipo: 'data', etichetta: 'Data del decreto di nomina', visibile: (r) => r.obiettivo === 'in_corso' },
  { id: 'cadenza', sezione: 'date', tipo: 'scelta', etichetta: 'Ogni quanto il decreto ti chiede il rendiconto?', opzioni: [['annuale', 'Ogni anno'], ['semestrale', 'Ogni sei mesi'], ['trimestrale', 'Ogni tre mesi']], visibile: (r) => r.obiettivo === 'in_corso' },
  { id: 'data_fine', sezione: 'date', tipo: 'data', etichetta: 'Se l\'incarico è già finito: in che giorno?', aiuto: 'Da qui partono i due mesi per il conto finale.', visibile: (r) => r.obiettivo === 'revoca' },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo nome e cognome' },
  { id: 'nascita', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo luogo e data di nascita', segnaposto: 'es. Bari, 3 maggio 1968' },
  { id: 'codice_fiscale', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo codice fiscale' },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo di residenza' },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Telefono ed email (o PEC) per essere contattato' },
  { id: 'persona_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome della persona da aiutare', visibile: nonDesigna },
  { id: 'persona_nascita', sezione: 'tuoi', tipo: 'testo', etichetta: 'Suo luogo e data di nascita', segnaposto: 'es. Lecce, 12 gennaio 1941', visibile: nonDesigna },
  { id: 'persona_cf', sezione: 'tuoi', tipo: 'testo', etichetta: 'Suo codice fiscale', visibile: nonDesigna },
  { id: 'persona_indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Suo indirizzo di residenza', visibile: nonDesigna },
  { id: 'persona_dimora', sezione: 'tuoi', tipo: 'testo', etichetta: 'Dove vive davvero, se è un altro posto', segnaposto: 'es. RSA Villa Serena, via…', visibile: nonDesigna },
  { id: 'familiari', sezione: 'tuoi', tipo: 'area', etichetta: 'Coniuge, figli, genitori, fratelli e conviventi: nome, legame, indirizzo', aiuto: 'Uno per riga. La legge chiede di indicarli, se li conosci: il giudice può sentirli.', visibile: nomina },
  { id: 'fatti', sezione: 'tuoi', tipo: 'area', etichetta: 'Racconta in poche righe perché serve', segnaposto: 'es. Da un anno dimentica di pagare le bollette e non riconosce più i documenti della banca…', visibile: nomina },
  { id: 'proposto_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome, cognome e indirizzo della persona che proponi come amministratore', visibile: (r) => nomina(r) && ['familiare', 'designato'].includes(r.proposto) },
  { id: 'scelto_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Chi vuoi come tuo amministratore: nome, cognome, luogo e data di nascita', visibile: (r) => r.obiettivo === 'designare' },
  { id: 'scelto_riserva', sezione: 'tuoi', tipo: 'testo', etichetta: 'Una seconda persona, se la prima non potesse (facoltativo)', visibile: (r) => r.obiettivo === 'designare' },
  { id: 'desideri', sezione: 'tuoi', tipo: 'area', etichetta: 'Cosa ti sta a cuore (dove vivere, chi avere vicino, come usare i tuoi soldi)', visibile: (r) => r.obiettivo === 'designare' },
  { id: 'servizi_ufficio', sezione: 'tuoi', tipo: 'testo', etichetta: 'Ufficio dei servizi sociali (nome, indirizzo o PEC)', segnaposto: 'es. Servizi sociali del Comune, via…', visibile: nonDesigna },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Lecce' },
];
