// «Raccontalo al Polpo» per Fare testamento: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Qui la persona pensa al dopo per sé: niente scadenze, solo quanto può decidere e chi eredita.

const COPPIA_GETTONE = { coniuge: 'sposato o sposata', unione_civile: 'unione civile', separato: 'separato o separata, senza addebito', divorziato: 'divorziato o divorziata', convivente: 'convivente', nessuno: 'né sposato né convivente' };
const SCOPO_GETTONE = { coniuge: 'lasciare di più al coniuge', figlio: 'lasciare di più a un figlio', convivente: 'lasciare qualcosa al convivente', terzi: 'un lascito a una persona o a un ente', dividere: 'dividere tu i beni', capire: 'capire con e senza testamento' };

export default {
  strumento: 'testamento',
  nome: 'Fare testamento',
  chiave: 'testamento-v1',
  parole: ['testamento', 'fare testamento', 'fare il testamento', 'fare un testamento', 'scrivere il testamento', 'scrivere un testamento', 'faccio testamento', 'faccio il testamento', 'non faccio testamento', 'olografo', 'legittima', 'legittimari', 'quota disponibile', 'disereda', 'esecutore testamentario', 'registro dei testamenti', 'registro generale dei testamenti', 'patto di famiglia', 'cambiare il testamento', 'revocare il testamento', 'modificare il testamento', 'quando moriro', 'quando non ci saro', 'dopo la mia morte', 'alla mia morte', 'se muoio', 'lascito', 'lasciti', 'lasciare in eredita', 'lasciare tutto a', 'lasciare la mia casa', 'quanto posso lasciare', 'posso lasciare', 'lasciare a mio figlio', 'lasciare a mia figlia', 'lasciare ai miei figli', 'alla mia compagna', 'al mio compagno', 'al mio convivente', 'alla mia convivente', 'i miei eredi', 'chi eredita da me', 'chi erediterebbe', 'come si divide', 'nel testamento', 'nel mio testamento', 'gia fatto testamento', 'gia fatto il testamento', 'nuovo testamento'],

  leggi(x, L) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // la coppia, dal caso più preciso al più generico
    const coppia = L.ce(x, 'unione civile', 'unito civilmente', 'unita civilmente', 'unioni civili') ? 'unione_civile'
      : L.ce(x, 'divorziat') ? 'divorziato'
      : L.ce(x, 'separato senza addebito', 'separata senza addebito') ? 'separato'
      : L.ce(x, 'vedov', ' single ', 'sono solo ', 'sono sola ', 'non sono sposat', 'mai sposat') ? 'nessuno'
      : L.ce(x, 'conviv', ' compagna ', ' compagno ', 'non siamo sposati') ? 'convivente'
      : L.ce(x, 'sposat', ' moglie ', ' marito ', 'mia moglie', 'mio marito') ? 'coniuge' : null;
    metti('coppia', coppia || undefined, 'Coppia', COPPIA_GETTONE[coppia]);

    // i figli: «due figli», «3 figli», «un figlio», «senza figli»
    let figli = L.conta(x, 'figli');
    if (figli === null) figli = L.conta(x, 'figlie');
    if (figli === null && L.ce(x, ' un figlio ', ' una figlia ', ' unico figlio', ' unica figlia', ' figlio unico', ' figlia unica')) figli = 1;
    if (L.ce(x, 'senza figli', 'non ho figli', 'nessun figlio', 'non abbiamo figli', 'niente figli')) figli = 0;
    metti('figli', figli ?? undefined, 'Figli', figli);

    if (figli === 0 || figli === null) {
      const genitori = L.ce(x, 'genitori sono vivi', 'genitori ancora vivi', 'entrambi i genitori', 'tutti e due i genitori', 'i miei genitori ci sono') ? '2'
        : L.ce(x, 'mia madre e viva', 'mio padre e vivo', 'mia mamma e viva', 'mio papa e vivo', 'solo mia madre', 'solo mio padre') ? '1'
        : L.ce(x, 'genitori sono morti', 'genitori non ci sono piu', 'sono orfan', 'senza genitori') ? '0' : null;
      metti('genitori', genitori || undefined, 'Genitori vivi', { 0: 'nessuno', 1: 'uno', 2: 'tutti e due' }[genitori]);
      let fratelli = L.conta(x, 'fratelli');
      if (fratelli === null) fratelli = L.conta(x, 'sorelle');
      if (fratelli === null && L.ce(x, ' un fratello ', ' una sorella ')) fratelli = 1;
      if (L.ce(x, 'senza fratelli', 'non ho fratelli', 'figlio unico', 'figlia unica') && figli === 0) fratelli = 0;
      metti('fratelli', fratelli ?? undefined, 'Fratelli e sorelle', fratelli);
    }

    // cifre: il patrimonio e quello che vuoi lasciare
    for (const s of L.soldi(x)) {
      if (r.lascito === undefined && L.vicino(x, s.i, ['lasciare', 'lascio', 'lascito', 'lasciargli', 'lasciarle', 'regalare', 'dare a'], 40, 5)) metti('lascito', s.euro, 'Vorresti lasciare', L.euro(s.euro));
      else if (r.patrimonio === undefined) metti('patrimonio', s.euro, 'Patrimonio', L.euro(s.euro));
    }

    const forma = L.opzione(x, [['olografo', ['olografo', 'a mano', 'di mio pugno', 'scriverlo da solo', 'scriverlo io']], ['pubblico', ['notaio', 'notarile']]]);
    metti('forma', forma || undefined, 'Come', { olografo: 'scritto a mano', pubblico: 'dal notaio' }[forma]);

    const scopo = L.ce(x, 'associazion', ' ente ', 'onlus', 'fondazion', 'beneficenza', 'parrocchia', 'ospedale', 'a un amico', 'a una amica', 'a un\'amica', 'a mio nipote', 'a mia nipote', 'alla badante') ? 'terzi'
      : coppia === 'convivente' && L.ce(x, 'lasciare', 'lascio', 'proteggere', 'tutelare', 'casa') ? 'convivente'
      : L.ce(x, 'piu degli altri', 'di piu a mio figlio', 'di piu a mia figlia', 'a un figlio di piu', 'favorire', 'aiutare di piu', 'lasciare di piu', 'lasciare a mio figlio', 'lasciare a mia figlia') && (figli === null || figli > 0) ? 'figlio'
      : L.ce(x, 'tutto a mia moglie', 'tutto a mio marito', 'a mia moglie', 'a mio marito', 'al coniuge') ? 'coniuge'
      : L.ce(x, 'chi prende', 'dividere i beni', 'la casa a uno', 'decidere chi prende') ? 'dividere'
      : L.ce(x, 'senza testamento', 'non faccio testamento', 'chi eredita', 'chi erediterebbe', 'come si divide', 'legittima', 'quota disponibile') ? 'capire' : null;
    metti('scopo', scopo || undefined, 'Vuoi', SCOPO_GETTONE[scopo]);

    if (L.ce(x, 'gia fatto testamento', 'gia fatto il testamento', 'gia fatto un testamento', 'ho gia un testamento', 'cambiare il testamento', 'modificare il testamento', 'revocare il testamento', 'vecchio testamento', 'testamento vecchio')) metti('gia_testamento', true, 'Testamento già fatto', 'sì');
    if (L.ce(x, 'minorenn', 'figli piccoli', 'figlio piccolo', 'figlia piccola', 'bambini piccoli')) metti('figli_minori', true, 'Figli minorenni', 'sì');
    if (L.ce(x, 'polizza', 'assicurazione vita', 'assicurazione sulla vita')) metti('polizze', true, 'Polizza vita', 'sì');
    if (L.ce(x, 'cointestat')) metti('cointestati', true, 'Conto cointestato', 'sì');
    if (L.ce(x, 'azienda', 'impresa', ' ditta', 'quote della societa', 'quote di societa', 'patto di famiglia')) metti('impresa', true, 'Impresa', 'sì');
    if (L.ce(x, 'all\'estero', 'estero', 'doppia cittadinanza')) metti('estero', true, 'Estero', 'sì');
    if (L.ce(x, 'esecutore')) metti('esecutore', true, 'Esecutore testamentario', 'sì');
    if (L.ce(x, 'casa di famiglia', 'casa dove viviamo', 'casa in cui viviamo', 'la nostra casa', 'casa nostra') && ['coniuge', 'unione_civile', 'separato', 'convivente'].includes(coppia)) metti('casa', true, 'Casa della famiglia', 'tua o in comune');
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (!r.coppia || r.figli === undefined) return 'Ti dico di quanto puoi decidere tu e chi erediterebbe senza testamento. Mi servono la coppia e i figli.';
    return 'Ti dico di quanto puoi decidere tu, quanto la legge riserva ai familiari e chi erediterebbe senza testamento.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'coppia' },
    { id: 'figli', tipo: 'numero', testo: 'Quanti figli hai? Scrivi 0 se non ne hai.', segnaposto: 'es. 2' },
    { id: 'genitori', testo: 'Quanti dei tuoi genitori sono vivi?', quando: (r) => r.figli === 0 },
    { id: 'patrimonio', tipo: 'euro', testo: 'Quanto vale più o meno il tuo patrimonio, tolti i debiti? Serve per l\'esempio in euro.', segnaposto: 'es. 250.000' },
  ],

  async scoperte(r) {
    if (!r.coppia || r.figli === undefined) return [];
    const [{ valutaTestamento, FONTI, aChi, diQuota }, { situazione }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    const s = situazione(r);
    if (s.figli === 0 && s.fratelli === undefined) s.fratelli = 0;
    if (s.figli === 0 && s.genitori === undefined) return [];
    const e = valutaTestamento(s);
    if (e.verdetto.tono === 'dato') return [];
    const out = [];
    const l = e.legittima;
    const fonteQuote = FONTI[l.fonti[l.fonti.length - 1]]?.titolo || FONTI.legittimari.titolo;
    if (l.righe.length) {
      out.push({ tono: 'si', titolo: `Puoi decidere tu ${diQuota(l.disponibile_parole)} del patrimonio${e.esempio ? `, circa ${Math.round(e.esempio.disponibile).toLocaleString('it-IT')} €` : ''}.`, testo: `Il resto la legge lo riserva ${l.righe.map((x) => aChi(x.nome)).join(' e ')}.`, fonte: fonteQuote });
    } else {
      out.push({ tono: 'si', titolo: 'Nessuno ha diritto alla legittima: puoi decidere di tutto.', testo: '', fonte: FONTI.legittimari.titolo });
    }
    if (e.scelta && e.scelta.esito === 'no') out.push({ tono: 'forse', titolo: 'Quello che vuoi lasciare supera la quota disponibile.', testo: 'I legittimari potrebbero chiedere la riduzione.', fonte: FONTI.riduzione.titolo });
    else if (r.coppia === 'convivente') out.push({ tono: 'forse', titolo: 'Senza testamento il convivente non eredita niente.', testo: 'Puoi lasciargli la quota disponibile; se la casa è tua, ha diritto di restarci per un po\'.', fonte: FONTI.conviventi.titolo });
    else if (e.senza.righe.length) out.push({ tono: 'info', titolo: `Senza testamento: ${e.senza.righe.map((x) => (x.totale === 'tutto' ? `tutto ${aChi(x.nome)}` : `${x.nome} ${x.totale_parole}`)).join(', ')}.`, testo: '', fonte: FONTI[e.senza.fonti[e.senza.fonti.length - 1]]?.titolo || FONTI.ordine.titolo });
    out.push({ tono: 'info', titolo: 'Se lo scrivi tu, va scritto tutto a mano, con data e firma.', testo: 'Stampato o al computer non vale.', fonte: FONTI.olografo.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['voglio fare testamento, sono sposato e ho due figli', { coppia: 'coniuge', figli: 2 }],
    ['vorrei lasciare la mia casa alla mia compagna, conviviamo da 10 anni e ho un figlio', { coppia: 'convivente', figli: 1, scopo: 'convivente' }],
    ['sono vedova con tre figli, quanto posso lasciare a mio figlio piu degli altri?', { coppia: 'nessuno', figli: 3, scopo: 'figlio' }],
    ['cos e la legittima? non sono sposato, non ho figli e ho due fratelli', { coppia: 'nessuno', figli: 0, fratelli: 2, scopo: 'capire' }],
    ['testamento olografo come si scrive per essere valido', { forma: 'olografo' }],
    ['voglio fare testamento dal notaio, sono single e i miei genitori sono vivi, non ho figli', { forma: 'pubblico', coppia: 'nessuno', genitori: '2', figli: 0 }],
    ['vorrei lasciare 50.000 euro a un\'associazione nel testamento, sono sposata senza figli', { scopo: 'terzi', lascito: 50000, coppia: 'coniuge', figli: 0 }],
    ['ho gia fatto testamento ma voglio cambiarlo perche e nato il mio secondo figlio', { gia_testamento: true }],
    ['ho un patrimonio di 300.000 euro, mia moglie e un figlio: come si divide se non faccio testamento?', { patrimonio: 300000, coppia: 'coniuge', figli: 1, scopo: 'capire' }],
    ['posso diseredare mio figlio?', {}],
    ['siamo in unione civile, se muoio chi eredita da me? ho anche una polizza vita', { coppia: 'unione_civile', polizze: true, scopo: 'capire' }],
  ],
};
