// «Raccontalo al Polpo» per Fondare un'associazione: dalla frase del gruppo alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il Comune della sede passa con l'ancora #istat=… (solo il codice pubblico).

const SCOPO = { quartiere: 'quartiere', cultura: 'cultura e tempo libero', volontariato: 'volontariato', sport: 'sport dilettantistico', scuola: 'genitori di una scuola', altro: 'altro' };
const PER_CHI = { soci: 'soprattutto per i soci', altri: 'soprattutto per altre persone', tutti: 'per i soci e per tutti' };
const NUMERO = '\\d{1,3}|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta';
const FONTE_FORMA = { comitato: 'comitato', non_riconosciuta: 'non_riconosciuta', aps: 'aps', odv: 'odv', altro_ets: 'sezioni_runts', asd: 'asd_forma' };

export default {
  strumento: 'associazione',
  nome: 'Fondare un\'associazione',
  chiave: 'associazione-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: [
    'fondare un\'associazione', 'fondare una associazione', 'creare un\'associazione', 'creare una associazione', 'costituire un\'associazione', 'costituire una associazione',
    'aprire un\'associazione', 'aprire una associazione', 'fare un\'associazione', 'fare una associazione', 'nuova associazione', 'organizzarci in associazione',
    'associazione culturale', 'associazione di volontariato', 'organizzazione di volontariato', 'associazione sportiva', 'sportiva dilettantistica', 'promozione sociale',
    'associazione non riconosciuta', 'associazione riconosciuta', 'terzo settore', ' runts', ' asd ', ' aps ', ' odv ', ' una asd', ' una aps', ' una odv',
    'comitato di quartiere', 'comitato dei genitori', 'comitato genitori', 'associazione genitori', 'associazione dei genitori', 'comitato promotore',
    'statuto', 'atto costitutivo', 'soci fondatori', '5 per mille', 'cinque per mille', '5x1000', 'senza scopo di lucro', 'no profit', 'quota associativa', 'onlus',
  ],
  peso: 1,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const scopo = L.opzione(x, [
      ['sport', [' asd ', ' una asd', 'sportiva', 'sport ', 'calcio', 'pallavolo', 'volley', 'basket', 'pallacanestro', 'nuoto', 'tennis', 'atletica', 'ciclismo', 'rugby', 'scherma', 'arti marziali', 'squadra']],
      ['scuola', ['genitori', 'scuola', 'della classe', 'istituto comprensivo', 'asilo']],
      ['volontariato', ['volontariato', ' odv ', ' una odv', 'aiutare', 'anziani soli', 'senza tetto', 'senzatetto', 'famiglie in difficolta', 'protezione civile', 'spesa sospesa', 'banco alimentare', 'disabili']],
      ['quartiere', ['quartiere', 'comitato promotore', 'il parco', 'giardino', 'piazza', 'della via', 'di via ']],
      ['cultura', ['cultural', 'musica', 'concerti', 'teatro', 'cinema', 'lettura', 'libri', ' arte', 'coro', 'banda', 'fotografia', 'circolo']],
    ]);
    metti('scopo', scopo || undefined, 'Cosa volete fare', SCOPO[scopo]);

    const temporaneo = L.ce(x, 'raccogliere fondi per', 'raccolta fondi per', 'per organizzare la festa', 'per una festa', 'per la festa', 'solo per', 'per comprare', 'per costruire', 'per sistemare', 'per restaurare', 'una tantum', 'una volta sola', 'e poi chiudere');
    const stabile = L.ce(x, 'ogni anno', 'ogni settimana', 'tutto l\'anno', 'corsi', 'stabile', 'continuativ', 'a lungo', 'associazione');
    if (scopo !== 'sport') metti('durata', temporaneo ? 'temporaneo' : stabile ? 'stabile' : undefined, 'Per quanto', temporaneo ? 'un solo obiettivo' : 'un\'attività stabile');

    const perChi = L.ce(x, 'aperto a tutti', 'aperta a tutti', 'per tutti') ? 'tutti'
      : L.ce(x, 'aiutare', 'per gli anziani', 'agli anziani', 'per i poveri', 'famiglie in difficolta', 'chi ha bisogno', 'senza tetto', 'senzatetto', 'per i disabili', 'per il quartiere', 'per la citta') ? 'altri'
        : L.ce(x, 'tra di noi', 'per noi', 'tra amici', 'per i nostri figli', 'tra soci', 'per i soci') ? 'soci' : null;
    metti('beneficiari', perChi || undefined, 'Per chi', PER_CHI[perChi]);

    const m = x.match(new RegExp(` (${NUMERO}) (?:persone|amici|amiche|soci|socie|fondatori|genitori|volontari|di noi|famiglie)`)) || x.match(new RegExp(` siamo (?:in )?(${NUMERO})(?= )`));
    const persone = m ? L.numero(m[1]) : null;
    metti('persone', persone && persone > 0 && persone < 1000 ? persone : undefined, 'Persone', persone);

    if (L.ce(x, 'volontari', 'volontariato', 'senza paga', 'gratuitamente', 'gratis')) metti('volontari', true, 'Volontari', 'sì');
    const pagati = L.siNo(x, ['pagare', 'paghiamo', 'pagati', 'pagato', 'stipendio', 'compenso', 'compensi', 'assumere'], ['senza paga', 'nessuno pagato', 'non paghiamo nessuno']);
    if (pagati !== null) metti('pagati', pagati, 'Persone pagate', pagati ? 'sì' : 'no');
    if (L.ce(x, 'quota', 'quote', 'tessera')) metti('quote', true, 'Quota dei soci', 'sì');
    if (L.ce(x, 'eventi', 'evento', 'concerti', 'feste', 'cena', 'cene', ' bar ', 'vendere', 'vendita', 'mercatin', 'biglietti', 'sagra', 'torneo', 'tornei', 'spettacol')) metti('eventi', true, 'Eventi o vendite', 'sì');
    const s = L.soldi(x).find((y) => L.vicino(x, y.i, ['incass', 'ricav', 'guadagn', 'entrate', 'vendit'], 40, 30));
    if (s && r.eventi) metti('ricavi', s.euro, 'Incassi in un anno', L.euro(s.euro));
    if (L.ce(x, 'contributi', 'contributo', ' bando', ' bandi', 'convenzione', 'convenzioni', 'fondi pubblici', 'finanziament', 'soldi dal comune')) metti('contributi_pubblici', true, 'Contributi pubblici', 'sì');
    if (L.ce(x, '5 per mille', 'cinque per mille', '5x1000', '5 x 1000')) metti('cinque_mille', true, '5 per mille', 'sì');
    if (L.ce(x, 'personalita giuridica', 'con i nostri beni', 'con i miei beni', 'beni personali', 'responsabilita personale', 'rispondere di persona', 'rispondere personalmente')) metti('tutela', true, 'Tutela dei beni personali', 'sì');
    if (L.ce(x, 'federazione', 'ente di promozione sportiva', 'affiliat', 'affiliar', 'affiliazione', ' figc', ' fipav', ' uisp', ' csi ', ' aics')) metti('affiliazione', 'si', 'Affiliazione sportiva', 'sì');

    const d = L.date(x, { oggi: c.oggi, futuro: true }).find((y) => L.vicino(x, y.i, ['costituit', 'fondat', 'assemblea', 'firmato', 'firmiamo', 'nata', 'nato'], 40, 30));
    metti('data_costituzione', d?.iso, 'Costituzione', d && L.breve(d.iso));

    const cm = c.comuni[0];
    if (cm) {
      Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla, regione: cm.regione });
      g.push({ etichetta: 'Sede', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla', 'regione'] });
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = r.scopo === 'sport' ? 'Un\'associazione sportiva' : r.scopo === 'volontariato' ? 'Un gruppo di volontariato' : r.scopo === 'scuola' ? 'Un gruppo di genitori' : r.scopo === 'quartiere' ? 'Un gruppo di quartiere' : r.scopo === 'cultura' ? 'Un\'associazione culturale' : 'Un gruppo che vuole organizzarsi';
    return `${cosa}${r.persone ? ` di ${r.persone} persone` : ''}${r.comune ? ` a ${r.comune}` : ''}: ti dico quale forma fa per voi e quanto costa partire.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'scopo', testo: 'Che cosa volete fare insieme?' },
    { id: 'durata', testo: 'Un solo obiettivo che poi finisce, o un\'attività che continua?', quando: (r) => r.scopo !== 'sport' },
    { id: 'persone', testo: 'In quanti fondate l\'associazione?', quando: (r) => r.durata !== 'temporaneo' || r.scopo === 'sport' },
    { id: 'contributi_pubblici', testo: 'Volete chiedere contributi o convenzioni al Comune, o il 5 per mille?', quando: (r) => r.scopo !== 'sport' && r.durata !== 'temporaneo' && r.cinque_mille === undefined },
  ],

  async scoperte(r, L, c) {
    if (!r.scopo) return [];
    const { valutaAssociazione, FONTI } = await import('./regole.js');
    const comune = r.istat ? { istat: r.istat, nome: r.comune, sigla: r.sigla, regione: r.regione, prefettura: null, runts: null, runts_motivo: '' } : null;
    const e = valutaAssociazione(r, { oggi: c.oggi, comune });
    if (!e.forma) return [];
    const out = [{ tono: 'si', titolo: `La forma che fa per voi: ${e.nome}.`, testo: e.scelta.perche, fonte: FONTI[FONTE_FORMA[e.forma]]?.titolo || '' }];
    const conImporto = e.costi.filter((x) => x.euro !== null && x.euro > 0);
    out.push({ tono: 'info', titolo: `Per partire: circa ${L.euro(e.totale)}.`, testo: conImporto.length ? conImporto.map((x) => `${x.voce}: ${L.euro(x.euro)}`).join('; ') + '.' : 'Niente imposta di registro per le organizzazioni di volontariato.', fonte: e.costi.find((x) => x.voce.startsWith('Imposta di registro'))?.fonte?.titolo || '' });
    if (e.territorio && ['aps', 'odv', 'altro_ets'].includes(e.forma)) out.push({ tono: 'info', titolo: `Iscrizione al RUNTS: ${e.territorio.ufficio}.`, testo: 'Domanda online del presidente, con firma digitale e PEC dell\'associazione. Risposta entro 60 giorni.', fonte: FONTI.iscrizione_runts.titolo });
    else out.push({ tono: 'forse', titolo: `${e.responsabilita.titolo}.`, testo: e.responsabilita.testo, fonte: e.responsabilita.fonte?.titolo || '' });
    return out;
  },

  esempi: [
    ['vorremmo fondare un\'associazione culturale a Bergamo, siamo in 9 e faremo concerti', { scopo: 'cultura', persone: 9, eventi: true, istat: '016024' }],
    ['siamo 12 volontari e vogliamo creare un\'associazione di volontariato per portare la spesa agli anziani, ci piacerebbe avere il 5 per mille', { scopo: 'volontariato', persone: 12, volontari: true, beneficiari: 'altri', cinque_mille: true }],
    ['come si fa a fondare una asd di pallavolo? paghiamo due istruttori e ci affiliamo alla federazione', { scopo: 'sport', pagati: true, affiliazione: 'si' }],
    ['con altri genitori vogliamo fare un comitato genitori per organizzare la festa di fine anno della scuola', { scopo: 'scuola', durata: 'temporaneo' }],
    ['comitato di quartiere per raccogliere fondi per sistemare il parco giochi di via roma', { scopo: 'quartiere', durata: 'temporaneo' }],
    ['quanto costa aprire una aps? siamo in 7 amici, vorremmo chiedere contributi al comune di Lecce', { persone: 7, contributi_pubblici: true, istat: '075035' }],
    ['devo scrivere lo statuto e l\'atto costitutivo di un\'associazione non riconosciuta, non voglio rispondere con i miei beni', { tutela: true }],
    ['associazione sportiva dilettantistica di calcio a Torino con 20 soci che pagano la quota', { scopo: 'sport', persone: 20, quote: true, istat: '001272' }],
    ['iscrizione al runts di una odv costituita il 2 dicembre a Padova', { scopo: 'volontariato', data_costituzione: 'AAAA-12-02', istat: '028060' }],
    ['vogliamo organizzarci in associazione per il teatro, aperta a tutti, con una cena ogni mese e incassi per 3.000 euro', { scopo: 'cultura', beneficiari: 'tutti', eventi: true, ricavi: 3000, durata: 'stabile' }],
  ],
};
