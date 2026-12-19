// «Raccontalo al Polpo» per Le strade del mio Comune sono sicure?: dalla frase al Comune e all'intervento da chiedere.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: regole e dati si caricano solo per le scoperte.

async function datiJSON(percorso) {
  const url = new URL(percorso, import.meta.url);
  if (typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(url, 'utf8'));
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const NOMI = { attraversamento: 'attraversamento pedonale', dosso: 'dosso o rallentatore', zona30: 'limite di 30 km/h', scuola: 'strada davanti alla scuola', illuminazione: 'illuminazione', semaforo: 'semaforo' };
const CHIEDERE = { attraversamento: 'un attraversamento pedonale più sicuro', dosso: 'un dosso o un altro rallentatore', zona30: 'il limite di 30 km/h', scuola: 'una strada più sicura davanti alla scuola', illuminazione: 'più luce sulla strada', semaforo: 'un semaforo' };

export default {
  strumento: 'strade',
  nome: 'Le strade del mio Comune sono sicure?',
  chiave: 'strade-v1',
  ancora: (r) => (/^\d{6}$/.test(r.istat || '') ? `istat=${r.istat}` : ''),
  parole: ['sicurezza stradale', 'strade sicure', 'strada sicura', 'strade pericolose', 'strada pericolosa', 'incrocio pericoloso', 'curva pericolosa', 'attraversamento pericoloso', 'quanti incidenti', 'incidenti stradali ci sono', 'incidenti nel mio comune', 'incidenti ci sono stati', 'sempre incidenti', 'fanno incidenti', 'tanti incidenti', 'troppi incidenti', 'morti sulla strada', 'morti sulle strade', 'zona 30', 'zone 30', 'trenta all\'ora', '30 all\'ora', '30 km/h', ' dosso', ' dossi', 'rallentatore', 'rallentatori', 'dissuasor', 'attraversamento pedonale', 'strisce pedonali', 'mettere un semaforo', 'un semaforo all', 'installare un semaforo', 'le macchine corrono', 'le auto corrono', 'macchine sfrecciano', 'auto sfrecciano', 'corrono troppo', 'vanno troppo forte', 'soldi delle multe', 'proventi delle multe', 'incassa di multe', 'incassa con le multe', 'piano del traffico', 'piano urbano del traffico'],
  peso: 1.5,

  leggi(x, L, c) {
    const r = {}, g = [];
    const intervento = L.opzione(x, [
      ['zona30', ['zona 30', 'zone 30', 'trenta all\'ora', '30 all\'ora', '30 km/h', 'limite di 30']],
      ['dosso', [' dosso', ' dossi', 'rallentator', 'dissuasor']],
      ['attraversamento', ['attraversamento', 'strisce pedonali', 'attraversare']],
      ['semaforo', ['semaforo']],
      ['illuminazione', ['illuminazione', 'al buio', 'e buia', 'lampion']],
    ]) || (L.ce(x, 'davanti alla scuola', 'davanti a scuola', 'fuori dalla scuola', 'uscita da scuola', 'zona scolastica', 'strada scolastica') ? 'scuola' : null); // l'intervento detto a parole viene prima del luogo
    if (intervento) { r.intervento = intervento; g.push({ etichetta: 'Cosa chiedere', valore: NOMI[intervento], campi: ['intervento'] }); }
    const cm = c.comuni[0];
    if (cm) {
      Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla });
      g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla'] });
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const dove = r.comune ? ` a ${r.comune}` : ' nel tuo Comune';
    return r.intervento ? `Chiedere ${CHIEDERE[r.intervento]}${dove}, con i dati sugli incidenti.` : `Gli incidenti stradali${dove}, e cosa puoi chiedere.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'Di quale Comune parliamo?', imposta: (r, cm) => Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }) },
  ],

  async scoperte(r) {
    const R = await import('./regole.js');
    const out = [];
    if (/^\d{6}$/.test(r.istat || '')) {
      try {
        const [comuni, confronto] = await Promise.all([datiJSON('../dati/comuni.json'), datiJSON('../dati/confronto.json')]);
        const idx = R.indicizza(comuni, confronto);
        const sigla = idx.righe.find((x) => x.istat === r.istat)?.sigla;
        if (sigla) idx.province[sigla] = await datiJSON(`../dati/p/${sigla}.json`);
        const e = R.stradeComune(idx, r.istat), q = R.riquadroPerTe(e);
        if (q) out.push({ tono: 'info', titolo: `${e.comune.nome}: ${q.titolo.charAt(0).toLowerCase()}${q.titolo.slice(1)}.`, testo: q.testo, fonte: R.FONTI.istat.titolo });
      } catch { /* senza dati restano le regole */ }
    }
    const i = R.INTERVENTI[r.intervento];
    if (i) out.push({ tono: 'info', titolo: `${i.nome}: cosa sapere prima di chiederlo.`, testo: i.sapere, fonte: R.FONTI[i.fonti[0]].titolo.split(':')[0] });
    else out.push({ tono: 'info', titolo: 'Metà dei soldi delle multe va alla sicurezza stradale.', testo: 'Il Comune ne dà conto ogni anno in una relazione pubblica: puoi chiederla.', fonte: R.FONTI.cds208.titolo.split(':')[0] });
    return out.slice(0, 3);
  },

  esempi: [
    ['le strade di Treviso sono sicure? quanti incidenti ci sono stati', { istat: '026086', comune: 'Treviso' }],
    ['vorrei un dosso in via Roma, le macchine corrono troppo', { intervento: 'dosso' }],
    ['come faccio a chiedere la zona 30 nel mio quartiere a Bologna', { intervento: 'zona30', istat: '037006' }],
    ['davanti alla scuola manca l\'attraversamento pedonale, a chi scrivo? abito a Lecce', { intervento: 'attraversamento', comune: 'Lecce' }],
    ['dove finiscono i soldi delle multe a Firenze', { istat: '048017' }],
    ['c\'e un incrocio pericoloso vicino casa, si puo mettere un semaforo?', { intervento: 'semaforo' }],
    ['quanti incidenti stradali ci sono a Bari', { istat: '072006' }],
    ['il mio comune ha il piano urbano del traffico? sto a Matera', { comune: 'Matera' }],
    ['strada pericolosa e senza illuminazione, la sera non si vede niente', { intervento: 'illuminazione' }],
    ['quanto incassa di multe il comune di Padova', { comune: 'Padova' }],
  ],
};
