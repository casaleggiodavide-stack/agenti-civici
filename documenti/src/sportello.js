// «Raccontalo al Polpo» per Carta d'identità, passaporto e patente: dalla frase della persona
// alle risposte del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico:
// le regole si caricano solo per le scoperte. La data di nascita non si legge mai dalla frase:
// al massimo l'età («ho 45 anni», «mia figlia di 9 anni»).

const UE = ['francia', 'spagna', 'germania', 'grecia', 'croazia', 'portogallo', 'austria', 'belgio', 'olanda', 'paesi bassi', 'irlanda', 'malta', 'slovenia', 'polonia', 'romania', 'ungheria', 'danimarca', 'svezia', 'finlandia', 'parigi', 'barcellona', 'madrid', 'berlino', 'amsterdam', 'atene', 'lisbona', 'vienna', 'praga', 'in europa', 'unione europea', 'paese europeo'];
const EXTRA = ['stati uniti', 'america', ' usa ', 'new york', 'canada', 'messico', 'cuba', 'brasile', 'argentina', 'giappone', 'cina', 'india', 'thailandia', 'egitto', 'tunisia', 'marocco', 'turchia', 'albania', 'australia', 'regno unito', 'inghilterra', 'londra', 'svizzera', 'dubai', 'fuori europa', 'fuori dall\'europa', 'extra ue', 'fuori dall\'unione'];
const DOC = { ci: 'la carta d\'identità', passaporto: 'il passaporto', patente: 'la patente', tutti: 'tutti i documenti' };
const CAT = { ab: 'A o B', c: 'C (camion)', d: 'D (autobus)', speciale: 'speciale' };
const MENZIONI = [['patente', [' patente']], ['passaporto', ['passaport']], ['ci', ['carta d\'identita', 'carta di identita', 'carta identita', ' cie ', 'documento d\'identita']]];

export default {
  strumento: 'documenti',
  nome: 'Carta d\'identità, passaporto e patente',
  chiave: 'documenti-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['carta d\'identita', 'carta di identita', 'carta identita', 'passaporto', ' patente', ' cie ', 'carta d\'identita elettronica', 'cartacea', 'carta di carta', 'documento d\'identita', 'documenti d\'identita', 'quando scade', 'data di scadenza', 'rinnovabile', 'posso rinnovar', 'si puo rinnovare', 'valida per l\'espatrio', 'espatrio', 'l\'assenso', 'dichiarazione di accompagnamento', 'rubato il portafoglio', 'perso il portafoglio', 'rubato i documenti', 'perso i documenti', 'perso la patente', 'perso il passaporto', 'perso la carta d\'identita', 'visita per la patente', 'visita medica per la patente', 'agenda cie', 'agenda passaporto', 'compleanno', 'stati uniti', 'parto per'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // per chi: un figlio o una figlia minorenne
    const figlio = L.ce(x, 'mio figlio', 'mia figlia', 'nostro figlio', 'nostra figlia', 'i miei figli', 'il bambino', 'la bambina', 'per il piccolo', 'per la piccola', 'minorenne', ' minore ');
    if (figlio) metti('per_chi', 'figlio', 'Per', 'un figlio o una figlia');
    const eta = L.eta(x);
    if (eta !== null) metti('eta', eta, 'Età', `${eta} anni`);

    // la carta d'identità
    const cartacea = L.ce(x, 'cartacea', 'carta di carta', 'vecchia carta d\'identita', 'carta d\'identita di carta', 'libretto di carta', 'quella di carta');
    const cie = L.ce(x, 'elettronica', ' cie ');
    const ci = cartacea ? 'cartacea' : cie ? 'cie' : L.ce(x, 'non ho la carta d\'identita', 'non ha la carta d\'identita', 'senza carta d\'identita') ? 'nessuna' : null;
    metti('ci_tipo', ci, 'Carta d\'identità', { cartacea: 'di carta', cie: 'elettronica', nessuna: 'non ce l\'hai' }[ci]);
    if (L.ce(x, 'non valida per l\'espatrio', 'non valida per l espatrio')) metti('ci_espatrio', false, 'Espatrio', 'carta non valida per l\'espatrio');

    // il passaporto: ce l'hai, oppure lo devi fare per la prima volta
    if (L.ce(x, 'non ho il passaporto', 'non ha il passaporto', 'non ha mai avuto il passaporto', 'fare il passaporto', 'fare il primo passaporto', 'primo passaporto', 'senza passaporto')) metti('pass_ha', false, 'Passaporto', 'da fare');
    else if (L.ce(x, 'mio passaporto', 'il passaporto scade', 'passaporto scade', 'passaporto scadut', 'passaporto e scadut', 'perso il passaporto', 'rubato il passaporto', 'ho il passaporto', 'passaporto valido')) metti('pass_ha', true, 'Passaporto', 'ce l\'hai');

    // la patente: la categoria solo se è detta
    if (L.ce(x, ' patente')) {
      const cat = L.opzione(x, [['speciale', ['patente speciale']], ['c', ['patente c ', 'patente ce ', 'patente c1', 'camion', ' tir ']], ['d', ['patente d ', 'patente d1', 'autobus', 'pullman']], ['ab', ['patente b ', 'patente a ', 'patente a1', 'patente a2', 'patente della macchina', 'patente dell\'auto', 'patente auto', 'patente della moto', 'motorino', 'patentino']]]);
      metti('pat_cat', cat, 'Patente', CAT[cat] && `categoria ${CAT[cat]}`);
      if (L.ce(x, 'commissione medica', 'diabet')) metti('pat_cml', true, 'Rinnovo', 'in Commissione medica o dal diabetologo');
    }

    // le date: scadenza o rilascio, attribuite al documento nominato subito prima
    const doc = (i) => {
      let best = null;
      for (const [id, modi] of MENZIONI) for (const m of modi) { const k = x.lastIndexOf(m, i); if (k >= 0 && i - k < 90 && (!best || k > best.k)) best = { id, k }; }
      return best?.id || null;
    };
    for (const d of L.date(x, { oggi: c.oggi, futuro: true })) {
      const intorno = L.intorno(x, d.i, 45, 4);
      const anno = / \d{4} /.test(x.slice(d.i, d.i + 25));
      const chi = doc(d.i);
      if (!chi) continue;
      if (/rilasciat|fatt[ao] il|emess|l'ho fatt|ho fatto|me l'hanno fatt|rinnovat|presa il|preso il/.test(intorno)) {
        const iso = !anno && d.iso > c.oggi ? `${+d.iso.slice(0, 4) - 1}${d.iso.slice(4)}` : d.iso;
        const id = { ci: 'ci_rilascio', passaporto: 'pass_rilascio', patente: 'pat_rilascio' }[chi];
        if (!r[id]) metti(id, iso, `Rilasciat${chi === 'passaporto' ? 'o' : 'a'} il`, L.breve(iso));
      } else if (/scad/.test(intorno)) {
        const iso = !anno && d.iso < c.oggi && !/scadut/.test(intorno) ? `${+d.iso.slice(0, 4) + 1}${d.iso.slice(4)}` : d.iso;
        const id = { ci: 'ci_scadenza', passaporto: 'pass_scadenza', patente: 'pat_scadenza' }[chi];
        if (!r[id]) metti(id, iso, 'Scade il', L.lungo(iso));
        if (chi === 'passaporto' && r.pass_ha === undefined) metti('pass_ha', true, 'Passaporto', 'ce l\'hai');
      }
    }

    // perso o rubato
    if (L.ce(x, 'rubat', ' perso ', ' persa ', 'smarrit', 'non trovo piu', 'scippat', 'borseggi')) {
      const tutti = L.ce(x, 'portafoglio', 'borsa', 'zaino', 'tutti i documenti', 'i documenti');
      const quale = tutti ? 'tutti' : L.opzione(x, [['patente', [' patente']], ['passaporto', ['passaport']], ['ci', ['carta d\'identita', 'carta di identita', ' cie ']]]);
      metti('perso', quale, 'Perso o rubato', DOC[quale]);
      if (quale) {
        const dove = L.ce(x, 'all\'estero', ...UE.filter((p) => !p.startsWith('in ')), ...EXTRA.filter((p) => !p.startsWith('fuori') && p !== 'extra ue')) ? 'estero' : L.ce(x, 'in italia', 'sotto casa', 'in metro', 'sul bus', 'in autobus') ? 'italia' : null;
        metti('perso_dove', dove, 'Dove', dove === 'estero' ? 'all\'estero' : 'in Italia');
      }
    }

    // il viaggio
    const viaggio = r.perso ? null : L.ce(x, ...EXTRA) ? 'extra' : L.ce(x, ...UE) ? 'ue' : null;
    metti('viaggio', viaggio, 'Viaggio', viaggio === 'ue' ? 'nell\'Unione europea' : 'fuori dall\'Unione europea');
    if (viaggio) {
      const p = L.date(x, { oggi: c.oggi, futuro: true }).map((d) => (d.iso < c.oggi && !/ \d{4} /.test(x.slice(d.i, d.i + 25)) ? { ...d, iso: `${+d.iso.slice(0, 4) + 1}${d.iso.slice(4)}` } : d))
        .find((d) => L.vicino(x, d.i, ['parto', 'partiamo', 'parte ', 'partenza', 'andiamo', 'va in', 'viaggio', 'gita', 'vacanza'], 40, 6) && !/scad|rilasc|fatt/.test(L.intorno(x, d.i, 25, 4)));
      metti('partenza', p?.iso, 'Partenza', p && L.lungo(p.iso));
    }

    // il minore: con chi viaggia, l'assenso dei genitori
    if (figlio || (eta !== null && eta < 18)) {
      const con = L.opzione(x, [['compagnia', ['affidat', 'minore non accompagnato', 'servizio di accompagnamento']], ['solo', ['da solo', 'da sola']], ['altri', ['con la scuola', 'gita', 'con i nonni', 'con la nonna', 'con il nonno', 'con lo zio', 'con la zia', 'con amici', 'con gli scout', 'campo estivo', 'con un gruppo', 'con un accompagnatore']], ['genitore', ['con me', 'con noi', 'con il papa', 'con la mamma', 'con suo padre', 'con sua madre']]]);
      metti('con_chi', con, 'Viaggia', { compagnia: 'affidato alla compagnia', solo: 'da solo', altri: 'con altre persone', genitore: 'con un genitore' }[con]);
      const ass = L.ce(x, 'non vuole dare l\'assenso', 'non da l\'assenso', 'non vuole firmare', 'non e d\'accordo', 'non firma', 'si rifiuta', 'non si trova', 'irreperibile', 'non vuole') ? 'contrario'
        : L.ce(x, 'non puo venire', 'lavora all\'estero', 'vive all\'estero', 'e all\'estero', 'e fuori per lavoro', 'non puo esserci') ? 'uno_assente'
          : L.ce(x, 'veniamo tutti e due', 'veniamo insieme', 'andiamo insieme') ? 'entrambi' : null;
      metti('assenso', ass, 'Genitori', { contrario: 'l\'altro non è d\'accordo', uno_assente: 'uno non può venire', entrambi: 'tutti e due allo sportello' }[ass]);
    }

    // il Comune (va nell'ancora #istat=): il primo nominato, se non è la meta del viaggio
    const k = c.comuni.find((y) => !/(parto per|partiamo per|vacanza a|gita a|andiamo a|va a) $/.test(x.slice(Math.max(0, y.i - 15), y.i)));
    if (k) { r.istat = k.istat; g.push({ etichetta: 'Comune', valore: k.nome, campi: ['istat'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (r.perso) return `Hai perso o ti hanno rubato ${DOC[r.perso]}${r.perso_dove === 'estero' ? ' all\'estero' : ''}: denuncia e documenti nuovi.`;
    if (r.per_chi === 'figlio' && (r.viaggio || r.assenso)) return `I documenti per far viaggiare un figlio minorenne${r.viaggio === 'extra' ? ' fuori dall\'Unione europea' : r.viaggio === 'ue' ? ' nell\'Unione europea' : ''}.`;
    if (r.ci_tipo === 'cartacea') return 'La carta d\'identità di carta: per cosa vale ancora e come passare a quella elettronica.';
    if (r.pat_cat || r.pat_scadenza) return 'Quando scade la patente e da quando puoi rinnovarla.';
    if (r.viaggio) return `I documenti per partire${r.viaggio === 'extra' ? ' fuori dall\'Unione europea' : ' nell\'Unione europea'}.`;
    if (r.pass_ha !== undefined) return 'Quando scade il passaporto e come rifarlo.';
    return 'Quando scadono carta d\'identità, passaporto e patente e da quando si rinnovano.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'ci_tipo', testo: 'Che carta d\'identità hai?', quando: (r) => !r.perso && (r.viaggio === 'ue' || (!r.pat_cat && !r.pat_scadenza && r.pass_ha === undefined)) },
    { id: 'pat_cat', testo: 'Di che categoria è la patente?', quando: (r) => Boolean(r.pat_scadenza || r.pat_rilascio || r.perso === 'patente') },
    { id: 'eta', tipo: 'numero', testo: 'Quanti anni ha chi deve usare il documento?', quando: (r) => r.eta === undefined && Boolean(r.pat_scadenza || r.pat_rilascio || r.ci_rilascio || r.pass_rilascio || r.per_chi === 'figlio') },
    { id: 'con_chi', testo: 'Con chi viaggia il minore?', quando: (r) => (r.per_chi === 'figlio' || (r.eta !== undefined && r.eta < 14)) && Boolean(r.viaggio) && (r.eta === undefined || r.eta < 14) },
  ],

  async scoperte(r, L, c) {
    const { valutaDocumenti } = await import('./regole.js');
    const v = valutaDocumenti({ ...r }, { oggi: c.oggi });
    const fonte = (ids = []) => (ids[0] ? v.fonti.find((f) => f.id === ids[0])?.titolo || '' : '');
    const out = [];
    // prima i passi urgenti (documento perso), poi lo stato dei documenti, poi la prima data utile
    const perso = v.blocchi.find((b) => b.id === 'perso');
    if (perso) for (const x of perso.voci.slice(0, 3)) out.push({ tono: 'forse', titolo: `${x.titolo}.`, testo: x.testo, fonte: fonte(x.fonti) });
    for (const d of v.documenti) {
      if (out.length >= 2 || !d.voci.length || d.stato === 'nessuno' || perso) continue;
      const x = d.voci[0];
      out.push({ tono: x.esito === 'si' ? 'si' : x.esito === 'no' ? 'forse' : 'info', titolo: `${d.nome}: ${x.titolo.charAt(0).toLowerCase()}${x.titolo.slice(1)}.`, testo: x.testo, fonte: fonte(x.fonti) });
    }
    for (const b of v.blocchi.filter((y) => y.id !== 'perso')) {
      const x = b.voci.find((y) => y.esito !== 'si') || b.voci[0];
      if (x && out.length < 3) out.push({ tono: x.esito === 'si' ? 'si' : 'forse', titolo: `${x.titolo}.`, testo: x.testo, fonte: fonte(x.fonti) });
    }
    const prossima = v.scadenze.find((s) => !s.scaduta && s.tipo !== 'viaggio');
    if (prossima && out.length < 3) out.push({ tono: 'info', titolo: `${L.lungo(prossima.data)}: ${prossima.titolo.charAt(0).toLowerCase()}${prossima.titolo.slice(1)}.`, testo: prossima.testo, fonte: prossima.fonte?.titolo || '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho ancora la carta d\'identita cartacea che scade nel 2028, vale ancora?', { ci_tipo: 'cartacea' }],
    ['la mia patente b scade il 20 febbraio, da quando posso rinnovarla?', { pat_cat: 'ab', pat_scadenza: 'AAAA-02-20' }],
    ['devo fare il passaporto a mia figlia di 9 anni ma il padre non vuole dare l\'assenso', { per_chi: 'figlio', eta: 9, pass_ha: false, assenso: 'contrario' }],
    ['mi hanno rubato il portafoglio con carta d\'identita e patente, cosa devo fare?', { perso: 'tutti' }],
    ['ho perso il passaporto in vacanza in spagna', { perso: 'passaporto', perso_dove: 'estero' }],
    ['parto per gli stati uniti il 10 aprile, il mio passaporto scade il 30 giugno 2027', { viaggio: 'extra', partenza: 'AAAA-04-10', pass_ha: true, pass_scadenza: '2027-06-30' }],
    ['mio figlio di 12 anni va in gita in francia con la scuola, serve la carta d\'identita valida per l\'espatrio?', { per_chi: 'figlio', eta: 12, viaggio: 'ue', con_chi: 'altri' }],
    ['quando scade la mia carta d\'identita elettronica? l\'ho fatta il 3 marzo 2019, ho 45 anni', { ci_tipo: 'cie', ci_rilascio: '2019-03-03', eta: 45 }],
    ['ho la patente c per il camion, ho 63 anni, scade il 15 maggio 2027, devo fare la visita per la patente in commissione medica?', { pat_cat: 'c', eta: 63, pat_scadenza: '2027-05-15', pat_cml: true }],
    ['abito a Treviso e la mia cie e scaduta, come prenoto su agenda cie?', { ci_tipo: 'cie', istat: '026086' }],
  ],
};
