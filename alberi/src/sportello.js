// «Raccontalo al Polpo» per Alberi per il futuro: dalla frase ai campi delle lettere (quanti alberi, dove, quando,
// la Regione per il vivaio, quale lettera). Contratto comune: sportello/LEGGIMI.md. Nessun import statico: la guida
// e le edizioni si caricano solo per le scoperte. Lo strumento non usa creaModulo: web/app.js prende il passaggio
// con la stessa chiave. Mai i dati di chi scrive (gruppo, referente, contatto): quelli li scrive la persona.

const CIRCA = { decina: 10, ventina: 20, trentina: 30, quarantina: 40, cinquantina: 50, sessantina: 60, settantina: 70, ottantina: 80, novantina: 90, centinaio: 100 };
const REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Umbria', "Valle d'Aosta", 'Veneto'];
const chiaveRegione = (s) => String(s).toLowerCase().replace(/-/g, ' ');
/** La Regione dei vivai: in Trentino-Alto Adige sono le due Province autonome. */
const regioneDi = (cm) => (cm.sigla === 'BZ' ? 'Provincia autonoma di Bolzano' : cm.sigla === 'TN' ? 'Provincia autonoma di Trento' : cm.regione || '');

export default {
  strumento: 'alberi',
  nome: 'Alberi per il futuro',
  chiave: 'alberi-v1',
  parole: [' alberi', 'alberell', 'piantare', 'piantiamo', 'piantumazion', 'mettere a dimora', 'messa a dimora', 'piantine', 'bosco urbano', 'forestazione', 'giornata degli alberi', 'giornata nazionale degli alberi', 'festa degli alberi', 'alberi per il futuro', 'vivaio', 'vivai forestali', 'ufficio verde', 'un albero per ogni nato'],

  leggi(x, L, c) {
    const r = {}, g = [];
    // quanti alberi: «30 alberi», «trenta alberelli», «una ventina di alberi»
    const m = x.match(/ (?:un|una) (decina|ventina|trentina|quarantina|cinquantina|sessantina|settantina|ottantina|novantina|centinaio) (?:di )?(?:alber|piant)/);
    const tondo = x.match(/ (cento|duecento|trecento|cinquecento|mille) (?:alber|piant)/);
    const n = m ? CIRCA[m[1]] : tondo ? { cento: 100, duecento: 200, trecento: 300, cinquecento: 500, mille: 1000 }[tondo[1]] : L.conta(x, 'alberi') ?? L.conta(x, 'piantine') ?? L.conta(x, 'piante');
    if (n && n >= 1 && n < 100000) { r.quanti = String(n); g.push({ etichetta: 'Alberi', valore: m ? `circa ${n}` : String(n), campi: ['quanti'] }); }

    // dove: un'area pubblica nominata («nel parco di via Roma», «nel giardino della scuola»), mai l'indirizzo di casa
    const a = x.match(/ (?:nel |nella |nei |nelle |in |al |all'|sul |sulla |lungo il |lungo la |presso il |presso la )(parco|giardino|giardini|aiuola|aiuole|area verde|cortile|piazza|viale|lungomare|campo sportivo|ex [a-z]+)((?: (?:di|del|della|dei|delle|degli|dello|via|viale|piazza|corso|san|santa|[a-z']{3,})(?= )){0,4})/);
    if (a) {
      const parole = `${a[1]}${a[2]}`.split(' ');
      const fine = parole.findIndex((w, i) => i > 0 && /^(a|ad|e|che|con|per|il|lo|la|le|i|gli|un|una|vicino|dove|quando|entro|come|nel|nella|in|perche|ma|o)$/.test(w));
      const area = L.maiuscolo((fine > 0 ? parole.slice(0, fine) : parole).join(' ').replace(/ (di|del|della|dei|delle|via|san)$/, ''));
      r.area = area; g.push({ etichetta: 'Dove', valore: area, campi: ['area'] });
    }

    // quando: la data proposta (senza anno vale la prossima volta che arriva)
    const d = L.date(x, { oggi: c.oggi, futuro: true }).find((t) => !t.circa);
    if (d) {
      const conAnno = /\d{4}/.test(x.slice(d.i, d.i + 24));
      r.data = !conAnno && d.iso < c.oggi ? L.iso(L.piuMesi(d.iso, 12)) : d.iso;
      g.push({ etichetta: 'Quando', valore: L.breve(r.data), campi: ['data'] });
    }

    // la Regione: dal Comune nominato, oppure scritta per nome
    const cm = c.comuni[0];
    const reg = cm ? regioneDi(cm) : REGIONI.find((n) => x.includes(` ${chiaveRegione(n)}`)) || (L.ce(x, ' bolzano', 'alto adige') ? 'Provincia autonoma di Bolzano' : L.ce(x, ' trento', ' trentino') ? 'Provincia autonoma di Trento' : '');
    if (cm) { r.comune = cm.nome; g.push({ etichetta: 'Comune', valore: cm.nome, campi: ['comune'] }); }
    if (reg) { r.regione = reg; g.push({ etichetta: 'Regione', valore: reg, campi: ['regione'] }); }

    const lettera = L.opzione(x, [
      ['vivaio', ['vivaio', 'vivai', 'piantine gratis', 'piante gratis', 'alberi gratis', 'dove prendo le piante', 'dove prendo gli alberi', 'dove trovo gli alberi', 'dove trovo le piante', 'chi ci da gli alberi', 'chi da le piante']],
      ['comune', ['al comune', 'dal comune', 'permesso', 'autorizzazion', 'area pubblica', "un'area", 'uno spazio', 'patto di collaborazione']],
    ]);
    if (lettera) { r.lettera = lettera; g.push({ etichetta: 'Lettera', valore: lettera === 'vivaio' ? 'al vivaio, per le piantine' : 'al Comune, per l\'area', campi: ['lettera'] }); }
    if (L.ce(x, ' scuola', ' scuole', 'classe', 'alunni', 'maestra', 'insegnant')) { r.scuola = true; g.push({ etichetta: 'Con', valore: 'una scuola', campi: ['scuola'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const quanti = r.quanti ? `${r.quanti} alberi` : 'Alberi';
    return `${quanti} da piantare${r.area ? ` (${r.area})` : ''}${r.comune ? ` a ${r.comune}` : r.regione ? ` in ${r.regione}` : ''}${r.data ? `, il ${L.lungo(r.data)}` : ''}.`;
  },

  decisive: [
    { id: 'regione', tipo: 'comune', testo: 'In quale Comune volete piantare?', imposta: (r, cm) => Object.assign(r, { comune: cm.nome, regione: regioneDi(cm) }) },
    { id: 'lettera', tipo: 'scelta', testo: 'Da dove vuoi partire?', scelte: [['comune', 'Chiedere l\'area al Comune'], ['vivaio', 'Chiedere le piantine al vivaio']] },
  ],

  async scoperte(r, L, c) {
    const [{ VIVAI, NAZIONALE, FONTI, faseDi }, { prossimaGiornata }] = await Promise.all([import('./guida.js'), import('./edizioni.js')]);
    const out = [];
    const v = r.regione && VIVAI[r.regione];
    if (v) out.push({ tono: v.url || v.email ? 'si' : 'info', titolo: `Le piantine ${/^Provincia/.test(r.regione) ? 'nella' : 'in'} ${r.regione}: ${v.nome}.`, testo: [v.come, v.quando ? `Quando: ${v.quando}` : ''].filter(Boolean).join(' '), fonte: v.fonte || FONTI.l113_2.titolo });
    if (r.scuola) out.push({ tono: 'info', titolo: NAZIONALE.nome + '.', testo: NAZIONALE.come, fonte: NAZIONALE.fonte });
    const oggi = c?.oggi || new Date().toISOString().slice(0, 10);
    const p = prossimaGiornata(oggi);
    out.push({ tono: 'info', titolo: p.giorni === 0 ? 'Oggi è la Giornata nazionale degli alberi.' : `La prossima Giornata nazionale degli alberi, il 21 novembre, è tra ${p.giorni} giorni.`, testo: faseDi(p.giorni).testo, fonte: FONTI.l10_1.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['vorrei piantare 30 alberi nel parco di via roma a Treviso il 21 novembre', { quanti: '30', area: 'Parco di Via Roma', data: 'AAAA-11-21', comune: 'Treviso', regione: 'Veneto' }],
    ['come faccio ad avere piantine gratis dal vivaio della regione lombardia', { lettera: 'vivaio', regione: 'Lombardia' }],
    ['con la scuola vogliamo organizzare la giornata degli alberi a Bari', { regione: 'Puglia', scuola: true }],
    ['il nostro comitato vuole mettere a dimora una ventina di alberi nel giardino della scuola', { quanti: '20', area: 'Giardino della Scuola' }],
    ['alberi per il futuro: come si chiede al comune un\'area per piantare', { lettera: 'comune' }],
    ['vogliamo fare un bosco urbano a San Giovanni in Persiceto', { regione: 'Emilia-Romagna', comune: 'San Giovanni in Persiceto' }],
    ['piantare alberi a Bolzano in primavera', { regione: 'Provincia autonoma di Bolzano' }],
    ['quando si piantano gli alberi?', {}],
    ['cento alberelli lungo il viale della stazione a Lecce il 15 marzo', { quanti: '100', area: 'Viale della Stazione', data: 'AAAA-03-15', regione: 'Puglia' }],
  ],
};
