// «Raccontalo al Polpo» per Concorsi pubblici: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const PROBLEMI = { voto_prova: 'il voto di una prova', titoli: 'i punti dei titoli', esclusione: 'un\'esclusione', graduatoria: 'la posizione in graduatoria', scorrimento: 'lo scorrimento da idoneo' };
const CITTADINANZE = { italiana: 'italiana', ue: 'di un Paese UE', lungo_periodo: 'permesso UE di lungo periodo', protezione: 'protezione internazionale', altro_permesso: 'altro permesso di soggiorno', familiare_ue: 'familiare di cittadino UE' };
const TITOLI = { obbligo: 'licenza media', diploma: 'diploma', laurea: 'laurea triennale', magistrale: 'laurea magistrale', in_corso: 'in arrivo' };
const ENTI = { stato: 'ente nazionale', regione: 'ente regionale o sanitario', locale: 'Comune o Provincia', altro: 'altro ente' };
const REGIONI = ['abruzzo', 'basilicata', 'calabria', 'campania', 'emilia romagna', 'friuli venezia giulia', 'lazio', 'liguria', 'lombardia', 'marche', 'molise', 'piemonte', 'puglia', 'sardegna', 'sicilia', 'toscana', 'trentino', 'umbria', "valle d'aosta", 'veneto'];
const SLUG = { 'emilia romagna': 'emilia-romagna', 'friuli venezia giulia': 'friuli-venezia-giulia', trentino: 'trentino-alto-adige', "valle d'aosta": 'valle-d-aosta' };
const slug = (nome) => {
  const n = String(nome || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/-/g, ' ');
  const k = REGIONI.find((r) => n.startsWith(r));
  return k ? SLUG[k] || k : null;
};

// titolo di studio da un pezzo di frase
const titoloDa = (t) => (/magistrale|specialistica|vecchio ordinamento|ciclo unico/.test(t) ? 'magistrale'
  : /laurea|laureat/.test(t) ? 'laurea'
    : /diploma|diplomat|maturita/.test(t) ? 'diploma'
      : /licenza media|terza media/.test(t) ? 'obbligo' : null);
const PAROLA_TITOLO = '(laurea magistrale|laurea specialistica|laurea triennale|laurea|laureat[oa]|diploma|diplomat[oa]|maturita|licenza media|terza media)';

export default {
  strumento: 'concorsi',
  nome: 'Concorsi pubblici',
  chiave: 'concorsi-v1',
  ancora: (r) => (r.regione ? `regione=${r.regione}` : ''),
  parole: ['concorso pubblico', 'concorsi pubblici', 'un concorso', 'il concorso', 'al concorso', 'ai concorsi', 'bando di concorso', 'concorsone', ' inpa', 'portale del reclutamento', 'idoneo non vincitore', 'idonea non vincitrice', 'idonei non vincitori', 'scorrimento', 'scorrere la graduatoria', 'graduatoria del concorso', 'preselettiva', 'preselezione', 'titoli di preferenza', 'riserva dei posti', 'posto pubblico', 'lavorare nella pubblica amministrazione', 'lavorare per lo stato', 'commissione esaminatrice', 'prova scritta', 'prova orale', 'punteggio dei titoli', 'punti per i titoli', 'istruttore amministrativo', 'funzionario amministrativo', 'fare un concorso', 'fare il concorso', 'concorsi aperti', 'bando chiede', 'bando richiede', 'candidarmi ai concorsi', 'requisiti per il concorso', 'concorso in comune', 'concorso del comune', 'partecipare al concorso', 'partecipare a un concorso', 'partecipare ai concorsi', 'titolo di studio estero', 'laurea presa all'],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    const dopo = L.ce(x, 'idone', 'graduatoria', 'scorrimento', 'scorrere', 'esclus', 'non ammess', 'punteggio', 'punti per i titoli', 'punti dei titoli', 'voto', 'bocciat', 'non ho superato', 'non ho passato', 'verbal', 'ho fatto il concorso', 'ho fatto un concorso', 'ho partecipato', 'commissione');
    const prima = L.ce(x, 'posso partecipare', 'posso fare', 'requisit', 'candidar', 'iscriver', 'iscrivermi', 'registrarmi', 'partecipare a', 'fare un concorso', 'fare il concorso', 'lavorare nella', 'lavorare per', 'bandi aperti', 'concorsi aperti', 'ci sono concorsi', 'cerco un concorso', 'cerco concorsi', 'posso avere', 'piu tempo', 'tempo aggiuntivo', 'tempi aggiuntivi', 'strumenti compensativi', 'misure compensative', 'dislessi', 'disgrafi', 'discalculi', ' dsa', 'titoli di preferenza', 'riserva dei posti', 'preselezione', 'preselettiva');
    if (dopo) r.caso = 'dopo';
    else if (prima) r.caso = 'partecipare';
    if (r.caso) g.push({ etichetta: 'Ti serve', valore: r.caso === 'dopo' ? 'capire cosa fare dopo il concorso' : 'sapere se puoi partecipare', campi: ['caso'] });

    if (r.caso === 'dopo') {
      const p = L.ce(x, 'titoli') && L.ce(x, 'punt', 'valutat', 'non mi hanno contato', 'non mi hanno considerato') ? 'titoli'
        : L.ce(x, 'esclus', 'non ammess') ? 'esclusione'
          : L.ce(x, 'idone', 'scorrimento', 'scorrere', 'mi chiameranno', 'mi chiamano', 'chiamare gli idonei', 'quanto vale la graduatoria', 'quanto dura la graduatoria', 'scade la graduatoria') ? 'scorrimento'
            : L.ce(x, 'voto', 'bocciat', 'non ho superato', 'non ho passato', 'prova scritta', 'prova orale', 'correzione della prova') ? 'voto_prova'
              : L.ce(x, 'graduatoria', 'posizione', 'preferenz', 'riserv') ? 'graduatoria' : null;
      if (p) { r.problema = p; g.push({ etichetta: 'Cosa non torna', valore: PROBLEMI[p], campi: ['problema'] }); }
      if (L.ce(x, 'non ho visto', 'non mi fanno vedere', 'vedere la prova', 'vedere il compito', 'vedere i verbali', 'vedere la mia prova', 'senza vedere')) { r.verbali_visti = false; g.push({ etichetta: 'Prova e verbali visti', valore: 'no', campi: ['verbali_visti'] }); }

      // posti e posizione
      const posti = x.match(/ (\d{1,4}) posti /);
      if (posti) { r.posti = Number(posti[1]); g.push({ etichetta: 'Posti', valore: String(r.posti), campi: ['posti'] }); }
      const pos = x.match(/ (?:sono|sono arrivat[oa]|arrivat[oa]|in posizione|posizione|al posto numero|alla posizione|numero) (\d{1,4})(?:o|a|esim[oa]|°)?(?= )/) || x.match(/ (\d{1,4})(?:esim[oa]|°) (?:in graduatoria|posto|classificat)/);
      if (pos && Number(pos[1]) !== r.posti) { r.posizione = Number(pos[1]); g.push({ etichetta: 'Posizione', valore: String(r.posizione), campi: ['posizione'] }); }

      // l'ente
      if (r.problema === 'scorrimento' || r.problema === 'graduatoria') {
        const ente = L.opzione(x, [['locale', ['comune', 'provincia', 'citta metropolitana', 'unione dei comuni', 'polizia locale', 'polizia municipale', 'vigili urbani']], ['regione', ['regione', ' asl', ' asst', ' ausl', 'ospedale', 'azienda sanitaria']], ['stato', ['ministero', 'agenzia delle entrate', ' inps', ' inail', 'agenzia delle dogane']], ['altro', ['universita', 'camera di commercio']]]);
        if (ente) { r.ente_tipo = ente; g.push({ etichetta: 'Ente', valore: ENTI[ente], campi: ['ente_tipo'] }); }
        if (ente === 'locale') {
          const pl = L.siNo(x, ['polizia locale', 'polizia municipale', 'vigili urbani', 'agente di polizia'], []);
          if (pl !== null) { r.polizia_locale = pl; g.push({ etichetta: 'Polizia locale', valore: 'sì', campi: ['polizia_locale'] }); }
        }
      }

      // le date
      for (const d of L.date(x, { oggi: c.oggi })) {
        if ((r.problema === 'scorrimento') && !r.data_graduatoria && L.vicino(x, d.i, ['graduatoria', 'approvat', 'pubblicat', 'uscit'], 45, 15)) r.data_graduatoria = d.iso;
        else if (r.problema !== 'scorrimento' && !r.data_conoscenza && L.vicino(x, d.i, ['graduatoria', 'pubblicat', 'comunicat', 'uscit', 'arrivat', 'esito', 'esclus', 'pec', 'voto', 'punt', 'saput'], 45, 15)) r.data_conoscenza = d.iso;
      }
      if (r.data_conoscenza) g.push({ etichetta: 'Lo sai dal', valore: L.breve(r.data_conoscenza), campi: ['data_conoscenza'] });
      if (r.data_graduatoria) g.push({ etichetta: 'Graduatoria del', valore: L.breve(r.data_graduatoria), campi: ['data_graduatoria'] });
    }

    if (r.caso === 'partecipare') {
      const citt = L.opzione(x, [
        ['italiana', ['sono italiano', 'sono italiana', 'cittadinanza italiana', 'cittadino italiano', 'cittadina italiana']],
        ['ue', ['cittadino europeo', 'cittadina europea', 'cittadino comunitario', 'cittadina comunitaria', 'cittadino ue', 'cittadina ue', 'sono rumeno', 'sono rumena', 'sono romeno', 'sono romena', 'sono polacco', 'sono polacca', 'sono spagnolo', 'sono spagnola', 'sono francese', 'sono tedesco', 'sono tedesca', 'sono bulgaro', 'sono bulgara']],
        ['familiare_ue', ['familiare di un cittadino', 'sposato con un cittadino europeo', 'sposata con un cittadino europeo', 'carta di soggiorno di familiare']],
        ['lungo_periodo', ['lungo periodo', 'lungosoggiornant', 'carta di soggiorno', 'permesso illimitato']],
        ['protezione', ['rifugiat', 'protezione sussidiaria', 'protezione internazionale', 'asilo politico']],
        ['altro_permesso', ['permesso di soggiorno per lavoro', 'permesso per lavoro', 'permesso di soggiorno per studio', 'permesso per studio', 'permesso di soggiorno per motivi familiari', 'permesso per famiglia']],
      ]);
      if (citt) { r.cittadinanza = citt; g.push({ etichetta: 'Cittadinanza', valore: CITTADINANZE[citt], campi: ['cittadinanza'] }); }
      const eta = L.eta(x);
      if (eta) { r.eta = eta; g.push({ etichetta: 'Età', valore: `${eta} anni`, campi: ['eta'] }); }

      const richiesto = x.match(new RegExp(` (?:chiede|chiedono|richiede|richiedono|serve|servono|richiest[oa]|bando per|concorso per|per) (?:il |la |una |un |almeno il |almeno la )?${PAROLA_TITOLO}`));
      if (richiesto) { r.titolo_richiesto = titoloDa(richiesto[1]); g.push({ etichetta: 'Il bando chiede', valore: TITOLI[r.titolo_richiesto], campi: ['titolo_richiesto'] }); }
      const resto = richiesto ? x.replace(richiesto[0], ' ') : x;
      const mio = resto.match(new RegExp(` (?:ho|sono|io ho|e|con|ma ho|e ho) (?:il |la |una |un |preso il |preso la |solo il |solo la )?${PAROLA_TITOLO}`));
      if (mio) { r.titolo = titoloDa(mio[1]); g.push({ etichetta: 'Il tuo titolo', valore: TITOLI[r.titolo], campi: ['titolo'] }); }
      else if (L.ce(x, 'sto per laurearmi', 'mi laureo', 'mi sto laureando', 'sto per diplomarmi', 'mi diplomo')) { r.titolo = 'in_corso'; g.push({ etichetta: 'Il tuo titolo', valore: TITOLI.in_corso, campi: ['titolo'] }); }
      if (r.titolo && L.ce(x, 'estero', 'in romania', 'in albania', 'in ucraina', 'in marocco', 'titolo straniero')) { r.titolo_estero = true; g.push({ etichetta: 'Titolo estero', valore: 'sì', campi: ['titolo_estero'] }); }

      const dis = L.opzione(x, [['dsa', [' dsa', 'dislessi', 'disgrafi', 'discalculi', 'disortografi']], ['disabilita80', ['80%', '80 %', '80 per cento', "all'80", 'al 100%', '100 per cento', 'invalidita totale']], ['disabilita', ['legge 104', ' la 104', 'disabil', 'invalidita', 'invalido', 'invalida']]]);
      if (dis) { r.disabilita = dis; g.push({ etichetta: 'Aiuti', valore: { dsa: 'DSA', disabilita80: 'invalidità dall\'80%', disabilita: 'disabilità' }[dis], campi: ['disabilita'] }); }
      if (dis && dis !== 'dsa' && L.ce(x, 'collocamento mirato', 'categorie protette', 'iscritto alle liste', 'iscritta alle liste', 'legge 68')) { r.collocamento_mirato = true; g.push({ etichetta: 'Collocamento mirato', valore: 'sì', campi: ['collocamento_mirato'] }); }

      const spid = L.siNo(x, ['ho lo spid', 'ho spid', 'ho la cie', 'ho la carta di identita elettronica'], ['non ho lo spid', 'non ho spid', 'senza spid', 'senza lo spid', 'non ho la cie']);
      if (spid !== null) { r.spid = spid; g.push({ etichetta: 'SPID o CIE', valore: spid ? 'sì' : 'no', campi: ['spid'] }); }
      const pec = L.siNo(x, ['ho la pec', 'ho una pec'], ['non ho la pec', 'non ho una pec', 'senza pec', 'senza la pec']);
      if (pec !== null) { r.pec = pec; g.push({ etichetta: 'PEC', valore: pec ? 'sì' : 'no', campi: ['pec'] }); }
      if (L.ce(x, 'ferma prefissata', 'ferma breve', ' vfp', 'volontario dell', 'volontaria dell', 'ex militare', 'congedato', 'congedata')) { r.militare = true; g.push({ etichetta: 'Volontario delle Forze armate', valore: 'sì', campi: ['militare'] }); }
      const figli = x.match(/ (?:ho )?(\d|un|una|due|tre|quattro|cinque) figl[ie]/);
      if (figli) { r.figli = L.numero(figli[1]); g.push({ etichetta: 'Figli a carico', valore: String(r.figli), campi: ['figli'] }); }
      if (L.ce(x, 'condann')) {
        const cond = L.ce(x, 'definitiv', 'passata in giudicato') ? 'definitiva' : L.ce(x, 'non ho condanne', 'nessuna condanna', 'mai condannat') ? 'no' : 'in_corso';
        r.condanne = cond; g.push({ etichetta: 'Condanne', valore: { definitiva: 'condanna definitiva', in_corso: 'procedimento o precedente', no: 'nessuna' }[cond], campi: ['condanne'] });
      }
      if (L.ce(x, 'processo in corso', 'procedimento penale', 'sono indagato', 'sono indagata', 'carichi pendenti')) { r.condanne = 'in_corso'; g.push({ etichetta: 'Procedimento penale', valore: 'in corso', campi: ['condanne'] }); }

      // la Regione: nominata per esteso o dal Comune
      const reg = REGIONI.map((n) => [n, x.indexOf(' ' + n)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1])[0];
      const s = reg ? slug(reg[0]) : c.comuni?.[0]?.regione ? slug(c.comuni[0].regione) : null;
      if (s) { r.regione = s; g.push({ etichetta: 'Regione', valore: reg ? reg[0].replace(/^./, (m) => m.toUpperCase()) : c.comuni[0].regione, campi: ['regione'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (r.caso === 'dopo') return r.problema ? `Dopo un concorso: ${PROBLEMI[r.problema]}.` : 'Dopo un concorso pubblico.';
    if (r.caso === 'partecipare') return `Vuoi partecipare a un concorso pubblico${r.titolo ? `, con ${TITOLI[r.titolo]}` : ''}.`;
    return 'Un concorso pubblico.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso', testo: 'Cosa ti serve?', scelte: [['partecipare', 'Sapere se posso partecipare a un concorso'], ['dopo', 'Ho fatto un concorso e qualcosa non mi torna']] },
    { id: 'problema', quando: (r) => r.caso === 'dopo' },
    { id: 'data_conoscenza', testo: 'Da quando lo sai? (pubblicazione della graduatoria o comunicazione)', quando: (r) => r.caso === 'dopo' && r.problema && r.problema !== 'scorrimento' },
    { id: 'cittadinanza', quando: (r) => r.caso === 'partecipare' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaConcorsi, NUMERI } = await import('./regole.js');
    const e = valutaConcorsi(r, { oggi: c.oggi });
    const f = (x) => x?.fonte?.titolo || (e.fonti[0]?.titolo ?? '');
    const out = [];
    if (r.caso === 'dopo') {
      const tar = e.scadenze.find((s) => s.titolo === 'Ricorso al TAR');
      const str = e.scadenze.find((s) => s.titolo.startsWith('Ricorso straordinario'));
      if (tar) out.push({ tono: tar.scaduta ? 'forse' : 'info', titolo: tar.scaduta ? `Il termine per il TAR è passato il ${L.lungo(tar.data)}.` : `Ricorso al TAR ${L.entro(tar.data)}.`, testo: `Sessanta giorni, senza contare agosto.${str && !str.scaduta ? ` In alternativa, ricorso straordinario al Presidente della Repubblica ${L.entro(str.data)}.` : ''} Le richieste all'ente non fermano i termini.`, fonte: 'Codice del processo amministrativo, art. 29; D.P.R. 1199/1971, art. 9' });
      const v = e.voci.find((x) => x.esito === 'si' || x.esito === 'no' || (x.esito === 'forse' && x.titolo !== 'Prima guarda le carte'));
      if (v) out.push({ tono: v.esito === 'si' ? 'si' : 'forse', titolo: v.titolo + '.', testo: v.spiegazione, fonte: f(v) });
      const val = e.scadenze.find((s) => s.titolo === 'Fine della validità della graduatoria');
      if (val) out.push({ tono: 'info', titolo: `La graduatoria vale fino al ${L.lungo(val.data)}.`, testo: val.testo, fonte: 'D.lgs. 165/2001, art. 35; TUEL, art. 91' });
      if (e.documenti.includes('accesso') && out.length < 3) out.push({ tono: 'info', titolo: 'Puoi chiedere di vedere la tua prova e i verbali.', testo: 'La richiesta di accesso è pronta nello strumento: l\'ente ha 30 giorni per rispondere.', fonte: 'Legge 241/1990, art. 25; D.P.R. 487/1994, art. 12' });
    } else {
      const no = e.voci.find((x) => x.esito === 'no');
      if (no) out.push({ tono: 'forse', titolo: `${no.titolo}: da controllare.`, testo: no.spiegazione, fonte: f(no) });
      out.push({ tono: 'info', titolo: 'Ci si candida solo dal portale inPA.', testo: 'Ti registri con SPID, CIE o CNS e compili il curriculum, che vale come dichiarazione sostitutiva. Servono anche una PEC o un domicilio digitale.', fonte: 'D.P.R. 487/1994, art. 4' });
      const aiuto = e.aiuti[0];
      if (aiuto) out.push({ tono: 'si', titolo: aiuto.titolo + '.', testo: aiuto.spiegazione, fonte: f(aiuto) });
      else if (r.eta && r.eta >= NUMERI.eta_minima) out.push({ tono: 'si', titolo: 'Nessun limite massimo di età.', testo: 'Basta essere maggiorenni, salvo limiti che il bando fissa per la natura del servizio.', fonte: 'D.P.R. 487/1994, art. 2' });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['ho 45 anni e la laurea, posso ancora partecipare a un concorso pubblico?', { caso: 'partecipare', eta: 45, titolo: 'laurea' }],
    ['vorrei fare un concorso in comune, il bando chiede il diploma e io ho il diploma, ma non ho lo spid', { caso: 'partecipare', titolo_richiesto: 'diploma', titolo: 'diploma', spid: false }],
    ['sono rumena e vivo a Torino, posso candidarmi ai concorsi pubblici?', { caso: 'partecipare', cittadinanza: 'ue', regione: 'piemonte' }],
    ['ho il permesso di lungo periodo e una laurea presa all estero, posso partecipare al concorso?', { caso: 'partecipare', cittadinanza: 'lungo_periodo', titolo: 'laurea', titolo_estero: true }],
    ['sono dislessico, al concorso posso avere piu tempo per la prova scritta?', { caso: 'partecipare', disabilita: 'dsa' }],
    ['ci sono concorsi aperti in puglia? ho la maturita', { caso: 'partecipare', regione: 'puglia', titolo: 'diploma' }],
    ['al concorso del comune mi hanno dato pochi punti per i titoli, la graduatoria e uscita il 25 novembre', { caso: 'dopo', problema: 'titoli', data_conoscenza: 'AAAA-11-25' }],
    ['mi hanno escluso dal concorso per un requisito che avevo, la pec e arrivata il 2 dicembre', { caso: 'dopo', problema: 'esclusione', data_conoscenza: 'AAAA-12-02' }],
    ['sono idoneo non vincitore in un concorso del comune per 20 posti, sono 23esimo in graduatoria', { caso: 'dopo', problema: 'scorrimento', ente_tipo: 'locale', posti: 20, posizione: 23 }],
    ['non ho superato la prova scritta del concorsone e vorrei vedere il compito e i verbali della commissione', { caso: 'dopo', problema: 'voto_prova', verbali_visti: false }],
    ['fino a quando vale la graduatoria del concorso della asl? approvata il 10 marzo 2025, sono idonea', { caso: 'dopo', problema: 'scorrimento', ente_tipo: 'regione', data_graduatoria: '2025-03-10' }],
  ],
};
