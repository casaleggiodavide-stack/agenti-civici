// «Raccontalo al Polpo» per Aspetto un bambino: congedi e aiuti: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const EVENTI = { parto: 'una nascita', adozione_nazionale: 'adozione nazionale', adozione_internazionale: 'adozione internazionale', affidamento: 'affidamento' };
const LAVORI = {
  dipendente_privata: 'dipendente privato', dipendente_pubblica: 'dipendente pubblico', colf: 'lavoro domestico', autonoma: 'artigiano o commerciante',
  agricola: 'agricoltura autonoma', gestione_separata: 'Gestione separata', professionista: 'libero professionista con cassa', disoccupata: 'senza lavoro', nessuno: 'non lavora', solo: 'genitore solo',
};
const OPZ = { '2+3': 'due mesi prima e tre dopo', '1+4': 'un mese prima e quattro dopo', '0+5': 'tutti e cinque i mesi dopo il parto' };

// Il lavoro descritto in un pezzo di frase.
const REGOLE_LAVORO = [
  ['colf', ['colf', 'badante', 'baby sitter', 'babysitter', 'lavoro domestico', 'domestica', 'domestico', 'tata ']],
  ['gestione_separata', ['gestione separata', 'collaboratrice', 'collaboratore', 'co.co.co', 'cococo', 'collaborazione']],
  ['professionista', ['libera professionista', 'libero professionista', 'avvocata', 'avvocato', 'architetta', 'architetto', 'commercialista', 'cassa forense', 'inarcassa', 'enpam']],
  ['agricola', ['coltivatrice', 'coltivatore', 'azienda agricola', 'imprenditrice agricola', 'imprenditore agricolo']],
  ['autonoma', ['artigiana', 'artigiano', 'commerciante', 'negozio', 'parrucchiera', 'estetista', 'bar mio', 'ho un bar']],
  ['dipendente_pubblica', ['dipendente pubblica', 'dipendente pubblico', 'statale', 'insegnante', 'maestra', 'infermiera', 'al comune', 'in comune', 'ministero', 'pubblica amministrazione', 'ospedale pubblico', 'asl ']],
  ['disoccupata', ['disoccupata', 'disoccupato', 'senza lavoro', 'in naspi', 'prendo la naspi', 'mi hanno licenziata', 'contratto scaduto', 'contratto e scaduto']],
  ['nessuno', ['casalinga', 'non lavoro', 'non lavora', 'studentessa', 'studente']],
  ['dipendente_privata', ['dipendente', 'impiegata', 'impiegato', 'commessa', 'commesso', 'operaia', 'operaio', 'in azienda', 'in fabbrica', 'busta paga', 'tempo indeterminato', 'tempo determinato', 'apprendista', 'part time', 'part-time', 'in ufficio', 'cassiera', 'cameriera']],
];
const MADRE_LEI = ['mia moglie', 'la mia compagna', 'mia compagna', 'la mia ragazza', 'la mamma', 'la madre', 'lei e ', 'lei fa ', 'lei lavora'];
const ALTRO_LUI = ['mio marito', 'il mio compagno', 'mio compagno', 'il mio ragazzo', 'il papa', 'il padre', 'lui e ', 'lui fa ', 'lui lavora', 'l\'altra mamma'];
const SCRIVE_PADRE = ['mia moglie', 'la mia compagna', 'mia compagna e incinta', 'la mia ragazza', 'diventero papa', 'diventero padre', 'sono il padre', 'sono il papa', 'futuro papa', 'sto per diventare papa'];

export default {
  strumento: 'nascita',
  nome: 'Aspetto un bambino: congedi e aiuti',
  chiave: 'nascita-v1',
  parole: ['maternita', 'paternita', 'congedo parentale', 'congedi parentali', 'incinta', 'gravidanza', 'aspetto un bambino', 'aspettiamo un bambino', 'aspetto un figlio',
    'aspettiamo un figlio', 'data presunta', 'presunta del parto', ' parto', 'partorire', 'nascera', 'allattamento', 'astensione obbligatoria', 'astensione facoltativa',
    'flessibilita', 'appena nato', 'appena nata', 'nascita di mio figlio', 'nascita del bambino', 'diventero papa', 'diventero mamma', 'futuro papa', 'futura mamma',
    'adozione', 'adottato', 'adottata', 'adottare', 'in affido', 'affidamento preadottivo', 'riposi per', 'ore di allattamento', 'convalida delle dimissioni', 'gemelli',
    'indennita di maternita', 'congedo di maternita', 'congedo di paternita', 'giorni di paternita', 'di maternita', 'e nato il', 'e nata il', 'mia moglie e incinta', 'la mia compagna e incinta', 'mesi di congedo parentale', 'parentale mi spett'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore: String(valore), campi: [id] }); };

    const evento = L.ce(x, 'adozione internazionale', 'adottato all\'estero', 'adottata all\'estero', 'adottare all\'estero', 'adozione all\'estero') ? 'adozione_internazionale' : L.opzione(x, [
      ['affidamento', ['in affido', 'affidamento', 'affidataria', 'affidatario', 'bambino in affido']],
      ['adozione_nazionale', ['adozione', 'adottato', 'adottata', 'adottare', 'adottiamo']],
      ['parto', ['incinta', 'gravidanza', 'aspetto', 'aspettiamo', 'parto', 'partorire', 'partorito', 'nascera', 'nasce', 'e nato', 'e nata', 'appena nat', 'diventero', 'futura mamma', 'futuro papa', 'maternita', 'gemelli']],
    ]);
    metti('evento', evento, 'Cosa succede', EVENTI[evento]);

    // le date: presunta (anche senza anno: se è già passata da mesi, è quella dell'anno dopo), nascita, ingresso
    const avanti = L.date(x, { oggi: c.oggi, futuro: true });
    const presa = new Set();
    const trova = (parole, prima = 40) => { const d = avanti.find((d) => !presa.has(d.i) && L.vicino(x, d.i, parole, prima, 12)); if (d) presa.add(d.i); return d; };
    const natoGia = L.ce(x, 'e nato', 'e nata', 'appena nato', 'appena nata', 'nato il', 'nata il', 'ho partorito', 'ha partorito', 'e venuto al mondo', 'sono nati');
    if (evento === 'parto' || !evento) {
      if (natoGia) {
        const d = trova(['nato', 'nata', 'partorito', 'nati', 'al mondo']);
        if (d) {
          const passata = L.date(x, { oggi: c.oggi }).find((q) => q.i === d.i);
          metti('nato', true, 'Già nato', 'sì');
          metti('data_parto', passata?.iso || d.iso, 'Nato il', L.lungo(passata?.iso || d.iso));
        } else metti('nato', true, 'Già nato', 'sì');
      }
      const p = trova(['presunta', 'parto', 'nascera', 'nasce', 'dovrebbe nascere', 'previsto', 'prevista', 'termine', 'partorire', 'aspett', 'incinta', 'scade', 'dpp', 'gemelli']);
      if (p) {
        let iso = p.iso;
        if (L.giorniTra(c.oggi, iso) < -60 && !/\d{4}/.test(x.slice(p.i, p.i + 22))) iso = `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}`;
        metti('data_presunta', iso, 'Data presunta del parto', L.lungo(iso));
        if (!natoGia && iso > c.oggi) metti('nato', false, 'Già nato', 'non ancora');
      }
    } else {
      const d = trova(['arriva', 'arrivato', 'arrivata', 'ingresso', 'entrato', 'entrata', 'entra', 'adozione', 'affido', 'affidamento', 'a casa', 'in famiglia', 'dal ', 'il ']);
      if (d) metti('data_ingresso', d.iso, 'Ingresso in famiglia', L.lungo(d.iso));
    }
    if (L.ce(x, 'gemelli', 'gemelle', 'parto plurimo', 'trigemini', 'due gemelli')) metti('gemelli', true, 'Parto', 'gemelli');

    // chi scrive e che lavoro fanno i due genitori
    const padre = L.ce(x, ...SCRIVE_PADRE);
    const posizione = (lista) => { const k = lista.map((p) => x.indexOf(p)).filter((i) => i >= 0); return k.length ? Math.min(...k) : -1; };
    let pezzoMadre = x, pezzoAltro = '';
    if (padre) {
      const i = posizione(MADRE_LEI);
      if (i >= 0) {
        const fine = x.slice(i).search(/[,.;]| io | e io | mentre /);
        pezzoMadre = fine > 0 ? x.slice(i, i + fine) : x.slice(i);
        pezzoAltro = x.replace(pezzoMadre, ' ');
      } else { pezzoAltro = x; pezzoMadre = ''; }
    } else {
      const i = posizione(ALTRO_LUI);
      if (i >= 0) { pezzoMadre = x.slice(0, i); pezzoAltro = x.slice(i); }
    }
    const lm = pezzoMadre ? L.opzione(` ${pezzoMadre} `, REGOLE_LAVORO) : null;
    const la = pezzoAltro ? L.opzione(` ${pezzoAltro} `, REGOLE_LAVORO) : null;
    metti('lavoro_madre', lm, 'Lavoro della madre', LAVORI[lm]);
    metti('lavoro_altro', la, 'Lavoro dell\'altro genitore', LAVORI[la]);
    if (!la && L.ce(x, 'sono sola', 'da sola', 'mamma single', 'ragazza madre', 'il padre non c\'e', 'senza il padre', 'affidamento esclusivo')) metti('lavoro_altro', 'solo', 'Altro genitore', 'non c\'è');

    // come dividere i cinque mesi
    const opz = L.opzione(x, [
      ['0+5', ['fino al parto', 'fino all\'ultimo', 'fino all ultimo', 'cinque mesi dopo', '5 mesi dopo', 'tutta dopo', 'tutti dopo il parto', 'tutti e cinque']],
      ['1+4', ['un mese prima', '1 mese prima', 'fino all\'ottavo mese', 'fino all ottavo mese', 'quattro mesi dopo', '4 mesi dopo', 'ottavo mese']],
    ]);
    if (opz && ['dipendente_privata', 'dipendente_pubblica', 'disoccupata', 'gestione_separata', undefined].includes(r.lavoro_madre)) metti('opzione', opz, 'Maternità', OPZ[opz]);

    // lo stipendio lordo (il questionario chiede il lordo, non il netto) di chi scrive
    const soldo = L.soldi(x).find((s) => L.vicino(x, s.i, ['stipendio', 'guadagno', 'prendo', 'lord', 'al mese', 'busta paga'], 40, 25));
    if (soldo && L.ce(x, 'lord') && !L.ce(x, 'netto', 'netti') && soldo.euro < 20000) {
      const dip = ['dipendente_privata', 'dipendente_pubblica', 'disoccupata'];
      if (padre && ['dipendente_privata', 'dipendente_pubblica'].includes(r.lavoro_altro)) metti('lordo_mensile_altro', soldo.euro, 'Stipendio lordo (altro genitore)', L.euro(soldo.euro));
      else if (!padre && dip.includes(r.lavoro_madre)) metti('lordo_mensile_madre', soldo.euro, 'Stipendio lordo della madre', L.euro(soldo.euro));
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    if (r.evento && r.evento !== 'parto') return `Un bambino in ${EVENTI[r.evento]}${r.data_ingresso ? `, in famiglia dal ${L.lungo(r.data_ingresso)}` : ''}: vediamo congedi e aiuti.`;
    if (r.data_parto) return `Il bambino è nato il ${L.lungo(r.data_parto)}: vediamo congedi, scadenze e aiuti.`;
    if (r.data_presunta) return `Il parto è previsto il ${L.lungo(r.data_presunta)}: ti preparo il calendario dei congedi.`;
    return 'Aspetti un bambino: vediamo congedi, indennità e aiuti.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'data_presunta', testo: 'Qual è la data presunta del parto? È nel certificato di gravidanza.', quando: (r) => (r.evento || 'parto') === 'parto' && !r.data_presunta && !r.data_parto },
    { id: 'data_ingresso', testo: 'In che giorno il bambino entra (o è entrato) in famiglia?', quando: (r) => r.evento && r.evento !== 'parto' && !r.data_ingresso },
    { id: 'lavoro_madre', tipo: 'scelta', testo: 'Che lavoro fa la madre?', quando: (r) => !r.lavoro_madre, scelte: [['dipendente_privata', 'Dipendente privata'], ['dipendente_pubblica', 'Dipendente pubblica'], ['colf', 'Colf, badante, baby sitter'], ['autonoma', 'Artigiana o commerciante'], ['gestione_separata', 'Gestione separata INPS'], ['disoccupata', 'Senza lavoro o in NASpI'], ['nessuno', 'Non lavora']] },
    { id: 'lavoro_altro', tipo: 'scelta', testo: 'E l\'altro genitore?', quando: (r) => !r.lavoro_altro, scelte: [['dipendente_privata', 'Dipendente privato'], ['dipendente_pubblica', 'Dipendente pubblico'], ['colf', 'Lavoro domestico'], ['autonoma', 'Autonomo o commerciante'], ['gestione_separata', 'Gestione separata INPS'], ['nessuno', 'Non lavora'], ['solo', 'Non c\'è: genitore solo']] },
  ],

  async scoperte(r, L, c) {
    const { valutaNascita, FONTI, euro } = await import('./regole.js');
    const e = valutaNascita(r, { oggi: c.oggi });
    if (!e.riferimento) return [];
    const norma = (id) => FONTI.regole[id]?.norma.titolo || '';
    const out = [];
    const m = e.maternita;
    if (m?.dal && m.spetta !== 'no') out.push({ tono: 'si', titolo: `Congedo di maternità dal ${L.lungo(m.dal)} al ${L.lungo(m.al)}.`, testo: m.indennita?.totale ? `Indennità stimata: circa ${euro(m.indennita.totale)} lordi.` : m.opzione === '2+3' ? 'Due mesi prima della data presunta e tre dopo il parto; si può spostare con la flessibilità.' : `${m.giorni} giorni in tutto.`, fonte: norma(e.evento === 'parto' ? 'maternita_periodo' : 'adozione_maternita') });
    const p = e.paternita;
    if (p?.spetta === 'si') out.push({ tono: 'si', titolo: `${p.giorni} giorni di congedo di paternità, pagati al 100%.`, testo: `Da prendere entro il ${L.lungo(p.al)}, con un preavviso scritto di cinque giorni al datore.`, fonte: norma('paternita') });
    const t = e.scadenze.find((s) => !s.scaduta && s.tipo === 'termine');
    if (t && out.length < 3) out.push({ tono: 'forse', titolo: `${t.titolo}: entro il ${L.lungo(t.data)}.`, testo: t.testo.split(/(?<=\.) /)[0], fonte: t.fonte ? norma(t.fonte) : '' });
    if (out.length < 3) {
      const par = e.parentale.find((x) => x.regime === 'dipendente');
      if (par) out.push({ tono: 'info', titolo: `Congedo parentale fino al ${L.lungo(par.fino)}.`, testo: 'Nove mesi pagati tra i due genitori, tre all\'80% entro i 6 anni (legge 199/2025: il limite è passato da 12 a 14 anni).', fonte: norma('parentale_indennita') });
      else out.push({ tono: 'info', titolo: `Bonus nuovi nati: domanda entro 120 giorni.`, testo: `${euro(1000)} con ISEE fino a 40.000 euro; dopo 120 giorni si perde.`, fonte: norma('nuovi_nati') });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['sono incinta, data presunta del parto 15 marzo 2027, lavoro come impiegata e mio marito e operaio: quando inizia la maternita?', { evento: 'parto', data_presunta: '2027-03-15', lavoro_madre: 'dipendente_privata', lavoro_altro: 'dipendente_privata' }],
    ['aspetto un bambino per il 20 febbraio, sono insegnante di ruolo e vorrei lavorare fino al parto e prendere tutti e cinque i mesi dopo', { evento: 'parto', data_presunta: '2027-02-20', lavoro_madre: 'dipendente_pubblica', opzione: '0+5' }],
    ['mia moglie e incinta, nasce a maggio il 10 maggio 2027, io sono dipendente: quanti giorni di paternita mi spettano?', { evento: 'parto', data_presunta: '2027-05-10', lavoro_altro: 'dipendente_privata' }],
    ['ho un negozio, sono commerciante e sono al quinto mese di gravidanza: mi pagano la maternita?', { evento: 'parto', lavoro_madre: 'autonoma' }],
    ['sono una collaboratrice in gestione separata, il bambino e nato il 20 novembre, quanto prendo di maternita?', { evento: 'parto', nato: true, data_parto: 'AAAA-11-20', lavoro_madre: 'gestione_separata' }],
    ['faccio la colf e sono incinta, la data presunta e il 3 aprile 2027, ho diritto alla maternita?', { evento: 'parto', data_presunta: '2027-04-03', lavoro_madre: 'colf' }],
    ['stiamo per adottare un bambino, adozione internazionale, arriva in italia il 18 gennaio 2027: che congedi abbiamo?', { evento: 'adozione_internazionale', data_ingresso: '2027-01-18' }],
    ['aspettiamo due gemelli per il 30 giugno 2027, quanto dura il congedo di paternita del papa?', { evento: 'parto', data_presunta: '2027-06-30', gemelli: true }],
    ['fino a che eta del figlio posso prendere il congedo parentale? e quanto e pagato all 80?', {}],
    ['sono incinta e sono disoccupata, il contratto e scaduto a ottobre: mi spetta l\'indennita di maternita?', { evento: 'parto', lavoro_madre: 'disoccupata' }],
  ],
};
