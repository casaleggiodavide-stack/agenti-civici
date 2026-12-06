// «Raccontalo al Polpo» per Mi spetta: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: il motore si carica solo per le scoperte.
// Mi spetta non usa creaModulo: il passaggio lo legge web/app.js con la stessa chiave (quella delle risposte salvate).

const LAVORI = { dipendente_indeterminato: 'dipendente a tempo indeterminato', dipendente_determinato: 'dipendente a tempo determinato', autonomo: 'autonomo o partita IVA', disoccupato: 'senza lavoro', pensionato: 'in pensione', studente: 'studente', casa: 'ti occupi della casa' };
const CASE = { affitto: 'in affitto', proprieta: 'di proprietà', altro: 'in comodato o altro' };
const CITTADINANZE = { italiana: 'italiana', ue: 'di un Paese UE', extra_ue_lungo: 'extra UE, permesso di lungo periodo', extra_ue_altro: 'extra UE, altro permesso' };
const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 };
const PAROLA = '\\d{1,2}|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci';
const n = (t) => (t in NUMERI ? NUMERI[t] : Number(t));
// Le Regioni come le chiama la gente → l'id della domanda «regione» (Trentino-Alto Adige si divide per Provincia).
const REGIONI = [['valle d\'aosta', 'valle_d_aosta'], ['emilia romagna', 'emilia_romagna'], ['emilia-romagna', 'emilia_romagna'], ['friuli venezia giulia', 'friuli_venezia_giulia'], ['friuli', 'friuli_venezia_giulia'], ['alto adige', 'bolzano'], ['sudtirolo', 'bolzano'], ['trentino', 'trento'], ['bolzano', 'bolzano'], ['bozen', 'bolzano'], ['trento', 'trento'], ['abruzzo', 'abruzzo'], ['basilicata', 'basilicata'], ['calabria', 'calabria'], ['campania', 'campania'], ['lazio', 'lazio'], ['liguria', 'liguria'], ['lombardia', 'lombardia'], ['marche', 'marche'], ['molise', 'molise'], ['piemonte', 'piemonte'], ['puglia', 'puglia'], ['sardegna', 'sardegna'], ['sicilia', 'sicilia'], ['toscana', 'toscana'], ['umbria', 'umbria'], ['veneto', 'veneto']];
const NOMI_REGIONI = { valle_d_aosta: 'Valle d\'Aosta', emilia_romagna: 'Emilia-Romagna', friuli_venezia_giulia: 'Friuli Venezia Giulia', bolzano: 'Provincia di Bolzano', trento: 'Provincia di Trento' };
const nomeRegione = (id) => NOMI_REGIONI[id] || id.charAt(0).toUpperCase() + id.slice(1);

/** Da un Comune dell'elenco ({ sigla, regione }) all'id della Regione di Mi spetta. */
function regioneDi(comune) {
  if (!comune) return null;
  if (comune.sigla === 'BZ') return 'bolzano';
  if (comune.sigla === 'TN') return 'trento';
  const k = String(comune.regione || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');
  return REGIONI.some(([, id]) => id === k) ? k : null;
}

/** Mese e anno di nascita approssimati da un'età: a metà dell'anno di età (da controllare). */
function nascitaDa(oggi, anni, mesi = 0) {
  const d = new Date(`${oggi}T12:00:00`);
  d.setMonth(d.getMonth() - Math.round(anni * 12 + mesi + (mesi ? 0 : 6)));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default {
  strumento: 'mi-spetta',
  nome: 'Mi spetta',
  chiave: 'mi-spetta-risposte-v1',
  parole: ['bonus', ' isee', 'assegno unico', 'assegno di inclusione', ' adi ', 'carta dedicata', 'carta acquisti', 'social card', 'bonus nido', 'asilo nido', 'bonus bebe', 'nuovi nati', 'bonus mamme', 'mamma lavoratrice', 'bonus psicologo', 'bonus sociale', ' naspi', 'disoccupazione', 'quattordicesima', 'assegno sociale', 'esenzione ticket', 'esenzione dal ticket', 'esente dal ticket', 'canone rai', 'canone tv', 'detrazione affitto', 'detrazione per l\'affitto', 'contributo affitto', 'contributo per l\'affitto', 'fondo affitto', 'mi spetta', 'cosa mi spetta', 'mi spettano', 'a cosa ho diritto', 'ho diritto a', 'che aiuti', 'quali aiuti', 'aiuti per', 'aiuti economici', 'sostegno economico', 'sussidi', 'agevolazion', 'trattamento integrativo', 'pensione minima', 'libri di testo', 'reddito basso', 'arrivare a fine mese', 'famiglia numerosa', 'figli piccoli', 'figli a carico', 'sono incinta', 'aspetto un bambino', 'contributi per', 'figli di', 'due figli', 'tre figli', 'quattro figli', 'un figlio', 'una figlia', 'bambino di', 'bambina di', 'mamma sola', 'mamma single', 'papa solo', 'sono studente', 'sono studentessa', 'che sussidi', 'quali sussidi', 'bonus affitto'],

  leggi(x, L, c) {
    const r = {}, g = [];
    // L'età di chi scrive: «ho 67 anni», «67enne», «sono una pensionata di 80 anni» (non quella dei figli).
    const eta = x.match(/ ho (\d{1,3}) anni/) || x.match(/ (?:sono|io) (?:un |una )?[a-z]+ (?:di )?(\d{2,3}) anni/) || x.match(/ (\d{2,3}) ?enne /);
    const e = eta ? Number(eta[1]) : null;
    if (e && e >= 14 && e <= 110) { r.eta = e; g.push({ etichetta: 'Età', valore: `${e} anni`, campi: ['eta'] }); }

    // Figli: «due figli di 3 e 7 anni», «un bambino di 6 mesi», «non ho figli».
    if (L.ce(x, 'non ho figli', 'senza figli', 'nessun figlio')) { r.figli = []; g.push({ etichetta: 'Figli', valore: 'nessuno', campi: ['figli', 'sei_madre'] }); }
    else {
      const quanti = L.conta(x, 'figli') ?? L.conta(x, 'bambini') ?? (L.ce(x, ' mio figlio', ' mia figlia', ' il bambino', ' la bambina', ' un bambino', ' una bambina', ' neonat', ' appena nat') ? 1 : null);
      // le età dei figli: i numeri subito dopo «figli…», fino a dove si comincia a parlare d'altro
      const tratto = ((x.match(/ (?:figli|figlie|figlio|figlia|bambin[aeio]|gemelli|neonat[aoie])[a-z]* ([^.]{0,50})/) || [])[1] || '')
        .split(/ (?:isee|euro|reddito|affitto|pago|guadagn|stipendio|pensione|mutuo|vivo|viviamo|abit|lavor|sono|siamo|ho |mio |mia )/)[0];
      const ages = [];
      for (const m of ` ${tratto} `.matchAll(new RegExp(`(?<= )(${PAROLA})(?: (anni|anno|mesi|mese))?(?= )`, 'g'))) {
        if (!/^\d/.test(m[1]) && !m[2]) continue; // «uno di 16», «una di 20»: le parole contano solo con «anni» o «mesi»
        ages.push(/^mes/.test(m[2] || '') ? [0, n(m[1])] : [n(m[1]), 0]);
      }
      if (!/ (anni|anno|mesi|mese)(?= |$)/.test(` ${tratto} `)) ages.length = 0;
      const numero = quanti ?? (ages.length || null);
      if (numero && numero <= 12) {
        const figli = Array.from({ length: numero }, (_, i) => ({ nascita: ages.length === numero ? nascitaDa(c.oggi, ages[i][0], ages[i][1]) : '' }));
        r.figli = figli;
        const quando = ages.length === numero ? `: ${ages.map(([a, m]) => (a ? `${a} ${a === 1 ? 'anno' : 'anni'}` : `${m} mesi`)).join(', ')} (nascita da controllare)` : '';
        g.push({ etichetta: 'Figli', valore: `${numero}${quando}`, campi: ['figli', 'sei_madre'] });
        const madre = L.siNo(x, ['sono una mamma', 'sono la mamma', 'sono mamma', 'sono la madre', 'sono una madre', 'mamma di', 'madre di', 'mamma single', 'mamma sola', 'sono incinta'], ['sono il papa', 'sono un papa', 'sono il padre', 'papa di', 'padre di', 'mia moglie e', 'la mamma e']);
        if (madre !== null) { r.sei_madre = madre; g.push({ etichetta: 'Sei la madre', valore: madre ? 'sì' : 'no', campi: ['sei_madre'] }); }
      }
    }

    const coniuge = L.siNo(x, ['mio marito', 'mia moglie', 'sposat', 'convivo', 'conviviamo', 'il mio compagno', 'la mia compagna', 'unito civilmente', 'unita civilmente', 'con il mio partner', 'mia convivente', 'mio convivente'], ['single', 'vivo da solo', 'vivo da sola', 'separat', 'divorziat', 'vedov', 'sola con', 'solo con', 'mamma sola', 'papa solo', 'da sola con', 'da solo con', 'non sono sposat']);
    if (coniuge !== null) { r.coniuge = coniuge; g.push({ etichetta: 'Partner in famiglia', valore: coniuge ? 'sì' : 'no', campi: ['coniuge'] }); }

    const isee = x.match(/ isee (?:e |di |da |a |sui |sotto i |intorno ai |circa |sui |al di sotto dei |inferiore a |di circa )?(?:€ ?)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(?: ?mila)?/);
    if (isee) {
      let v = Number(isee[1].replace(/\./g, ''));
      if (/mila/.test(isee[0])) v *= 1000;
      if (v >= 0 && v < 200000) { r.isee = v; g.push({ etichetta: 'ISEE', valore: L.euro(v), campi: ['isee'] }); }
    } else {
      const s = L.soldi(x).find((s) => L.vicino(x, s.i, ['isee'], 20, 0));
      if (s) { r.isee = s.euro; g.push({ etichetta: 'ISEE', valore: L.euro(s.euro), campi: ['isee'] }); }
    }

    const lavoro = L.ce(x, 'pensionat', 'in pensione', 'prendo la pensione', 'ho la pensione', 'pensione minima', 'pensione sociale', 'assegno sociale') ? 'pensionato'
      : L.ce(x, 'disoccupat', 'senza lavoro', 'ho perso il lavoro', 'licenziat', 'non lavoro', 'cerco lavoro', 'senza impiego', 'inoccupat', 'mi hanno mandato via') ? 'disoccupato'
        : L.ce(x, 'partita iva', 'autonom', 'libero professionista', 'libera professionista', 'artigian', 'commerciante', 'freelance') ? 'autonomo'
          : L.ce(x, 'tempo determinato', 'contratto a termine', 'contratto a tempo determinato', 'precari', 'stagional') ? 'dipendente_determinato'
            : L.ce(x, 'tempo indeterminato', 'contratto fisso', 'posto fisso') ? 'dipendente_indeterminato'
              : L.ce(x, 'studente', 'studentessa', 'studio all\'universita', 'universitari') ? 'studente'
                : L.ce(x, 'casalinga', 'casalingo', 'mi occupo della casa', 'mi occupo dei figli') ? 'casa' : null;
    if (lavoro) { r.lavoro = lavoro; g.push({ etichetta: 'Lavoro', valore: LAVORI[lavoro], campi: ['lavoro', 'perso_lavoro', 'pensione_tipo'] }); }
    if (lavoro === 'disoccupato' && L.ce(x, 'ho perso il lavoro', 'licenziat', 'mi hanno mandato via', 'finito il contratto', 'scaduto il contratto', 'contratto scaduto', 'contratto finito', 'non mi hanno rinnovato')) r.perso_lavoro = true;
    if (lavoro === 'pensionato') {
      const pt = L.ce(x, 'assegno sociale', 'pensione sociale') ? 'sociale' : L.ce(x, 'pensione minima', 'al minimo', 'integrata al minimo') ? 'minima' : L.ce(x, 'pensione di vecchiaia', 'pensione anticipata', 'reversibilita', 'pensione di invalidita', 'pensione da lavoro') ? 'contributiva' : null;
      if (pt) { r.pensione_tipo = pt; g.push({ etichetta: 'Pensione', valore: { sociale: 'assegno sociale', minima: 'integrata al minimo', contributiva: 'da lavoro' }[pt], campi: ['pensione_tipo'] }); }
    }

    const casa = L.ce(x, 'in affitto', 'pago l\'affitto', 'pago di affitto', 'di affitto', 'affittuari', 'inquilin') ? 'affitto' : L.ce(x, 'casa di proprieta', 'casa mia', 'sono proprietari', 'proprietario di casa', 'proprietaria di casa', 'ho il mutuo', 'col mutuo', 'con il mutuo') ? 'proprieta' : L.ce(x, 'comodato', 'dai miei', 'dai genitori', 'dai suoceri', 'ospite') ? 'altro' : null;
    if (casa) { r.casa = casa; g.push({ etichetta: 'Casa', valore: CASE[casa], campi: ['casa', 'canone_annuo', 'contratto_registrato'] }); }
    if (casa === 'affitto') {
      const s = L.soldi(x).find((s) => L.vicino(x, s.i, ['affitto', 'canone', 'pago'], 30, 25));
      if (s) {
        const mese = / (al mese|ogni mese|mensil)/.test(x.slice(s.i, s.i + 40));
        r.canone_annuo = mese ? s.euro * 12 : s.euro;
        g.push({ etichetta: 'Affitto', valore: mese ? `${L.euro(s.euro * 12)} l'anno (${L.euro(s.euro)} al mese)` : `${L.euro(s.euro)} l'anno`, campi: ['canone_annuo'] });
      }
      const reg = L.siNo(x, ['registrat', 'contratto regolare', 'contratto 4+4', 'contratto 3+2'], ['in nero', 'non registrat', 'senza contratto']);
      if (reg !== null) { r.contratto_registrato = reg; g.push({ etichetta: 'Contratto registrato', valore: reg ? 'sì' : 'no', campi: ['contratto_registrato'] }); }
    }

    const citt = L.ce(x, 'lungo periodo', 'lungo soggiornante', 'carta di soggiorno', 'rifugiat', 'protezione internazionale', 'protezione sussidiaria') ? 'extra_ue_lungo'
      : L.ce(x, 'permesso di soggiorno') ? 'extra_ue_altro' : L.ce(x, 'cittadino europeo', 'cittadina europea', 'comunitari') ? 'ue' : L.ce(x, 'sono italian', 'cittadinanza italiana', 'cittadino italiano', 'cittadina italiana') ? 'italiana' : null;
    if (citt) { r.cittadinanza = citt; g.push({ etichetta: 'Cittadinanza', valore: CITTADINANZE[citt], campi: ['cittadinanza'] }); }
    const inItalia = x.match(/ in italia da (\d{1,2}) anni/);
    if (inItalia) { r.anni_residenza = Number(inItalia[1]); g.push({ etichetta: 'In Italia da', valore: `${r.anni_residenza} anni`, campi: ['anni_residenza'] }); }

    if (L.ce(x, 'disabil', 'invalid', 'legge 104', ' 104 ', 'handicap', 'non autosufficient', 'accompagnamento')) { r.disabile_nucleo = true; g.push({ etichetta: 'Disabilità in famiglia', valore: 'sì', campi: ['disabile_nucleo'] }); }

    const regione = regioneDi(c.comuni[0]) || (REGIONI.find(([k]) => x.includes(` ${k} `) && / (in|a|ad|nel|nella|nelle|della|di|provincia di) $/.test(x.slice(0, x.indexOf(` ${k} `) + 1).slice(-14))) || [])[1];
    if (regione) { r.regione = regione; g.push({ etichetta: 'Regione', valore: nomeRegione(regione), campi: ['regione'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const parti = [];
    if (r.eta) parti.push(`${r.eta} anni`);
    if (r.lavoro) parti.push(LAVORI[r.lavoro]);
    if (Array.isArray(r.figli)) parti.push(r.figli.length ? `${r.figli.length} ${r.figli.length === 1 ? 'figlio' : 'figli'}` : 'senza figli');
    if (typeof r.isee === 'number') parti.push(`ISEE di ${new Intl.NumberFormat('it-IT', { useGrouping: 'always' }).format(r.isee)} €`);
    if (r.casa === 'affitto') parti.push('in affitto');
    if (r.regione) parti.push(nomeRegione(r.regione));
    return parti.length ? `Bonus e aiuti per te: ${parti.join(', ')}.` : 'I bonus e gli aiuti pubblici che potrebbero spettarti.';
  },

  domande: () => import('./situazione.js'),
  decisive: [
    { id: 'isee', tipo: 'euro', testo: 'Qual è il tuo ISEE? Se non lo hai, salta: ti diciamo dove serve e come averlo gratis.' },
    { id: 'eta', tipo: 'numero', testo: 'Quanti anni hai?' },
    { id: 'lavoro', testo: 'Che lavoro fai oggi?' },
    { id: 'regione', tipo: 'comune', testo: 'In quale Comune hai la residenza? Serve per le misure della tua Regione.', imposta: (r, comune) => { const id = regioneDi(comune); if (id) r.regione = id; } },
  ],

  async scoperte(r, L, c) {
    const { valuta, valoreAnnuo } = await import('./motore.js');
    const v = valuta(r, { oggi: c.oggi });
    const out = [];
    const positivi = v.risultati.filter((x) => x.esito === 'spetta' || x.esito === 'probabile');
    for (const p of positivi.slice(0, 2)) {
      const val = valoreAnnuo(p);
      const quanto = p.importo?.annuo ? `, circa ${L.euro(Math.round(p.importo.annuo))} l'anno` : p.importo?.unaTantum ? `, ${L.euro(Math.round(p.importo.unaTantum))} una volta` : '';
      out.push({ tono: p.esito === 'spetta' ? 'si' : 'forse', titolo: `${p.nome}: potrebbe spettarti${val ? quanto : ''}.`, testo: `${p.sintesi}${p.automatica ? ' Arriva in automatico.' : ''}`, fonte: p.fonti?.[0]?.titolo || '' });
    }
    if (positivi.length > 2 && v.totaleAnnuoStimato > 0) out.push({ tono: 'info', titolo: `In tutto ${positivi.length} prestazioni, circa ${L.euro(v.totaleAnnuoStimato)} l'anno: lo strumento le elenca con i passi per chiederle.`, testo: 'È una stima: decide sempre l\'ente che le eroga.', fonte: '' });
    else {
      const conIsee = v.risultati.filter((x) => x.esito === 'manca_dato' && x.mancano.includes('isee'));
      if (typeof r.isee !== 'number' && conIsee.length) out.push({ tono: 'info', titolo: `Con l'ISEE si decidono altre ${conIsee.length} prestazioni, tra cui ${conIsee.slice(0, 2).map((x) => x.nome).join(' e ')}.`, testo: 'L\'ISEE si chiede gratis online sul sito dell\'INPS o a un CAF.', fonte: conIsee[0].fonti?.[0]?.titolo || '' });
      else {
        // la domanda che decide più prestazioni, con il suo testo nel questionario
        const manca = v.risultati.filter((x) => x.esito === 'manca_dato');
        const conta = {};
        for (const x of manca) for (const id of x.mancano) conta[id] = (conta[id] || 0) + 1;
        const [chiave, quante] = Object.entries(conta).sort((a, b) => b[1] - a[1])[0] || [];
        const { DOMANDE } = await import('./situazione.js');
        const dom = DOMANDE.find((d) => d.id === chiave);
        if (dom) out.push({ tono: 'info', titolo: `Una risposta in più decide altre ${quante} prestazioni: «${dom.etichetta.replace(/\?$/, '')}».`, testo: `Per esempio ${manca.filter((x) => x.mancano.includes(chiave)).slice(0, 2).map((x) => x.nome).join(' e ')}: lo strumento ti chiede solo quello che serve.`, fonte: '' });
        else if (manca.length) out.push({ tono: 'info', titolo: `Per altre ${manca.length} prestazioni manca ancora qualche risposta.`, testo: 'Lo strumento ti chiede solo quello che serve.', fonte: '' });
      }
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['Ho 70 anni e la pensione minima: che aiuti ci sono?', { eta: 70, lavoro: 'pensionato', pensione_tipo: 'minima' }],
    ['siamo una famiglia con due figli di 3 e 7 anni, isee 12.000 euro, viviamo in affitto a Bari', { figli: [{ nascita: '2023-06' }, { nascita: '2019-06' }], isee: 12000, casa: 'affitto', regione: 'puglia' }],
    ['ho perso il lavoro a ottobre, ho 45 anni e un isee di 8000', { lavoro: 'disoccupato', perso_lavoro: true, eta: 45, isee: 8000 }],
    ['sono una mamma sola con un bambino di 8 mesi, vivo a Milano', { sei_madre: true, coniuge: false, regione: 'lombardia' }],
    ['a cosa ho diritto? sono studente, 22 anni, pago 400 euro al mese di affitto con contratto registrato', { lavoro: 'studente', eta: 22, casa: 'affitto', canone_annuo: 4800, contratto_registrato: true }],
    ['quali bonus ci sono per chi ha un figlio disabile in toscana', { disabile_nucleo: true, regione: 'toscana' }],
    ['ho la partita iva, sono sposato, non ho figli, isee 25 mila', { lavoro: 'autonomo', coniuge: true, figli: [], isee: 25000 }],
    ['mi spetta l\'assegno unico? lavoro a tempo indeterminato, ho tre figli', { lavoro: 'dipendente_indeterminato', figli: [{ nascita: '' }, { nascita: '' }, { nascita: '' }] }],
    ['ho il permesso di soggiorno di lungo periodo e vivo in italia da 12 anni, che sussidi ci sono', { cittadinanza: 'extra_ue_lungo', anni_residenza: 12 }],
    ['bonus per chi abita a Bolzano con isee basso', { regione: 'bolzano' }],
  ],
};
