// «Raccontalo al Polpo» per Disabilità: permessi e agevolazioni: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

// Chi ha la disabilità (dal punto di vista di chi scrive) → che rapporto ha chi scrive con lui o lei.
const PARENTELA = { padre: 'figlio', madre: 'figlio', coniuge: 'coniuge', convivente: 'convivente', figlio: 'genitore', fratello: 'fratello', nonno: 'secondo_grado', suocero: 'secondo_grado', zio: 'terzo_grado' };
const PARENTELA_NOME = { figlio: 'figlio o figlia', coniuge: 'coniuge', convivente: 'convivente', genitore: 'genitore', fratello: 'fratello o sorella', secondo_grado: 'parente di secondo grado', terzo_grado: 'parente di terzo grado' };
const LAVORO = { no: 'non lavora', dipendente_privato: 'dipendente privato', dipendente_pubblico: 'dipendente pubblico', autonomo: 'autonomo' };
const STATO = { nessuno: 'non ancora chiesto', in_attesa: 'chiesto, in attesa', ottenuto: 'c\'è il verbale' };

export default {
  strumento: 'disabilita',
  nome: 'Disabilità: permessi e agevolazioni',
  chiave: 'disabilita-v1',
  parole: ['legge 104', 'permessi 104', ' la 104', 'invalidita civile', 'invalido civile', 'invalida civile', 'percentuale di invalidita', 'verbale di invalidita', 'visita di invalidita', 'commissione medica', 'accompagnamento', 'congedo straordinario', 'caregiver', 'pensione di inabilita', 'assegno mensile di assistenza', 'indennita di frequenza', 'contrassegno disabili', 'contrassegno invalidi', 'parcheggio disabili', ' cude', 'insegnante di sostegno', 'sostegno scolastico', 'disabil', 'handicap', 'non autosufficient', 'barriere architettoniche', 'montascale', 'servoscala', 'iva al 4', 'cieco civile', 'sordo', 'ipovedente'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const p = L.parente(x);
    const io = L.ce(x, 'sono invalid', 'sono disabil', 'ho la 104', 'ho l\'invalidita', 'ho un\'invalidita', 'mi hanno riconosciuto', 'sono cieco', 'sono cieca', 'sono sordo', 'sono sorda', 'la mia invalidita', 'la mia disabilita');
    const chi = io ? 'persona' : p ? 'familiare' : null;
    metti('chi', chi, 'Chi compila', chi === 'persona' ? 'la persona con disabilità' : 'un familiare');
    if (chi === 'familiare') metti('fam_parentela', PARENTELA[p.id], 'Tu sei', PARENTELA_NOME[PARENTELA[p.id]]);
    const eta = L.eta(x);
    metti('eta', eta, 'Età', eta !== null && `${eta} anni`);
    // il Comune solo se è scritto con la maiuscola o dopo «a», «abito a», «provincia di» (non «insegnante di sostegno»)
    const cm = c.comuni.find((k) => c.originale.includes(k.nome) || /(?:^| )(?:a|ad|in|abito a|vivo a|sto a|provincia di|comune di) $/.test(x.slice(Math.max(0, k.i - 20), k.i)));
    if (cm) metti('provincia', cm.sigla, 'Provincia', `${cm.nome} (${cm.sigla})`);

    const pc = x.match(/ (\d{2,3}) ?(?:%|per cento)/);
    const perc = pc && +pc[1] <= 100 ? +pc[1] : null;
    const date = L.date(x, { oggi: c.oggi });
    const dv = date.find((d) => L.vicino(x, d.i, ['verbale', 'riconosciut', 'comunicat', 'arrivat', 'commissione'], 40, 20));
    const stato = perc !== null || dv || L.ce(x, 'ho il verbale', 'ha il verbale', 'mi hanno riconosciuto', 'gli hanno riconosciuto', 'le hanno riconosciuto', 'riconosciut', 'ha la 104', 'ho la 104', 'ha l\'accompagnamento', 'ho l\'accompagnamento', 'prende l\'accompagnamento') ? 'ottenuto'
      : L.ce(x, 'aspetto la visita', 'aspettiamo la visita', 'in attesa', 'ho fatto domanda', 'abbiamo fatto domanda', 'ho fatto la domanda', 'aspetto il verbale') ? 'in_attesa'
      : L.ce(x, 'non ho ancora chiesto', 'come si chiede', 'vorrei chiedere', 'come faccio a ottenere', 'come si ottiene', 'come si fa a chiedere', 'fare domanda di') ? 'nessuno' : null;
    metti('stato', stato, 'Riconoscimento', STATO[stato]);
    if (stato === 'ottenuto') {
      metti('invalidita', perc, 'Invalidità', perc !== null && `${perc}%`);
      const h = L.ce(x, 'comma 3', 'con gravita', 'in gravita', 'situazione di gravita', '104 grave', 'sostegno elevato', 'sostegno molto elevato') ? 'comma3' : L.ce(x, 'comma 1', 'senza gravita', 'sostegno lieve', 'sostegno medio') ? 'comma1' : null;
      metti('handicap', h, 'Legge 104', { comma3: 'con gravità (art. 3, comma 3)', comma1: 'art. 3, comma 1' }[h]);
      const acc = L.siNo(x, ['ha l\'accompagnamento', 'ho l\'accompagnamento', 'prende l\'accompagnamento', 'prendo l\'accompagnamento', 'con l\'accompagnamento', 'con accompagnamento', 'e l\'accompagnamento'], ['senza accompagnamento', 'non ha l\'accompagnamento', 'negato l\'accompagnamento', 'accompagnamento negato', 'niente accompagnamento']);
      metti('accompagnamento', acc ?? undefined, 'Accompagnamento', acc ? 'sì' : 'no');
      metti('data_verbale', dv?.iso, 'Verbale del', dv && L.breve(dv.iso));
      if (L.ce(x, 'contestare', 'fare ricorso', 'non sono d\'accordo', 'non siamo d\'accordo', 'troppo bassa', 'ingiust')) metti('contesta', true, 'Vuoi contestarlo', 'sì');
    }
    if (stato === 'in_attesa') {
      const dc = date.find((d) => L.vicino(x, d.i, ['certificato', 'medico'], 40, 20));
      metti('data_certificato', dc?.iso, 'Certificato del', dc && L.breve(dc.iso));
    }

    const lav = L.opzione(x, [
      ['dipendente_pubblico', ['dipendente pubblico', 'dipendente pubblica', 'statale', 'lavoro in comune', 'lavoro al comune']],
      ['autonomo', ['partita iva', 'lavoratore autonomo', 'lavoratrice autonoma', 'libero professionista', 'libera professionista']],
      ['dipendente_privato', ['dipendente', 'lavoro in un\'azienda', 'lavoro in azienda', 'impiegat', 'operai', 'commess']],
      ['no', ['non lavoro', 'disoccupat', 'pensionat', 'sono in pensione']],
    ]);
    if (lav) metti(chi === 'familiare' ? 'fam_lavora' : 'lavora', lav, chi === 'familiare' ? 'Tu lavori' : 'Lavoro', LAVORO[lav]);
    if (chi === 'familiare' && L.ce(x, 'vive con me', 'abita con me', 'viviamo insieme', 'conviviamo', 'sta da me')) metti('fam_convive', true, 'Vive con te', 'sì');
    if (L.ce(x, ' rsa ', 'casa di riposo', 'struttura residenziale', 'ricoverata a tempo pieno', 'ricoverato a tempo pieno')) metti('ricoverato', true, 'Ricoverata in struttura', 'sì');

    const sc = L.opzione(x, [['nido_infanzia', ['asilo', ' nido', 'scuola dell\'infanzia', 'materna']], ['primo_ciclo', ['elementar', 'primaria', ' medie ', 'scuola media']], ['secondo_ciclo', ['superiori', 'liceo', 'istituto tecnico', 'professionale']]]);
    metti('scuola', sc, 'Scuola', { nido_infanzia: 'nido o infanzia', primo_ciclo: 'primaria o media', secondo_ciclo: 'superiore' }[sc]);
    const auto = L.ce(x, 'comprare un\'auto', 'comprare la macchina', 'comprare una macchina', 'auto nuova', 'macchina nuova', 'acquisto dell\'auto') ? 'compra' : L.ce(x, 'bollo') ? 'ha' : null;
    metti('auto', auto, 'Auto', { compra: 'da comprare', ha: 'già c\'è' }[auto]);
    if (L.ce(x, 'ho il contrassegno', 'ha il contrassegno', 'abbiamo il contrassegno')) metti('cude', true, 'Contrassegno', 'sì');
    if (L.ce(x, 'barriere architettoniche', 'montascale', 'servoscala', 'rampa', 'bagno adattato', 'ascensore')) metti('barriere', true, 'Lavori in casa', 'per le barriere');
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const chi = r.chi === 'familiare' ? 'Assisti un familiare' : r.chi === 'persona' ? 'Hai una disabilità' : 'Disabilità';
    const cosa = r.stato === 'ottenuto' ? [r.invalidita !== undefined && `invalidità al ${r.invalidita}%`, r.handicap === 'comma3' && 'legge 104 con gravità', r.accompagnamento && 'accompagnamento'].filter(Boolean).join(', ') : STATO[r.stato] ? `riconoscimento ${STATO[r.stato]}` : '';
    return `${chi}${cosa ? `: ${cosa}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'stato', testo: 'A che punto è il riconoscimento dell\'invalidità o della legge 104?' },
    { id: 'handicap', quando: (r) => r.stato === 'ottenuto' },
    { id: 'chi', quando: (r) => !r.chi },
    { id: 'fam_lavora', testo: 'Tu che assisti lavori? Cambia per i permessi e il congedo.', quando: (r) => r.chi === 'familiare' },
  ],

  async scoperte(r, L, c) {
    const { valutaDisabilita } = await import('./regole.js');
    const e = valutaDisabilita(r, { oggi: c.oggi });
    const out = [];
    const fonte = (x) => x?.fonti?.[0]?.titolo || '';
    const frase = (t) => String(t || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0];
    // le scadenze calcolate (ricorso contro il verbale, domanda col certificato, revisione…); la riforma la dice la procedura
    const utili = e.scadenze.filter((s) => !s.scaduta && !/riforma/.test(s.titolo));
    for (const s of utili.slice(0, 1)) out.push({ tono: /ricorso|Domanda/.test(s.titolo) ? 'forse' : 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.giorniMancanti > 0 && s.giorniMancanti <= 365 ? `Mancano ${s.giorniMancanti} giorni.` : '', fonte: fonte(s) });
    // quello che risulta con tutti i requisiti, o a cui manca un solo dato; prima i soldi e i permessi
    const voci = e.sezioni.filter((x) => x.id !== 'riconoscimento').flatMap((x) => x.voci.map((v) => ({ ...v, sezione: x.id })));
    const unDato = (v) => v.esito === 'dato' && (v.requisiti || []).every((q) => ['si', 'dato'].includes(q.esito)) && v.requisiti.filter((q) => q.esito === 'dato').length === 1;
    const peso = (v) => (v.importo?.mensile ? 0 : v.sezione === 'lavoro' ? 1 : v.sezione === 'soldi' ? 2 : 3) + (v.esito === 'dato' ? 0.5 : 0);
    const scelte = voci.filter((v) => v.esito === 'si' || unDato(v)).sort((a, b) => peso(a) - peso(b));
    for (const v of scelte.slice(0, 2)) {
      if (v.esito === 'si') out.push({ tono: 'si', titolo: `${v.nome}: risulta con tutti i requisiti${v.importo?.mensile ? `, circa ${L.euro(v.importo.mensile)} al mese` : ''}.`, testo: frase(v.sintesi), fonte: fonte(v) });
      else {
        const req = v.requisiti.find((q) => q.esito === 'dato');
        out.push({ tono: 'forse', titolo: `${v.nome}: può spettare, manca un dato.`, testo: `Da controllare: ${req.testo.charAt(0).toLowerCase()}${req.testo.slice(1)}.`, fonte: fonte(v) });
      }
    }
    // chi non ha ancora il riconoscimento: quale procedura vale nella sua provincia
    if (out.length < 3 && r.stato !== 'ottenuto' && e.procedura?.tipo) {
      const come = e.sezioni.find((x) => x.id === 'riconoscimento')?.voci?.[0];
      out.push({ tono: 'info', titolo: frase(e.procedura.motivo), testo: '', fonte: fonte(come) });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['mia madre di 82 anni ha la 104 con gravita e l\'accompagnamento, io lavoro come dipendente: ho diritto ai permessi?', { chi: 'familiare', fam_parentela: 'figlio', eta: 82, stato: 'ottenuto', handicap: 'comma3', accompagnamento: true, fam_lavora: 'dipendente_privato' }],
    ['mi hanno riconosciuto l\'invalidita civile al 75%, il verbale mi e arrivato il 10 ottobre, ma secondo me e troppo bassa', { chi: 'persona', stato: 'ottenuto', invalidita: 75, data_verbale: 'AAAA-10-10', contesta: true }],
    ['mio figlio ha 8 anni ed e autistico, abbiamo fatto domanda per la 104 e aspettiamo la visita', { chi: 'familiare', fam_parentela: 'genitore', eta: 8, stato: 'in_attesa' }],
    ['come si chiede l\'invalidita civile? abito a Bologna', { stato: 'nessuno', provincia: 'BO' }],
    ['sono disabile e vorrei comprare un\'auto con l\'iva al 4', { chi: 'persona', auto: 'compra' }],
    ['congedo straordinario per assistere mio marito disabile, sono dipendente pubblica e viviamo insieme', { chi: 'familiare', fam_parentela: 'coniuge', fam_lavora: 'dipendente_pubblico', fam_convive: true }],
    ['servono i lavori per il montascale per mio padre invalido', { chi: 'familiare', fam_parentela: 'figlio', barriere: true }],
    ['mia figlia va alle elementari e ha bisogno dell\'insegnante di sostegno', { chi: 'familiare', fam_parentela: 'genitore', scuola: 'primo_ciclo' }],
    ['ho l\'invalidita al 100% con accompagnamento, quanto prendo al mese?', { chi: 'persona', stato: 'ottenuto', invalidita: 100, accompagnamento: true }],
  ],
};
