// «Raccontalo al Polpo» per Reclami alla PA: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// L'ente si sceglie nello strumento con la ricerca su IndicePA: qui il Comune o l'ente nazionale nominato
// servono solo alle scoperte (quale difensore civico è competente).

const PROBLEMI = { ritardo: 'pratica ferma o senza risposta', preavviso: 'preavviso di rigetto', disservizio: 'disservizio', sanita: 'prestazione sanitaria', digitale: 'servizio online', privacy: 'uso dei tuoi dati', accesso: 'documenti negati' };
const NAZIONALI = [['INPS', ['inps']], ['INAIL', ['inail']], ['Agenzia delle Entrate', ['agenzia delle entrate']], ['Ministero', ['ministero']], ['Prefettura', ['prefettura']], ['Questura', ['questura']], ['Motorizzazione', ['motorizzazione']]];
const TONO = { si: 'si', forse: 'forse', no: 'forse' };
const fonteDi = (v, re) => (v.fonti.find((f) => re.test(f.titolo)) || v.fonti[0])?.titolo || '';

export default {
  strumento: 'reclami-pa',
  nome: 'Reclami alla PA',
  chiave: 'reclami-pa-v1',
  parole: ['non mi rispond', 'non rispondono', 'nessuna risposta', 'pratica ferma', 'pratica bloccata', 'domanda ferma', 'e ferma da', 'aspetto da mesi', 'aspetto ancora', 'ancora nessuna notizia', 'silenzio', 'difensore civico', 'potere sostitutivo', 'preavviso di rigetto', 'rigetto', 'respingere la domanda', 'respingere la mia domanda', 'motivi ostativi', '10 bis', '10-bis', 'reclamo al comune', 'reclamo all\'ufficio', 'reclamo contro', 'ufficio pubblico', 'doveva rispondere', 'dovevano rispondere', ' suap', 'maleducat', 'sportello chiuso', 'disservizio', 'spid non funziona', 'non funziona con lo spid', 'pagopa', 'non posso pagare online', 'ho gia sollecitato', 'sollecitato', 'ferma da', 'sito del comune non', 'servizio online non', 'garante privacy', 'miei dati personali', 'stanno per respingere', 'mi vogliono respingere'],

  leggi(x, L, c) {
    const r = {}, g = [];
    // priorità: i casi specifici prima del ritardo generico
    const prova = [
      ['preavviso', ['preavviso di rigetto', 'motivi ostativi', '10 bis', '10-bis', 'stanno per respingere', 'mi vogliono respingere', 'vogliono rigettare']],
      ['accesso', ['accesso agli atti', 'negato l\'accesso', 'negato i documenti', 'non mi danno i documenti', 'non mi fanno vedere']],
      ['privacy', ['dati personali', 'privacy', 'miei dati', 'garante privacy']],
      ['digitale', ['spid', ' cie ', 'pagopa', 'sito non funziona', 'sito del comune non', 'servizio online', 'online non funziona', 'portale non', 'app io']],
      ['ritardo', ['non mi rispond', 'non rispondono', 'non risponde', 'nessuna risposta', 'doveva rispondere', 'dovevano rispondere', 'non ha ancora risposto', 'mai risposto', 'nessuna notizia', 'pratica ferma', 'pratica bloccata', 'domanda ferma', 'e ferma da', 'ferma da', 'aspetto da', 'in attesa da', 'ancora niente', 'bloccat', 'silenzio', 'in ritardo', 'potere sostitutivo', 'sollecit']],
      ['sanita', [' asl', 'ospedale', 'pronto soccorso', 'prestazione sanitaria', 'visita negata']],
      ['disservizio', ['maleducat', 'scortes', 'trattato male', 'trattata male', 'sportello chiuso', 'disservizio', 'comportamento', 'ore di fila', 'in fila per', 'impiegat']],
    ];
    const problema = prova.find(([, p]) => L.ce(x, ...p))?.[0];
    if (problema) { r.problema = problema; g.push({ etichetta: 'Problema', valore: PROBLEMI[problema], campi: ['problema'] }); }

    // il reclamo o il sollecito già mandato
    const passo = L.opzione(x, [
      ['difensore', ['scritto al difensore civico', 'mandato al difensore civico', 'istanza al difensore civico']],
      ['sostitutivo', ['scritto al titolare', 'chiesto al titolare', 'chiesto il potere sostitutivo', 'richiesta al titolare']],
      ['reclamo', ['ho gia sollecitato', 'ho sollecitato', 'ho mandato un sollecito', 'ho fatto un sollecito', 'ho fatto reclamo', 'ho fatto un reclamo', 'ho mandato un reclamo', 'ho gia scritto', 'ho scritto all\'urp', 'ho gia fatto reclamo']],
    ]);
    if (passo) { r.passo = passo; g.push({ etichetta: 'Già mandato', valore: { reclamo: 'reclamo o sollecito', sostitutivo: 'richiesta al titolare del potere sostitutivo', difensore: 'istanza al difensore civico' }[passo], campi: ['passo'] }); }

    const campoData = { ritardo: 'data_domanda', preavviso: 'data_preavviso', disservizio: 'data_fatto', sanita: 'data_fatto', digitale: 'data_fatto', privacy: 'data_fatto' }[problema];
    const inviato = ['sollecit', 'reclamo', 'scritto al', 'scritto all', 'titolare', 'difensore'];
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (passo && !r.data_invio && L.vicino(x, d.i, inviato, 40, 0)) r.data_invio = d.iso;
      else if (campoData && !r[campoData]) r[campoData] = d.iso;
    }
    if (r.data_invio && r[campoData] && r[campoData] > r.data_invio) delete r[campoData];
    const etichette = { data_domanda: 'Domanda presentata', data_preavviso: 'Comunicazione ricevuta', data_fatto: 'Quando' };
    if (campoData && r[campoData]) g.push({ etichetta: etichette[campoData], valore: L.breve(r[campoData]), campi: [campoData] });
    if (r.data_invio) g.push({ etichetta: 'Mandato il', valore: L.breve(r.data_invio), campi: ['data_invio'] });
    if (r.data_invio) {
      const risposta = L.opzione(x, [['risolto', ['risolto', 'hanno risolto', 'sistemato']], ['parziale', ['non risolve', 'non ha risolto', 'risposta generica', 'mi hanno risposto ma']], ['no', ['nessuna risposta', 'non mi hanno rispost', 'non rispondono', 'ancora niente', 'silenzio']]]);
      if (risposta) { r.risposta = risposta; g.push({ etichetta: 'Risposta', valore: { risolto: 'problema risolto', parziale: 'non risolve', no: 'nessuna' }[risposta], campi: ['risposta'] }); }
    }

    if (problema === 'ritardo') {
      const t = x.match(/ (?:entro|in) (\d{2,3}) giorni/);
      if (t && L.ce(x, 'doveva', 'dovevano', 'termine', 'avrebbe', 'avrebbero')) { r.termine = Number(t[1]); g.push({ etichetta: 'Termine', valore: `${r.termine} giorni`, campi: ['termine'] }); }
      if (L.ce(x, 'negozio', 'attivita commerciale', 'suap', 'licenza commerciale', 'aprire un', 'la mia impresa', 'la mia ditta', 'la mia azienda', 'partita iva', 'autorizzazione per aprire')) { r.impresa = true; g.push({ etichetta: 'Per un\'impresa', valore: 'sì', campi: ['impresa'] }); }
    }

    const ufficio = L.opzione(x, [['Ufficio tributi', ['ufficio tributi', 'tributi']], ['Anagrafe', ['anagrafe']], ['Servizi sociali', ['servizi sociali', 'assistente sociale']], ['Ufficio tecnico', ['ufficio tecnico', 'edilizia privata', 'sportello edilizia']], ['Polizia locale', ['polizia locale', 'vigili urbani']], ['SUAP', [' suap']], ['URP', [' urp']]]);
    if (ufficio) { r.ufficio = ufficio; g.push({ etichetta: 'Ufficio', valore: ufficio, campi: ['ufficio'] }); }

    // l'ente: nazionale (niente difensore civico regionale) o il Comune nominato
    const naz = L.opzione(x, NAZIONALI);
    const cm = c.comuni[0];
    if (naz) { r.ente_nazionale = naz; g.push({ etichetta: 'Ente', valore: naz, campi: ['ente_nazionale'] }); }
    else if (cm) { Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }); g.push({ etichetta: 'Dove', valore: cm.nome, campi: ['istat', 'comune', 'sigla'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const chi = r.ente_nazionale ? ` con ${r.ente_nazionale}` : r.comune ? ` a ${r.comune}` : '';
    const cosa = { ritardo: 'Una pratica ferma, o una domanda senza risposta', preavviso: 'Un preavviso di rigetto', disservizio: 'Un disservizio di un ufficio pubblico', sanita: 'Un problema con una prestazione sanitaria', digitale: 'Un servizio online della PA che non funziona', privacy: 'Un ente che ha usato male i tuoi dati', accesso: 'Documenti che ti hanno negato' }[r.problema] || 'Un problema con un ufficio pubblico';
    return `${cosa}${chi}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'problema' },
    { id: 'data_domanda', testo: 'In che giorno hai presentato la domanda?', quando: (r) => r.problema === 'ritardo' },
    { id: 'data_preavviso', testo: 'In che giorno ti è arrivata la comunicazione?', quando: (r) => r.problema === 'preavviso' },
    { id: 'impresa', quando: (r) => r.problema === 'ritardo' && Boolean(r.data_domanda) },
  ],

  async scoperte(r, L, c) {
    const { valuta } = await import('./regole.js');
    const ente = r.ente_nazionale ? { nome: r.ente_nazionale } : r.comune ? { nome: `Comune di ${r.comune}`, cat: 'L6', comune: r.comune, prov: r.sigla } : null;
    const v = valuta({ ...r, ente }, { oggi: c.oggi });
    if (!r.problema) return [];
    const fonte = fonteDi(v, /9-ter|10-bis|art\. 8|art\. 14|art\. 17|Garante|art\. 25/);
    const out = [];
    // «Manca l'ente» non toglie forza al verdetto: l'ente si sceglie nello strumento
    const mancaAltro = v.voci.some((x) => x.esito === 'dato' && x.dato !== 'ente');
    const tono = v.verdetto?.tono === 'dato' && !mancaAltro ? 'si' : TONO[v.verdetto?.tono] || 'info';
    if (v.verdetto?.titolo) out.push({ tono, titolo: `${v.verdetto.titolo.replace(/\.$/, '')}.`, testo: v.verdetto.testo, fonte });
    const prossima = v.scadenze.find((s) => !s.scaduta && !v.verdetto?.titolo?.includes(L.lungo(s.data)));
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${L.lungo(prossima.data)}.`, testo: prossima.testo, fonte: /TAR/.test(prossima.titolo) ? fonteDi(v, /proc\. amm/) : /indennizzo/i.test(prossima.titolo) ? fonteDi(v, /69\/2013/) : fonte });
    const voce = v.voci.find((x) => x.esito !== 'dato' && /indennizzo|difensore|ente nazionale/i.test(x.titolo));
    if (voce) out.push({ tono: voce.esito === 'si' ? 'si' : 'forse', titolo: `${voce.titolo}.`, testo: voce.spiegazione, fonte: /indennizzo/i.test(voce.titolo) ? fonteDi(v, /69\/2013/) : /difensore/i.test(voce.titolo) ? fonteDi(v, /267\/2000/) : fonte });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho presentato una domanda al comune di Bari il 3 giugno e non mi rispondono', { problema: 'ritardo', data_domanda: 'AAAA-06-03', istat: '072006' }],
    ['la mia pratica all\'inps e ferma da mesi, domanda fatta il 10 marzo', { problema: 'ritardo', data_domanda: 'AAAA-03-10', ente_nazionale: 'INPS' }],
    ['mi e arrivato un preavviso di rigetto ieri dal comune', { problema: 'preavviso', data_preavviso: '2026-12-05' }],
    ['all\'anagrafe un impiegato maleducato mi ha trattato male', { problema: 'disservizio', ufficio: 'Anagrafe' }],
    ['il sito del comune non funziona con lo spid e non posso pagare con pagopa', { problema: 'digitale' }],
    ['ho chiesto il permesso per aprire un negozio al suap il 1 settembre, il comune doveva rispondere entro 60 giorni e niente', { problema: 'ritardo', data_domanda: 'AAAA-09-01', termine: 60, impresa: true }],
    ['domanda per il contributo affitto ferma da aprile, ho gia sollecitato il 2 novembre ma nessuna risposta', { problema: 'ritardo', passo: 'reclamo', data_invio: 'AAAA-11-02', risposta: 'no' }],
    ['voglio scrivere al difensore civico perche il comune di Firenze non risponde', { problema: 'ritardo', comune: 'Firenze' }],
    ['un ente pubblico ha pubblicato i miei dati personali sul sito', { problema: 'privacy' }],
  ],
};
