// «Raccontalo al Polpo» per Amministratore di sostegno: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il tono è quello di chi sta vivendo una malattia in famiglia: frasi brevi, niente battute.

// Il parente nominato è la persona da aiutare → che legame ha chi scrive con lei.
const CHI_DA_PARENTE = { padre: 'figlio', madre: 'figlio', coniuge: 'coniuge', convivente: 'convivente', figlio: 'genitore', fratello: 'fratello', nonno: 'nipote_nonno', zio: 'zio_nipote', suocero: 'affine_1' };
const TU_SEI = { se_stesso: 'la persona interessata', coniuge: 'il coniuge', convivente: 'il convivente', figlio: 'figlio o figlia', genitore: 'genitore', fratello: 'fratello o sorella', nipote_nonno: 'nipote', zio_nipote: 'zio o nipote', affine_1: 'genero o nuora', servizi: 'dei servizi sociali o sanitari', altro: 'un amico o un vicino' };
const OBIETTIVO = { capire: 'capire se serve', nomina: 'chiedere la nomina', designare: 'scegliere oggi chi ti aiuterà', in_corso: 'sei già amministratore', revoca: 'cambiare o chiudere' };
const CONDIZIONE = { demenza: 'demenza o Alzheimer', psichica: 'malattia psichica', intellettiva: 'disabilità intellettiva', fisica: 'malattia fisica grave', dipendenza: 'dipendenza', fragilita: 'età e fragilità' };
const BISOGNO = { pensione_conti: 'pensione e spese', firma_banca: 'firme in banca o in posta', pratiche: 'pratiche INPS e Comune', cure: 'cure o struttura', casa: 'la casa', eredita: 'un\'eredità', rischi: 'spese, debiti o raggiri' };

export default {
  strumento: 'amministratore-sostegno',
  nome: 'Amministratore di sostegno',
  chiave: 'amministratore-sostegno-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['amministratore di sostegno', 'amministrazione di sostegno', 'amministratrice di sostegno', 'giudice tutelare', 'alzheimer', 'demenza senile', 'demente', 'non e piu in grado di', 'non riesce piu a gestire', 'non sa piu gestire', 'non capisce piu', 'non e piu lucid', 'non puo piu firmare', 'non riesce piu a firmare', 'firmare al posto', 'firmare per lei', 'firmare per lui', 'firmare per mia madre', 'firmare per mio padre', 'interdizione', 'interdire', 'inabilitazione', 'designazione anticipata', 'rendiconto al giudice', 'rendiconto annuale', 'sperpera', 'si fa raggirare', 'gestire i suoi soldi', 'gestire la sua pensione', 'riscuotere la sua pensione', 'tutore legale', 'e in coma', 'decidere per lui', 'decidere per lei', 'decidere al posto', 'devo decidere per'],
  peso: 1.2,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // cosa serve
    const ob = L.ce(x, 'sono amministratore di sostegno', 'sono l\'amministratore', 'sono amministratrice', 'sono la sua amministratrice', 'sono il suo amministratore', 'rendiconto', 'autorizzazione del giudice tutelare') ? 'in_corso'
      : L.ce(x, 'revoca dell\'amministra', 'revocare l\'amministra', 'cambiare l\'amministratore', 'sostituire l\'amministratore', 'chiudere l\'amministrazione', 'togliere l\'amministratore') ? 'revoca'
      : L.ce(x, 'designazione anticipata', 'designare il mio', 'scegliere oggi', 'se un giorno non', 'in previsione', 'per il mio futuro', 'quando non saro piu') ? 'designare'
      : L.ce(x, 'ricorso', 'nominare un amministratore', 'nomina di un amministratore', 'chiedere l\'amministratore', 'chiedere un amministratore', 'fare domanda') ? 'nomina'
      : L.ce(x, 'serve un amministratore', 'serve l\'amministratore', 'basta una procura', 'basta la procura', 'cosa devo fare', 'come faccio', 'cosa posso fare') ? 'capire' : null;
    metti('obiettivo', ob, 'Vuoi', OBIETTIVO[ob]);

    // chi scrive, rispetto alla persona
    let chi = null;
    if (L.ce(x, 'assistente sociale', 'lavoro ai servizi', 'lavoro nei servizi', 'sono un operatore', 'sono un\'operatrice', 'sono il medico', 'sono la sua infermiera')) chi = 'servizi';
    else if (L.ce(x, 'mia vicina', 'mio vicino', 'vicina di casa', 'vicino di casa', 'un mio amico', 'una mia amica', 'un amico', 'un\'amica', 'conoscente')) chi = 'altro';
    else if (ob === 'designare' || L.ce(x, ' per me ', ' io stesso', ' io stessa', ' mio amministratore', ' la mia pensione')) chi = ob === 'designare' || !L.parente(x) ? 'se_stesso' : null;
    if (!chi) { const p = L.parente(x); if (p) chi = CHI_DA_PARENTE[p.id] || null; }
    metti('chi', chi, 'Tu sei', TU_SEI[chi]);

    const eta = L.eta(x);
    metti('eta', eta ?? undefined, 'Età', eta !== null && `${eta} anni`);

    const cond = L.opzione(x, [
      ['demenza', ['alzheimer', 'demenza', 'demente', 'perde la memoria', 'non ricorda', 'decadimento cognitivo']],
      ['psichica', ['schizofren', 'bipolar', 'psichiatric', 'disturbo mentale', 'malattia mentale', 'depressione grave']],
      ['intellettiva', ['disabilita intellettiva', 'ritardo mentale', 'sindrome di down', 'autismo', 'autistic']],
      ['dipendenza', ['alcolista', 'alcol', 'droga', 'tossicodipend', 'ludopat', 'gioco d\'azzardo', 'slot', 'gratta e vinci']],
      ['fisica', ['ictus', ' coma', ' sla ', 'tumore', 'terminale', 'parkinson', 'emorragia cerebrale']],
      ['fragilita', ['molto anzian', 'anziano fragile', 'anziana fragile']],
    ]);
    metti('condizione', cond, 'Condizione', CONDIZIONE[cond]);

    const cap = L.ce(x, 'non capisce piu', 'non e piu lucid', 'non riconosce', 'non parla piu', 'in coma', 'non puo piu firmare', 'non riesce piu a firmare', 'non e in grado di firmare') ? 'no'
      : L.ce(x, 'a volte lucid', 'momenti di lucidita', 'a giorni', 'a volte capisce', 'non sempre lucid') ? 'a_volte'
      : L.ce(x, 'e lucido', 'e lucida', 'capisce ancora', 'e ancora lucid', 'ragiona ancora', 'capisce benissimo') ? 'si' : null;
    metti('capisce', cap, 'Capisce e firma', { no: 'no', a_volte: 'a momenti', si: 'sì' }[cap]);

    const bis = {
      pensione_conti: ['pensione', 'bollette', 'pagare le spese', 'pagare l\'affitto', ' conto ', 'conto corrente', 'i suoi soldi'],
      firma_banca: ['in banca', 'la banca', 'alla posta', 'le poste', 'allo sportello'],
      pratiche: ['inps', 'invalidita', 'accompagnamento', 'isee', ' 104'],
      cure: [' rsa', 'casa di riposo', 'ricover', 'le cure', 'operazione', 'intervento chirurgico', 'consenso informato', 'struttura'],
      casa: ['vendere la casa', 'vendere casa', 'vendere l\'appartamento', 'affittare la casa', 'vendere la sua casa'],
      eredita: ['eredita', 'successione'],
      rischi: ['debiti', 'truff', 'raggir', 'sperper', 'spende tutto', 'spende troppo', 'finanziari', 'prestiti', 'gioca tutto', 'televendite'],
    };
    for (const [id, p] of Object.entries(bis)) if (L.ce(x, ...p)) metti(id, true, 'Da fare', BISOGNO[id]);
    if (L.ce(x, 'cointestato', 'cointestata')) metti('cointestato', true, 'Conto cointestato', 'sì');
    if (L.ce(x, 'urgente', 'urgenza', 'al piu presto', 'entro pochi giorni', 'subito')) metti('urgente', true, 'Urgenza', 'sì');
    if (L.ce(x, 'non puo uscire', 'allettat', 'non si muove', 'non cammina', 'a letto')) metti('si_sposta', false, 'Può venire in tribunale', 'no');

    // il Comune: solo il codice pubblico, nell'ancora
    const cm = c.comuni.find((k) => /(?:^| )(?:a|ad|in|vive a|abita a|sta a|residente a|comune di) $/.test(x.slice(Math.max(0, k.i - 14), k.i))) || c.comuni[0];
    if (cm && !cm.omonimi) { r.istat = cm.istat; g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (r.obiettivo === 'designare') return 'Vuoi scegliere oggi chi ti aiuterà domani. Ti dico come si fa.';
    if (r.obiettivo === 'in_corso') return 'Sei già amministratore. Ti dico rendiconto e autorizzazioni.';
    return 'Ti dico se serve l\'amministratore di sostegno, chi può chiederlo e dove.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'capisce', testo: 'La persona capisce quello che firma?', quando: (r) => !['designare', 'in_corso', 'revoca'].includes(r.obiettivo) },
    { id: 'chi', testo: 'Chi sei per lei?', tipo: 'scelta', quando: (r) => r.obiettivo !== 'designare', scelte: [['figlio', 'Figlio o figlia'], ['coniuge', 'Coniuge o convivente'], ['fratello', 'Fratello o sorella'], ['zio_nipote', 'Altro parente'], ['se_stesso', 'Sono io la persona'], ['servizi', 'Lavoro nei servizi sociali'], ['altro', 'Amico o vicino']] },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune vive la persona?', quando: (r) => r.obiettivo !== 'designare', imposta: (r, comune) => { r.istat = comune.istat; } },
  ],

  async scoperte(r, L, c) {
    const [{ valutaSostegno, FONTI }, { situazione }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    const e = valutaSostegno(situazione({ obiettivo: 'capire', ...r }), { oggi: c.oggi });
    const out = [];
    if (r.obiettivo === 'designare') {
      out.push({ tono: 'si', titolo: 'Si fa dal notaio, con un atto pubblico o una firma autenticata.', testo: 'Il giudice se ne discosta solo per gravi motivi.', fonte: FONTI.designazione.titolo });
      return out;
    }
    if (e.legittimazione?.puo === false) out.push({ tono: 'forse', titolo: 'Il ricorso non lo puoi presentare tu.', testo: 'Puoi segnalare ai servizi sociali: devono presentarlo o avvisare il pubblico ministero.', fonte: FONTI.servizi_obbligo.titolo });
    if (e.tribunale) out.push({ tono: 'info', titolo: `Il ricorso va al giudice tutelare del ${e.tribunale.nome}.`, testo: 'Senza avvocato e senza contributo unificato.', fonte: FONTI.presupposti.titolo });
    if (r.obiettivo === 'in_corso') {
      out.push({ tono: 'info', titolo: 'Per vendere, comprare o accettare un\'eredità serve prima l\'autorizzazione.', testo: 'Del giudice tutelare, o del notaio per gli atti che stipula.', fonte: FONTI.autorizzazioni.titolo });
    } else if (r.capisce && Object.keys(r).some((k) => ['pensione_conti', 'firma_banca', 'pratiche', 'cure', 'casa', 'eredita', 'rischi'].includes(k)) && e.legittimazione?.puo !== false) {
      out.push({ tono: e.verdetto.tono === 'si' ? 'si' : 'forse', titolo: `${e.verdetto.titolo}.`, testo: r.capisce === 'si' ? 'Finché capisce e può firmare, a volte basta una procura.' : 'Una procura nuova ora non si può dare.', fonte: FONTI[r.capisce === 'si' ? 'procura_forma' : 'incapacita_naturale'].titolo });
    }
    if (out.length < 3 && r.obiettivo !== 'in_corso') out.push({ tono: 'info', titolo: 'Il giudice decide entro 60 giorni dal ricorso.', testo: 'Prima sente la persona, anche a casa sua se non può muoversi.', fonte: FONTI.sessanta_giorni.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['mia madre ha l\'alzheimer e non capisce piu, la banca non mi fa ritirare la sua pensione', { chi: 'figlio', condizione: 'demenza', capisce: 'no', pensione_conti: true, firma_banca: true }],
    ['mio padre ha 87 anni, e ancora lucido ma non riesce piu a gestire le bollette: basta una procura?', { chi: 'figlio', eta: 87, capisce: 'si', obiettivo: 'capire', pensione_conti: true }],
    ['come si chiede l\'amministratore di sostegno per mio fratello schizofrenico che sperpera tutto', { chi: 'fratello', condizione: 'psichica', rischi: true }],
    ['la mia vicina di casa e molto anziana e si fa raggirare da tutti, cosa posso fare', { chi: 'altro', condizione: 'fragilita', rischi: true, obiettivo: 'capire' }],
    ['vorrei fare la designazione anticipata del mio amministratore di sostegno, per il mio futuro', { obiettivo: 'designare', chi: 'se_stesso' }],
    ['sono amministratore di sostegno di mia zia e devo fare il rendiconto annuale', { obiettivo: 'in_corso', chi: 'zio_nipote' }],
    ['mio marito dopo l\'ictus e in coma, devo decidere per la rsa e vendere la casa', { chi: 'coniuge', condizione: 'fisica', capisce: 'no', cure: true, casa: true }],
    ['ricorso al giudice tutelare per mia nonna con demenza che vive a Lecce, e urgente', { chi: 'nipote_nonno', condizione: 'demenza', obiettivo: 'nomina', urgente: true, istat: '075035' }],
    ['mio figlio e alcolista e ha fatto debiti con le finanziarie, posso fargli nominare un amministratore di sostegno?', { chi: 'genitore', condizione: 'dipendenza', rischi: true }],
    ['sono assistente sociale, un utente non e piu in grado di gestire la pensione', { chi: 'servizi', pensione_conti: true }],
  ],
};
