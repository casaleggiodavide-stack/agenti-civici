// «Raccontalo al Polpo» per Quando vado in pensione?: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Della data di nascita si leggono solo mese e anno, come nel questionario: il giorno resta della persona.

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GESTIONI = { privato: 'dipendente privato', pubblico_stato: 'dipendente dello Stato', scuola: 'scuola statale', pubblico_locale: 'enti locali o sanità pubblica', autonomo: 'artigiano, commerciante o coltivatore', separata: 'gestione separata' };
const DISOCCUPATO = { no: 'no', naspi_in_corso: 'prendo la NASpI', naspi_finita: 'NASpI finita da poco', naspi_finita_3: 'NASpI finita da 3 mesi o più' };

export default {
  strumento: 'pensione',
  nome: 'Quando vado in pensione?',
  chiave: 'pensione-v1',
  peso: 1.5, // parole lunghe e specifiche: «ape sociale» pesa più di «la 104» detto di passaggio
  parole: ['andare in pensione', 'vado in pensione', 'andro in pensione', 'andra in pensione', 'mandare in pensione', 'pensione anticipata', 'pensione di vecchiaia', 'quota 41', 'quota 103', 'opzione donna', 'ape sociale', 'lavoratori precoci', 'lavoratore precoce', 'lavori usuranti', 'lavoro usurante', 'lavori gravosi', 'lavoro gravoso', 'anni di contributi', 'mesi di contributi', 'contributi versati', 'estratto conto contributivo', 'finestra mobile', 'requisiti per la pensione', 'eta pensionabile'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const annoOggi = +c.oggi.slice(0, 4);

    // nascita: solo mese e anno («sono nata a maggio del 1962», «classe '63», «nato il 3 marzo 1961»)
    const n = x.match(new RegExp(` (?:nato|nata|classe|sono del) (?:nel |il |a |ad |in )?(?:\\d{1,2} )?(?:(${MESI.join('|')}) )?(?:del |nel )?(19[3-9]\\d|'[3-9]\\d)(?= )`));
    if (n) {
      metti('nascita_anno', n[2].startsWith("'") ? 1900 + +n[2].slice(1) : +n[2], 'Anno di nascita', n[2].startsWith("'") ? 1900 + +n[2].slice(1) : +n[2]);
      if (n[1]) metti('nascita_mese', String(MESI.indexOf(n[1]) + 1), 'Mese di nascita', n[1]);
    } else {
      const e = x.match(/ (?:ho|compio|compiuto|faccio) (\d{2}) anni(?! di contribut| di lavoro| contribut| di versament| e \d{1,2} mesi)/);
      const eta = e ? +e[1] : null;
      if (eta && eta >= 40 && eta < 75) metti('nascita_anno', annoOggi - eta, 'Anno di nascita', `circa ${annoOggi - eta} (da ${eta} anni)`);
    }

    const sesso = L.ce(x, 'sono nata', ' nata ', 'sono una donna', 'lavoratrice', 'casalinga', 'sono una mamma', 'sono mamma') ? 'donna'
      : L.ce(x, 'sono nato', ' nato ', 'sono un uomo') ? 'uomo' : null;
    metti('sesso', sesso, 'Sesso', sesso);
    if (sesso === 'donna') { const f = L.conta(x, 'figli'); metti('figli', f, 'Figli', f); }

    const cm = x.match(/ (\d{1,2}) anni(?: e (\d{1,2}) mesi)? (?:di contribut|contributiv|di versament)/) || x.match(/ contributi (?:per|da) (\d{1,2}) anni(?: e (\d{1,2}) mesi)?/) || x.match(/ ho versato (\d{1,2}) anni(?: e (\d{1,2}) mesi)?/);
    if (cm) {
      metti('contributi_anni', +cm[1], 'Contributi', `${cm[1]} anni${cm[2] ? ` e ${cm[2]} mesi` : ''}`);
      if (cm[2]) { r.contributi_mesi = +cm[2]; g[g.length - 1].campi.push('contributi_mesi'); }
    }

    const mesi = L.ce(x, 'non lavoro piu', 'ho smesso di lavorare', 'non lavoro da', 'senza lavoro') ? 0 : L.ce(x, 'lavoro ancora', 'sto ancora lavorando', 'continuo a lavorare', 'lavoro tutto l\'anno', 'lavoro a tempo pieno') ? 12 : null;
    metti('mesi_anno', mesi, 'Mesi di contributi all\'anno', mesi);

    const inizio = x.match(/ (?:lavoro|lavorare|contributi|versato|versare|versamenti) (?:dal|nel|dall'anno) (19[4-9]\d|20[0-2]\d)(?= )/);
    const p96 = inizio ? +inizio[1] < 1996 : L.ce(x, 'prima del 1996', 'prima del 96', 'sistema misto') ? true : L.ce(x, 'contributivo puro', 'dopo il 1995', 'dopo il 95') ? false : null;
    metti('prima_1996', p96, 'Contributi prima del 1996', p96 ? 'sì' : 'no');

    const gest = L.opzione(x, [
      ['scuola', ['insegnant', 'docente', 'maestra', 'maestro', 'bidell', 'collaboratore scolastico', 'personale ata', 'nella scuola', 'a scuola']],
      ['pubblico_locale', ['dipendente comunale', 'lavoro in comune', 'lavoro al comune', ' asl', 'ospedale pubblico', 'sanita pubblica']],
      ['pubblico_stato', ['statale', 'ministero', 'dipendente pubblico', 'agenzia delle entrate', 'pubblica amministrazione']],
      ['autonomo', ['artigian', 'commerciant', 'coltivatore diretto', 'ho un negozio']],
      ['separata', ['gestione separata', 'co.co.co', 'collaboratore', 'partita iva']],
      ['privato', ['dipendente privato', 'azienda privata', 'operai', 'in fabbrica', 'metalmeccanic']],
    ]);
    metti('gestione', gest, 'Contributi versati come', GESTIONI[gest]);

    const precoce = x.match(/ (?:iniziato|cominciato) a lavorare a (1[3-8]) anni/) || L.ce(x, 'prima dei 19 anni', 'lavoratore precoce', 'lavoratrice precoce');
    if (precoce) metti('precoce', true, 'Lavoro prima dei 19 anni', 'sì');
    if (L.ce(x, 'usurant')) metti('lavoro', 'usurante', 'Lavoro', 'usurante');

    const inv = x.match(/[ ']invalid\w* (?:civile )?(?:al |del |di )?(\d{2,3}) ?(?:%|per cento)/);
    if (inv) metti('invalidita74', +inv[1] >= 74, 'Invalidità almeno al 74%', +inv[1] >= 74 ? 'sì' : 'no');
    if (L.ce(x, 'caregiver') || (L.ce(x, 'assisto ', 'mi occupo di ') && L.parente(x))) metti('caregiver', true, 'Assisti un familiare', 'sì');
    const dis = L.ce(x, 'prendo la naspi', 'sono in naspi', 'percepisco la naspi', 'ho la naspi') ? 'naspi_in_corso' : L.ce(x, 'non sono disoccupat') ? 'no' : null;
    metti('disoccupato', dis, 'Disoccupato', DISOCCUPATO[dis]);
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const chi = r.nascita_anno ? `Classe ${r.nascita_anno}` : '';
    const contr = r.contributi_anni !== undefined ? `${r.contributi_anni} anni di contributi` : '';
    const t = [chi, contr].filter(Boolean).join(', ');
    return t ? `${t}: quando puoi andare in pensione.` : 'Quando puoi andare in pensione.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'nascita_anno', testo: 'In che anno sei nato o nata?' },
    { id: 'contributi_anni', testo: 'Quanti anni di contributi hai già versato, più o meno?' },
    { id: 'sesso', testo: 'Sei donna o uomo? Per l\'anticipata i requisiti sono diversi.' },
    { id: 'mesi_anno', testo: 'Quanti mesi di contributi versi ogni anno da qui in avanti? 12 se lavori tutto l\'anno, 0 se hai smesso.' },
  ],

  async scoperte(r, L, c) {
    if (!r.nascita_anno) return [];
    const { datePensione, scrittoData, FONTI_NORME } = await import('./regole.js');
    // senza il mese di nascita il motore fa il conto due volte: nato a gennaio e nato a dicembre
    const mesi = r.nascita_mese ? [r.nascita_mese] : ['1', '12'];
    const esiti = mesi.map((m) => datePensione({ ...r, nascita_mese: m }, c.oggi));
    const e = esiti[esiti.length - 1];
    if (!e.uscite.length) return [];
    const fonte = (u) => FONTI_NORME[u?.fonti?.[0]]?.titolo || '';
    const quando = (id) => {
      const d = esiti.map((x) => x.uscite.find((u) => u.id === id)?.decorrenza).filter(Boolean);
      if (!d.length) return '';
      return d.length === 2 && d[0] !== d[1] ? `tra il ${scrittoData(d[0])} e il ${scrittoData(d[1])}, secondo il mese di nascita` : `dal ${scrittoData(d[0])}`;
    };
    const out = [];
    // le uscite riservate (APE sociale, precoci, usuranti, Opzione donna, Quote) solo se la persona ne ha parlato
    const pertinente = (u) => ['vecchiaia', 'vecchiaia71', 'anticipata', 'contributiva'].includes(u.id)
      || (u.id === 'ape' && (r.caregiver || r.invalidita74 || (r.disoccupato && r.disoccupato !== 'no') || r.lavoro))
      || (u.id === 'precoci' && r.precoce) || (u.id === 'usuranti' && r.lavoro) || (u.id === 'opzione_donna' && r.sesso === 'donna')
      || (u.id === 'quota' && /quota 10[0-3]/.test(c.originale.toLowerCase()));
    const prima = e.uscite.filter((u) => u.esito !== 'no' && u.decorrenza && pertinente(u)).sort((a, b) => a.decorrenza.localeCompare(b.decorrenza))[0];
    if (prima && quando(prima.id)) {
      out.push({ tono: prima.esito === 'si' ? 'si' : 'forse', titolo: `${prima.esito === 'si' ? 'La prima uscita' : 'Da verificare'}: ${prima.nome}, ${quando(prima.id)}.`, testo: `${prima.breve || ''}${prima.previsione ? ' Dopo il 2028 i requisiti sono stimati: cambiano con la speranza di vita.' : ''}`.trim(), fonte: fonte(prima) });
    }
    const vec = e.uscite.find((u) => u.id === 'vecchiaia');
    if (vec && vec.id !== prima?.id && quando('vecchiaia')) out.push({ tono: 'info', titolo: `Pensione di vecchiaia: ${quando('vecchiaia')}.`, testo: vec.previsione ? 'Dopo il 2028 i requisiti sono stimati: cambiano con la speranza di vita.' : '', fonte: fonte(vec) });
    const domanda = e.scadenze.find((s) => /^Domanda di pensione/.test(s.titolo));
    if (domanda && r.nascita_mese && out.length < 3) out.push({ tono: 'info', titolo: `Domanda all'INPS entro il ${scrittoData(domanda.data)}.`, testo: 'Se arriva dopo, la pensione parte più tardi.', fonte: fonte(e.uscite.find((u) => u.id === domanda.uscita)) });
    return out.slice(0, 3);
  },

  esempi: [
    ['quando vado in pensione? sono nato a maggio del 1963 e ho 38 anni di contributi', { nascita_anno: 1963, nascita_mese: '5', sesso: 'uomo', contributi_anni: 38 }],
    ['sono nata nel 1965, ho due figli e 30 anni di contributi, posso usare opzione donna?', { nascita_anno: 1965, sesso: 'donna', figli: 2, contributi_anni: 30 }],
    ['ho 62 anni e 41 anni di contributi, ho iniziato a lavorare a 16 anni', { nascita_anno: 1964, contributi_anni: 41, precoce: true }],
    ['sono un insegnante classe \'66, quando posso andare in pensione', { nascita_anno: 1966, gestione: 'scuola' }],
    ['lavoro dal 1990 come operaio in fabbrica, quanti anni di contributi servono per la pensione anticipata?', { prima_1996: true, gestione: 'privato' }],
    ['ape sociale: assisto mia madre con la 104 e ho 63 anni', { caregiver: true, nascita_anno: 1963 }],
    ['sono un artigiano, ho 35 anni e 6 mesi di contributi e non lavoro piu', { gestione: 'autonomo', contributi_anni: 35, contributi_mesi: 6, mesi_anno: 0 }],
    ['quota 41 per i lavoratori precoci, ho un\'invalidita al 75%', { invalidita74: true }],
    ['ho fatto un lavoro usurante per 10 anni, quando vado in pensione?', { lavoro: 'usurante' }],
  ],
};
