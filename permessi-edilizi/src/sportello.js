// «Raccontalo al Polpo» per Che permesso serve per i lavori: dalla frase della persona alle risposte
// del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si
// caricano solo per le scoperte.

// I lavori e come la gente li nomina (l'ordine conta: «pergotenda» prima di «tenda», «ascensore» prima di «finestra»).
const LAVORI = [
  ['cambio_uso', ['destinazione d\'uso', 'destinazione di uso', 'cambio d\'uso', 'cambio di destinazione', 'cambiare la destinazione', 'cambio uso', 'trasformare il negozio', 'trasformare l\'ufficio', 'da negozio a', 'da ufficio a']],
  ['frazionamento', ['frazionar', 'frazionament', 'dividere l\'appartamento', 'dividere la casa', 'dividere in due', 'unire due appartamenti', 'accorpare']],
  ['veranda', ['veranda', 'vepa', 'vetrate panoramiche', 'chiudere il balcone', 'chiudo il balcone', 'chiusura del balcone', 'chiudere la loggia']],
  ['pergola', ['pergotend', 'pergola', 'pergolato', 'tenda da sole', 'tende da sole', 'bioclimatic']],
  ['tettoia', ['tettoia', 'tettoie', 'posto auto coperto', 'carport', 'copertura fissa']],
  ['piscina', ['piscina']],
  ['recinzione', ['recinzion', 'recintare', 'muro di cinta', 'staccionata', 'cancellata']],
  ['fotovoltaico', ['fotovoltaic', 'pannelli solari', 'pannelli sul tetto', 'impianto solare']],
  ['condizionatore', ['condizionator', 'climatizzator', 'pompa di calore', ' split', 'aria condizionata']],
  ['barriere', ['ascensore', 'servoscala', 'montascale', 'barriere architettoniche', 'rampa per']],
  ['ampliamento', ['ampliament', 'ampliare', 'sopraelev', 'cubatura', 'una stanza in piu', 'aggiungere una stanza']],
  ['cappotto', ['cappotto', 'isolamento termico', 'isolare le pareti', 'coibent']],
  ['tetto', ['rifare il tetto', 'rifaccio il tetto', 'tegole', 'manto di copertura', 'travi del tetto', 'alzare il tetto']],
  ['finestre', ['finestr', 'infissi', 'serramenti', 'porta finestra', 'portafinestra']],
  ['tramezzi', ['tramezz', 'abbattere un muro', 'abbattere una parete', 'buttare giu', 'spostare una parete', 'spostare un muro', 'parete interna', 'muro interno', 'muro portante', 'pareti interne', 'cartongesso']],
  ['bagno', ['bagno', 'cucina']],
  ['impianti', ['impianto elettrico', 'impianto idraulico', 'caldaia', 'colonnina di ricarica']],
  ['finiture', ['pavimento', 'pavimenti', 'piastrelle', 'tinteggiare', 'imbiancare', 'intonaco', 'parquet']],
];
const NOMI = { cambio_uso: 'cambio di destinazione d\'uso', frazionamento: 'frazionamento', veranda: 'veranda o vetrate sul balcone', pergola: 'pergola o tenda', tettoia: 'tettoia', piscina: 'piscina', recinzione: 'recinzione', fotovoltaico: 'pannelli fotovoltaici', condizionatore: 'condizionatore o pompa di calore', barriere: 'ascensore o barriere architettoniche', ampliamento: 'ampliamento', cappotto: 'cappotto', tetto: 'tetto', finestre: 'finestre e infissi', tramezzi: 'pareti interne', bagno: 'bagno o cucina', impianti: 'impianti', finiture: 'pavimenti e finiture' };
const USI = [
  ['turistico', ['b&b', 'b & b', 'bed and breakfast', 'affittacamere', 'turistic', 'albergo']],
  ['commerciale', ['negozio', 'commercial', 'bottega', 'locale commerciale']],
  ['produttivo', ['ufficio', 'studio professionale', 'laboratorio', 'direzional']],
  ['rurale', ['rurale', 'agricol', 'fienile', 'stalla']],
  ['residenziale', ['abitazion', 'residenzial', 'appartamento', ' casa']],
];
const NOMI_USO = { residenziale: 'abitazione', turistico: 'turistico-ricettivo', produttivo: 'ufficio o laboratorio', commerciale: 'negozio', rurale: 'rurale' };
const TITOLI_BREVI = { libera: 'nessun titolo (attività libera)', libera_cal: 'una comunicazione di avvio lavori', cila: 'la CILA', scia: 'la SCIA', scia_alt: 'la SCIA alternativa', pdc: 'il permesso di costruire', pas: 'la PAS' };
const breveNorma = (t) => String(t || '').split(':')[0];

export default {
  strumento: 'permessi-edilizi',
  nome: 'Che permesso serve per i lavori',
  chiave: 'permessi-edilizi-v1',
  parole: [' cila', ' scia ', 'permesso di costruire', 'titolo edilizio', 'titolo abilitativo', 'edilizia libera', 'attivita libera', 'serve un permesso', 'serve il permesso', 'ci vuole il permesso', 'ci vuole un permesso', 'chiedere il permesso', 'permesso del comune', 'permesso al comune', 'permesso dal comune', 'autorizzazione del comune', 'pratica al comune', 'pratica in comune', 'serve la cila', 'serve la scia', 'tramezz', 'muro portante', 'veranda', 'vepa', 'vetrate panoramiche', 'pergotend', 'pergola', 'tettoia', 'piscina', 'recinzion', 'muro di cinta', 'destinazione d\'uso', 'cambio d\'uso', 'frazionar', 'stato legittimo', 'salva casa', 'tolleranz', 'abuso edilizio', 'abusivo', 'sanatoria edilizia', 'in sanatoria', 'difformit', 'soprintendenza', 'vincolo paesaggistic', 'autorizzazione paesaggistic', 'ufficio tecnico', 'geometra', 'sopraelev', 'cubatura', 'condizionator', 'climatizzator', 'centro storico'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // il lavoro: il primo nominato nell'ordine della lista (il più specifico vince)
    let lavoro = null;
    for (const [id, parole] of LAVORI) if (parole.some((p) => x.includes(p))) { lavoro = id; break; }
    metti('intervento', lavoro, 'Lavoro', NOMI[lavoro]);

    // i dettagli del lavoro
    if (lavoro === 'bagno') {
      const t = L.opzione(x, [['nuovo', ['bagno nuovo', 'nuovo bagno', 'secondo bagno', 'spostare il bagno', 'sposto il bagno', 'creare un bagno', 'fare un bagno', 'ricavare un bagno', 'aggiungere un bagno']], ['rifare', ['rifare il bagno', 'rifaccio il bagno', 'rifatto il bagno', 'rifare la cucina', 'sanitari', 'cambiare le piastrelle']]]);
      metti('bagno_tipo', t, 'Bagno', { nuovo: 'nuovo o spostato', rifare: 'rifatto dove già è' }[t]);
    }
    if (['tramezzi', 'bagno', 'frazionamento', 'barriere'].includes(lavoro)) {
      const s = L.ce(x, 'non portant', 'non e portante', 'non tocc', 'senza tocc', 'cartongesso', 'tramezz') ? false : L.ce(x, 'portant', 'solaio', 'solai', 'travi', 'strutture') ? true : null;
      if (s !== null && (lavoro !== 'bagno' || r.bagno_tipo === 'nuovo')) metti('strutture', s, 'Strutture', s ? 'tocca muri portanti o solai' : 'niente muri portanti');
    }
    if (lavoro === 'finestre') {
      const t = L.ce(x, 'aprire una finestra', 'nuova finestra', 'nuove finestre', 'allargare', 'spostare la finestra', 'aprire una porta', 'aprire un\'altra finestra', 'ingrandire') ? 'aperture'
        : L.ce(x, 'uguali', 'stesse misure', 'stesso colore', 'identic') ? 'uguali'
        : L.ce(x, 'colore diverso', 'in pvc', 'in alluminio', 'in legno', 'diverse') ? 'diverse' : null;
      metti('finestre_tipo', t, 'Finestre', { aperture: 'nuove aperture', uguali: 'sostituite uguali', diverse: 'sostituite diverse' }[t]);
    }
    if (lavoro === 'veranda') {
      const t = L.ce(x, 'vepa', 'vetrate panoramiche', 'amovibil', 'scorrevol', 'a pacchetto') ? 'vepa' : L.ce(x, 'fiss', 'muratura', 'stanza', 'ripostiglio') ? 'fissa' : null;
      metti('veranda_tipo', t, 'Chiusura', { vepa: 'vetrate amovibili (VEPA)', fissa: 'veranda fissa' }[t]);
    }
    if (lavoro === 'pergola') {
      const t = L.ce(x, 'copertura fissa', 'tegole', 'policarbonato', 'tetto fisso') ? 'fissa' : L.ce(x, 'pergotend', 'tenda', 'bioclimatic', 'lamelle', 'telo') ? 'tenda' : L.ce(x, 'pergolato') ? 'pergolato' : null;
      metti('pergola_tipo', t, 'Tipo', { fissa: 'copertura fissa', tenda: 'tenda o pergotenda', pergolato: 'pergolato leggero' }[t]);
    }
    if (lavoro === 'piscina') {
      const t = L.ce(x, 'smontabil', 'gonfiabil', 'fuori terra', 'estiva', 'per l\'estate') ? 'smontabile' : L.ce(x, 'interrat', 'in muratura', 'in cemento', 'fissa') ? 'fissa' : null;
      metti('piscina_tipo', t, 'Piscina', { smontabile: 'smontabile', fissa: 'fissa o interrata' }[t]);
    }
    if (lavoro === 'recinzione') {
      const t = L.ce(x, 'muro', 'muretto') ? 'muro' : L.ce(x, 'rete', 'staccionat', 'siepe') ? 'leggera' : L.ce(x, 'rifare', 'sostituire', 'uguale') ? 'rifare' : null;
      metti('recinzione_tipo', t, 'Recinzione', { muro: 'muro di cinta', leggera: 'rete o staccionata', rifare: 'rifatta uguale' }[t]);
    }
    if (lavoro === 'barriere') {
      const t = L.ce(x, 'ascensore esterno', 'ascensore all\'esterno', 'in facciata', 'nel cortile') ? 'esterno' : L.ce(x, 'servoscala', 'montascale', 'rampa') ? 'interne' : null;
      metti('barriere_tipo', t, 'Accessibilità', { esterno: 'ascensore esterno', interne: 'servoscala o rampa' }[t]);
    }
    if (lavoro === 'fotovoltaico') {
      const t = L.ce(x, 'tetto piano', 'terrazzo', 'lastrico') ? 'sopraelevati' : L.ce(x, 'a terra', 'in giardino', 'nel giardino') ? 'terra' : L.ce(x, 'integrat', 'complanar', 'sulla falda', 'tetto a falde', 'stessa inclinazione') ? 'integrati' : null;
      metti('pannelli_posa', t, 'Pannelli', { sopraelevati: 'su tetto piano o su supporti', terra: 'a terra', integrati: 'integrati nella falda' }[t]);
    }
    if (lavoro === 'tetto') {
      const t = L.ce(x, 'alzare', 'sopraelev', 'mansarda', 'sottotetto abitabile') ? 'alzare' : L.ce(x, 'travi', 'solaio') ? 'struttura' : L.ce(x, 'stesse tegole', 'tegole uguali', 'stessi materiali') ? 'uguale' : null;
      metti('tetto_tipo', t, 'Tetto', { alzare: 'più volume', struttura: 'travi e solaio', uguale: 'stessi materiali' }[t]);
    }
    if (lavoro === 'cappotto' && L.ce(x, 'dall\'interno', 'interno')) metti('cappotto_tipo', 'interno', 'Isolamento', 'dall\'interno');

    if (lavoro === 'cambio_uso') {
      const trovati = [];
      for (const [uso, parole] of USI) for (const p of parole) { const i = x.indexOf(p); if (i >= 0) trovati.push({ uso, i }); }
      trovati.sort((a, b) => a.i - b.i);
      const da = trovati[0]?.uso;
      const a = trovati.find((t) => t.uso !== da)?.uso;
      metti('uso_da', da, 'Uso di oggi', NOMI_USO[da]);
      metti('uso_a', a, 'Uso nuovo', NOMI_USO[a]);
      const pt = L.ce(x, 'piano terra', 'pianterreno', 'piano strada', 'seminterrat') ? true : L.ce(x, 'primo piano', 'secondo piano', 'terzo piano', 'ultimo piano') ? false : null;
      if (pt !== null) metti('piano_terra', pt, 'Piano', pt ? 'terra o seminterrato' : 'superiore');
      if (L.ce(x, 'senza lavori', 'senza opere', 'senza fare lavori')) metti('opere_uso', 'nessuna', 'Lavori', 'nessuno');
    }

    // dove
    if (L.ce(x, 'centro storico')) metti('centro_storico', true, 'Zona', 'centro storico');
    if (L.ce(x, 'vincolo della soprintendenza', 'vincolata dalla soprintendenza', 'bene culturale', 'vincolo monumentale', 'palazzo vincolato', 'edificio vincolato')) metti('vincolo_culturale', true, 'Vincolo', 'bene culturale');
    if (L.ce(x, 'condomin', 'palazzo', 'amministratore')) metti('condominio', true, 'Condominio', 'sì');
    const com = c.comuni?.[0];
    if (com?.regione) {
      const reg = com.regione === 'Trentino-Alto Adige' ? (com.sigla === 'BZ' ? 'Provincia autonoma di Bolzano' : 'Provincia autonoma di Trento') : com.regione === 'Friuli Venezia Giulia' ? 'Friuli-Venezia Giulia' : com.regione;
      metti('regione', reg, 'Regione', reg);
    }

    // a che punto sono i lavori
    const stato = L.ce(x, 'sto facendo', 'stanno facendo', 'in corso', 'ho iniziato', 'abbiamo iniziato', 'ho cominciato') ? 'in_corso'
      : L.ce(x, 'ho gia fatto', 'gia fatto', 'ho fatto', 'abbiamo fatto', 'ho rifatto', 'gia finito', 'lavori finiti', 'ho costruito', 'ho chiuso', 'anni fa') ? 'finiti'
      : L.ce(x, 'vorrei', 'voglio', 'devo', 'dovrei', 'vogliamo', 'pensavo di', 'posso') ? 'da_fare' : null;
    metti('stato_lavori', stato, 'Lavori', { in_corso: 'in corso', finiti: 'già fatti', da_fare: 'da fare' }[stato]);
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = r.intervento ? NOMI[r.intervento] : 'lavori in casa';
    const uso = r.uso_da && r.uso_a ? ` da ${NOMI_USO[r.uso_da]} a ${NOMI_USO[r.uso_a]}` : '';
    const dove = [r.centro_storico === true ? 'nel centro storico' : '', r.condominio === true ? 'in condominio' : ''].filter(Boolean).join(', ');
    return `Che permesso serve: ${cosa}${uso}${dove ? `, ${dove}` : ''}${r.stato_lavori === 'finiti' ? ', lavori già fatti' : r.stato_lavori === 'in_corso' ? ', lavori in corso' : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'intervento', testo: 'Che lavoro vuoi fare?', tipo: 'scelta', scelte: [['tramezzi', 'Pareti interne'], ['bagno', 'Bagno o cucina'], ['finestre', 'Finestre'], ['veranda', 'Chiudere il balcone'], ['pergola', 'Pergola o tenda'], ['cambio_uso', 'Cambio d\'uso'], ['altro', 'Altro']] },
    { id: 'strutture', testo: 'Il lavoro tocca muri portanti, solai o altre strutture?', quando: (r) => ['tramezzi', 'frazionamento'].includes(r.intervento) || (r.intervento === 'bagno' && r.bagno_tipo === 'nuovo') },
    { id: 'vincolo_paesaggio', testo: 'C\'è un vincolo paesaggistico sulla zona?', tipo: 'scelta', scelte: [['no', 'No'], ['decreto', 'Sì, con decreto (villa, giardino, centro storico, panorama)'], ['legge', 'Sì, per legge (costa, lago, fiume, montagna, bosco)'], ['non_so', 'Non lo so']], quando: (r) => Boolean(r.intervento) && r.intervento !== 'altro' },
    { id: 'stato_lavori', testo: 'I lavori sono…', tipo: 'scelta', scelte: [['da_fare', 'Da fare'], ['in_corso', 'In corso, senza pratica'], ['finiti', 'Già finiti, senza pratica']], quando: (r) => Boolean(r.intervento) },
  ],

  async scoperte(r) {
    if (!r.intervento) return [];
    const { valutaPermesso, sanzioni, TITOLI } = await import('./regole.js');
    const e = valutaPermesso({ ...r });
    const out = [];
    const norma = breveNorma(e.voci[0]?.norma?.titolo || e.fonti[0]?.titolo);
    if (e.titolo) {
      out.push({ tono: ['libera', 'libera_cal', 'cila'].includes(e.titolo) ? 'si' : 'forse', titolo: `Di solito serve ${TITOLI_BREVI[e.titolo]}.`, testo: e.voci[0]?.spiegazione || '', fonte: norma });
      const T = TITOLI[e.titolo];
      if (e.titolo !== 'libera' && T) out.push({ tono: 'info', titolo: `Quando inizi: ${T.inizio.charAt(0).toLowerCase()}${T.inizio.slice(1)}`, testo: T.silenzio || T.comune, fonte: breveNorma(e.fonti.find((f) => f.id === T.fonti[0])?.titolo || T.fonti[0]) });
    } else {
      const v = e.voci.find((x) => x.esito === 'dato') || e.voci[0];
      if (v) out.push({ tono: 'forse', titolo: 'Il titolo dipende da un dettaglio.', testo: v.spiegazione, fonte: norma });
    }
    const s = e.titolo ? sanzioni(e.titolo, r.stato_lavori) : null;
    if (s) out.push({ tono: 'forse', titolo: `${s.titolo}.`, testo: s.testo.split(/(?<=[.!?]) /)[0], fonte: breveNorma(e.fonti.find((f) => f.id === s.fonte)?.titolo) });
    else if (e.paesaggio && !['esente', 'dato'].includes(e.paesaggio.regime)) out.push({ tono: 'forse', titolo: `Serve anche l'${e.paesaggio.nome.charAt(0).toLowerCase()}${e.paesaggio.nome.slice(1)}.`, testo: e.paesaggio.tempi, fonte: 'D.P.R. 31/2017 e d.lgs. 42/2004, art. 146' });
    else if (e.culturale) out.push({ tono: 'forse', titolo: 'Serve anche l\'autorizzazione del soprintendente.', testo: e.culturale.tempi, fonte: 'D.lgs. 42/2004, artt. 21 e 22' });
    return out.slice(0, 3);
  },

  esempi: [
    ['devo abbattere un tramezzo non portante in cucina, serve la cila o la scia?', { intervento: 'tramezzi', strutture: false, stato_lavori: 'da_fare' }],
    ['vorrei chiudere il balcone con le vepa, ci vuole il permesso del comune? abito in condominio', { intervento: 'veranda', veranda_tipo: 'vepa', condominio: true, stato_lavori: 'da_fare' }],
    ['ho gia fatto un bagno nuovo senza cila, cosa rischio?', { intervento: 'bagno', bagno_tipo: 'nuovo', stato_lavori: 'finiti' }],
    ['voglio mettere una pergotenda bioclimatica sul terrazzo, serve un permesso?', { intervento: 'pergola', pergola_tipo: 'tenda', stato_lavori: 'da_fare' }],
    ['cambio di destinazione d\'uso da negozio a casa al primo piano senza lavori, che titolo edilizio serve?', { intervento: 'cambio_uso', uso_da: 'commerciale', uso_a: 'residenziale', piano_terra: false, opere_uso: 'nessuna' }],
    ['posso fare una piscina interrata in giardino senza permesso di costruire?', { intervento: 'piscina', piscina_tipo: 'fissa', stato_lavori: 'da_fare' }],
    ['tettoia per il posto auto in giardino: serve la cila o il permesso di costruire?', { intervento: 'tettoia' }],
    ['abito in centro storico a Firenze e voglio aprire una nuova finestra, serve la scia?', { intervento: 'finestre', finestre_tipo: 'aperture', centro_storico: true, regione: 'Toscana', stato_lavori: 'da_fare' }],
    ['il geometra dice che la veranda chiusa che ho fatto anni fa e un abuso edilizio, si puo sanare?', { intervento: 'veranda', stato_lavori: 'finiti' }],
    ['muro di cinta nuovo intorno al giardino, edilizia libera o cila?', { intervento: 'recinzione', recinzione_tipo: 'muro' }],
  ],
};
