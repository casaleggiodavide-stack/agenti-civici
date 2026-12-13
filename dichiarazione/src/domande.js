// Le domande di «Il 730 senza perdere soldi». Nessun dato personale: solo importi, numeri
// di figli e alcune caratteristiche delle spese, salvati sul dispositivo.

import { VOCI } from './regole.js';

export const SEZIONI = [
  { id: 'base', titolo: 'L\'anno e il reddito', aiuto: 'Il reddito serve per i tetti di alcune voci e per i limiti oltre 75.000 euro. Lo trovi nella Certificazione Unica o nella dichiarazione dell\'anno prima.' },
  { id: 'salute', titolo: 'Salute', aiuto: 'Scrivi quanto hai pagato nell\'anno, anche per i familiari a carico. Lascia vuoto quello che non hai.' },
  { id: 'figli', titolo: 'Figli, scuola e sport' },
  { id: 'casa', titolo: 'Casa' },
  { id: 'tutele', titolo: 'Assicurazioni, previdenza e cura' },
  { id: 'altro', titolo: 'Donazioni e trasporti' },
];

const aiuto = (id, piu = '') => `${VOCI[id].tetto.replace(/^./, (c) => c.toUpperCase())}. ${VOCI[id].chi}${piu ? ' ' + piu : ''}`;
const conSpesa = (...id) => (r) => id.some((k) => Number(r[k]) > 0);
const alto = (r) => Number(r.reddito) > 75000;
const euro = (id, sezione, segnaposto, extra = {}) => ({ id, sezione, tipo: 'euro', etichetta: VOCI[id].etichetta, aiuto: aiuto(id, extra.piu), segnaposto, ...extra });

export const DOMANDE = [
  { id: 'anno', sezione: 'base', tipo: 'scelta', etichetta: 'Di che anno sono le spese?', aiuto: 'Conta il giorno in cui hai pagato. Le spese del 2026 vanno nella dichiarazione del 2027.', opzioni: [['2026', 'Pagate nel 2026 (730 del 2027)'], ['2025', 'Pagate nel 2025 (le ho dimenticate nel 730 del 2026)']] },
  { id: 'reddito', sezione: 'base', tipo: 'euro', etichetta: 'Il tuo reddito complessivo dell\'anno', aiuto: 'Senza la rendita della casa dove abiti. Facoltativo, ma senza il reddito alcune voci restano da verificare.', segnaposto: 'es. 32.000' },
  { id: 'figli_carico', sezione: 'base', tipo: 'numero', etichetta: 'Quanti figli a carico hai?', aiuto: 'Oltre 75.000 euro di reddito il tetto delle spese detraibili cresce con i figli a carico.', segnaposto: 'es. 2', visibile: alto },
  { id: 'figlio_disabile', sezione: 'base', tipo: 'si_no', etichetta: 'Almeno un figlio a carico ha una disabilità riconosciuta (legge 104)?', visibile: alto },
  { id: 'altri_oneri', sezione: 'base', tipo: 'euro', etichetta: 'Altre spese detraibili dell\'anno che non sono in questa lista', aiuto: 'Per esempio la rata annua di spesa dei lavori in casa pagati dal 2025. Entrano nello stesso tetto. Lascia vuoto se niente.', segnaposto: 'es. 3.000', visibile: alto },
  { id: 'tracciabile', sezione: 'base', tipo: 'si_no', etichetta: 'Hai pagato tutto con carta, bancomat, bonifico, pagoPA o app di pagamento?', aiuto: 'Per le detrazioni al 19% i contanti valgono solo per farmaci, dispositivi medici e prestazioni del Servizio sanitario nazionale o di strutture accreditate.' },

  euro('sanitarie', 'salute', 'es. 1.200', { piu: 'Visite, dentista, analisi, farmaci, occhiali, apparecchi acustici, ticket.' }),
  { id: 'sanitarie_contanti', sezione: 'salute', tipo: 'euro', etichetta: 'Di queste, quante hai pagato in contanti a medici o strutture private non convenzionate?', aiuto: 'Quelle non si detraggono. Farmaci, dispositivi medici e ticket in contanti invece vanno bene.', segnaposto: 'es. 150', visibile: conSpesa('sanitarie') },
  euro('ausili', 'salute', 'es. 800'),
  euro('veterinario', 'salute', 'es. 350'),

  euro('scuola', 'figli', 'es. 900'),
  { id: 'scuola_n', sezione: 'figli', tipo: 'numero', etichetta: 'Per quanti alunni?', segnaposto: 'es. 2', visibile: conSpesa('scuola') },
  euro('universita', 'figli', 'es. 1.800'),
  { id: 'universita_tipo', sezione: 'figli', tipo: 'scelta', etichetta: 'Che università?', opzioni: [['statale', 'Statale'], ['non_statale', 'Non statale (privata)']], visibile: conSpesa('universita') },
  { id: 'universita_tetto', sezione: 'figli', tipo: 'euro', etichetta: 'Il tetto del decreto per quel corso e quella regione', aiuto: 'Lo fissa ogni anno un decreto del Ministero dell\'università; è riportato nelle istruzioni del 730. Se non lo sai, chiedilo al CAF.', segnaposto: 'es. 3.700', visibile: (r) => conSpesa('universita')(r) && r.universita_tipo === 'non_statale' },
  euro('asilo_nido', 'figli', 'es. 2.400', { piu: 'Togli quello che ti rimborsa il Bonus asilo nido dell\'INPS.' }),
  { id: 'nido_n', sezione: 'figli', tipo: 'numero', etichetta: 'Per quanti figli al nido?', segnaposto: 'es. 1', visibile: conSpesa('asilo_nido') },
  euro('sport', 'figli', 'es. 400'),
  { id: 'sport_n', sezione: 'figli', tipo: 'numero', etichetta: 'Per quanti ragazzi?', segnaposto: 'es. 2', visibile: conSpesa('sport') },
  euro('musica', 'figli', 'es. 600'),
  euro('affitto_studenti', 'figli', 'es. 4.800', { piu: 'Università ad almeno 100 km da casa e in un\'altra provincia.' }),

  { id: 'affitto_tipo', sezione: 'casa', tipo: 'scelta', etichetta: 'Sei in affitto nella casa dove abiti?', aiuto: 'Le detrazioni per l\'affitto valgono solo con un reddito fino a 30.987,41 euro (15.493,71 per i giovani) e non si sommano tra loro: scegli quella del tuo caso.', opzioni: [['no', 'No'], ['libero', 'Sì, contratto libero (4+4)'], ['concordato', 'Sì, a canone concordato (3+2)'], ['giovani', 'Sì, ho tra 20 e 30 anni e il contratto è nei primi quattro anni'], ['trasferito', 'Sì, sono dipendente e mi sono trasferito per lavoro negli ultimi tre anni (almeno 100 km, fuori regione)']] },
  { id: 'affitto_canone', sezione: 'casa', tipo: 'euro', etichetta: 'Quanto paghi di affitto in un anno?', aiuto: 'Serve per i giovani: la detrazione è il 20% del canone se supera 991,60 euro.', segnaposto: 'es. 7.200', visibile: (r) => r.affitto_tipo === 'giovani' },
  { id: 'affitto_mesi', sezione: 'casa', tipo: 'numero', etichetta: 'Per quanti mesi dell\'anno ci hai abitato con il contratto?', aiuto: 'La detrazione si riduce in proporzione ai mesi.', segnaposto: 'es. 12', visibile: (r) => r.affitto_tipo && r.affitto_tipo !== 'no' },
  euro('mutuo', 'casa', 'es. 2.500', { piu: 'Scrivi gli interessi, non la rata: li trovi nella certificazione della banca.' }),
  { id: 'mutuo_dal_2025', sezione: 'casa', tipo: 'si_no', etichetta: 'Il mutuo l\'hai stipulato dal 1° gennaio 2025 in poi?', aiuto: 'Oltre 75.000 euro di reddito solo gli interessi dei mutui dal 2025 entrano nel tetto delle spese.', visibile: (r) => conSpesa('mutuo')(r) && alto(r) },
  euro('agenzia', 'casa', 'es. 3.000'),

  { id: 'ass_vita', sezione: 'tutele', tipo: 'euro', etichetta: 'Assicurazione vita o infortuni (morte o invalidità permanente)', aiuto: aiuto('assicurazioni'), segnaposto: 'es. 400' },
  { id: 'ass_disabili', sezione: 'tutele', tipo: 'euro', etichetta: 'Assicurazione sulla vita a tutela di una persona con disabilità grave', segnaposto: 'es. 300' },
  { id: 'ass_lct', sezione: 'tutele', tipo: 'euro', etichetta: 'Assicurazione per la non autosufficienza (long term care)', segnaposto: 'es. 600' },
  euro('calamita', 'tutele', 'es. 250'),
  { id: 'polizze_dal_2025', sezione: 'tutele', tipo: 'si_no', etichetta: 'Le polizze le hai stipulate dal 1° gennaio 2025 in poi?', aiuto: 'Oltre 75.000 euro di reddito solo le polizze dal 2025 entrano nel tetto delle spese.', visibile: (r) => conSpesa('ass_vita', 'ass_disabili', 'ass_lct', 'calamita')(r) && alto(r) },
  euro('funerali', 'tutele', 'es. 3.000'),
  { id: 'funerali_n', sezione: 'tutele', tipo: 'numero', etichetta: 'Per quante persone?', segnaposto: 'es. 1', visibile: conSpesa('funerali') },
  euro('badante', 'tutele', 'es. 6.000'),
  euro('colf', 'tutele', 'es. 1.200', { piu: 'Solo la parte dei contributi a tuo carico.' }),
  euro('previdenza', 'tutele', 'es. 2.500'),

  euro('ets', 'altro', 'es. 200'),
  { id: 'ets_odv', sezione: 'altro', tipo: 'si_no', etichetta: 'L\'ente è un\'organizzazione di volontariato?', aiuto: 'Per le organizzazioni di volontariato la detrazione è del 35%.', visibile: conSpesa('ets') },
  euro('erog_scuole', 'altro', 'es. 100'),
  euro('trasporti', 'altro', 'es. 300'),
];

/** Dalle risposte del questionario all'argomento di calcola(). */
export function daRisposte(r = {}) {
  const o = {};
  for (const d of DOMANDE) {
    const v = r[d.id];
    if (v === undefined || v === null || v === '' || v === 'non_so') continue;
    o[d.id] = v;
  }
  if (o.affitto_tipo === 'no') delete o.affitto_tipo;
  if (o.anno) o.anno = Number(o.anno);
  return o;
}
