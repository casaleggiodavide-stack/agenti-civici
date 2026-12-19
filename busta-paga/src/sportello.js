// «Raccontalo al Polpo» per Leggo la mia busta paga: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il Comune passa nell'indirizzo come codice ISTAT (#istat=), che è pubblico; lo stipendio resta nel passaggio.

const CASI = { netto: 'Dal lordo al netto', controllo: 'Controllo della busta paga', aumento: 'Un aumento' };
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const breveFonte = (f) => String(f?.titolo || '').split(':')[0];

/** I dati delle addizionali: nel browser con fetch, nei test (Node) dal disco. */
async function datiJSON(percorso) {
  const url = new URL(percorso, import.meta.url);
  if (typeof process !== 'undefined' && process.versions?.node && typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(url, 'utf8'));
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export default {
  strumento: 'busta-paga',
  nome: 'Leggo la mia busta paga',
  chiave: 'busta-paga-v1',
  ancora: (r) => (/^\d{6}$/.test(r.istat || '') ? `istat=${r.istat}` : ''),
  peso: 1.5, // espressioni specifiche: «stipendio» da solo resta a lavoro
  parole: ['capisco la busta', 'capito la busta', 'capire la busta', 'capisco il cedolino', 'capire il cedolino', 'leggere la busta paga', 'dal lordo al netto', 'lordo in netto', 'lordo al netto', 'lordo e netto', 'quanto prendo netto', 'quanto prendo di netto', 'quanto e il netto', 'quanto fa netto', 'quanto sono netti', 'quanti netti', 'quanto mi resta', 'quanto resta netto', 'stipendio netto', 'stipendio lordo', 'netto in busta', 'netto della busta', 'il netto e piu basso', 'il netto e sceso', 'il netto non torna', 'meno netto', ' ral ', 'aumento lordo', 'aumento di stipendio', 'lordi al mese', 'controllare la busta', 'controllo la busta', 'busta paga non torna', 'busta paga sbagliata', 'errore in busta', 'straordinari in busta', 'errore nella busta', 'voci della busta', 'trattenute in busta', 'trattenute della busta', 'trattenute sulla busta', 'trattenuto troppo', 'conguaglio irpef', 'conguaglio in busta', 'conguaglio di dicembre', 'tredicesima piu bassa', 'tredicesima netta', 'contributi in busta', 'trattamento integrativo', 'cedolino non torna'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '' || r[id] !== undefined) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const aum = L.ce(x, 'aumento', 'aumentano', 'aumentato lo stipendio', 'mi aumentan');
    const ctrl = L.ce(x, 'non torna', 'non tornano', 'controll', 'sbagliat', 'errore', 'errori', 'trattenut', 'conguaglio', 'piu basso', 'piu bassa', 'e sceso', 'meno netto', 'meno del solito');
    const netto = L.ce(x, 'lordo', 'lordi', ' ral ', 'netto', 'netti', 'netta');
    const caso = aum ? 'aumento' : ctrl ? 'controllo' : netto ? 'netto' : null;
    metti('caso', caso, 'Che cosa vuoi', CASI[caso]);

    const rapporto = L.opzione(x, [
      ['pubblico', ['insegnante', 'docente', 'professoressa', 'statale', 'dipendente pubblic', 'impiegato comunale', 'impiegata comunale', 'dipendente comunale', 'infermiera in ospedale pubblico', 'noipa', 'ministero', 'pubblica amministrazione']],
      ['privato', ['azienda privata', 'nel privato', 'apprendist', 'commess', 'operai', 'metalmeccanic', 'cooperativa', 'in fabbrica', 'negozio', 'supermercato']],
    ]);
    metti('rapporto', rapporto, 'Lavoro', rapporto === 'pubblico' ? 'nel pubblico' : 'nel privato');
    if (L.ce(x, 'insegnante', 'docente', 'professoressa', 'statale', 'noipa', 'ministero')) metti('ente', 'stato', 'Amministrazione', 'Stato o scuola');
    else if (L.ce(x, 'impiegato comunale', 'impiegata comunale', 'dipendente comunale')) metti('ente', 'enti', 'Amministrazione', 'ente locale');
    if (L.ce(x, 'apprendist')) metti('apprendista', true, 'Contratto', 'apprendistato');

    const men = x.match(/ (12|13|14|15) mensilita/) || (L.ce(x, 'quattordicesima') ? [0, '14'] : null);
    if (men) metti('mensilita', String(men[1]), 'Mensilità', String(men[1]));

    const pt = x.match(/ part[ -]time (?:al |del )?(\d{2}(?:,\d+)?) ?%/) || x.match(/ (\d{2}(?:,\d+)?) ?% part[ -]time/);
    if (L.ce(x, 'part time', 'part-time')) metti('part_time', true, 'Orario', pt ? `part-time ${pt[1]}%` : 'part-time');
    if (pt) r.percentuale = L.numero(pt[1]);

    // i soldi: l'aumento, il netto visto, il lordo
    for (const s of L.soldi(x)) {
      const prima = x.slice(Math.max(0, s.i - 34), s.i + 1);
      const dopo = x.slice(s.i + 1, s.i + 48);
      const annuo = /all'anno|annu|l'anno/.test(dopo) || / ral /.test(prima + ' ') || / ral /.test(dopo) || s.euro > 9000;
      if (caso === 'aumento' && r.aumento === undefined && /aument/.test(prima)) {
        metti('aumento', s.euro, 'Aumento lordo', `${L.euro(s.euro)} ${/all'anno|annu|l'anno/.test(dopo) || s.euro > 1500 ? "l'anno" : 'al mese'}`);
        r.aumento_periodo = /all'anno|annu|l'anno/.test(dopo) || s.euro > 1500 ? 'anno' : 'mese';
        continue;
      }
      if (/ nett[oi]/.test(dopo.slice(0, 22)) || / netto (?:di |e di |e |sono )?$/.test(prima) || /nett[oi] (?:in busta )?(?:di |e di |e |sono )?$/.test(prima)) {
        if (caso === 'controllo') metti('b_netto', s.euro, 'Netto in busta', L.euro(s.euro));
        continue;
      }
      if (/trattenut|conguaglio|addizional|irpef|contribut/.test(prima) && !/ lord/.test(dopo)) continue;
      if (r.lordo === undefined && s.euro >= 300 && (/lord|ral|stipendio|paga|guadagn|prendo/.test(prima) || /^\S+ ?(?:€|euro|eur)? ?(?:di )?lord|lordi|lordo|di ral| ral /.test(dopo))) {
        metti('lordo', s.euro, 'Paga lorda', `${L.euro(s.euro)} ${annuo ? "l'anno" : 'al mese'}`);
        r.periodo = annuo ? 'anno' : 'mese';
        const gl = g.find((y) => y.etichetta === 'Paga lorda'); gl.campi = ['lordo', 'periodo'];
      }
    }
    const ga = g.find((y) => y.etichetta === 'Aumento lordo');
    if (ga) ga.campi = ['aumento', 'aumento_periodo'];
    if (caso === 'aumento' && L.ce(x, 'rinnovo', 'contratto collettivo', 'ccnl')) metti('rinnovo', true, 'Aumento', 'da rinnovo del contratto');

    if (caso === 'controllo') {
      const i = MESI.findIndex((m) => new RegExp(` ${m} `).test(x));
      if (i >= 0) metti('b_mese', String(i + 1), 'Busta di', MESI[i]);
    }

    if (L.ce(x, 'moglie a carico', 'marito a carico', 'coniuge a carico')) metti('coniuge_carico', true, 'Coniuge', 'a carico');

    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; r.regione = cm.regione; g.push({ etichetta: 'Comune', valore: cm.nome, campi: ['istat', 'comune', 'sigla', 'regione'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const paga = r.lordo ? ` con ${L.euro(r.lordo)} lordi ${r.periodo === 'anno' ? "l'anno" : 'al mese'}` : '';
    if (r.caso === 'aumento') return `Un aumento${r.aumento ? ` di ${L.euro(r.aumento)} lordi ${r.aumento_periodo === 'anno' ? "l'anno" : 'al mese'}` : ''}${paga}: quanto ti resta.`;
    if (r.caso === 'controllo') return `La tua busta paga${r.b_mese ? ` di ${MESI[Number(r.b_mese) - 1]}` : ''}${r.b_netto ? `, ${L.euro(r.b_netto)} netti` : ''}: controlliamo se torna.`;
    return `Quanto prendi netto${paga}${r.comune ? `, residenza a ${r.comune}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'lordo', testo: 'Qual è la tua paga lorda al mese?', quando: (r) => r.lordo === undefined, imposta: (r, v) => { r.lordo = v; r.periodo = r.periodo || 'mese'; } },
    { id: 'mensilita' },
    { id: 'rapporto' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune hai la residenza?', quando: (r) => r.caso !== 'controllo', imposta: (r, cm) => { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; r.regione = cm.regione; } },
  ],

  async scoperte(r, L) {
    const { valutaBusta, preparaComune, FONTI, GLOSSARIO } = await import('./regole.js');
    const out = [];
    if (r.caso === 'controllo' && !(r.lordo > 0 && r.mensilita)) {
      const c = GLOSSARIO.find(([t]) => t === 'Conguaglio');
      const mese = Number(r.b_mese);
      if (mese === 12 || mese === 1 || mese === 2 || !mese) out.push({ tono: 'info', titolo: 'Tra dicembre e febbraio c\'è il conguaglio.', testo: c[1], fonte: breveFonte(FONTI.ritenute) });
      out.push({ tono: 'info', titolo: 'In busta le trattenute devono esserci una per una.', testo: 'Se una riga non si capisce, puoi chiedere al datore di spiegarla: la lettera è pronta.', fonte: breveFonte(FONTI.busta) });
      return out;
    }
    if (!(r.lordo > 0 && r.mensilita)) return [];
    let comune = null;
    if (/^\d{6}$/.test(r.istat || '') && r.sigla) {
      try {
        const [stato, prov] = await Promise.all([datiJSON('../../tasse/dati/stato.json'), datiJSON(`../../tasse/dati/p/${r.sigla}.json`)]);
        comune = preparaComune(stato, [r.istat, r.comune || '', r.sigla, { TN: 'Trento', BZ: 'Bolzano' }[r.sigla] || r.regione || ''], prov[r.istat] || null);
      } catch { comune = null; }
    }
    const e = valutaBusta(r, { comune });
    if (!e.annuo) return [];
    out.push({ tono: e.verdetto.tono === 'si' ? 'si' : 'info', titolo: `${e.verdetto.titolo}.`, testo: e.verdetto.testo, fonte: breveFonte(r.caso === 'aumento' && e.aumento?.rinnovo?.esito === 'si' ? FONTI.rinnovi : FONTI.tuir11) });
    if (e.mese.aggiuntiva && r.caso !== 'aumento') out.push({ tono: 'info', titolo: `La tredicesima è più bassa: circa ${L.euro(Math.round(e.mese.aggiuntiva.netto))} netti.`, testo: 'Sulla mensilità in più non ci sono detrazioni.', fonte: breveFonte(FONTI.ritenute) });
    const b = e.annuo.fisco.bonus[0] || e.annuo.fisco.detrazioni.find((d) => d.id === 'cuneo');
    if (b) out.push({ tono: 'si', titolo: `${b.nome}: circa ${L.euro(Math.round(b.euro))} in un anno.`, testo: 'Il datore la applica in automatico: controlla che ci sia in busta.', fonte: breveFonte(FONTI[b.fonte]) });
    return out.slice(0, 3);
  },

  esempi: [
    ['prendo 1.800 euro lordi al mese per 14 mensilità, quanto prendo netto?', { caso: 'netto', lordo: 1800, periodo: 'mese', mensilita: '14' }],
    ['mi offrono una ral di 32.000 euro, a quanto corrisponde lo stipendio netto? abito a Torino', { caso: 'netto', lordo: 32000, periodo: 'anno', istat: '001272' }],
    ['vorrei calcolare dal lordo al netto, sono apprendista con 1.450 euro lordi', { caso: 'netto', apprendista: true, rapporto: 'privato', lordo: 1450 }],
    ['mi danno un aumento lordo di 100 euro al mese, quanto mi resta?', { caso: 'aumento', aumento: 100, aumento_periodo: 'mese' }],
    ['aumento di stipendio di 150 euro lordi per il rinnovo del ccnl, guadagno 28000 euro lordi all\'anno', { caso: 'aumento', aumento: 150, rinnovo: true, lordo: 28000, periodo: 'anno' }],
    ['la busta paga non torna: a dicembre il netto è più basso, 1.320 euro netti', { caso: 'controllo', b_mese: '12', b_netto: 1320 }],
    ['vorrei controllare la busta paga di ottobre, secondo me hanno trattenuto troppo', { caso: 'controllo', b_mese: '10' }],
    ['perche la tredicesima netta e piu bassa dello stipendio netto?', { caso: 'controllo' }],
    ['non capisco le trattenute in busta, c\'è un conguaglio irpef di 240 euro', { caso: 'controllo' }],
    ['sono insegnante, stipendio lordo 29.500 euro all\'anno, 13 mensilità, vivo a Napoli', { caso: 'netto', rapporto: 'pubblico', ente: 'stato', lordo: 29500, periodo: 'anno', mensilita: '13', comune: 'Napoli' }],
    ['credo ci sia un errore in busta paga, mancano gli straordinari di novembre', { caso: 'controllo', b_mese: '11' }],
  ],
};
