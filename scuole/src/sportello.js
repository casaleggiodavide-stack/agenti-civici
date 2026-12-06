// «Raccontalo al Polpo» per Le scuole del mio Comune: dalla frase al Comune (#istat=) o al codice
// meccanografico della scuola (#scuola=). Contratto comune: sportello/LEGGIMI.md. Nessun import statico:
// le regole e i riquadri si caricano solo per le scoperte.

/** I riquadri di «Per te» già calcolati dallo strumento (per-te/dati/r/<sigla>.json), nel browser e in Node. */
async function riquadri(sigla) {
  if (!/^[A-Z]{2}$/.test(String(sigla || ''))) return {};
  const url = new URL(`../../per-te/dati/r/${sigla}.json`, import.meta.url);
  if (typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(url, 'utf8'));
  }
  const r = await fetch(url);
  return r.ok ? r.json() : {};
}

const ORDINI = { infanzia: 'scuola dell\'infanzia', primaria: 'scuola primaria', media: 'scuola media', superiore: 'scuola superiore', comprensivo: 'istituto comprensivo' };
const TEMI = { antincendio: 'antincendio', agibilita: 'agibilità e stabilità', sismica: 'sicurezza sismica', barriere: 'barriere architettoniche', evacuazione: 'piano di evacuazione' };

export default {
  strumento: 'scuole',
  nome: 'Le scuole del mio Comune',
  chiave: null,
  ancora: (r) => (r.istat ? `istat=${r.istat}` : r.codice ? `scuola=${r.codice}` : ''),
  // niente «scuola» da sola: ruberebbe le frasi di altri strumenti («i cani randagi vicino alla scuola»)
  parole: ['scuola elementare', 'scuole elementari', 'scuola media', 'scuole medie', 'scuola primaria', 'scuola dell\'infanzia', 'scuola materna', 'scuola superiore', ' liceo', 'istituto comprensivo', 'istituto tecnico', 'scuole di ', 'scuole del mio comune', 'scuole nel mio comune', 'scuola di mio figlio', 'scuola di mia figlia', 'scuola dei miei figli', 'scuola e sicura', 'scuola non ha l', 'scuola ha l', 'scuola sicura', 'scuole sicure', 'sicurezza della scuola', 'sicurezza delle scuole', 'scuola e antisismic', 'la scuola e antisismic', 'scuola antisismic', 'edificio scolastic', 'edifici scolastic', 'edilizia scolastic', 'agibilita', 'antincendio', 'prevenzione incendi', 'collaudo statico', 'codice meccanografico', 'piano di evacuazione', 'calcinacci', 'vulnerabilita sismica', 'verifica sismica'],

  leggi(x, L, c) {
    const r = {}, g = [];
    // il codice meccanografico (pubblico): quattro lettere e sei caratteri con almeno due cifre, es. TVPC01000R
    const cod = String(c.originale || '').match(/(?:^|[^A-Za-z0-9])([A-Za-z]{4}[0-9A-Za-z]{6})(?![A-Za-z0-9])/g)
      ?.map((m) => m.replace(/^[^A-Za-z]/, '').toUpperCase()).find((m) => (m.slice(4).match(/\d/g) || []).length >= 2);
    if (cod) { r.codice = cod; g.push({ etichetta: 'Codice della scuola', valore: cod, campi: ['codice'] }); }

    const ordine = L.opzione(x, [
      ['infanzia', ['infanzia', 'materna', ' asilo']],
      ['primaria', ['elementar', 'primaria']],
      ['media', ['scuola media', 'scuole medie', ' medie ', 'primo grado']],
      ['superiore', [' liceo', ' licei', 'istituto tecnico', 'istituto professionale', 'superiori', 'scuola superiore', ' itis', 'secondo grado']],
      ['comprensivo', ['comprensivo']],
    ]);
    if (ordine) { r.ordine = ordine; g.push({ etichetta: 'Scuola', valore: ORDINI[ordine], campi: ['ordine'] }); }

    const tema = L.opzione(x, [
      ['antincendio', ['antincendio', 'prevenzione incendi', ' cpi', ' scia', 'vigili del fuoco', 'incendio', 'estintor']],
      ['agibilita', ['agibilit', 'collaudo', 'crepe', 'calcinacci', 'crolla', 'crollo', 'soffitto', 'infiltrazion', 'cade a pezzi']],
      ['sismica', ['sismic', 'terremot']],
      ['barriere', ['barriere architettoniche', 'ascensore', 'carrozzina', 'rampa', 'servoscala']],
      ['evacuazione', ['piano di evacuazione', 'evacuazione', 'piano di emergenza', 'uscite di sicurezza']],
    ]);
    if (tema) { r.tema = tema; g.push({ etichetta: 'Ti interessa', valore: TEMI[tema], campi: ['tema'] }); }

    const cm = c.comuni[0];
    if (cm) {
      Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla });
      g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla'] });
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (r.codice && !r.comune) return `La scuola con codice ${r.codice}: l'edificio come lo descrive l'Anagrafe del Ministero.`;
    return `Gli edifici delle scuole statali${r.comune ? ` di ${r.comune}` : ' del tuo Comune'}${r.tema ? `: ${TEMI[r.tema]}` : ''}.`;
  },

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune è la scuola?', quando: (r) => !r.codice, imposta: (r, cm) => Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }) },
  ],

  async scoperte(r, L, c) {
    const out = [];
    const { responsabile, SCADENZE, FONTI, AVVERTENZA_NORME, AVVERTENZA_DATI } = await import('./regole.js');
    if (r.istat) {
      const q = ((await riquadri(r.sigla))[r.istat] || []).find((x) => x.id === 'scuole');
      if (q) out.push({ tono: 'info', titolo: `${r.comune ? `${r.comune}: ` : ''}${q.titolo.replace(/\.$/, '')}.`, testo: q.testo || '', fonte: q.fonte || '' });
      if (r.ordine) {
        const resp = responsabile([r.ordine === 'superiore' ? 'provincia' : 'comune'], { comune: { nome: r.comune, sigla: r.sigla } });
        const e = resp.enti[0];
        if (e) out.push({ tono: 'info', titolo: `Dell'edificio risponde ${e.tipo === 'comune' ? 'il ' : ''}${e.nome}.`, testo: [`Per legge deve fornirlo e mantenerlo: vale per ${e.per}.`, resp.valle].filter(Boolean).join(' '), fonte: resp.norme.map((k) => FONTI[k]?.titolo).filter(Boolean).join('; ') });
      }
    }
    if (r.tema === 'antincendio') {
      const oggi = c?.oggi || new Date().toISOString().slice(0, 10);
      const prossime = Object.values(SCADENZE).filter((s) => s.data >= oggi);
      if (prossime.length) out.push({ tono: 'info', titolo: prossime.map((s) => `${s.titolo}: entro ${/^(8|11) /.test(L.lungo(s.data)) ? 'l\'' : 'il '}${L.lungo(s.data)}`).join('. ') + '.', testo: AVVERTENZA_NORME, fonte: `${FONTI.dm2026.titolo}; ${FONTI.termineAntincendio.titolo}` });
    } else if (r.tema === 'sismica' || r.tema === 'barriere') {
      // la norma come la cita lo strumento: «D.P.R. …, art. 23: gli edifici scolastici devono…»
      const f = FONTI[r.tema === 'sismica' ? 'sismicaScuole' : 'barriere'].titolo;
      const i = f.indexOf(': ');
      out.push({ tono: 'info', titolo: `${f.charAt(i + 2).toUpperCase()}${f.slice(i + 3)}.`, testo: r.tema === 'sismica' ? '' : 'Lo strumento ti dice se nell\'Anagrafe l\'edificio ha rampe, ascensore e bagni accessibili.', fonte: f.slice(0, i) });
    } else if (r.tema) {
      out.push({ tono: 'info', titolo: 'I documenti dell\'edificio si possono chiedere all\'ente, senza spiegare perché.', testo: AVVERTENZA_DATI, fonte: FONTI.accesso.titolo });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['la scuola elementare di mio figlio a Treviso è sicura?', { istat: '026086', comune: 'Treviso', sigla: 'TV', ordine: 'primaria' }],
    ['il liceo di Bari ha il certificato antincendio?', { istat: '072006', ordine: 'superiore', tema: 'antincendio' }],
    ['scuole di Lecce: hanno l\'agibilita?', { istat: '075035', tema: 'agibilita' }],
    ['cadono calcinacci nella scuola media a Napoli', { istat: '063049', ordine: 'media', tema: 'agibilita' }],
    ['codice meccanografico TVPC01000R, la scuola ha il piano di evacuazione?', { codice: 'TVPC01000R', tema: 'evacuazione' }],
    ['quanti edifici scolastici ci sono a Firenze', { istat: '048017' }],
    ['la scuola di mia figlia non ha l\'ascensore e lei va in carrozzina', { tema: 'barriere' }],
    ['sicurezza delle scuole nel mio comune', {}],
    ['la scuola e antisismica? stiamo a San Giovanni in Persiceto', { istat: '037053', tema: 'sismica' }],
  ],
};
