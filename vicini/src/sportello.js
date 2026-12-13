// «Raccontalo al Polpo» per Liti con i vicini: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const PROBLEMI = {
  rumori: 'rumori', odori: 'fumo o odori', alberi: 'alberi e siepi', costruzioni: 'una costruzione troppo vicina', vedute: 'finestre e balconi',
  infiltrazioni: 'infiltrazioni d\'acqua', animali: 'animali', telecamere: 'telecamere', confini: 'confini e passaggi', parcheggio: 'parcheggio',
};
const PIANTE = { alto_fusto: 'albero di alto fusto', non_alto_fusto: 'albero di non alto fusto', siepe_bassa: 'siepe o arbusto', siepe_ceduo: 'siepe tagliata al ceppo', siepe_robinia: 'siepe di robinie' };
const TONO = { si: 'si', forse: 'forse', no: 'info', dato: 'info', info: 'info' };
const PAROLA_NUMERO = 'un|una|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta';

/** Le misure in metri della frase: «1,20 metri», «80 cm», «un metro e mezzo», «2 m». */
function misure(x, L) {
  const out = [];
  for (const m of x.matchAll(new RegExp(` (\\d+(?:[.,]\\d+)?|${PAROLA_NUMERO}) ?(metri|metro|mt|m|centimetri|cm)( e mezzo)?(?= )`, 'g'))) {
    let n = L.numero(m[1].replace('.', ','));
    if (n === null) continue;
    if (/^c/.test(m[2])) n /= 100;
    if (m[3]) n += 0.5;
    out.push({ m: Math.round(n * 100) / 100, i: m.index });
  }
  return out;
}
const anniDa = (x, L, vicino = []) => {
  for (const m of x.matchAll(new RegExp(` (?:da|per|ormai|circa|piu di) (\\d{1,3}|${PAROLA_NUMERO}) anni`, 'g'))) {
    if (!vicino.length || L.vicino(x, m.index, vicino, 60, 30)) return L.numero(m[1]);
  }
  const m = x.match(new RegExp(` (\\d{1,3}|${PAROLA_NUMERO}) anni fa`));
  return m && (!vicino.length || L.vicino(x, m.index, vicino, 60, 30)) ? L.numero(m[1]) : null;
};

export default {
  strumento: 'vicini',
  nome: 'Liti con i vicini',
  chiave: 'vicini-v1',
  ancora: (r) => (r.provincia ? `provincia=${r.provincia}` : ''),
  parole: ['vicino di casa', 'vicini di casa', 'il mio vicino', 'la mia vicina', 'i miei vicini', 'del vicino', 'della vicina', 'dei vicini', 'il vicino ', 'la vicina ', 'i vicini ', 'vicino di sopra', 'vicini di sopra', 'quelli di sopra', 'confinante', 'dal confine', 'sul confine', 'al confine', 'siepe', ' siepi', 'alto fusto', 'rami che', 'le radici', 'abbaia', 'passo carrabile', 'passo carraio', 'servitu di passaggio', 'diritto di passaggio', 'il passaggio', 'veduta', 'affaccia sul mio', 'guarda nel mio', 'infiltrazion', 'schiamazz', 'fanno rumore', 'fa rumore', 'rumori molesti', ' tacchi', 'musica alta', 'disturbo della quiete', 'canna fumaria', 'barbecue'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // il problema: prima i casi più specifici, poi quelli più generali
    const ORDINE = [
      ['vedute', ['davanti alla mia finestra', 'davanti alle mie finestre']],
      ['telecamere', ['telecamer', 'videocamer', 'videosorveglianza', 'mi riprende', 'ci riprende', 'mi filma']],
      ['infiltrazioni', ['infiltrazion', 'macchie di umidita', 'macchia di umidita', 'muffa', 'acqua dal soffitto', 'gocciola', 'allagat', 'perdita d\'acqua', 'grondaia', 'grondaie', 'acqua piovana']],
      ['animali', [' cane ', ' cani ', 'gatto', 'gatti', 'abbai', ' gallo', 'galline', 'escrementi', 'deiezion', 'cacca', 'piccioni', 'alveari', 'animale', 'animali']],
      ['alberi', ['albero', 'alberi', 'siepe', ' siepi', ' rami', 'radici', 'cipress', ' pino', ' pini', ' noce', 'querc', 'pioppo', 'platano', 'alto fusto', 'bambu', 'robini', 'piante', 'pianta']],
      ['parcheggio', ['parchegg', 'passo carrabile', 'passo carraio', 'posto auto', 'la macchina davanti', "l'auto davanti", 'macchina nel', 'auto nel', 'lascia la macchina', "lascia l'auto"]],
      ['odori', ['puzza', 'odore', 'odori', 'fumo', 'barbecue', 'griglia', 'canna fumaria', 'camino', 'stufa', 'letame', 'esalazion']],
      ['rumori', ['rumor', 'musica', 'schiamazz', 'fanno rumore', 'fa rumore', 'rumori molesti', ' tacchi', 'musica alta', 'baccano', 'urla', 'tacchi', 'passi pesanti', 'trapano', 'feste', 'festa', 'condizionator', 'non riesco a dormire', 'non dormo', 'quiete']],
      ['costruzioni', ['costruit', 'costruzione', 'costruendo', 'costruire', 'sopraelev', 'ampliament', 'garage', 'tettoia', 'veranda', 'capanno', 'casetta', 'abuso edilizio']],
      ['vedute', ['finestra', 'finestre', 'balcone', 'terrazz', 'veduta', 'vedute', 'affaccia', 'lucernario']],
      ['confini', ['confine', 'confini', 'passaggio', 'servitu', 'stradina', 'viottolo', 'strada privata', 'paletti', 'picchetti', 'recinzione', 'intercluso', 'catast']],
    ];
    let problema = null;
    for (const [k, parole] of ORDINE) if (!problema && L.ce(x, ...parole)) problema = k;
    metti('problema', problema, 'Problema', PROBLEMI[problema]);

    const date = L.date(x, { oggi: c.oggi });
    const mis = misure(x, L);

    if (problema === 'rumori') {
      const f = L.opzione(x, [
        ['lavori', ['cantiere', 'lavori', 'trapano', 'martell', 'ristruttur']],
        ['attivita', [' bar ', ' pub ', 'locale', 'discoteca', 'ristorante', 'negozio', 'laboratorio', 'officina', 'falegnameria']],
        ['impianto', ['condizionator', 'climatizzator', 'pompa di calore', 'caldaia', 'compressore']],
        ['casa', ['musica', ' tv', 'televisione', 'passi', 'tacchi', 'feste', 'festa', 'urla', 'litig', 'bambini', 'lavatrice', 'mobili']],
      ]);
      metti('fonte_rumore', f, 'Da dove', { lavori: 'lavori o cantiere', attivita: 'un\'attività', impianto: 'un impianto', casa: 'la vita in casa' }[f]);
      const o = L.opzione(x, [['notte', ['notte', 'mezzanotte', 'dormire', 'dormo', 'di sera tardi', 'alle 2 ', 'alle 3 ', 'alle due', 'alle tre']], ['giorno', ['pomeriggio', 'di giorno', 'la mattina', 'mattino']]]);
      metti('orario_rumore', o, 'Quando', { notte: 'di notte', giorno: 'di giorno' }[o]);
    }

    if (problema === 'odori') {
      const f = L.opzione(x, [
        ['barbecue', ['barbecue', 'griglia', 'grigliat']],
        ['fumo_sigaretta', ['sigarett', 'fuma ', 'fumano']],
        ['camino', ['camino', 'stufa', 'canna fumaria', 'caminetto', 'pellet', 'legna']],
        ['attivita', ['ristorante', 'pizzeria', 'friggitoria', 'laboratorio', 'allevamento', 'officina']],
        ['rifiuti', ['rifiuti', 'spazzatura', 'letame', 'compost', 'concime']],
      ]);
      metti('fonte_odore', f, 'Da dove', { barbecue: 'barbecue', fumo_sigaretta: 'fumo di sigaretta', camino: 'camino o stufa', attivita: 'un\'attività', rifiuti: 'rifiuti o letame' }[f]);
    }

    if (problema === 'alberi') {
      const p = L.opzione(x, [
        ['pericolo', ['pericolant', 'rischia di cadere', 'puo cadere', 'potrebbe cadere', 'inclinat', 'pericolo']],
        ['rami', [' rami', 'sporgono', 'sporge', 'invadono il mio', 'invade il mio']],
        ['radici', ['radici']],
        ['frutti_foglie', ['foglie', 'frutti', 'aghi', 'pigne', 'resina']],
        ['distanza', ['distanza', 'dal confine', 'vicino al confine', 'sul confine', 'troppo vicin', 'piantato', 'piantata', 'piantati']],
      ]);
      metti('problema_albero', p || (mis.length ? 'distanza' : null), 'Cosa non va', { pericolo: 'rischia di cadere', rami: 'i rami sporgono', radici: 'le radici', frutti_foglie: 'foglie e frutti', distanza: 'la distanza dal confine' }[p || (mis.length ? 'distanza' : null)]);
      if (r.problema_albero === 'distanza') {
        const t = L.opzione(x, [
          ['siepe_robinia', ['robini', 'acacia']],
          ['siepe_ceduo', ['ontano']],
          ['alto_fusto', ['alto fusto', 'cipress', ' pino ', ' pini ', ' noce ', 'querc', 'pioppo', 'platano', ' olmo', 'castagno', 'abete', 'cedro', 'magnolia', 'tiglio', 'palma']],
          ['non_alto_fusto', ['non alto fusto']],
          ['siepe_bassa', ['siepe', ' siepi', 'arbust', ' vite ', ' viti ', 'alloro', 'lauro', 'bosso', 'fotinia', 'pitosforo']],
        ]);
        const tipo = L.ce(x, 'non alto fusto') ? 'non_alto_fusto' : t;
        metti('tipo_pianta', tipo, 'Pianta', PIANTE[tipo]);
        const d = mis[0];
        metti('distanza_pianta', d?.m, 'Distanza dal confine', d && `${String(d.m).replace('.', ',')} m`);
        const muro = L.siNo(x, ['muro di confine', 'muro divisorio', 'un muro sul confine', "c'e un muro"], ['senza muro', "non c'e un muro", "non c'e muro", 'nessun muro']);
        metti('muro_confine', muro === null ? undefined : muro, 'Muro sul confine', muro ? 'sì' : 'no');
        const a = anniDa(x, L, ['piantat', 'albero', 'siepe', 'pianta', ' c\'e ', 'cresciut']);
        metti('anni_pianta', a, 'Da quanti anni', a && `${a} anni`);
      }
    }

    if (problema === 'costruzioni') {
      const d = mis[0];
      metti('distanza_costruzione', d?.m, 'Distanza', d && `${String(d.m).replace('.', ',')} m`);
      const s = L.opzione(x, [['in_corso', ['sta costruendo', 'stanno costruendo', 'lavori in corso', 'cantiere', 'stanno facendo', 'sta facendo', 'ha iniziato', 'hanno iniziato', 'sta alzando', 'stanno alzando']], ['finiti', ['ha costruito', 'hanno costruito', 'ha finito', 'hanno finito', 'terminat', 'ha fatto', 'hanno fatto']]]);
      metti('lavori_stato', s, 'Lavori', { in_corso: 'in corso', finiti: 'finiti' }[s]);
      if (s === 'in_corso') {
        const di = date.find((d) => L.vicino(x, d.i, ['inizi', 'cominciat', 'partit', 'dal ', 'da ']))?.iso || date[0]?.iso;
        metti('data_inizio_lavori', di, 'Inizio lavori', di && L.breve(di));
      }
    }

    if (problema === 'vedute') {
      const t = L.opzione(x, [
        ['costruzione_davanti', ['davanti alla mia finestra', 'davanti alle mie finestre']],
        ['veduta_laterale', ['di lato', 'laterale', 'obliqu', 'di sbieco']],
        ['luce', ['lucernario', 'solo luce', 'finestrella', 'bocca di lupo']],
        ['veduta_diretta', ['balcone', 'terrazz', 'finestra', 'finestre', 'affaccia', 'veduta']],
      ]);
      metti('tipo_apertura', t, 'Apertura', { costruzione_davanti: 'costruzione davanti alla tua finestra', veduta_laterale: 'veduta laterale', luce: 'luce', veduta_diretta: 'finestra o balcone di fronte' }[t]);
      const d = mis[0];
      if (t !== 'luce') metti('distanza_apertura', d?.m, 'Distanza', d && `${String(d.m).replace('.', ',')} m`);
      if (L.ce(x, 'strada pubblica', 'via pubblica')) metti('via_pubblica', true, 'In mezzo', 'una via pubblica');
    }

    if (problema === 'infiltrazioni') {
      const p = L.opzione(x, [
        ['tetto_vicino', ['tetto del vicino', 'grondaia', 'grondaie', 'pluvial', 'acqua piovana']],
        ['parti_comuni', ['dal tetto', 'lastrico', 'facciata', 'colonna', 'terrazzo condominiale', 'parti comuni']],
        ['terreno', ['dal terreno', 'dal giardino', 'dal suo terreno', 'dal fondo', 'terreno piu alto', 'scende dal']],
        ['piano_sopra', ['di sopra', 'sopra di me', 'appartamento sopra', 'piano superiore', 'bagno', 'lavatrice', 'tubo', 'accanto']],
      ]);
      metti('provenienza', p, 'Da dove', { tetto_vicino: 'tetto o grondaie del vicino', parti_comuni: 'parti comuni', terreno: 'il terreno vicino', piano_sopra: 'l\'appartamento di sopra' }[p]);
      const d = date[0]?.iso;
      metti('data_danno', d, 'Danno visto il', d && L.breve(d));
      const e = L.soldi(x)[0];
      metti('importo_danno', e?.euro, 'Danno', e && L.euro(e.euro));
      if (L.ce(x, 'peggiora', 'sempre piu', 'crolla', 'pericolo', 'corto circuito', 'cade l\'intonaco', 'cade il soffitto')) metti('urgenza', true, 'Urgenza', 'il danno peggiora');
    }

    if (problema === 'animali') {
      const p = L.opzione(x, [
        ['aggressivo', ['aggressiv', 'morso', 'morde', 'ringhia', 'attacca', 'azzannat']],
        ['danni', ['danni', 'danneggiat', 'ha rotto', 'ha ucciso', 'ha mangiato', 'distrutto']],
        ['abbaia', ['abbai', 'ulula', ' canta', 'miagol', 'latra', 'chiocci', 'rumore']],
        ['deiezioni', ['escrementi', 'cacca', 'pipi', 'sporca', 'deiezion', 'i bisogni', 'sporcizia']],
        ['odori_animali', ['puzza', 'odore']],
      ]);
      metti('problema_animale', p, 'Problema', { aggressivo: 'è aggressivo', danni: 'ha fatto danni', abbaia: 'abbaia o fa rumore', deiezioni: 'sporca', odori_animali: 'odori' }[p]);
      if (['aggressivo', 'danni'].includes(p)) {
        const d = date[0]?.iso;
        metti('data_fatto', d, 'Quando', d && L.breve(d));
        const e = L.soldi(x)[0];
        metti('importo_danno_animale', e?.euro, 'Danno', e && L.euro(e.euro));
      }
    }

    if (problema === 'telecamere') {
      const i = L.opzione(x, [
        ['comuni', ['pianerottol', 'le scale', 'cortile comune', 'parti comuni', 'androne', 'ingresso del palazzo', 'cortile condominiale']],
        ['strada', ['la strada', 'marciapiede', 'via pubblica']],
        ['casa_tua', ['casa mia', 'mio giardino', 'mie finestre', 'mia finestra', 'dentro casa', 'mio cortile', 'mio terrazzo', 'mio balcone', 'mia proprieta', 'nel mio', 'nella mia', 'da me']],
      ]);
      metti('inquadra', i, 'Inquadra', { comuni: 'le parti comuni', strada: 'la strada', casa_tua: 'casa tua' }[i]);
    }

    if (problema === 'confini') {
      const p = L.opzione(x, [
        ['passaggio_chiuso', ['ha chiuso', 'hanno chiuso', 'chiuso con', 'chiuso il passaggio', 'chiuso il viottolo', 'chiuso la stradina', 'chiuso la strada', 'messo un cancello', 'lucchetto', 'chiuso il cancello', 'sbarrato', 'bloccato il passaggio', 'non mi fa piu passare', 'non mi lascia passare']],
        ['passaggio_serve', ['non ho accesso', 'senza accesso', 'intercluso', 'non ho uscita', 'non ho una strada', 'non riesco ad arrivare']],
        ['occupato', ['occupato', 'spostato il confine', 'spostato la recinzione', 'si e preso', 'invaso', 'sconfinat', 'costruito sul mio', 'recinzione sul mio']],
        ['termini', ['termini', 'paletti', 'picchetti', 'cippi', 'segni del confine']],
        ['passaggio_aggravato', ['passa con il trattore', 'passa con i camion', 'passa con la macchina', 'allargato il passaggio', 'ostacol', 'parcheggia nel passaggio']],
        ['incerto', ['dove passa il confine', 'confine incerto', 'non si sa dove', 'geometra', 'catast', 'mappa']],
      ]);
      metti('problema_confine', p, 'Problema', { passaggio_chiuso: 'un passaggio chiuso', passaggio_serve: 'ti serve un passaggio', occupato: 'terreno occupato', termini: 'termini spariti', passaggio_aggravato: 'passaggio usato male', incerto: 'confine incerto' }[p]);
      if (['passaggio_chiuso', 'occupato'].includes(p)) {
        const d = date[0]?.iso;
        metti('data_fatto', d, 'Quando', d && L.breve(d));
      }
      if (['passaggio_chiuso', 'passaggio_aggravato'].includes(p)) {
        const a = anniDa(x, L);
        metti('anni_uso', a, 'Lo usi da', a && `${a} anni`);
        if (L.ce(x, 'viottolo', 'stradina', 'strada', 'cancello', 'sentiero', 'vialetto')) metti('opere_visibili', true, 'Opere visibili', 'sì');
      }
    }

    if (problema === 'parcheggio') {
      const d = L.opzione(x, [
        ['passo_carrabile', ['passo carrabile', 'passo carraio', 'davanti al cancello', 'davanti al garage', 'davanti al mio cancello', 'davanti al box', 'davanti al mio box', 'davanti al mio garage']],
        ['cortile_comune', ['cortile comune', 'cortile condominiale', 'cortile del condominio', 'area comune', 'cortile in comune']],
        ['passaggio', ['nel passaggio', 'sulla stradina', 'strada privata', 'servitu']],
        ['cortile_tuo', ['mio cortile', 'mio giardino', 'mia proprieta', 'mio terreno', 'mio vialetto', 'nel mio']],
      ]);
      metti('dove_parcheggio', d, 'Dove', { passo_carrabile: 'davanti al passo carrabile', cortile_comune: 'nel cortile comune', passaggio: 'in un passaggio', cortile_tuo: 'nel tuo cortile' }[d]);
      if (d === 'cortile_tuo') { const dd = date[0]?.iso; metti('data_fatto', dd, 'Da quando', dd && L.breve(dd)); }
    }

    // in condominio o case separate
    if (problema && !['costruzioni', 'confini'].includes(problema)) {
      const cond = L.siNo(x, ['condominio', 'palazzo', 'pianerottol', 'stessa scala', 'stesso stabile', 'di sopra', 'di sotto', 'appartamento'], ['villetta', 'casa indipendente', 'villette', 'in campagna', 'bifamiliare']);
      metti('condominio', cond === null ? undefined : cond, 'Condominio', cond ? 'sì' : 'no, case separate');
    }

    // cosa è già stato fatto
    const f = L.opzione(x, [
      ['mediazione_fallita', ['mediazione e fallita', 'mediazione senza accordo', 'mediazione e andata male', 'mediazione non e andata']],
      ['mediazione', ['ho depositato la mediazione', 'ho chiesto la mediazione', 'ho avviato la mediazione', 'siamo in mediazione']],
      ['esposto', ['ho fatto un esposto', 'ho fatto esposto', 'ho chiamato i vigili', 'ho chiamato la polizia locale', 'ho chiamato i carabinieri']],
      ['diffida', ['ho mandato una diffida', 'gli ho mandato una diffida', 'ho fatto una diffida', 'mandato la diffida', 'diffidato']],
      ['lettera', ['gli ho scritto', 'le ho scritto', 'ho scritto una lettera', 'ho mandato una lettera', 'ho lasciato un biglietto']],
      ['parlato', ['gia parlato', 'ho parlato', 'parlato con', 'gli ho detto', 'le ho detto', 'abbiamo parlato', 'ho provato a parlare', 'ho chiesto', 'gliel\'ho detto', 'gliel ho detto']],
    ]);
    if (problema) metti('fatto', f, 'Hai già', { mediazione_fallita: 'fatto la mediazione, senza accordo', mediazione: 'avviato la mediazione', esposto: 'fatto un esposto', diffida: 'mandato una diffida', lettera: 'scritto una lettera', parlato: 'parlato con il vicino' }[f]);

    // la provincia, per gli organismi di mediazione: solo la sigla del Comune nominato
    const cm = c.comuni[0];
    if (cm && problema) metti('provincia', cm.sigla, 'Provincia', `${cm.nome} (${cm.sigla})`);
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const t = {
      rumori: 'Il vicino fa rumore.', odori: 'Arrivano fumo o odori dal vicino.', costruzioni: 'Il vicino costruisce troppo vicino.',
      vedute: 'Una finestra o un balcone del vicino guarda su di te.', infiltrazioni: 'Ti arriva acqua dal vicino.', animali: 'Un problema con gli animali del vicino.',
      telecamere: 'Una telecamera del vicino riprende verso di te.', confini: 'Un problema di confini o di passaggio.', parcheggio: 'Un problema di parcheggio con il vicino.',
      alberi: r.problema_albero === 'rami' ? 'I rami del vicino sporgono da te.' : r.problema_albero === 'radici' ? 'Le radici del vicino entrano nel tuo terreno.' : 'Un albero o una siepe del vicino.',
    }[r.problema];
    return t || 'Una lite con il vicino.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'problema', quando: (r) => !r.problema },
    { id: 'problema_albero', quando: (r) => r.problema === 'alberi' },
    { id: 'tipo_pianta', quando: (r) => r.problema === 'alberi' && r.problema_albero === 'distanza' },
    { id: 'distanza_pianta', testo: 'A quanti metri dal confine è la base del tronco?', segnaposto: 'es. 1,20', quando: (r) => r.problema === 'alberi' && r.problema_albero === 'distanza' },
    { id: 'distanza_costruzione', testo: 'A quanti metri è la costruzione del vicino dalla tua?', segnaposto: 'es. 2,40', quando: (r) => r.problema === 'costruzioni' },
    { id: 'lavori_stato', quando: (r) => r.problema === 'costruzioni' },
    { id: 'tipo_apertura', quando: (r) => r.problema === 'vedute' },
    { id: 'distanza_apertura', testo: 'Quanti metri ci sono tra il confine e la finestra o il balcone?', segnaposto: 'es. 1,10', quando: (r) => r.problema === 'vedute' && r.tipo_apertura && r.tipo_apertura !== 'luce' },
    { id: 'provenienza', quando: (r) => r.problema === 'infiltrazioni' },
    { id: 'problema_animale', quando: (r) => r.problema === 'animali' },
    { id: 'inquadra', quando: (r) => r.problema === 'telecamere' },
    { id: 'problema_confine', quando: (r) => r.problema === 'confini' },
    { id: 'dove_parcheggio', quando: (r) => r.problema === 'parcheggio' },
    { id: 'fonte_rumore', quando: (r) => r.problema === 'rumori' },
    { id: 'fonte_odore', quando: (r) => r.problema === 'odori' },
    { id: 'provincia', tipo: 'comune', testo: 'In quale Comune si trova la casa? Ti mostro gli organismi di mediazione della provincia.', quando: (r) => !!r.problema && !r.provincia && !['telecamere', 'parcheggio'].includes(r.problema), imposta: (r, comune) => { r.provincia = comune.sigla; } },
  ],

  async scoperte(r, L, c) {
    if (!r.problema) return [];
    const { valutaVicini } = await import('./regole.js');
    const e = valutaVicini(r, { oggi: c.oggi });
    const out = [];
    const v = e.verdetto;
    const fonteV = e.misura?.fonti?.[0]?.titolo || e.legge[0]?.fonte?.titolo || '';
    if (v && v.tono !== 'dato') out.push({ tono: TONO[v.tono] || 'info', titolo: `${v.titolo}.`, testo: v.testo.split(/(?<=\.) /)[0], fonte: fonteV });
    const s = e.scadenze.find((x) => !x.scaduta);
    if (s) out.push({ tono: 'forse', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.giorniMancanti <= 365 ? `Mancano ${s.giorniMancanti} giorni.` : s.testo, fonte: s.fonte?.titolo || '' });
    const m = e.mediazione;
    if (m?.obbligatoria === 'si' && out.length < 3) out.push({ tono: 'info', titolo: 'Prima della causa serve la mediazione.', testo: 'Con un avvocato, presso un organismo della provincia dove si trova la casa: lo strumento ti mostra quelli iscritti al registro.', fonte: m.fonti[0]?.titolo || '' });
    else if (e.giudice?.chi === 'giudice_pace' && out.length < 3) out.push({ tono: 'info', titolo: 'Decide il giudice di pace.', testo: e.giudice.testo, fonte: e.giudice.fonti[0]?.titolo || '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['il mio vicino ha piantato un cipresso a 1,20 metri dal confine', { problema: 'alberi', problema_albero: 'distanza', tipo_pianta: 'alto_fusto', distanza_pianta: 1.2 }],
    ['i rami del noce della vicina sporgono nel mio giardino e cadono le foglie', { problema: 'alberi', problema_albero: 'rami' }],
    ['il cane dei vicini abbaia tutta la notte e non riesco a dormire, gli ho gia parlato', { problema: 'animali', problema_animale: 'abbaia', fatto: 'parlato' }],
    ['quelli di sopra fanno rumore con i tacchi fino a mezzanotte, siamo in condominio a Torino', { problema: 'rumori', fonte_rumore: 'casa', orario_rumore: 'notte', condominio: true, provincia: 'TO' }],
    ['ho le macchie di umidita sul soffitto per una infiltrazione dal bagno del vicino di sopra, danno da 2.500 euro', { problema: 'infiltrazioni', provenienza: 'piano_sopra', importo_danno: 2500 }],
    ['il vicino sta costruendo un garage a 2 metri dalla mia casa, i lavori sono iniziati il 10 settembre', { problema: 'costruzioni', distanza_costruzione: 2, lavori_stato: 'in_corso', data_inizio_lavori: 'AAAA-09-10' }],
    ['il vicino ha fatto un balcone che si affaccia sul mio giardino a 90 cm dal confine', { problema: 'vedute', tipo_apertura: 'veduta_diretta', distanza_apertura: 0.9 }],
    ['il mio vicino ha messo una telecamera che inquadra il mio giardino', { problema: 'telecamere', inquadra: 'casa_tua' }],
    ['il vicino di casa ha chiuso con un cancello il viottolo che uso da 25 anni per arrivare al mio campo', { problema: 'confini', problema_confine: 'passaggio_chiuso', anni_uso: 25, opere_visibili: true }],
    ['un vicino parcheggia sempre davanti al mio passo carrabile', { problema: 'parcheggio', dove_parcheggio: 'passo_carrabile' }],
    ['il fumo del barbecue dei vicini mi entra in casa ogni domenica', { problema: 'odori', fonte_odore: 'barbecue' }],
    ['la siepe di alloro del vicino e a 30 centimetri dal confine, a Lecce', { problema: 'alberi', tipo_pianta: 'siepe_bassa', distanza_pianta: 0.3, provincia: 'LE' }],
  ],
};
