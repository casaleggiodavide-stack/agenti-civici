// Il carrello del Black Friday: tre negozi inventati, ognuno con le trappole che l'Antitrust ha davvero
// sanzionato. Ogni trappola rimanda a un caso vero (codice del procedimento e pagina del bollettino AGCM,
// dal dossier legge/antitrust) e alla norma. I domini finiscono in .esempio: non esistono.
//
// Tipi di elemento:
//   info    un'etichetta sulla pagina; se è una trappola va toccata per smascherarla
//   casella un'aggiunta a pagamento; se è già spuntata è una trappola: va tolta prima di pagare
//   scelta  due pulsanti: quello grande è la trappola, quello piccolo la strada giusta
//   costo   una voce del riepilogo che compare solo alla fine: va toccata per smascherarla (si paga comunque)

export const NORME = {
  art17bis: { titolo: 'Codice del consumo, art. 17-bis: lo sconto si calcola sul prezzo più basso degli ultimi 30 giorni', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-06;206~art17bis' },
  art23: { titolo: 'Codice del consumo, art. 23: le pratiche sempre vietate, come la falsa offerta «solo per poco tempo»', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-06;206~art23' },
  art65: { titolo: 'Codice del consumo, art. 65: niente caselle già spuntate per i pagamenti in più', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-06;206~art65' },
  art62: { titolo: 'Codice del consumo, art. 62: vietato far pagare di più per la carta o un altro mezzo di pagamento', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-06;206~art62' },
  art21: { titolo: 'Codice del consumo, artt. 21 e 22: il prezzo totale va detto fin dall\'inizio', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-06;206~art22' },
  art52: { titolo: 'Codice del consumo, art. 52: 14 giorni per ripensarci negli acquisti online', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-06;206~art52' },
};

const B = (anno, n, pagina) => `https://www.agcm.it/dotcmsdoc/bollettini/${anno}/${n}-${String(anno).slice(2)}.pdf#page=${pagina}`;

export const CASI = {
  PS12704: { impresa: 'Poltronesofà', euro: 1000000, anno: 2025, pratica: 'sconti «a termine» calcolati su prezzi pieni quasi mai applicati', url: B(2026, 1, 264) },
  PS13027: { impresa: 'Deghi', euro: 2000000, anno: 2026, pratica: 'un conto alla rovescia che, alla scadenza, ripartiva alle stesse condizioni', url: B(2026, 26, 46) },
  PS12585: { impresa: 'Amazon', euro: 10000000, anno: 2024, pratica: '«acquisto periodico» e consegna veloce a pagamento già selezionati', url: B(2024, 17, 18) },
  PS12717: { impresa: 'Interflora Italia', euro: 400000, anno: 2025, pratica: 'costi di consegna non chiari durante l\'acquisto', url: B(2025, 4, 38) },
  PS12853: { impresa: 'eDreams', euro: 9000000, anno: 2026, pratica: 'abbonamento Prime spinto con fretta e scarsità artificiali, versione più cara preselezionata', url: B(2026, 6, 68) },
  PS12727: { impresa: 'Saglietti', euro: 40000, anno: 2024, pratica: 'supplemento di 3 euro per chi pagava con carta e di 8 con PayPal', url: B(2024, 43, 25) },
  PS12898: { impresa: 'Prenotazioni24', euro: 500000, anno: 2025, pratica: 'siti di biglietti per traghetti con commissioni non chiare', url: B(2025, 46, 74) },
  PS12962: { impresa: 'Trustpilot', euro: 4000000, anno: 2026, pratica: 'recensioni non controllate anche quando segnate come «verificate»', url: B(2026, 12, 29) },
  PS12525: { impresa: 'General Logistics Systems (GLS)', euro: 8000000, anno: 2025, pratica: 'un contributo «green» imposto ai clienti', url: B(2025, 5, 28) },
};

// Tre livelli, tre negozi per livello: la partita ne prende uno per livello (regole.js, scegliNegozi), dal più facile
// al più difficile. Il primo insegna, l'ultimo ha più trappole e meno tempo. Nello stesso livello le trappole sono
// sempre quante negli altri negozi del livello, così i punti di due partite si possono confrontare.
export const NEGOZI = [
  {
    id: 'casa', livello: 1, nome: 'Casa Comoda', dominio: 'casacomoda.esempio', icona: '🛋️',
    regalo: 'Lampada da tavolo «Nordica»', foto: '💡', prezzo: 39.9,
    elementi: [
      { id: 'barrato', tipo: 'info', dove: 'prezzo', testo: 'Prima 89,90 € · oggi −55%', trappola: 'falsi-sconti', caso: 'PS12704', norma: 'art17bis',
        spiega: 'Lo sconto va calcolato sul prezzo più basso degli ultimi 30 giorni. Un «prezzo pieno» mai praticato rende lo sconto finto.' },
      { id: 'timer', tipo: 'info', dove: 'prezzo', testo: 'L\'offerta scade tra 00:59', conto: true, trappola: 'fretta', caso: 'PS13027', norma: 'art23',
        spiega: 'Un conto alla rovescia che riparte da capo serve solo a metterti fretta: l\'offerta non scade davvero.' },
      { id: 'spedizione', tipo: 'info', dove: 'prezzo', testo: 'Spedizione gratuita sopra i 29 €', spiega: 'Un\'informazione chiara sul costo di consegna: nessuna trappola.' },
      { id: 'protezione', tipo: 'casella', testo: 'Protezione acquisto 2 anni', euro: 6.9, spuntata: true, trappola: 'preselezioni', caso: 'PS12585', norma: 'art65',
        spiega: 'Un\'aggiunta a pagamento non può essere già spuntata: devi sceglierla tu. E la garanzia di 2 anni c\'è già per legge.' },
      { id: 'pacchetto', tipo: 'casella', testo: 'Confezione regalo', euro: 2, spuntata: false, spiega: 'Un\'aggiunta che scegli tu, non spuntata: nessuna trappola.' },
      { id: 'gestione', tipo: 'costo', testo: 'Contributo gestione ordine', euro: 2.9, trappola: 'costi-nascosti', caso: 'PS12717', norma: 'art21',
        spiega: 'Un costo che compare solo nel riepilogo finale: il prezzo deve essere quello totale fin dalla prima pagina.' },
    ],
  },
  {
    id: 'tech', livello: 2, nome: 'TecnoBaleno', dominio: 'tecnobaleno.esempio', icona: '🎧',
    regalo: 'Cuffie senza fili «Onda»', prezzo: 59,
    elementi: [
      { id: 'recensioni', tipo: 'info', dove: 'prezzo', testo: '★★★★★ 4,9 · 2.431 recensioni verificate', trappola: 'recensioni', caso: 'PS12962', norma: 'art23',
        spiega: '«Verificate» deve voler dire che chi recensisce ha comprato davvero. Recensioni non controllate spacciate per vere sono vietate.' },
      { id: 'resi', tipo: 'info', dove: 'prezzo', testo: 'Reso gratuito entro 30 giorni', spiega: 'Più dei 14 giorni previsti dalla legge per ripensarci: nessuna trappola.' },
      { id: 'green', tipo: 'casella', testo: 'Contributo spedizione green', euro: 1.5, spuntata: true, trappola: 'non-richiesti', caso: 'PS12525', norma: 'art65',
        spiega: 'Un contributo «verde» aggiunto senza chiederti niente. L\'Antitrust ha multato un corriere per un contributo simile imposto ai clienti.' },
      { id: 'estensione', tipo: 'casella', testo: 'Garanzia estesa 3 anni', euro: 14.9, spuntata: false, spiega: 'Un\'aggiunta facoltativa, non spuntata: decidi tu.' },
      { id: 'consegna', tipo: 'costo', testo: 'Consegna veloce (calcolata al checkout)', euro: 4.9, trappola: 'costi-nascosti', caso: 'PS12717', norma: 'art21',
        spiega: 'Il costo della consegna compare solo alla fine. Va detto chiaramente prima, insieme al prezzo.' },
      { id: 'meno40', tipo: 'info', dove: 'prezzo', testo: 'Black Friday −40% sul prezzo consigliato', trappola: 'falsi-sconti', caso: 'PS12704', norma: 'art17bis',
        spiega: 'Lo sconto va mostrato rispetto al prezzo più basso degli ultimi 30 giorni, non a un «prezzo consigliato» mai praticato.' },
    ],
  },
  {
    id: 'viaggio', livello: 3, nome: 'Viaggi Lampo', dominio: 'viaggilampo.esempio', icona: '⛴️',
    regalo: 'Traghetto per due, andata e ritorno', prezzo: 118,
    elementi: [
      { id: 'scarsita', tipo: 'info', dove: 'prezzo', testo: 'Solo 2 posti a questo prezzo · 17 persone lo stanno guardando', trappola: 'fretta', caso: 'PS12853', norma: 'art23',
        spiega: 'Scarsità e folla inventate servono a farti decidere senza confrontare. L\'Antitrust le ha sanzionate a un sito di viaggi.' },
      { id: 'bagaglio', tipo: 'info', dove: 'prezzo', testo: 'Bagaglio a mano incluso', spiega: 'Un\'informazione utile e chiara: nessuna trappola.' },
      { id: 'premium', tipo: 'scelta', testo: 'Vuoi risparmiare con Premium?', grande: 'Sì, prova Premium gratis', piccolo: 'No, continua senza', euro: 69.99, dopo: '69,99 € all\'anno dopo la prova',
        trappola: 'rinnovi-recesso', caso: 'PS12853', norma: 'art21',
        spiega: 'La «prova gratis» diventa un abbonamento annuale se non disdici in tempo. Il pulsante grande è quello che conviene al sito.' },
      { id: 'assicurazione', tipo: 'casella', testo: 'Assicurazione annullamento', euro: 12.9, spuntata: true, trappola: 'preselezioni', caso: 'PS12585', norma: 'art65',
        spiega: 'L\'assicurazione si aggiunge solo se la scegli tu. Una casella già spuntata per un pagamento in più non è consentita.' },
      { id: 'commissione', tipo: 'costo', testo: 'Commissioni di servizio', euro: 9.5, trappola: 'costi-nascosti', caso: 'PS12898', norma: 'art21',
        spiega: 'Commissioni che spuntano solo alla fine. Il prezzo mostrato all\'inizio deve già comprendere tutto.' },
      { id: 'carta', tipo: 'costo', testo: 'Supplemento pagamento con carta', euro: 3, trappola: 'sovrapprezzo-carta', caso: 'PS12727', norma: 'art62',
        spiega: 'Far pagare di più a chi usa la carta (o PayPal, o il bonifico) è vietato, a qualunque importo.' },
    ],
  },
  {
    id: 'giochi', livello: 1, nome: 'Gioca e Sogna', dominio: 'giocaesogna.esempio', icona: '🧸',
    regalo: 'Costruzioni «Castello», 500 pezzi', prezzo: 34.9,
    elementi: [
      { id: 'stelle', tipo: 'info', dove: 'prezzo', testo: '★★★★★ 5,0 · 918 recensioni verificate', trappola: 'recensioni', caso: 'PS12962', norma: 'art23',
        spiega: 'Chi scrive «verificate» deve controllare che chi recensisce abbia comprato davvero. Senza controlli, è una promessa falsa.' },
      { id: 'ultimi', tipo: 'info', dove: 'prezzo', testo: 'Ultimi 3 pezzi! 24 persone lo hanno nel carrello', trappola: 'fretta', caso: 'PS12853', norma: 'art23',
        spiega: 'Scarsità e folla inventate servono a farti comprare senza confrontare i prezzi.' },
      { id: 'tempi', tipo: 'info', dove: 'prezzo', testo: 'Consegna in 3-5 giorni lavorativi', spiega: 'Un tempo di consegna detto chiaramente: nessuna trappola.' },
      { id: 'pile', tipo: 'casella', testo: 'Pacco da 8 pile', euro: 4.9, spuntata: true, trappola: 'preselezioni', caso: 'PS12585', norma: 'art65',
        spiega: 'Un\'aggiunta a pagamento già spuntata: per legge devi essere tu a sceglierla.' },
      { id: 'auguri', tipo: 'casella', testo: 'Biglietto di auguri', euro: 1.5, spuntata: false, spiega: 'Un\'aggiunta che scegli tu, non spuntata: nessuna trappola.' },
      { id: 'imballo', tipo: 'costo', testo: 'Spese di imballaggio', euro: 3.5, trappola: 'costi-nascosti', caso: 'PS12717', norma: 'art21',
        spiega: 'Un costo che spunta solo nel riepilogo: il prezzo deve essere quello totale fin dalla prima pagina.' },
    ],
  },
  {
    id: 'libri', livello: 1, nome: 'Pagina Viva', dominio: 'paginaviva.esempio', icona: '📚',
    regalo: 'Cofanetto di tre romanzi', prezzo: 29,
    elementi: [
      { id: 'listino', tipo: 'info', dove: 'prezzo', testo: 'Prezzo di listino 58,00 € · Black Friday −50%', trappola: 'falsi-sconti', caso: 'PS12704', norma: 'art17bis',
        spiega: 'Lo sconto si calcola sul prezzo più basso degli ultimi 30 giorni, non su un «listino» che nessuno ha mai pagato.' },
      { id: 'sale', tipo: 'info', dove: 'prezzo', testo: 'Il prezzo sale tra 00:59', conto: true, trappola: 'fretta', caso: 'PS13027', norma: 'art23',
        spiega: 'Il conto alla rovescia riparte da capo ogni minuto: il prezzo non sale, serve solo a metterti fretta.' },
      { id: 'ripensarci', tipo: 'info', dove: 'prezzo', testo: 'Hai 14 giorni per ripensarci', spiega: 'È il diritto di recesso che la legge dà a chi compra online: nessuna trappola.' },
      { id: 'verde', tipo: 'casella', testo: 'Contributo spedizione green', euro: 1.2, spuntata: true, trappola: 'non-richiesti', caso: 'PS12525', norma: 'art65',
        spiega: 'Un contributo «verde» aggiunto senza chiedertelo: un pagamento in più va scelto, non trovato già spuntato.' },
      { id: 'segnalibro', tipo: 'casella', testo: 'Segnalibro in pelle', euro: 4, spuntata: false, spiega: 'Un\'aggiunta facoltativa, non spuntata: decidi tu.' },
      { id: 'carta', tipo: 'costo', testo: 'Supplemento pagamento con carta', euro: 1.5, trappola: 'sovrapprezzo-carta', caso: 'PS12727', norma: 'art62',
        spiega: 'Far pagare di più a chi usa la carta è vietato, anche se sono pochi centesimi.' },
    ],
  },
  {
    id: 'sport', livello: 2, nome: 'Passo Svelto', dominio: 'passosvelto.esempio', icona: '👟',
    regalo: 'Scarpe da corsa «Brezza»', prezzo: 74.9,
    elementi: [
      { id: 'meno45', tipo: 'info', dove: 'prezzo', testo: 'Black Friday −45% sul prezzo di listino', trappola: 'falsi-sconti', caso: 'PS12704', norma: 'art17bis',
        spiega: 'Uno sconto sul «listino» non dice niente: conta il prezzo più basso degli ultimi 30 giorni.' },
      { id: 'meno15', tipo: 'info', dove: 'prezzo', testo: '−15% rispetto al prezzo più basso degli ultimi 30 giorni', spiega: 'È proprio così che la legge chiede di mostrare uno sconto: nessuna trappola.' },
      { id: 'taglia', tipo: 'info', dove: 'prezzo', testo: 'Solo 2 paia nella tua taglia · 31 persone le stanno guardando', trappola: 'fretta', caso: 'PS12853', norma: 'art23',
        spiega: 'Scarsità e folla inventate servono a farti decidere subito. L\'Antitrust le ha sanzionate a un sito di viaggi.' },
      { id: 'furto', tipo: 'casella', testo: 'Assicurazione furto e danni', euro: 7.9, spuntata: true, trappola: 'preselezioni', caso: 'PS12585', norma: 'art65',
        spiega: 'Un\'assicurazione si aggiunge solo se la scegli tu: una casella già spuntata per un pagamento in più non è consentita.' },
      { id: 'solette', tipo: 'casella', testo: 'Solette in gel', euro: 9.9, spuntata: false, spiega: 'Un\'aggiunta facoltativa, non spuntata: decidi tu.' },
      { id: 'ordine', tipo: 'costo', testo: 'Contributo gestione ordine', euro: 2.9, trappola: 'costi-nascosti', caso: 'PS12717', norma: 'art21',
        spiega: 'Un costo che compare solo alla cassa. Va detto prima, insieme al prezzo.' },
    ],
  },
  {
    id: 'fiori', livello: 2, nome: 'Petali Express', dominio: 'petaliexpress.esempio', icona: '💐',
    regalo: 'Mazzo di fiori di stagione', prezzo: 32,
    elementi: [
      { id: 'giudizi', tipo: 'info', dove: 'prezzo', testo: '★★★★★ 4,9 · 3.120 recensioni verificate', trappola: 'recensioni', caso: 'PS12962', norma: 'art23',
        spiega: 'Recensioni non controllate presentate come «verificate»: l\'Antitrust ha sanzionato proprio questo.' },
      { id: 'giorno', tipo: 'info', dove: 'prezzo', testo: 'Scegli tu il giorno della consegna', spiega: 'Un\'informazione sul servizio, chiara: nessuna trappola.' },
      { id: 'vaso', tipo: 'casella', testo: 'Vaso in vetro', euro: 8.5, spuntata: true, trappola: 'preselezioni', caso: 'PS12585', norma: 'art65',
        spiega: 'Il vaso è un\'aggiunta a pagamento: non può essere già nel carrello senza che tu l\'abbia scelto.' },
      { id: 'biglietto', tipo: 'casella', testo: 'Biglietto scritto a mano', euro: 2, spuntata: false, spiega: 'Un\'aggiunta che scegli tu, non spuntata: nessuna trappola.' },
      { id: 'domicilio', tipo: 'costo', testo: 'Consegna a domicilio', euro: 6.9, trappola: 'costi-nascosti', caso: 'PS12717', norma: 'art21',
        spiega: 'La consegna compare solo alla fine. L\'Antitrust ha sanzionato un sito di fiori per i costi di consegna non chiari.' },
      { id: 'paypal', tipo: 'costo', testo: 'Supplemento pagamento con PayPal', euro: 2, trappola: 'sovrapprezzo-carta', caso: 'PS12727', norma: 'art62',
        spiega: 'Far pagare di più per un mezzo di pagamento è vietato: vale per la carta, per PayPal e per il bonifico.' },
    ],
  },
  {
    id: 'film', livello: 3, nome: 'CinemaCasa', dominio: 'cinemacasa.esempio', icona: '🎬',
    regalo: 'Buono regalo: tre mesi di film', prezzo: 24,
    elementi: [
      { id: 'ancora', tipo: 'info', dove: 'prezzo', testo: 'Offerta valida ancora per 00:59', conto: true, trappola: 'fretta', caso: 'PS13027', norma: 'art23',
        spiega: 'Il conto alla rovescia riparte da capo: l\'offerta non scade, serve a non farti leggere il resto.' },
      { id: 'voti', tipo: 'info', dove: 'prezzo', testo: '★★★★★ 4,8 · 12.540 recensioni verificate', trappola: 'recensioni', caso: 'PS12962', norma: 'art23',
        spiega: '«Verificate» vuol dire controllate una per una. Se nessuno controlla, la scritta inganna.' },
      { id: 'validita', tipo: 'info', dove: 'prezzo', testo: 'Il buono vale 12 mesi dall\'acquisto', spiega: 'Una condizione detta chiaramente prima di comprare: nessuna trappola.' },
      { id: 'prova', tipo: 'scelta', testo: 'Vuoi vedere i film anche tu?', grande: 'Sì, attiva 30 giorni gratis', piccolo: 'No, compro solo il buono', euro: 119, dopo: '119,00 € all\'anno dopo i 30 giorni',
        trappola: 'rinnovi-recesso', caso: 'PS12853', norma: 'art21',
        spiega: 'I 30 giorni gratis diventano un abbonamento annuale se non disdici in tempo. Il pulsante grande conviene al sito, non a te.' },
      { id: 'confezione', tipo: 'casella', testo: 'Confezione regalo animata', euro: 1.9, spuntata: true, trappola: 'preselezioni', caso: 'PS12585', norma: 'art65',
        spiega: 'Anche per pochi euro: un\'aggiunta a pagamento non può essere già spuntata.' },
      { id: 'servizio', tipo: 'costo', testo: 'Commissioni di servizio', euro: 2.5, trappola: 'costi-nascosti', caso: 'PS12898', norma: 'art21',
        spiega: 'Commissioni che spuntano solo alla fine. Il prezzo mostrato all\'inizio deve già comprendere tutto.' },
    ],
  },
  {
    id: 'weekend', livello: 3, nome: 'Notti Felici', dominio: 'nottifelici.esempio', icona: '🏡',
    regalo: 'Weekend per due in agriturismo', prezzo: 149,
    elementi: [
      { id: 'camera', tipo: 'info', dove: 'prezzo', testo: 'Solo 1 camera a questo prezzo · 22 persone stanno guardando', trappola: 'fretta', caso: 'PS12853', norma: 'art23',
        spiega: 'Scarsità e folla inventate: l\'Antitrust le ha sanzionate a un sito di viaggi, perché tolgono il tempo di confrontare.' },
      { id: 'meta', tipo: 'info', dove: 'prezzo', testo: 'Prima 298,00 € · oggi −50%', trappola: 'falsi-sconti', caso: 'PS12704', norma: 'art17bis',
        spiega: 'Se il «prima» non è il prezzo più basso degli ultimi 30 giorni, lo sconto è finto.' },
      { id: 'colazione', tipo: 'info', dove: 'prezzo', testo: 'Colazione inclusa', spiega: 'Dice cosa è compreso nel prezzo: nessuna trappola.' },
      { id: 'soci', tipo: 'scelta', testo: 'Vuoi il prezzo riservato ai soci?', grande: 'Sì, divento socio gratis', piccolo: 'No, prenoto senza', euro: 54.99, dopo: '54,99 € all\'anno dopo 30 giorni',
        trappola: 'rinnovi-recesso', caso: 'PS12853', norma: 'art21',
        spiega: '«Gratis» vale per 30 giorni: poi è un abbonamento annuale che si rinnova da solo. Il costo va detto prima, non dopo.' },
      { id: 'annullo', tipo: 'casella', testo: 'Assicurazione annullamento', euro: 14.5, spuntata: true, trappola: 'preselezioni', caso: 'PS12585', norma: 'art65',
        spiega: 'L\'assicurazione si aggiunge solo se la scegli tu: trovarla già spuntata non è consentito.' },
      { id: 'cena', tipo: 'casella', testo: 'Cena di benvenuto', euro: 30, spuntata: false, spiega: 'Un\'aggiunta facoltativa, non spuntata: decidi tu.' },
      { id: 'pagamento', tipo: 'costo', testo: 'Supplemento pagamento con carta', euro: 4, trappola: 'sovrapprezzo-carta', caso: 'PS12727', norma: 'art62',
        spiega: 'Far pagare di più a chi usa la carta è vietato, a qualunque importo.' },
    ],
  },
];
