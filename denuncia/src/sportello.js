// «Raccontalo al Polpo» per Denuncia e querela: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Mai nomi, indirizzi, recapiti o descrizioni di persone: solo il tipo di fatto, le date e chi è coinvolto
// in termini generali (partner, familiare, sconosciuto).

const FATTI = {
  furto: 'un furto', truffa: 'una truffa', minacce: 'minacce', aggressione: 'un\'aggressione', danneggiamento: 'un danneggiamento',
  diffamazione: 'una diffamazione', domicilio: 'qualcuno entrato in casa', stalking: 'stalking', molestie: 'una molestia',
  violenza_famiglia: 'violenza in famiglia', violenza_sessuale: 'violenza sessuale', immagini: 'foto o video intimi diffusi', appropriazione: 'appropriazione indebita',
};
const MODI = { casa: 'in casa', strappo: 'scippo', borseggio: 'borseggio', rapina: 'con violenza o minacce', strada: 'in strada', altro: 'altro' };
const FERITE = { nessuna: 'nessuna ferita', lievi: 'ferite lievi', gravi: 'ferite gravi', non_so: 'non si sa ancora' };
const COSE = { strada: 'in strada', pubblica: 'edificio pubblico', privata: 'cosa privata' };
const AUTORI = { partner: 'partner o ex', famiglia: 'un familiare', conoscente: 'un conoscente', sconosciuto: 'uno sconosciuto', ignoto: 'non si sa chi' };

export default {
  strumento: 'denuncia',
  nome: 'Denuncia e querela',
  chiave: 'denuncia-v1',
  parole: ['querela', 'querelare', 'querelarl', 'sporgere denuncia', 'fare denuncia', 'fare la denuncia', 'fare una denuncia', 'presentare denuncia', 'denunciare', 'denunciarl', 'denuncia ai carabinieri', 'denuncia alla polizia', 'denuncia contro ignoti', 'dai carabinieri', 'in caserma', 'questura', 'commissariato', 'stalking', 'stalker', 'mi perseguita', 'perseguitat', 'mi segue', 'aspetta sotto casa', 'trovo sotto casa', 'minacc', 'aggredit', 'aggression', 'picchiat', 'mi ha picchiato', ' botte', 'un pugno', 'uno schiaffo', 'diffamazion', 'diffamat', 'mi hanno rubato', 'ho subito un furto', 'furto', 'scippo', 'scippat', 'borseggi', ' ladri', ' ladro', 'svaligiat', 'rigat', 'vandal', 'danneggiat', 'violenza', 'violentat', 'molest', 'revenge porn', 'foto intime', 'video intimi', 'foto osee', 'maltratt', 'archiviazione', 'persona offesa', 'parte civile', 'entrato in casa', 'entrati in casa', 'ammonimento', 'codice rosso', ' 1522'],
  peso: 1.5,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === null || v === undefined) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // il fatto: prima i casi più gravi e specifici
    const fatto = L.ce(x, 'violentat', 'violenza sessuale', 'abusat', 'stupr', 'molestie sessuali', 'mi ha toccat', 'toccata contro', 'toccato contro') ? 'violenza_sessuale'
      : L.ce(x, 'revenge porn', 'foto intime', 'video intimi', 'foto osee', 'foto nud', 'video nud', 'foto private', 'video privati', 'immagini intime') ? 'immagini'
        : L.ce(x, 'maltratt', 'da anni mi picchia', 'mi picchia sempre', 'mi picchia spesso', 'violenza domestica', 'violenza in famiglia', 'in casa mi picchia', 'mi picchia da') ? 'violenza_famiglia'
          : L.ce(x, 'stalking', 'stalker', 'mi perseguita', 'perseguitat', 'mi segue', 'aspetta sotto casa', 'trovo sotto casa', 'si apposta', 'appostat', 'mi tempesta', 'continua a scrivermi', 'continua a chiamarmi', 'non mi lascia in pace', 'messaggi continui', 'decine di messaggi', 'centinaia di messaggi') ? 'stalking'
            : L.ce(x, 'diffamazion', 'diffamat', 'parlano male di me', 'sparla', 'offese su', 'offeso su', 'insulti su', 'mi insulta su', 'post offensiv', 'commenti offensiv', 'recensione falsa', 'recensioni false', 'gruppo facebook', 'mi ha insultat', 'mi hanno insultat', 'offes') ? 'diffamazione'
              : L.ce(x, 'entrato in casa', 'entrati in casa', 'entrata in casa', 'si e introdott', 'si sono introdott', 'violazione di domicilio', 'non vuole uscire da casa mia', 'occupat') && !L.ce(x, 'rubat', 'portato via', 'svaligiat', ' ladri', ' ladro') ? 'domicilio'
                : L.ce(x, 'truff', 'raggir', 'frode', 'phishing', 'mi hanno svuotato', 'addebiti che non ho fatto', 'addebito che non ho fatto', 'non ho mai ricevuto', 'ho pagato e', 'finto', 'falso annuncio', 'annuncio falso', 'clonat', 'account rubato', 'account hackerat') ? 'truffa'
                  : L.ce(x, 'rapin', 'scipp', 'borsegg', 'furto', 'mi hanno rubato', 'mi ha rubato', 'rubat', 'svaligiat', ' ladri', ' ladro', 'portato via', 'sfilat') ? 'furto'
                    : L.ce(x, 'aggredit', 'aggression', 'picchiat', 'mi ha picchiato', 'mi hanno picchiato', ' botte', 'pugno', 'pugni', 'schiaff', 'calci', 'spintonat', 'mi ha colpit', 'mi hanno colpit', 'ferit', 'rissa') ? 'aggressione'
                      : L.ce(x, 'rigat', 'vandal', 'danneggiat', 'rotto il', 'rotto la', 'rotto lo', 'spaccat', 'gomme tagliate', 'tagliato le gomme', 'imbrattat', 'graffiat', 'sfregiat') ? 'danneggiamento'
                        : L.ce(x, 'minacc') ? 'minacce'
                          : L.ce(x, 'molest', 'telefonate anonime', 'chiamate anonime', 'mi disturba') ? 'molestie'
                            : L.ce(x, 'non mi ha restituito', 'non mi restituisce', 'si e tenuto', 'si e tenuta', 'si e intascat', 'appropriazione') ? 'appropriazione' : null;
    metti('fatto', fatto, 'Il fatto', FATTI[fatto]);

    // i dettagli che decidono la querela
    if (fatto === 'furto') {
      const modo = L.opzione(x, [
        ['rapina', ['rapin', 'con un coltello', 'con la pistola', 'minacciandomi', 'mi hanno minacciato', 'mi ha minacciato', 'con violenza']],
        ['strappo', ['scipp', 'strappat', 'mi ha strappato', 'mi hanno strappato']],
        ['casa', ['in casa', 'svaligiat', 'appartamento', 'in cantina', 'dal garage', 'nel garage', 'dalla cantina', ' ladri in casa', 'entrati in casa']],
        ['borseggio', ['borsegg', 'sfilat', 'sull\'autobus', 'sull autobus', 'sul bus', 'in metro', 'sul tram', 'dalla tasca', 'dallo zaino', 'dalla borsa', 'in tasca', 'senza che me ne accorgessi']],
        ['strada', ['dalla macchina', 'dall\'auto', 'in macchina', 'la bici', 'la bicicletta', 'il motorino', 'lo scooter', 'parcheggiat', 'in strada', 'la macchina', 'l\'auto']],
      ]);
      metti('furto_modo', modo, 'Come', MODI[modo]);
    }
    if (fatto === 'truffa') {
      const tipo = L.ce(x, 'svuotat', 'addebiti che non ho fatto', 'addebito che non ho fatto', 'non autorizzat', 'clonat', 'account rubato', 'account hackerat', 'hanno usato la mia carta', 'hanno usato il mio conto', 'entrati nel mio conto', 'phishing') ? 'accesso'
        : L.ce(x, 'ho pagato', 'ho fatto un bonifico', 'ho fatto il bonifico', 'ho versato', 'ho mandato i soldi', 'annuncio', 'mi ha convinto', 'mi hanno convinto', 'mi hanno chiesto soldi', 'finto', 'non ho mai ricevuto', 'ho dato') ? 'raggiro' : null;
      metti('truffa_tipo', tipo, 'Tipo', tipo === 'accesso' ? 'usati conto o carta' : tipo ? 'inganno per pagare' : '');
      if (tipo !== 'accesso' && L.ce(x, 'finto carabiniere', 'finti carabinieri', 'finto poliziotto', 'finto maresciallo', 'finto avvocato', 'incidente di mio figlio', 'incidente di mia figlia', 'incidente di mio nipote', 'tuo figlio ha avuto un incidente', 'per evitare l\'arresto', 'cauzione')) metti('truffa_pericolo', true, 'Finto pericolo', 'sì');
      if (tipo === 'accesso' && L.ce(x, 'svuotat', 'bonifico', 'spariti', 'mi hanno tolto', 'addebit', 'prelev', 'euro')) metti('accesso_soldi', true, 'Soldi spariti', 'sì');
      if (L.ce(x, 'mia madre anziana', 'mio padre anziano', 'mia nonna', 'mio nonno', 'anziana', 'anziano', 'ottant', 'novant')) metti('truffa_debolezza', true, 'Persona anziana', 'sì');
    }
    if (fatto === 'aggressione') {
      const ferite = L.ce(x, 'ricover', 'frattur', 'operat', 'rotto il naso', 'rotto la mandibola', 'pericolo di vita', 'prognosi di 60', 'prognosi di 45', 'prognosi di 50', 'prognosi di 90', 'trauma cranico', 'in coma') ? 'gravi'
        : L.ce(x, 'prognosi', 'pronto soccorso', 'punti', 'contusion', 'livid', 'ematom', 'ferit', 'sangue') ? 'lievi'
          : L.ce(x, 'non mi sono fatto niente', 'non mi sono fatta niente', 'nessuna ferita', 'senza ferite', 'schiaff', 'spintonat', 'spinta') ? 'nessuna' : null;
      metti('ferite', ferite, 'Ferite', FERITE[ferite]);
      const prog = x.match(/ prognosi (?:di )?(\d{1,3}) giorni/);
      if (prog && +prog[1] > 40) metti('ferite', 'gravi', 'Ferite', FERITE.gravi);
      if (L.ce(x, 'coltell', 'bastone', 'mazza', 'con una bottiglia', 'con un\'arma', 'pistola', 'erano in tre', 'erano in quattro', 'erano in due', 'erano in tanti', 'incappucciat', 'col casco', 'acido')) metti('aggressione_armi', true, 'Armi o più persone', 'sì');
      if (L.ce(x, 'sono un infermiere', 'sono un\'infermiera', 'sono infermier', 'sono un medico', 'sono medico', 'in corsia', 'in reparto', 'in guardia medica', 'soccorritor', 'in ambulanza', 'sono un insegnante', 'sono un\'insegnante', 'sono insegnante')) metti('sanitario', true, 'Al lavoro', 'sanità, scuola o soccorso');
    }
    if (fatto === 'danneggiamento') {
      const cosa = L.opzione(x, [
        ['strada', ['macchina', ' auto', 'motorino', 'scooter', ' moto', 'bici', 'parcheggiat', 'in strada']],
        ['pubblica', ['scuola', 'municipio', 'edificio pubblico', 'chiesa', 'centro storico', 'cantiere']],
        ['privata', ['in casa', 'giardino', 'cancello', 'portone', 'finestra', 'vetrina', 'recinzione']],
      ]);
      metti('danno_cosa', cosa, 'Cosa', COSE[cosa]);
    }
    if (fatto === 'diffamazione') {
      const tipo = L.ce(x, 'facebook', 'instagram', 'tiktok', 'social', 'gruppo', 'post', 'commenti', 'recension', 'davanti a tutti', 'in pubblico', 'a tutti', 'ai miei colleghi', 'ai vicini', 'in giro') ? 'altri'
        : L.ce(x, 'in privato', 'messaggio privato', 'solo a me', 'in faccia') ? 'a_me' : null;
      metti('diffamazione_tipo', tipo, 'A chi', tipo === 'altri' ? 'ad altre persone' : tipo ? 'solo a te' : '');
    }
    if (fatto === 'domicilio') {
      const modo = L.ce(x, 'forzat', 'scassinat', 'rotto la serratura', 'rotto la porta', 'sfondat') ? 'cose' : null;
      metti('domicilio_violenza', modo, 'Ingresso', 'forzando');
    }
    if (fatto === 'stalking' && L.ce(x, 'minacce di morte', 'minacciato di morte', 'minacciata di morte', 'mi ammazza', 'mi uccide', 'ti ammazzo', 'ti uccido')) metti('minacce_gravi', true, 'Minacce gravi', 'sì');
    if (fatto === 'minacce') {
      if (L.ce(x, 'coltell', 'pistola', 'con un\'arma', 'lettera anonima', 'biglietto anonimo', 'scritto anonimo', 'incappucciat', 'erano in tre', 'erano in quattro', 'erano in tanti')) metti('minaccia_modo', true, 'Modo', 'arma, più persone o anonimo');
      if (L.ce(x, 'di morte', 'ammazz', 'uccid', 'farmi del male', 'spaccare la faccia')) metti('minacce_gravi', true, 'Minacce gravi', 'sì');
    }

    // chi è stato («ex collega», «ex capo» non sono ex partner)
    const xa = x.replace(/ ex (collega|colleghi|capo|vicin\w*|amic\w*|datore|socio|socia|insegnante|coinquilin\w*)/g, ' $1');
    const autore = L.ce(xa, 'mio marito', 'mia moglie', 'il mio ex', 'la mia ex', 'mio ex', 'mia ex', 'ex marito', 'ex moglie', 'ex fidanzat', 'ex compagn', 'il mio compagno', 'la mia compagna', 'il mio fidanzato', 'la mia fidanzata', 'il mio ragazzo', 'la mia ragazza', 'un ex', 'una ex', 'il mio partner') ? 'partner'
      : L.ce(xa, 'mio padre', 'mia madre', 'mio figlio', 'mia figlia', 'mio fratello', 'mia sorella', 'mio cognato', 'mia cognata', 'mio suocero', 'mia suocera', 'mio zio', 'mia zia', 'il mio coinquilino', 'la mia coinquilina') ? 'famiglia'
        : L.ce(xa, 'non so chi', 'ignoti', 'sconosciuti hanno', 'da qualcuno', 'qualcuno ha', 'qualcuno mi', 'non ho visto chi') ? 'ignoto'
          : L.ce(xa, 'uno sconosciuto', 'una sconosciuta', 'degli sconosciuti', 'due sconosciuti', 'un tizio', 'un ragazzo', 'un uomo', 'una donna', 'un gruppo di') ? 'sconosciuto'
            : L.ce(xa, 'il mio vicino', 'la mia collega', 'il mio collega', 'mia collega', 'mio collega', 'la mia vicina', 'un vicino', 'una vicina', 'un collega', 'una collega', 'il mio capo', 'un conoscente', 'un amico', 'un\'amica', 'il mio amico', 'la mia amica') ? 'conoscente' : null;
    metti('autore', autore, 'Chi', AUTORI[autore]);
    if (L.ce(x, 'mio figlio di', 'mia figlia di', 'minorenne', 'ha 15 anni', 'ha 14 anni', 'ha 16 anni', 'ha 13 anni', 'ha 12 anni')) metti('persona', 'minore', 'Vittima', 'un minorenne');
    if (L.ce(x, 'e stato ammonito', 'e gia stato ammonito', 'ha gia avuto l\'ammonimento', 'ammonito dal questore')) metti('ammonito', true, 'Già ammonito', 'sì');

    // cosa è già stato fatto
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (parole, prima = 45, dopo = 15) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, prima, dopo)); if (d) usate.add(d.i); return d?.iso; };
    if (L.ce(x, 'avviso di archiviazione', 'richiesta di archiviazione', 'chiesto l\'archiviazione', 'vogliono archiviare', 'archiviare la')) {
      metti('presentata', true, 'Già presentata', 'sì');
      metti('avviso', true, 'Avviso di archiviazione', 'arrivato');
      const da = dataVicino(['archivia', 'avviso', 'notificat', 'arrivat']);
      if (da) metti('data_avviso', da, 'Avviso del', L.breve(da));
    } else if (L.ce(x, 'ho gia fatto denuncia', 'ho gia fatto la denuncia', 'ho gia sporto', 'ho gia presentato', 'ho fatto querela', 'ho fatto la querela', 'ho presentato querela', 'ho presentato la querela', 'ho denunciato', 'ho querelato', 'ho sporto denuncia', 'ho fatto denuncia', 'ho fatto la denuncia')) {
      metti('presentata', true, 'Già presentata', 'sì');
      const dp = dataVicino(['denuncia', 'querela', 'presentat', 'denunciat', 'querelat', 'sporto']);
      if (dp) metti('data_presentazione', dp, 'Presentata il', L.breve(dp));
    }
    const dc = dataVicino(['scoperto', 'accorto', 'accorta', 'saputo', 'visto', 'trovato', 'trovata', 'successo', 'rubat', 'truffat', 'aggredit', 'picchiat', 'minacciat', 'rigat', 'entrat', 'pubblicat', 'scritto', 'ho pagato', 'bonifico']) || date.find((d) => !usate.has(d.i))?.iso;
    if (dc) metti('data_conoscenza', dc, 'Saputo il', L.breve(dc));
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const parti = [r.fatto ? `Vuoi denunciare ${FATTI[r.fatto]}` : 'Vuoi presentare una denuncia o una querela'];
    if (r.autore && r.autore !== 'ignoto') parti.push(`da parte di ${AUTORI[r.autore]}`);
    if (r.autore === 'ignoto') parti.push('contro ignoti');
    return `${parti.join(' ')}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'fatto', tipo: 'scelta', testo: 'Che cosa è successo?', scelte: [['furto', 'Un furto'], ['truffa', 'Una truffa, anche online'], ['minacce', 'Minacce'], ['aggressione', 'Un\'aggressione'], ['danneggiamento', 'Mi hanno rovinato qualcosa'], ['diffamazione', 'Offese alla reputazione'], ['stalking', 'Mi perseguita']] },
    { id: 'furto_modo', quando: (r) => r.fatto === 'furto' },
    { id: 'ferite', quando: (r) => r.fatto === 'aggressione' },
    { id: 'data_conoscenza', testo: 'In che giorno hai saputo del fatto?', quando: (r) => Boolean(r.fatto) && r.fatto !== 'violenza_famiglia' && !r.presentata },
  ],

  async scoperte(r, L, c) {
    if (!r.fatto) return [];
    const { valutaDenuncia, FONTI } = await import('./regole.js');
    const e = valutaDenuncia(r, { oggi: c.oggi });
    const R = FONTI.regole;
    const out = [];
    const frasi = (t, n = 2) => (String(t || '').match(/[^.]+\./g) || []).slice(0, n).join('').trim();
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    if (e.violenza) out.push({ tono: 'info', titolo: 'Se sei in pericolo chiama il 112. Per violenza e stalking c\'è il 1522, gratuito e anonimo.', testo: frasi(R.numero1522.testo, 2), fonte: R.numero1522.norma.titolo });
    const p = e.procedibilita;
    const tono = e.verdetto.tono === 'si' ? 'si' : e.verdetto.tono === 'dato' ? 'info' : 'forse';
    const regola = { furto_casa: 'furto_casa', rapina: 'rapina', danno_civile: 'danno_civile', ingiuria: 'danno_civile', maltrattamenti: 'maltrattamenti' }[p.reato] || p.reato;
    out.push({ tono, titolo: punto(e.verdetto.titolo), testo: frasi(p.motivi[0] || e.verdetto.testo, 2), fonte: R[regola]?.norma.titolo || '' });
    const opp = e.scadenze.find((s) => s.tipo === 'opposizione');
    if (opp) out.push({ tono: opp.scaduta ? 'forse' : 'info', titolo: opp.scaduta ? `Il termine per l'opposizione all'archiviazione è finito il ${L.lungo(opp.data)}.` : `Puoi opporti all'archiviazione ${L.entro(opp.data)}.`, testo: R.opposizione.testo, fonte: R.archiviazione.norma.titolo });
    else if (p.esito && p.esito !== 'non_reato') out.push({ tono: 'info', titolo: 'Nella querela chiedi di essere avvisato se vogliono archiviare.', testo: frasi(R.archiviazione.testo, 1), fonte: R.archiviazione.norma.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['ieri mi hanno rigato la macchina parcheggiata sotto casa, non so chi e stato, voglio fare denuncia', { fatto: 'danneggiamento', danno_cosa: 'strada', autore: 'ignoto', data_conoscenza: 'AAAA-12-05' }],
    ['il 2 dicembre mi hanno rubato il portafoglio sull autobus senza che me ne accorgessi, devo fare denuncia ai carabinieri?', { fatto: 'furto', furto_modo: 'borseggio', data_conoscenza: 'AAAA-12-02' }],
    ['ho pagato 400 euro con bonifico per un telefono trovato su un annuncio online e non ho mai ricevuto niente, posso fare querela?', { fatto: 'truffa', truffa_tipo: 'raggiro' }],
    ['il mio ex mi perseguita da mesi, mi scrive di continuo e lo trovo sotto casa, ho paura', { fatto: 'stalking', autore: 'partner' }],
    ['una mia ex collega mi diffama in un gruppo facebook dal 10 ottobre, voglio querelarla', { fatto: 'diffamazione', diffamazione_tipo: 'altri', data_conoscenza: 'AAAA-10-10' }],
    ['sabato sera al bar uno sconosciuto mi ha dato un pugno, al pronto soccorso mi hanno dato una prognosi di 10 giorni', { fatto: 'aggressione', ferite: 'lievi', autore: 'sconosciuto' }],
    ['mi ha minacciato con un coltello il mio vicino, voglio denunciarlo', { fatto: 'minacce', minaccia_modo: true, autore: 'conoscente' }],
    ['ladri in casa il 28 novembre, hanno svaligiato l appartamento mentre eravamo fuori', { fatto: 'furto', furto_modo: 'casa', data_conoscenza: 'AAAA-11-28' }],
    ['mi e arrivato il 1 dicembre l avviso di richiesta di archiviazione della querela per truffa, come faccio opposizione?', { fatto: 'truffa', presentata: true, avviso: true, data_avviso: 'AAAA-12-01' }],
    ['mio marito mi maltratta da anni e ieri mi ha picchiata davanti ai bambini', { fatto: 'violenza_famiglia', autore: 'partner' }],
    ['il mio ex ha pubblicato le mie foto intime su un sito, cosa posso fare', { fatto: 'immagini', autore: 'partner' }],
  ],
};
