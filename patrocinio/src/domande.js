// Le domande di «L'avvocato pagato dallo Stato». Compaiono solo quelle che servono.
// Il Comune si sceglie con la ricerca (web/app.js) e finisce in risposte.comune = { istat, nome, sigla }.
// I dati personali (sezione «tuoi») restano sul dispositivo e servono solo a riempire l'istanza.

import { TIPI, REATI, CITTADINANZE, penale } from './regole.js';

export const SEZIONI = [
  { id: 'causa', titolo: 'La causa' },
  { id: 'chi', titolo: 'Chi sei' },
  { id: 'redditi', titolo: 'I redditi', aiuto: 'Quelli dell\'ultima dichiarazione: il reddito imponibile, più i redditi esenti o tassati alla fonte. Si sommano quelli di chi vive con te, salvo i casi in cui conta solo il tuo.' },
  { id: 'dove', titolo: 'Dove si svolge la causa', sempre: true, aiuto: 'Di regola: nel penale, il luogo dove è successo il fatto; nelle cause civili, spesso quello dove abita chi viene chiamato in causa. Se non lo sai, scegli il tuo Comune e chiedi conferma all\'avvocato o all\'ordine.' },
  { id: 'date', titolo: 'Date' },
  { id: 'istanza', titolo: 'Per l\'istanza', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento. Quello che lasci vuoto resta tra parentesi quadre, da completare a mano.' },
];

const pen = (r) => penale(r.tipo);
const nonPen = (r) => Boolean(r.tipo) && !penale(r.tipo);
const t = (...tipi) => (r) => tipi.includes(r.tipo);

/** Dalle risposte del questionario alla situazione per valutaPatrocinio. */
export function situazione(r = {}) {
  const s = { ...r };
  if (r.comune && typeof r.comune === 'object') s.istat = r.comune.istat;
  for (const k of ['conflitto', 'autore_convivente', 'piu_difensori', 'cessione_crediti']) if (s[k] === 'non_so') delete s[k];
  return s;
}

export const DOMANDE = [
  { id: 'tipo', sezione: 'causa', tipo: 'scelta', etichetta: 'Che causa è?', opzioni: Object.entries(TIPI) },
  { id: 'fase', sezione: 'causa', tipo: 'scelta', etichetta: 'A che punto è?', visibile: nonPen,
    opzioni: [['prima', 'Non è ancora iniziata'], ['in_corso', 'È già in corso'], ['impugnazione', 'Ho perso e voglio impugnare la sentenza']] },
  { id: 'fase_penale', sezione: 'causa', tipo: 'scelta', etichetta: 'A che punto è il procedimento?', visibile: pen,
    opzioni: [['indagini', 'Ci sono le indagini (avviso di garanzia, denuncia o querela già fatta)'], ['processo', 'C\'è già il processo davanti al giudice'], ['cassazione', 'Ricorso in Cassazione'], ['esecuzione', 'La condanna è definitiva: esecuzione o tribunale di sorveglianza']] },
  { id: 'ruolo', sezione: 'causa', tipo: 'scelta', etichetta: 'Da che parte stai?', visibile: t('civile', 'lavoro', 'separazione'),
    opzioni: [['attore', 'Voglio fare causa o presentare il ricorso'], ['convenuto', 'Mi hanno fatto causa e devo difendermi']] },
  { id: 'cessione_crediti', sezione: 'causa', tipo: 'si_no', etichetta: 'La causa riguarda un credito che ti è stato ceduto da qualcun altro?', aiuto: 'Per esempio un credito comprato da un\'altra persona o società. In questi casi il patrocinio è escluso, salvo che la cessione sia servita a pagarti un debito precedente.', visibile: t('civile') },
  { id: 'reato', sezione: 'causa', tipo: 'elenco', etichetta: 'Che reato hai subito?', aiuto: 'Per alcuni reati il reddito non conta.', opzioni: Object.entries(REATI).map(([k, [nome]]) => [k, nome]), visibile: t('penale_offeso') },
  { id: 'autore_convivente', sezione: 'causa', tipo: 'si_no', etichetta: 'Chi ti ha fatto del male vive con te?', visibile: (r) => r.tipo === 'penale_offeso' && r.reato === 'altro' },
  { id: 'condanna', sezione: 'causa', tipo: 'scelta', etichetta: 'Hai già una condanna definitiva per uno di questi reati?', visibile: t('penale_indagato'),
    opzioni: [['no', 'No'], ['evasione', 'Sì, per evasione delle imposte sui redditi o dell\'IVA'], ['mafia', 'Sì, per associazione mafiosa, contrabbando organizzato di tabacchi o traffico di droga non di lieve entità']] },
  { id: 'piu_difensori', sezione: 'causa', tipo: 'si_no', etichetta: 'In questo procedimento hai più di un avvocato di fiducia?', aiuto: 'Nel penale l\'avvocato pagato dallo Stato è uno solo.', visibile: pen },

  { id: 'cittadinanza', sezione: 'chi', tipo: 'scelta', etichetta: 'Di che cittadinanza sei?', visibile: (r) => Boolean(r.tipo), opzioni: Object.entries(CITTADINANZE) },

  { id: 'conviventi', sezione: 'redditi', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quante persone vivono con te, oltre a te?', aiuto: 'La famiglia anagrafica: coniuge o partner, figli, genitori, altri familiari. Scrivi 0 se vivi da solo.', visibile: (r) => Boolean(r.tipo) && !(r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') },
  { id: 'conflitto', sezione: 'redditi', tipo: 'si_no', etichetta: 'La causa è contro uno di loro, o riguarda tuoi diritti personali (nome, immagine, riservatezza, stato civile)?', aiuto: 'In questi casi conta solo il tuo reddito.', visibile: (r) => Number(r.conviventi) > 0 && r.tipo !== 'separazione' && !(r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') },
  { id: 'reddito_tuo', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 9.800', etichetta: 'Il tuo reddito imponibile dell\'ultima dichiarazione', aiuto: 'Nel 730 o nel modello Redditi, oppure nella Certificazione Unica. Scrivi 0 se non hai redditi.', visibile: (r) => Boolean(r.tipo) && !(r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') },
  { id: 'redditi_esenti_tuoi', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 600', etichetta: 'Altri tuoi redditi esenti o già tassati alla fonte', aiuto: 'Per esempio interessi su conti e titoli, affitti con cedolare secca, redditi in regime forfettario, assegni esenti da IRPEF. Scrivi 0 se non ne hai.', visibile: (r) => Boolean(r.tipo) && !(r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') },
  { id: 'reddito_familiari', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 14.500', etichetta: 'Quanto hanno avuto in tutto, nello stesso anno, le persone che vivono con te?', aiuto: 'Somma i loro redditi imponibili e quelli esenti o tassati alla fonte. In una separazione non contare il coniuge. Scrivi 0 se non hanno redditi.', visibile: (r) => Number(r.conviventi) > 0 && r.conflitto !== true && !(r.tipo === 'penale_offeso' && r.reato && r.reato !== 'altro') },

  { id: 'data_istanza', sezione: 'date', tipo: 'data', etichetta: 'Se l\'hai già presentata: in che giorno?', aiuto: 'Da qui parte l\'anno dopo il quale va comunicato se il reddito è cambiato.', visibile: (r) => Boolean(r.tipo) },
  { id: 'data_rigetto', sezione: 'date', tipo: 'data', etichetta: 'Se il giudice l\'ha respinta: quando l\'hai saputo?', aiuto: 'Da qui partono i 20 giorni per il ricorso.', visibile: pen },

  { id: 'nome', sezione: 'istanza', tipo: 'testo', etichetta: 'Nome e cognome', visibile: (r) => Boolean(r.tipo) },
  { id: 'nascita', sezione: 'istanza', tipo: 'testo', etichetta: 'Luogo e data di nascita', segnaposto: 'es. Bari, 12/03/1980', visibile: (r) => Boolean(r.tipo) },
  { id: 'codice_fiscale', sezione: 'istanza', tipo: 'testo', etichetta: 'Codice fiscale', visibile: (r) => Boolean(r.tipo) },
  { id: 'residenza', sezione: 'istanza', tipo: 'testo', etichetta: 'Indirizzo di residenza', visibile: (r) => Boolean(r.tipo) },
  { id: 'recapito', sezione: 'istanza', tipo: 'testo', etichetta: 'Telefono, email o PEC', visibile: (r) => Boolean(r.tipo) },
  { id: 'controparte', sezione: 'istanza', tipo: 'testo', etichetta: 'L\'altra parte (nome o ente)', aiuto: 'Contro chi è la causa, o chi te l\'ha fatta.', visibile: (r) => nonPen(r) && r.tipo !== 'volontaria' },
  { id: 'procedimento', sezione: 'istanza', tipo: 'testo', etichetta: 'Numero del procedimento, se c\'è', segnaposto: 'es. R.G. 1234/2026', visibile: (r) => Boolean(r.tipo) },
  { id: 'udienza', sezione: 'istanza', tipo: 'data', etichetta: 'Data della prossima udienza, se c\'è', visibile: (r) => Boolean(r.tipo) },
  { id: 'fatti', sezione: 'istanza', tipo: 'area', etichetta: 'In breve: cosa è successo e cosa chiedi', aiuto: 'Poche righe, con le date. Nelle cause non penali servono a mostrare che le tue ragioni non sono infondate.', visibile: (r) => Boolean(r.tipo) },
  { id: 'prove', sezione: 'istanza', tipo: 'area', etichetta: 'Le prove che hai', segnaposto: 'es. contratto, ricevute, messaggi, testimoni', visibile: nonPen },
  { id: 'avvocato', sezione: 'istanza', tipo: 'testo', etichetta: 'L\'avvocato che hai scelto, se c\'è', aiuto: 'Deve essere iscritto nell\'elenco per il patrocinio a spese dello Stato.', visibile: (r) => Boolean(r.tipo) },
  { id: 'luogo_firma', sezione: 'istanza', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: (r) => Boolean(r.tipo) },
];
