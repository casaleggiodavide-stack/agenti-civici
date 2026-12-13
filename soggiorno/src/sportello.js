// «Raccontalo al Polpo» per Permesso di soggiorno e cittadinanza: dalla frase della persona
// alle risposte del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico:
// le regole si caricano solo per le scoperte. Mai nome, data di nascita, numero del documento.

const PAESI_UE = ['rumen', 'romen', 'polacc', 'bulgar', 'francese', 'tedesc', 'spagnol', 'portoghes', 'grec', 'croat', 'sloven', 'slovacc', 'ungherese', 'lituan', 'lettone', 'estone', 'cec', 'olandese', 'belga', 'austriac', 'irlandese', 'svedese', 'danese', 'finlandese', 'maltese', 'cipriot', 'lussemburghese'];
const PAESI_FUORI = ['marocchin', 'albanes', 'cinese', 'ucrain', 'filippin', 'indian', 'bangladesh', 'bengalese', 'egizian', 'peruvian', 'senegalese', 'nigerian', 'pakistan', 'tunisin', 'brasilian', 'ecuador', 'moldav', 'srilank', 'ghanese', 'kosovar', 'serb', 'macedone', 'russ', 'georgian', 'colombian', 'argentin', 'venezuelan', 'algerin', 'ivorian', 'gambian', 'malian', 'eritre', 'somal', 'afghan', 'iranian', 'turc', 'cubano', 'cubana', 'dominican', 'salvadoregn', 'boliviano', 'boliviana'];
const SCADE = ['scade', 'scadra', 'in scadenza', 'scadenza'];
const SCADUTO = ['scaduto', 'e scaduta', 'scaduta'];
const NUMERO = '(\\d+|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|venti)';

export default {
  strumento: 'soggiorno',
  nome: 'Permesso di soggiorno e cittadinanza',
  chiave: 'soggiorno-v1',
  parole: [
    'permesso di soggiorno', 'permesso scade', 'permesso scaduto', 'permesso e scaduto', 'rinnovo del permesso', 'rinnovare il permesso', 'rinnovo permesso', 'rinnovo del soggiorno',
    'kit postale', 'kit giallo', 'sportello amico', 'cedolino', 'ricevuta delle poste', 'ricevuta di poste', 'ricevuta del rinnovo', 'impronte in questura', 'appuntamento in questura', 'questura non', 'questura per il permesso', 'non mi da il permesso', 'non mi danno il permesso', 'non mi rinnovano il permesso', 'non mi hanno rinnovato il permesso',
    'carta di soggiorno', 'permesso ue', 'soggiornanti di lungo periodo', 'soggiornante di lungo periodo', 'permesso di lungo periodo', 'lungo soggiornant', 'permesso illimitato',
    'cittadinanza italiana', 'diventare italian', 'chiedere la cittadinanza', 'domanda di cittadinanza', 'pratica di cittadinanza', 'cittadinanza per matrimonio', 'cittadinanza per residenza', 'giuramento',
    'ricongiungimento', 'fare il ricongiungimento', 'ricongiungimento per', 'ricongiungimento familiare', 'ricongiungere', 'far venire mia moglie', 'far venire mio marito', 'far venire i miei', 'far venire la mia famiglia', 'portare in italia', 'nulla osta al',
    'idoneita alloggiativa', 'test di italiano', 'test di lingua', 'livello b1', 'certificato b1', 'certificato a2', 'extracomunitar', 'sono straniero', 'sono straniera', 'cittadino straniero', 'cittadina straniera',
  ],
  peso: 1.2,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null) return; r[id] = v; g.push({ etichetta, valore: String(valore ?? v), campi: [id] }); };
    const oggi = c.oggi;
    const anniFa = (n) => L.iso(L.piuMesi(L.oggiDi(oggi), -12 * n));

    // da dove viene
    const origine = L.ce(x, 'apolide') ? 'apolide'
      : L.ce(x, 'sono rifugiat', 'status di rifugiato', 'riconosciuto rifugiato', 'riconosciuta rifugiata') ? 'rifugiato'
      : L.ce(x, 'cittadino europeo', 'cittadina europea', 'comunitari') && !L.ce(x, 'extracomunitar') ? 'ue'
      : PAESI_UE.some((p) => x.includes(` sono ${p}`)) ? 'ue'
      : L.ce(x, 'extracomunitar', 'permesso di soggiorno', 'carta di soggiorno', 'permesso ue', 'questura', 'kit postale', 'ricongiungimento') || PAESI_FUORI.some((p) => x.includes(` sono ${p}`)) ? 'extra_ue' : null;
    metti('origine', origine || undefined, 'Cittadinanza', { ue: 'Paese dell\'UE', extra_ue: 'Paese fuori dall\'UE', apolide: 'apolide', rifugiato: 'rifugiato' }[origine]);
    metti('eta', L.eta(x) ?? undefined, 'Età', `${L.eta(x)} anni`);
    if (L.ce(x, 'sono nato in italia', 'sono nata in italia', 'nato in italia', 'nata in italia')) metti('nato_italia', true, 'Nato in Italia', 'sì');
    if (L.ce(x, 'nonno italiano', 'nonna italiana', 'padre italiano', 'madre italiana', 'bisnonno', 'origini italiane', 'discendenza')) metti('discendente', true, 'Genitore o nonno italiano', 'sì');

    // che documento ha
    const titolo = L.ce(x, 'ho la carta di soggiorno', 'ho la carta ', 'con la carta di soggiorno', 'ho il permesso ue', 'ho il permesso di lungo periodo', 'ho il permesso di soggiorno ue', 'ho il lungo periodo', 'sono lungo soggiornant', 'ho il permesso illimitato', 'ho un permesso illimitato') ? 'lungo'
      : L.ce(x, 'ricevuta', 'cedolino', 'ho fatto il rinnovo', 'ho chiesto il rinnovo', 'ho presentato il rinnovo', 'ho spedito il kit', 'aspetto il permesso', 'aspetto il rinnovo', 'in attesa del rinnovo', 'in attesa del permesso') ? 'ricevuta'
      : L.ce(x, 'appena arrivat', 'sono arrivato con il visto', 'sono arrivata con il visto', 'entrato con il visto', 'entrata con il visto') ? 'nessuno'
      : L.ce(x, 'permesso di soggiorno', ' permesso ', 'rinnovo del soggiorno') && origine !== 'ue' ? 'permesso' : null;
    metti('titolo', titolo || undefined, 'Documento', { lungo: 'permesso UE di lungo periodo', ricevuta: 'ricevuta del rinnovo', nessuno: 'solo il visto', permesso: 'permesso di soggiorno' }[titolo]);

    if (titolo && titolo !== 'lungo') {
      const motivo = L.opzione(x, [
        ['richiesta_asilo', ['richiesta di asilo', 'richiedente asilo', 'domanda di asilo']],
        ['protezione_int', ['asilo politico', 'protezione sussidiaria', 'protezione internazionale', 'rifugiat']],
        ['speciale', ['protezione speciale', 'casi speciali']],
        ['attesa', ['attesa occupazione']],
        ['lavoro_aut', ['lavoro autonomo', 'partita iva']],
        ['famiglia', ['motivi familiari', 'motivi di famiglia', 'per famiglia', 'coesione familiare']],
        ['studio', ['per studio', 'motivi di studio', 'studente', 'studentessa']],
        ['cure', ['cure mediche']],
        ['lavoro_sub', ['per lavoro', 'lavoro subordinato', 'motivi di lavoro', 'sono dipendente', 'contratto a tempo', 'lavoro come']],
      ]);
      metti('motivo', motivo || undefined, 'Motivo', { richiesta_asilo: 'richiesta di asilo', protezione_int: 'protezione internazionale', speciale: 'protezione speciale', attesa: 'attesa occupazione', lavoro_aut: 'lavoro autonomo', famiglia: 'famiglia', studio: 'studio', cure: 'cure mediche', lavoro_sub: 'lavoro subordinato' }[motivo]);
    }

    // le date
    const tutte = L.date(x, { oggi });
    const avanti = L.date(x, { oggi, futuro: true });
    if (titolo === 'permesso' || titolo === 'ricevuta') {
      const scaduto = L.ce(x, ...SCADUTO);
      const sc = (scaduto ? tutte : avanti).find((d) => L.vicino(x, d.i, [...SCADE, ...SCADUTO], 30, 25));
      // «scade il 15 marzo» detto a dicembre è il marzo che viene
      const iso = sc && !scaduto && sc.iso < L.iso(L.oggiDi(oggi)) && !/\d{4}/.test(L.intorno(x, sc.i, 0, 25)) ? L.iso(L.piuMesi(sc.iso, 12)) : sc?.iso;
      metti('scadenza', iso, 'Scadenza', iso && L.lungo(iso));
    }
    if (titolo === 'ricevuta') {
      const ric = tutte.find((d) => L.vicino(x, d.i, ['ricevuta', 'consegnat', 'spedit', 'presentat', 'fatto il rinnovo', 'chiesto il rinnovo', 'alle poste'], 40, 20) && d.iso !== r.scadenza);
      let iso = ric?.iso;
      const m = x.match(new RegExp(` (?:aspetto|attendo|sto aspettando)(?: il permesso| il rinnovo| la risposta)? da ${NUMERO} mes[ei]`));
      if (!iso && m) iso = L.iso(L.piuMesi(L.oggiDi(oggi), -L.numero(m[1])));
      metti('data_ricevuta', iso, 'Domanda di rinnovo', iso && `${ric ? '' : 'circa '}${L.lungo(iso)}`);
    }
    if (titolo === 'nessuno') {
      const ing = tutte.find((d) => L.vicino(x, d.i, ['arrivat', 'entrat', 'ingresso'], 40, 20));
      metti('data_ingresso', ing?.iso, 'Ingresso in Italia', ing && L.lungo(ing.iso));
    }

    // da quanto tempo vive in Italia
    const anni = x.match(new RegExp(` (?:vivo|sono|abito|sto|risiedo|residente)(?: qui| regolarmente)?(?: in italia)? da ${NUMERO} anni`)) || x.match(new RegExp(` in italia da ${NUMERO} anni`));
    const dal = x.match(/ (?:in italia|vivo qui|vivo in italia|residente|residenza) dal (\d{4})(?= )/);
    if (anni) {
      const n = L.numero(anni[1]);
      if (n > 0 && n < 80) { metti('inizio_residenza', anniFa(n), 'In Italia da', `circa ${n} ${n === 1 ? 'anno' : 'anni'}`); if (origine !== 'ue') { r.inizio_permesso = r.inizio_residenza; g[g.length - 1].campi.push('inizio_permesso'); } }
    } else if (dal && +dal[1] > 1950 && +dal[1] <= +String(oggi).slice(0, 4)) {
      metti('inizio_residenza', `${dal[1]}-12-31`, 'In Italia dal', `${dal[1]} (conto dalla fine dell'anno)`);
      if (origine !== 'ue') { r.inizio_permesso = r.inizio_residenza; g[g.length - 1].campi.push('inizio_permesso'); }
    }

    // matrimonio con un cittadino italiano
    if (L.ce(x, 'sposato con un\'italiana', 'sposato con una italiana', 'sposata con un italiano', 'sposato con una cittadina italiana', 'sposata con un cittadino italiano', 'mio marito e italiano', 'mia moglie e italiana', 'moglie italiana', 'marito italiano', 'coniuge italiano', 'coniuge italiana')) {
      metti('sposato_italiano', true, 'Sposato con un cittadino italiano', 'sì');
      const dm = tutte.find((d) => L.vicino(x, d.i, ['sposat', 'matrimonio', 'nozze'], 40, 20));
      const da = x.match(new RegExp(` sposati da ${NUMERO} ann[oi]`));
      const anno = x.match(/ sposat[oaie] .{0,40}?dal (\d{4})(?= )/);
      const iso = dm?.iso || (da ? anniFa(L.numero(da[1])) : anno ? `${anno[1]}-12-31` : undefined);
      metti('data_matrimonio', iso, 'Matrimonio', iso && (dm ? L.lungo(iso) : anno && !da ? `${anno[1]} (conto dalla fine dell'anno)` : `circa ${L.lungo(iso)}`));
      if (L.ce(x, 'abbiamo un figlio', 'abbiamo una figlia', 'abbiamo due figli', 'abbiamo tre figli', 'abbiamo dei figli', 'nostro figlio', 'nostra figlia', 'nostri figli')) metti('figli_coppia', true, 'Figli della coppia', 'sì');
      else if (L.ce(x, 'non abbiamo figli', 'senza figli')) metti('figli_coppia', false, 'Figli della coppia', 'no');
    }

    // ricongiungimento: chi vuole far venire
    if (L.ce(x, 'ricongiung', 'far venire', 'portare in italia', 'portare qui', 'nulla osta al')) {
      let n = 0, adulti = false;
      if (L.ce(x, ' mia moglie', ' mio marito')) { n += 1; adulti = true; }
      if (L.ce(x, 'i miei genitori')) { n += 2; adulti = true; } else if (L.ce(x, ' mia madre', ' mia mamma', ' mio padre', ' mio papa')) { n += 1; adulti = true; }
      const figli = L.conta(x, 'figli');
      if (figli) n += figli; else if (L.ce(x, ' mio figlio', ' mia figlia')) n += 1;
      if (n > 0) { metti('ricongiungere', n, 'Familiari da far venire', n); metti('ricong_adulti', adulti, 'Coniuge o genitori', adulti ? 'sì' : 'no'); }
      if (L.ce(x, 'piccol', 'bambini', 'sotto i 14', 'meno di 14')) { const k = figli || 1; if (k >= 1) metti('ricong_sotto14', k, 'Figli sotto i 14 anni', k); }
    }

    // reddito annuo (solo se è chiaramente annuo: niente conti sugli stipendi mensili)
    const s = L.soldi(x).find((y) => L.vicino(x, y.i, ['reddito', 'guadagno', 'guadagniamo', 'all\'anno', 'l\'anno', 'annui', 'lordi', 'cud', 'certificazione unica', '730'], 30, 30) && !L.vicino(x, y.i, ['al mese', 'mensil'], 10, 25));
    if (s && s.euro >= 1000) metti('reddito', s.euro, 'Reddito annuo', L.euro(s.euro));

    // italiano
    const it = L.ce(x, ' b1', ' b2', ' c1') ? 'b1' : L.ce(x, ' a2') ? 'a2' : L.ce(x, 'non ho il certificato di italiano', 'non ho fatto il test', 'non ho il test', 'non parlo bene l\'italiano') ? 'no' : null;
    metti('italiano', it || undefined, 'Italiano', { b1: 'B1 o più', a2: 'A2', no: 'nessun certificato' }[it]);

    // una domanda che aspetta
    const aspetta = L.ce(x, 'aspetto', 'attendo', 'ferma', 'ancora niente', 'nessuna risposta', 'non mi rispondono', 'non risponde', 'sollecit', 'in ritardo', 'sono passati');
    const pratica = aspetta && L.ce(x, 'cittadinanza') ? (r.sposato_italiano ? 'cittadinanza_matrimonio' : 'cittadinanza_residenza')
      : aspetta && L.ce(x, 'nulla osta', 'ricongiung') ? 'ricongiungimento'
      : aspetta && titolo === 'ricevuta' ? 'rinnovo' : null;
    if (pratica) {
      metti('pratica', pratica, 'Domanda in attesa', { cittadinanza_matrimonio: 'cittadinanza per matrimonio', cittadinanza_residenza: 'cittadinanza per residenza', ricongiungimento: 'nulla osta al ricongiungimento', rinnovo: 'rinnovo del permesso' }[pratica]);
      const dd = pratica === 'rinnovo' ? (r.data_ricevuta ? { iso: r.data_ricevuta } : null) : tutte.find((d) => L.vicino(x, d.i, ['domanda', 'presentat', 'inviat', 'fatto la'], 40, 20));
      const m = x.match(new RegExp(` (?:da|dopo|sono passati) ${NUMERO} (anni|mesi)`));
      const iso = dd?.iso || (m ? L.iso(L.piuMesi(L.oggiDi(oggi), -L.numero(m[1]) * (m[2] === 'anni' ? 12 : 1))) : undefined);
      metti('data_domanda', iso, 'Domanda presentata', iso && `${dd ? '' : 'circa '}${L.lungo(iso)}`);
    }

    // la provincia, per la PEC della Prefettura: solo la sigla pubblica
    const com = (c.comuni || [])[0];
    if (com?.sigla) metti('provincia', com.sigla, 'Provincia', `${com.nome} (${com.sigla})`);
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    if (r.pratica) return 'Una domanda che aspetta risposta: calcolo il termine dell\'ufficio e preparo il sollecito.';
    if (r.titolo === 'permesso' && r.scadenza) return `Un permesso che scade il ${L.lungo(r.scadenza)}: calcolo quando rinnovarlo e quanto costa.`;
    if (r.titolo === 'ricevuta') return 'Hai chiesto il rinnovo: ti dico cosa puoi fare con la ricevuta e quando scade il termine della Questura.';
    if (r.ricongiungere) return `Vuoi far venire ${r.ricongiungere === 1 ? 'un familiare' : `${r.ricongiungere} familiari`}: calcolo il reddito che serve.`;
    if (r.sposato_italiano) return 'Sposato con un cittadino italiano: calcolo da quando puoi chiedere la cittadinanza.';
    return 'Ti dico scadenze, costi e requisiti per permesso, permesso UE e cittadinanza.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'titolo', testo: 'Che documento hai oggi?', quando: (r) => r.origine !== 'ue' },
    { id: 'scadenza', testo: 'Quando scade il permesso? Da lì calcolo il termine per il rinnovo.', quando: (r) => r.titolo === 'permesso' },
    { id: 'data_ricevuta', testo: 'In che giorno hai consegnato la domanda di rinnovo?', quando: (r) => r.titolo === 'ricevuta' },
    { id: 'inizio_residenza', testo: 'Da quando sei iscritto all\'anagrafe di un Comune italiano? Da lì calcolo gli anni per la cittadinanza.', quando: (r) => !['permesso', 'ricevuta', 'nessuno'].includes(r.titolo) || Boolean(r.sposato_italiano) },
  ],

  async scoperte(r, L, c) {
    const { valutaSoggiorno, FONTI } = await import('./regole.js');
    const e = valutaSoggiorno(r, { oggi: c.oggi });
    const tono = (t) => (t === 'si' ? 'si' : t === 'no' || t === 'forse' ? 'forse' : 'info');
    const out = [];
    if (e.pratica?.stato === 'scaduto') out.push({ tono: 'forse', titolo: `Il termine dell'ufficio è passato il ${L.lungo(e.pratica.termine)}.`, testo: 'Puoi mandare un sollecito e chiedere di vedere gli atti: le lettere sono pronte.', fonte: e.pratica.fonte.titolo });
    else if (e.pratica?.termine) out.push({ tono: 'info', titolo: `L'ufficio ha tempo fino al ${L.lungo(e.pratica.termine)}.`, testo: `${e.pratica.durata} dalla domanda.`, fonte: e.pratica.fonte.titolo });
    if (e.rinnovo && e.rinnovo.tono !== 'dato') out.push({ tono: tono(e.rinnovo.tono), titolo: `${e.rinnovo.titolo}.`, testo: e.rinnovo.costi.manca ? '' : `Con il kit postale costa ${L.euro(e.rinnovo.costi.totale)} in tutto.`, fonte: FONTI.rinnovo_termine.titolo });
    if (e.ricevuta) out.push({ tono: 'si', titolo: 'Con la ricevuta puoi restare in Italia e lavorare.', testo: 'Fino a una eventuale comunicazione contraria della Questura.', fonte: FONTI.ricevuta_lavoro.titolo });
    if (e.ricongiungimento?.minimo) out.push({ tono: 'info', titolo: `Per ${r.ricongiungere} ${r.ricongiungere === 1 ? 'familiare' : 'familiari'} servono almeno ${L.euro(e.ricongiungimento.minimo)} di reddito all'anno.`, testo: 'Assegno sociale 2026 più la metà per ogni familiare.', fonte: FONTI.ricong_reddito.titolo });
    for (const ci of e.cittadinanza) {
      if (!ci.quando || ci.id === 'nato_18') continue;
      const gia = ci.quando <= e.oggi;
      out.push({ tono: gia ? 'si' : 'info', titolo: gia ? `Hai gli anni per chiedere la ${ci.titolo.toLowerCase()}.` : `${ci.titolo}: puoi chiederla dal ${L.lungo(ci.quando)}.`, testo: 'Servono anche l\'italiano B1 e gli altri requisiti.', fonte: FONTI[ci.id === 'matrimonio' ? 'citt_matrimonio' : 'citt_residenza'].titolo });
    }
    if (e.lungo?.quando && r.titolo !== 'lungo') out.push({ tono: e.lungo.quando <= e.oggi ? 'si' : 'info', titolo: e.lungo.quando <= e.oggi ? 'Hai i cinque anni per il permesso UE di lungo periodo.' : `Permesso UE di lungo periodo: dal ${L.lungo(e.lungo.quando)}.`, testo: 'Vale dieci anni; servono anche reddito e italiano A2.', fonte: FONTI.lungo_requisiti.titolo });
    if (!out.length && r.origine === 'ue') out.push({ tono: 'info', titolo: 'Da cittadino dell\'Unione europea non ti serve il permesso di soggiorno.', testo: 'Ti iscrivi all\'anagrafe del Comune; dopo cinque anni hai il soggiorno permanente.', fonte: FONTI.ue_soggiorno.titolo });
    if (!out.length && r.sposato_italiano) out.push({ tono: 'info', titolo: `Servono ${r.figli_coppia ? 'un anno' : 'due anni'} di residenza legale in Italia dopo il matrimonio.`, testo: 'Dimmi da quando sei iscritto all\'anagrafe e calcolo il giorno.', fonte: FONTI.citt_matrimonio.titolo });
    if (!out.length && r.nato_italia) out.push({ tono: 'info', titolo: 'Chi è nato in Italia e ci ha vissuto regolarmente fino a 18 anni può diventare italiano con una dichiarazione.', testo: 'Va fatta in Comune entro un anno dai 18 anni.', fonte: FONTI.citt_nato_18.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['il mio permesso di soggiorno per lavoro scade il 15 marzo, quando devo fare il rinnovo e quanto costa il kit?', { titolo: 'permesso', motivo: 'lavoro_sub', scadenza: '2027-03-15' }],
    ['permesso scaduto il 20 novembre, non ho ancora fatto il rinnovo, cosa rischio?', { titolo: 'permesso', scadenza: 'AAAA-11-20' }],
    ['ho la ricevuta delle poste del rinnovo, aspetto il permesso da 5 mesi. posso andare in marocco a trovare mia madre?', { titolo: 'ricevuta', data_ricevuta: 'AAAA-07-06', pratica: 'rinnovo' }],
    ['sono albanese, vivo in italia da 11 anni e ho la carta di soggiorno. posso chiedere la cittadinanza italiana? ho il b1', { origine: 'extra_ue', titolo: 'lungo', italiano: 'b1' }],
    ['sono sposata con un italiano dal 2023, abbiamo un figlio, quando posso diventare italiana?', { sposato_italiano: true, figli_coppia: true, data_matrimonio: 'AAAA-12-31' }],
    ['vorrei fare il ricongiungimento per mia moglie e i miei due figli piccoli, guadagno 22.000 euro lordi all\'anno', { ricongiungere: 3, ricong_adulti: true, ricong_sotto14: 2, reddito: 22000 }],
    ['ho fatto la domanda di cittadinanza 3 anni fa e la pratica e ferma, nessuna risposta dalla prefettura di torino', { pratica: 'cittadinanza_residenza', data_domanda: 'AAAA-12-06', provincia: 'TO' }],
    ['quanto reddito serve per il permesso ue di lungo periodo? sono in italia da 6 anni con permesso per lavoro', { titolo: 'permesso', motivo: 'lavoro_sub' }],
    ['sono nata in italia da genitori marocchini, a 18 anni posso diventare italiana?', { nato_italia: true }],
    ['sono rumeno e vivo a milano da 5 anni, mi serve il permesso di soggiorno?', { origine: 'ue' }],
  ],
};
