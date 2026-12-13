// «Raccontalo al Polpo» per NASpI: quanto e per quanto: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const TIPI = { dipendente: 'lavoro dipendente', collaboratore: 'collaborazione (DIS-COLL)', pubblico: 'dipendente pubblico', agricolo: 'operaio agricolo' };
const MOTIVI = { licenziamento: 'licenziamento', scadenza: 'contratto a termine finito', giusta_causa: 'dimissioni per giusta causa', maternita: 'dimissioni in maternità', conciliazione: 'accordo all\'Ispettorato', dimissioni: 'dimissioni volontarie', consensuale: 'risoluzione consensuale' };
const LAVORI = { dipendente: 'un lavoro dipendente', autonomo: 'un lavoro autonomo', anticipata: 'la NASpI anticipata', occasionale: 'lavoretti occasionali' };
const PAROLA_NUMERO = 'un|una|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|venti|trenta';

export default {
  strumento: 'naspi',
  nome: 'NASpI: quanto e per quanto',
  chiave: 'naspi-v1',
  parole: [' naspi', 'disoccupazione', 'dis-coll', 'dis coll', 'discoll', 'indennita di disoccupazione', 'assegno di disoccupazione', 'sussidio di disoccupazione',
    'quanto prendo di naspi', 'quanto prendo di disoccupazione', 'prendo di naspi', 'prendo di disoccupazione', 'prenderei di', 'quanto prendo con la', 'quanto mi da l\'inps', 'quanto mi da l inps', 'prendo la naspi', 'prendere la naspi', 'mentre prendo la', 'perso il lavoro', 'sono disoccupat', 'quanto mi danno di', 'quanto dura la', 'per quanto tempo', 'per quanti mesi',
    'naspi anticipata', 'anticipo della naspi', 'anticipata della naspi', 'perdo la naspi', 'perdere la naspi', 'perdo la disoccupazione', 'domanda di naspi', 'domanda della naspi',
    'diritto alla naspi', 'diritto alla disoccupazione', 'spetta la naspi', 'spetta la disoccupazione', 'settimane di contributi', 'settimane contributive', 'contributi figurativi',
    'del 3%', 'co.co.co', 'cococo', 'gestione separata', 'assegnista', ' per giusta causa'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore: String(valore), campi: [id] }); };

    const tipo = L.opzione(x, [
      ['collaboratore', ['co.co.co', 'cococo', 'collaborazione', 'collaboratore', 'collaboratrice', 'dis-coll', 'dis coll', 'discoll', 'assegnista', 'assegno di ricerca', 'dottorando', 'dottoranda', 'gestione separata']],
      ['agricolo', ['operaio agricolo', 'operaia agricola', 'bracciante']],
      ['pubblico', ['dipendente pubblico', 'dipendente pubblica', 'statale di ruolo', 'pubblico impiego a tempo indeterminato']],
      ['dipendente', [' naspi', 'licenziat', 'mandato via', 'mandata via', 'mandato a casa', 'mandata a casa', 'contratto a termine', 'tempo determinato', 'dipendente', 'dimess', 'dimission', 'busta paga', 'stipendio', 'operaio', 'operaia', 'commess', 'impiegat', 'fabbrica', 'azienda', 'ditta']],
    ]);
    metti('tipo_lavoro', tipo, 'Lavoro', TIPI[tipo]);

    if (tipo === 'dipendente') {
      const dimGiusta = L.ce(x, 'giusta causa') && L.ce(x, 'dimess', 'dimission', 'dimetter') && !L.ce(x, 'licenziat');
      const motivo = dimGiusta ? 'giusta_causa' : L.opzione(x, [
        ['licenziamento', ['licenziat', 'mandato via', 'mandata via', 'mandato a casa', 'mandata a casa', 'licenziament']],
        ['scadenza', ['contratto a termine', 'tempo determinato', 'scaduto il contratto', 'contratto e scaduto', 'contratto scaduto', 'contratto scade', 'scade il contratto', 'finito il contratto', 'contratto e finito', 'non mi hanno rinnovato', 'non rinnovato']],
        ['conciliazione', ['ispettorato', 'conciliazione']],
        ['consensuale', ['risoluzione consensuale', 'consensuale']],
        ['maternita', ['dimessa in maternita', 'dimessa durante la maternita', 'dimessa con il bambino piccolo']],
        ['dimissioni', ['mi sono dimess', 'dimissioni', 'dimettermi', 'licenziarmi', 'mi licenzio']],
      ]);
      metti('motivo', motivo, 'Come è finito', MOTIVI[motivo]);
      if (motivo === 'licenziamento' && L.ce(x, 'giusta causa', 'in tronco')) metti('licenziamento_giusta_causa', true, 'Licenziamento', 'per giusta causa');
    }
    if (tipo === 'collaboratore') {
      const m = L.siNo(x, ['finit', 'scadut', 'scade', 'interrott', 'non rinnovat', 'mi hanno chiuso', 'chiuso il contratto'], ['l\'ho interrotta io', 'ho interrotto io', 'me ne sono andat', 'ho lasciato io']);
      if (m !== null) metti('motivo_coll', m ? 'fine' : 'recesso', 'Come è finita', m ? 'contratto finito' : 'l\'hai interrotta tu');
    }

    // la data di fine del lavoro (anche futura per un contratto che sta per scadere)
    const futuro = r.motivo === 'scadenza' || L.ce(x, ' scade', 'scadra', 'finira', 'finisce');
    const date = L.date(x, { oggi: c.oggi, futuro });
    const fine = date.find((d) => L.vicino(x, d.i, ['licenzia', 'finit', 'scadut', 'scade', 'scadra', 'fine', 'ultimo giorno', 'dimess', 'terminat', 'mandat', 'finisce', 'finira', 'a casa', 'senza lavoro', 'perso il lavoro', 'disoccupat'])) || date[0];
    if (fine && tipo && tipo !== 'pubblico' && tipo !== 'agricolo') metti('data_cessazione', fine.iso, 'Fine del lavoro', L.lungo(fine.iso));

    // età: «ho 57 anni», non «3 anni di contributi»
    const e = x.match(/ (?:ho|compio|di|con) (\d{2}) anni(?! di (?:contributi|lavoro|anzianita))/);
    if (e && +e[1] >= 15 && +e[1] < 100 && tipo === 'dipendente') metti('eta', +e[1], 'Età', `${e[1]} anni`);

    // contributi: settimane, anni o mesi
    const n = `(\\d+|${PAROLA_NUMERO})`;
    const sett = x.match(new RegExp(` ${n} settimane`));
    const anni = x.match(new RegExp(` ${n} anni (?:di contributi|di lavoro|di fila|interi|di contratto)`)) || x.match(new RegExp(` (?:lavorato|lavoro|lavoravo|lavoravo li|per) (?:per )?${n} anni`));
    const mesi = x.match(new RegExp(` ${n} mesi (?:di contributi|di lavoro|di contratto|di collaborazione)`)) || x.match(new RegExp(` (?:lavorato|collaborato) (?:per )?${n} mesi`));
    if (tipo === 'collaboratore') {
      if (mesi) metti('mesi_contributi', L.numero(mesi[1]), 'Mesi di contributi', L.numero(mesi[1]));
    } else if (tipo === 'dipendente') {
      const s = sett ? L.numero(sett[1]) : anni ? Math.min(208, L.numero(anni[1]) * 52) : mesi ? Math.min(208, Math.round((L.numero(mesi[1]) * 52) / 12)) : null;
      metti('settimane', s, 'Settimane di contributi', sett ? s : `circa ${s}`);
    }

    // soldi: solo il lordo (il questionario chiede il lordo, non il netto)
    const soldo = L.soldi(x).find((s) => L.vicino(x, s.i, ['stipendio', 'prendevo', 'guadagnavo', 'lord', 'al mese', 'busta paga', 'compens', 'reddito'], 40, 25));
    if (soldo && tipo === 'dipendente' && L.ce(x, 'lord') && !L.ce(x, 'netto', 'netti')) {
      if (soldo.euro >= 20000) { metti('modo_retribuzione', 'totale', 'Retribuzione', 'totale dei 4 anni'); metti('imponibile_4anni', soldo.euro, 'Imponibile in 4 anni', L.euro(soldo.euro)); }
      else { metti('modo_retribuzione', 'mensile', 'Retribuzione', 'stipendio mensile'); metti('lordo_mensile', soldo.euro, 'Stipendio lordo', L.euro(soldo.euro)); }
    }
    if (soldo && tipo === 'collaboratore' && L.vicino(x, soldo.i, ['compens', 'reddito', 'guadagnato', 'preso', 'lord'], 40, 25)) metti('reddito_collaborazioni', soldo.euro, 'Compensi', L.euro(soldo.euro));

    // un lavoro mentre la prendi
    const lav = L.opzione(x, [
      ['anticipata', ['naspi anticipata', 'anticipo della naspi', 'anticipata della naspi', 'tutta la naspi in una volta', 'naspi in un\'unica soluzione', 'aprire un\'attivita', 'aprire una partita iva', 'mettermi in proprio']],
      ['occasionale', ['occasional', 'lavoretti', 'libretto famiglia']],
      ['autonomo', ['partita iva', 'lavoro autonomo', 'freelance']],
      ['dipendente', ['trovato un lavoro', 'offerto un lavoro', 'nuovo lavoro', 'nuovo contratto', 'lavoro di', 'contratto di']],
    ]);
    if (lav && (L.ce(x, 'prendo la naspi', 'sono in naspi', 'percepisco', 'mentre prendo', 'la perdo', 'perdo la', 'perdere la', 'si sospende', 'sospens') || lav === 'anticipata')) {
      if (!(lav === 'anticipata' && tipo === 'collaboratore')) metti('lavoro_nuovo', lav, 'Mentre la prendi', LAVORI[lav]);
      const durata = x.match(new RegExp(` (?:lavoro|contratto|lavoretto) di ${n} (giorn|settiman|mes)`));
      if (lav === 'dipendente' && durata) {
        const k = L.numero(durata[1]);
        const giorni = durata[2] === 'giorn' ? k : durata[2] === 'settiman' ? k * 7 : k * 30;
        metti('durata_contratto', giorni <= 5 ? 'fino5g' : k <= 6 || durata[2] !== 'mes' ? 'fino6m' : 'oltre', 'Durata del contratto', `${durata[1]} ${durata[2] === 'giorn' ? 'giorni' : durata[2] === 'settiman' ? 'settimane' : 'mesi'}`);
      }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    if (r.tipo_lavoro === 'collaboratore') return `È finita la tua collaborazione${r.data_cessazione ? ` il ${L.lungo(r.data_cessazione)}` : ''}: vediamo la DIS-COLL.`;
    if (r.tipo_lavoro === 'pubblico') return 'Eri dipendente pubblico a tempo indeterminato.';
    if (r.tipo_lavoro === 'agricolo') return 'Eri operaio agricolo.';
    const quando = r.data_cessazione ? ` il ${L.lungo(r.data_cessazione)}` : '';
    const t = {
      licenziamento: `Ti hanno licenziato${quando}.`,
      scadenza: `Il contratto a termine finisce${quando}.`,
      giusta_causa: `Ti sei dimesso per giusta causa${quando}.`,
      dimissioni: `Ti sei dimesso${quando}.`,
      conciliazione: `Hai firmato un accordo all'Ispettorato${quando}.`,
      consensuale: `Hai firmato una risoluzione consensuale${quando}.`,
    }[r.motivo];
    return t ? `${t} Vediamo la NASpI.` : 'Vuoi sapere quanto prendi di NASpI e per quanto.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo_lavoro', quando: (r) => !r.tipo_lavoro },
    { id: 'motivo', quando: (r) => r.tipo_lavoro === 'dipendente' && !r.motivo },
    { id: 'data_cessazione', testo: 'Qual è (o sarà) l\'ultimo giorno di lavoro? Da lì partono i 68 giorni per la domanda.', quando: (r) => ['dipendente', 'collaboratore'].includes(r.tipo_lavoro) },
    { id: 'settimane', testo: 'Quante settimane di contributi hai negli ultimi 4 anni? (circa 52 per ogni anno lavorato)', segnaposto: 'es. 156', quando: (r) => r.tipo_lavoro === 'dipendente' && !['dimissioni', 'consensuale'].includes(r.motivo) },
    { id: 'mesi_contributi', testo: 'Quanti mesi di contributi hai dal 1° gennaio dell\'anno scorso?', segnaposto: 'es. 14', quando: (r) => r.tipo_lavoro === 'collaboratore' },
  ],

  async scoperte(r, L, c) {
    if (!r.tipo_lavoro) return [];
    const { valutaNaspi, FONTI, euro } = await import('./regole.js');
    const e = valutaNaspi(r, { oggi: c.oggi });
    const norma = (id) => FONTI.regole[id]?.norma.titolo || '';
    const out = [];
    const v = e.verdetto;
    const no = e.requisiti.find((q) => q.esito === 'no' && !/termine per la domanda/.test(q.titolo));
    if (!e.prestazione || no) {
      out.push({ tono: 'info', titolo: `${v.titolo}.`, testo: no ? no.spiegazione.split(/(?<=\.) /)[0] : v.testo.split(/(?<=\.) /)[0], fonte: norma(no?.fonte || 'destinatari') });
      return out;
    }
    const t = e.scadenze.find((s) => /Ultimo giorno per la domanda/.test(s.titolo));
    if (t && !t.scaduta) out.push({ tono: 'forse', titolo: `Domanda entro il ${L.lungo(t.data)}.`, testo: t.giorniMancanti === 0 ? 'È oggi.' : `Mancano ${t.giorniMancanti} giorni: dopo la ${e.nome} è persa.`, fonte: norma('domanda') });
    else if (t) out.push({ tono: 'forse', titolo: `I 68 giorni per la domanda sono finiti il ${L.lungo(t.data)}.`, testo: 'Se dopo il lavoro c\'erano malattia, maternità o preavviso pagato possono partire più tardi: fallo controllare da un patronato.', fonte: norma('termine_casi') });
    if (e.calcolo) out.push({ tono: 'si', titolo: `Circa ${euro(e.calcolo.importo)} lordi al mese all'inizio.`, testo: e.calcolo.tagliato ? 'È il massimo del 2026.' : `Calcolato sulla retribuzione media di ${euro(e.calcolo.retribuzione)}.`, fonte: norma(e.prestazione === 'discoll' ? 'discoll' : 'calcolo') });
    if (e.durata) out.push({ tono: 'info', titolo: `Dura ${e.durata.breve}.`, testo: e.prestazione === 'discoll' ? 'Tanti mesi quanti i mesi di contributi, al massimo 12; dal sesto cala del 3% al mese.' : `Metà delle settimane di contributi degli ultimi 4 anni; dal ${num55(r) ? 'ottavo' : 'sesto'} mese cala del 3% al mese.`, fonte: norma(e.prestazione === 'discoll' ? 'discoll' : 'durata') });
    else if (out.length < 3) out.push({ tono: 'info', titolo: e.prestazione === 'discoll' ? 'Dura tanti mesi quanti i mesi di contributi, al massimo 12.' : 'Dura la metà delle settimane di contributi degli ultimi 4 anni, al massimo 24 mesi.', testo: 'Lo strumento te lo calcola dalle tue settimane.', fonte: norma(e.prestazione === 'discoll' ? 'discoll' : 'durata') });
    const voce = e.voci.find((x) => x.esito !== 'dato' && /sospende|finisce|anticipata|continua/.test(x.titolo));
    if (voce && out.length < 3) out.push({ tono: voce.esito === 'no' ? 'forse' : 'info', titolo: `${voce.titolo}.`, testo: voce.spiegazione.split(/(?<=\.) /)[0], fonte: '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['mi hanno licenziato il 30 novembre, quanto prendo di naspi? ho lavorato 3 anni', { tipo_lavoro: 'dipendente', motivo: 'licenziamento', data_cessazione: 'AAAA-11-30', settimane: 156 }],
    ['mi e scaduto il contratto a tempo determinato il 31 ottobre, per quanto tempo prendo la disoccupazione?', { tipo_lavoro: 'dipendente', motivo: 'scadenza', data_cessazione: 'AAAA-10-31' }],
    ['ho 57 anni e mi hanno licenziato, quando parte il taglio del 3% della naspi', { tipo_lavoro: 'dipendente', motivo: 'licenziamento', eta: 57 }],
    ['ero collaboratrice co.co.co, il contratto e finito a fine novembre, mi spetta la dis-coll? 14 mesi di contributi', { tipo_lavoro: 'collaboratore', motivo_coll: 'fine', mesi_contributi: 14 }],
    ['vorrei la naspi anticipata per aprire una partita iva', { tipo_lavoro: 'dipendente', lavoro_nuovo: 'anticipata' }],
    ['prendo la naspi e mi hanno offerto un lavoro di 3 mesi, perdo la naspi?', { tipo_lavoro: 'dipendente', lavoro_nuovo: 'dipendente', durata_contratto: 'fino6m' }],
    ['mi sono dimessa per giusta causa perche non mi pagavano, ho diritto alla disoccupazione?', { tipo_lavoro: 'dipendente', motivo: 'giusta_causa' }],
    ['ho perso il lavoro, ho 26 settimane di contributi negli ultimi 4 anni, quanto dura la naspi', { tipo_lavoro: 'dipendente', settimane: 26 }],
    ['lavoravo in fabbrica, licenziato in tronco il 2 dicembre, stipendio 1.800 euro lordi, quanto prendo di disoccupazione?', { tipo_lavoro: 'dipendente', motivo: 'licenziamento', licenziamento_giusta_causa: true, data_cessazione: 'AAAA-12-02', modo_retribuzione: 'mensile', lordo_mensile: 1800 }],
    ['ero assegnista di ricerca, finito il 31 ottobre, quanto dura la dis-coll', { tipo_lavoro: 'collaboratore', motivo_coll: 'fine', data_cessazione: 'AAAA-10-31' }],
    ['entro quando devo fare la domanda di naspi? sono a casa dal 20 novembre', { tipo_lavoro: 'dipendente', data_cessazione: 'AAAA-11-20' }],
  ],
};

function num55(r) { return typeof r.eta === 'number' && r.eta >= 55; }
