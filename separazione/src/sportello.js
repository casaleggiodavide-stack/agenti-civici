// «Raccontalo al Polpo» per Separazione e divorzio: dalla frase della persona alle risposte
// del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole
// si caricano solo per le scoperte. Tono neutro tra le parti; se c'è violenza, prima il 1522.

const NON_SPOSATI = [' non siamo sposati', ' non sposati', ' conviviamo', ' convivente', ' convivenza', ' il mio compagno', ' la mia compagna', ' mio compagno', ' mia compagna', ' ex compagno', ' ex compagna', ' padre di mio figlio', ' madre di mio figlio', ' padre di mia figlia', ' madre di mia figlia'];
const UNIONE = ['unione civile', 'uniti civilmente', 'unite civilmente', 'unita civilmente', 'unito civilmente'];
const SPOSATI = [' mio marito', ' mia moglie', ' sposat', ' matrimonio', ' coniuge', ' divorz', ' ex marito', ' ex moglie', ' separa'];
const VIOLENZA = ['violen', ' mi picchia', ' mi ha picchiat', ' picchiata', ' picchiato', ' mi minaccia', ' minacce', ' minacciat', ' maltratt', ' ho paura di lui', ' ho paura di lei', ' mi fa paura', ' stalking', ' mi perseguita', ' mi segue ovunque'];
const NO_FIGLI = [' senza figli', ' non abbiamo figli', ' nessun figlio', ' non ci sono figli', ' non abbiamo bambini', ' figli non ne abbiamo'];

export default {
  strumento: 'separazione',
  nome: 'Separazione e divorzio',
  chiave: 'separazione-v1',
  parole: [' separarmi', ' separarci', ' separarsi', ' separazione consensuale', ' separazione giudiziale', ' separazione personale', ' mi voglio separare', ' ci vogliamo separare', ' siamo separati', ' gia separat', ' separata da', ' separato da', ' separati da', 'divorz', 'assegno di mantenimento', ' mantenimento dei figli', ' mantenimento per', 'affidamento condiviso', 'affido condiviso', 'affidamento dei figli', 'affidamento del bambino', 'affidamento della bambina', 'unione civile', 'uniti civilmente', 'convivenza di fatto', 'contratto di convivenza', ' ex marito', ' ex moglie', ' ex compagno', ' ex compagna', ' lasciarci', ' ci lasciamo', ' ci stiamo lasciando', ' mi vuole lasciare', 'negoziazione assistita', 'casa coniugale', 'casa familiare', 'fine del matrimonio', 'finire il matrimonio', 'chiudere il matrimonio'],
  peso: 1.2,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore, campi = [id]) => { if (v === undefined || v === null) return; r[id] = v; g.push({ etichetta, valore, campi }); };
    // «separazione dei beni» è il regime patrimoniale, non la separazione della coppia
    const regime = L.ce(x, 'separazione dei beni') ? 'separazione' : L.ce(x, 'comunione dei beni', 'in comunione') ? 'comunione' : null;
    const y = x.replace(/separazione dei beni/g, ' ');

    const senzaNo = y.replace(/ non (siamo |sono |eravamo )?sposat[aioe]/g, ' ');
    const legame = L.ce(y, ...UNIONE) ? 'unione_civile' : L.ce(y, ...NON_SPOSATI) && !L.ce(senzaNo, ' mio marito', ' mia moglie', ' sposat') ? 'convivenza' : L.ce(senzaNo, ...SPOSATI) ? 'matrimonio' : null;
    metti('legame', legame || undefined, 'Siete', { matrimonio: 'sposati', unione_civile: 'uniti civilmente', convivenza: 'conviventi' }[legame]);

    if (legame === 'matrimonio') {
      const fase = L.ce(y, 'modificare', 'modifica delle condizioni', 'cambiare le condizioni', 'rivedere l\'assegno', 'aumentare l\'assegno', 'ridurre l\'assegno', 'abbassare l\'assegno', 'cambiare l\'assegno', 'modifica dell\'assegno') ? 'modifica'
        : L.ce(y, ' gia separat', ' siamo separati', ' sono separat', ' separato da', ' separata da', ' separati da', ' separati dal', ' separati nel', ' ci siamo separati', ' mi sono separat', ' dopo la separazione', ' separati legalmente', ' separati in ') ? 'separati'
          : L.ce(y, ' separarmi', ' separarci', ' separarsi', ' separare', ' separazione', ' lasciarci', ' ci lasciamo', ' ci stiamo lasciando', ' lasciare mio marito', ' lasciare mia moglie') ? 'inizio' : null;
      metti('fase', fase || undefined, 'A che punto', { inizio: 'non ancora separati', separati: 'già separati, verso il divorzio', modifica: 'cambiare le condizioni' }[fase]);
    }
    if (legame === 'unione_civile') {
      const f = L.ce(y, 'ho gia dichiarato', 'abbiamo gia dichiarato', 'ho fatto la dichiarazione', 'abbiamo fatto la dichiarazione', 'ha fatto la dichiarazione', 'dichiarazione in comune', 'dichiarato in comune') ? 'dichiarato' : L.ce(y, 'sciogliere', 'scioglimento', 'lasciarci', 'ci lasciamo') ? 'inizio' : null;
      metti('fase_unione', f || undefined, 'A che punto', { dichiarato: 'dichiarazione già fatta', inizio: 'niente ancora' }[f]);
    }

    const accordo = L.ce(y, 'non siamo d\'accordo', 'non e d\'accordo', 'non c\'e accordo', 'nessun accordo', 'senza accordo', 'non vuole separarsi', 'non vuole divorziare', 'non vuole il divorzio', 'non vuole firmare', 'non mi da il divorzio', 'litighiamo su tutto', 'giudiziale') ? 'no'
      : L.ce(y, 'non su tutto', 'non ancora su tutto', 'ma non sulla casa', 'ma non sui soldi', 'ma non sui figli', 'ma non sull\'assegno', 'tranne la casa', 'tranne i soldi', 'tranne l\'assegno', 'litighiamo sulla casa', 'litighiamo sui soldi') ? 'parziale'
        : L.ce(y, 'd\'accordo', 'consensuale', 'di comune accordo', 'in accordo', 'congiunt', 'in buoni rapporti', 'senza litigare', 'tutti e due vogliamo', 'lo vogliamo entrambi', 'lo vogliamo tutti e due') ? 'si' : null;
    metti('accordo', accordo || undefined, 'Accordo', { si: 'su tutto', parziale: 'non ancora su tutto', no: 'no' }[accordo]);

    if (L.ce(y, ...VIOLENZA)) metti('violenza', true, 'Violenza', 'sì: 1522, gratuito');

    if (L.ce(y, ...NO_FIGLI)) {
      for (const id of ['figli_minori', 'figli_non_autosufficienti', 'figli_disabili']) r[id] = false;
      g.push({ etichetta: 'Figli in comune', valore: 'nessuno', campi: ['figli_minori', 'figli_non_autosufficienti', 'figli_disabili'] });
    } else {
      const eta = (y.match(/ (?:di|ha|con|da) (\d{1,2}) anni/) || [])[1];
      const piccoli = L.ce(y, ' bambin', ' bimb', ' minorenn', ' piccol', ' neonat', ' alle elementari', ' all\'asilo', ' alle medie') || (eta !== undefined && Number(eta) < 18 && L.ce(y, ' figli'));
      if (piccoli) metti('figli_minori', true, 'Figli minorenni', 'sì');
      if (L.ce(y, ' figli grandi', ' maggiorenn', ' studia all\'universita', ' all\'universita', ' figlio universitario', ' figlia universitaria', ' ancora a carico', ' non lavora ancora') && L.ce(y, ' figli')) metti('figli_non_autosufficienti', true, 'Figli maggiorenni a carico', 'sì');
      if (L.ce(y, ' figli') && L.ce(y, 'disabil', ' 104', 'handicap')) metti('figli_disabili', true, 'Figli con disabilità', 'sì');
    }

    const casa = L.ce(y, 'in affitto', ' affitto') ? 'affitto'
      : L.ce(y, 'cointestat', 'casa in comune', 'comprata insieme', 'comprato casa insieme', 'meta per uno', 'mutuo insieme', 'mutuo cointestato', 'casa e di tutti e due', 'casa di tutti e due') ? 'proprieta_comune'
        : L.ce(y, 'casa dei miei', 'casa dei suoi', 'dei suoceri', 'comodato') ? 'altro'
          : L.ce(y, 'casa e mia', 'casa e sua', 'casa intestata a', 'casa di sua proprieta', 'casa di mia proprieta', 'casa e di mio marito', 'casa e di mia moglie') ? 'proprieta_uno' : null;
    metti('casa', casa || undefined, 'Casa', { affitto: 'in affitto', proprieta_comune: 'di tutti e due', altro: 'di altri', proprieta_uno: 'di uno dei due' }[casa]);
    if (legame !== 'convivenza') metti('regime', regime || undefined, 'Regime dei beni', { separazione: 'separazione dei beni', comunione: 'comunione dei beni' }[regime]);
    if (L.ce(y, 'una tantum', 'cedere la mia meta', 'cedergli la mia meta', 'cederle la mia meta', 'intestargli la casa', 'intestarle la casa', 'passargli la casa', 'passarle la casa', 'lasciargli la mia meta', 'lasciarle la mia meta')) metti('trasferimenti', true, 'Passaggio di beni', 'sì');
    if (legame === 'convivenza' && L.ce(y, 'contratto di convivenza')) metti('contratto', !L.ce(y, 'senza contratto di convivenza', 'nessun contratto di convivenza', 'non abbiamo un contratto'), 'Contratto di convivenza', L.ce(y, 'senza contratto', 'nessun contratto', 'non abbiamo un contratto') ? 'no' : 'sì');

    const redditi = L.ce(y, 'non lavora', 'disoccupat', 'senza reddito', 'casalinga', 'casalingo', 'non ha reddito', 'non ho reddito', 'non ho un lavoro', 'non ho lavoro', 'nessun reddito') ? 'uno_senza'
      : L.ce(y, 'guadagna molto piu', 'guadagna molto di piu', 'guadagna di piu', 'guadagno molto di piu', 'guadagno di piu', 'stipendio piu alto', 'guadagna il doppio', 'guadagno il doppio') ? 'diversi'
        : L.ce(y, 'guadagniamo uguale', 'guadagniamo piu o meno uguale', 'stipendi simili', 'stessi redditi', 'redditi simili') ? 'simili' : null;
    metti('redditi', redditi || undefined, 'Redditi', { uno_senza: 'uno dei due senza reddito', diversi: 'molto diversi', simili: 'simili' }[redditi]);

    if (r.fase === 'separati' || r.fase === 'inizio') {
      const tipo = L.opzione(y, [['comune', [' in comune', ' dal sindaco', 'stato civile', 'all\'anagrafe']], ['negoziazione', ['negoziazione', 'con gli avvocati', 'tramite avvocati', 'davanti agli avvocati']], ['giudiziale', ['giudiziale']], ['consensuale', ['consensuale', 'in tribunale']]]);
      metti('tipo_separazione', tipo || undefined, 'Separazione', { comune: 'in Comune', negoziazione: 'con gli avvocati', giudiziale: 'giudiziale', consensuale: 'consensuale in tribunale' }[tipo]);
      const d = L.date(y, { oggi: c.oggi }).find((z) => L.vicino(y, z.i, ['separat', 'separazione', 'udienza', 'accordo', 'firmato', 'sindaco', 'comune'], 45, 25));
      metti('data_separazione', d?.iso, 'Separazione il', d && `${d.circa ? 'circa ' : ''}${L.breve(d.iso)}`);
      if (r.fase === 'separati' && L.ce(y, 'tornati insieme', 'tornati a vivere insieme', 'riconciliat', 'riprovato a stare insieme')) metti('riconciliazione', true, 'Tornati insieme', 'sì');
    }
    if (r.fase_unione === 'dichiarato') {
      const d = L.date(y, { oggi: c.oggi }).find((z) => L.vicino(y, z.i, ['dichiara', 'comune'], 45, 25));
      metti('data_dichiarazione', d?.iso, 'Dichiarazione il', d && L.breve(d.iso));
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    if (r.violenza) return 'Prima di tutto: il 1522 risponde giorno e notte, gratis. Poi ti mostro le strade e le tutele.';
    const chi = { matrimonio: 'sposati', unione_civile: 'uniti civilmente', convivenza: 'conviventi' }[r.legame];
    const pezzi = [chi && `Siete ${chi}`, r.accordo === 'si' && 'd\'accordo', r.accordo === 'no' && 'senza accordo', r.figli_minori === true && 'con figli minorenni', r.figli_minori === false && r.figli_non_autosufficienti === false && 'senza figli da tutelare'].filter(Boolean);
    const data = r.data_separazione ? ` Calcolo da quando si può chiedere il divorzio, partendo dal ${L.lungo(r.data_separazione)}.` : '';
    return `${pezzi.length ? `${pezzi.join(', ')}.` : 'Ti mostro le strade possibili per lasciarvi.'}${data} Le regole sono le stesse per tutti e due.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'legame', testo: 'Che legame c\'è tra voi?', quando: (r) => !r.legame },
    { id: 'fase', testo: 'A che punto siete?', quando: (r) => r.legame === 'matrimonio' && !r.fase },
    { id: 'accordo', testo: 'Siete d\'accordo su figli, casa e soldi?', quando: (r) => !r.violenza },
    { id: 'figli_minori', testo: 'Avete figli in comune minorenni?', quando: (r) => r.figli_minori === undefined },
  ],

  async scoperte(r, L, c) {
    if (!r.legame) return [];
    const [{ valutaSeparazione, FONTI }, { situazione }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    const e = valutaSeparazione(situazione(r), { oggi: c.oggi });
    const out = [];
    const minuscola = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    if (r.violenza) out.push({ tono: 'info', titolo: 'Il 1522 è gratuito e risponde giorno e notte.', testo: 'Ti mette in contatto con il centro antiviolenza più vicino. In pericolo immediato, il 112.', fonte: FONTI.numero_1522.titolo });
    const d = e.date.find((x) => !x.passata && x.id !== 'conferma');
    if (d) out.push({ tono: 'si', titolo: `${L.lungo(d.data)}: ${minuscola(d.titolo)}.`, testo: `${d.mesi} mesi dalla data che hai indicato.`, fonte: FONTI[d.fonte].titolo });
    const comune = e.strade.find((x) => x.id === 'comune');
    if (comune?.stato === 'si') out.push({ tono: 'si', titolo: 'Potete andare in Comune, senza avvocato e con al massimo 16 euro.', testo: 'Due appuntamenti, a distanza di almeno trenta giorni.', fonte: FONTI.comune.titolo });
    else if (comune?.stato === 'no' && r.figli_minori === true) out.push({ tono: 'info', titolo: 'Con figli minorenni in Comune non si può.', testo: 'Restano gli avvocati (negoziazione assistita) o il tribunale.', fonte: FONTI.comune.titolo });
    else if (r.legame === 'convivenza') out.push({ tono: 'info', titolo: 'Per lasciarvi non serve una procedura.', testo: r.figli_minori ? 'Per i figli servono accordi validi: con gli avvocati o in tribunale.' : 'Basta aggiornare l\'anagrafe.', fonte: FONTI.conviventi.titolo });
    if (out.length < 3 && e.strade.some((x) => x.id === 'giudiziale' && x.stato === 'si')) out.push({ tono: 'info', titolo: 'Senza accordo decide il tribunale: 98 euro di contributo unificato.', testo: 'Con un reddito basso l\'avvocato può pagarlo lo Stato.', fonte: FONTI.contributo.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['io e mio marito vogliamo separarci, siamo d\'accordo su tutto e non abbiamo figli', { legame: 'matrimonio', fase: 'inizio', accordo: 'si', figli_minori: false, figli_non_autosufficienti: false, figli_disabili: false }],
    ['ci siamo separati in comune il 10 giugno, quando posso chiedere il divorzio?', { legame: 'matrimonio', fase: 'separati', tipo_separazione: 'comune', data_separazione: 'AAAA-06-10' }],
    ['mia moglie non vuole separarsi, abbiamo due bambini e la casa e in affitto', { legame: 'matrimonio', fase: 'inizio', accordo: 'no', figli_minori: true, casa: 'affitto' }],
    ['separazione consensuale con un figlio di 8 anni, la casa e cointestata', { legame: 'matrimonio', fase: 'inizio', accordo: 'si', figli_minori: true, casa: 'proprieta_comune' }],
    ['conviviamo da 6 anni, non siamo sposati, abbiamo una bimba di 3 anni e ci stiamo lasciando', { legame: 'convivenza', figli_minori: true }],
    ['vorrei sciogliere l\'unione civile con il mio compagno', { legame: 'unione_civile', fase_unione: 'inizio' }],
    ['mio marito mi picchia e voglio separarmi', { legame: 'matrimonio', fase: 'inizio', violenza: true }],
    ['siamo separati da un anno, vogliamo rivedere l\'assegno di mantenimento', { legame: 'matrimonio', fase: 'modifica' }],
    ['divorzio: mia moglie non lavora e io guadagno di piu, siamo in comunione dei beni', { legame: 'matrimonio', redditi: 'uno_senza', regime: 'comunione' }],
    ['la mia ex compagna vuole l\'affidamento esclusivo di nostro figlio', { legame: 'convivenza' }],
  ],
};
