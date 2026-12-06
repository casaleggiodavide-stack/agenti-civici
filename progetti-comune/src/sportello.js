// «Raccontalo al Polpo» per I fondi europei nel mio Comune: lo strumento si apre dal Comune (#istat=).
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: regole e dati si caricano solo per le scoperte.
// Non c'è un questionario: chiave null, il Comune passa nell'indirizzo come codice ISTAT, che è pubblico.
// Le scoperte leggono solo il file della provincia (nel browser con fetch, nei test dal disco), non l'elenco
// completo dei Comuni: per questo non danno il confronto per abitante, che resta nello strumento.

const breveFonte = (f) => String(f?.titolo || '').split(',')[0].replace(/ \(.*$/, '');

/** I dati dello strumento: nel browser con fetch, nei test (Node) dal disco. */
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
  strumento: 'progetti-comune',
  nome: 'I fondi europei nel mio Comune',
  chiave: null,
  ancora: (r) => (/^\d{6}$/.test(r.istat || '') ? `istat=${r.istat}` : ''),
  peso: 1.5,
  parole: ['pnrr', 'progetti del pnrr', 'progetti pnrr', 'fondi del pnrr', 'soldi del pnrr', 'fondi europei', 'fondi ue', 'soldi europei', 'next generation', 'italia domani', 'recovery', 'progetti del comune', 'opere pubbliche', 'soggetto attuatore', ' cup ', 'opencup', 'finanziamenti europei', 'coesione', 'rigenerazione urbana'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; g.push({ etichetta: 'Comune', valore: cm.nome, campi: ['istat', 'comune', 'sigla'] }); }
    const tema = L.opzione(x, [
      ['M4', ['scuol', 'asilo', 'asili', 'nido', 'mensa', 'palestra', 'universita']],
      ['M6', ['ospedale', 'casa di comunita', 'case di comunita', 'sanita', 'ambulatori']],
      ['M2', ['ciclabil', 'fotovoltaic', 'efficientamento', 'dissesto idrogeologico', 'verde pubblico', 'rifiuti', 'acquedott']],
      ['M5', ['rigenerazione', 'piazza', 'centro sportivo', 'campo sportivo', 'sociale', 'periferi']],
      ['M1', ['digitale', 'digitalizzazione', 'sito del comune', 'cultura', 'turismo', 'borgo', 'borghi']],
      ['M3', ['ferrovi', 'stazione', 'porto']],
    ]);
    if (tema) { r.tema = tema; g.push({ etichetta: 'Tema', valore: { M1: 'digitale, cultura e turismo', M2: 'ambiente ed energia', M3: 'ferrovie e porti', M4: 'scuola e università', M5: 'sociale e rigenerazione urbana', M6: 'sanità' }[tema], campi: ['tema'] }); }
    if (L.ce(x, 'fermo', 'ferma', 'in ritardo', 'non finisce', 'non finiscono', 'mai finit', 'abbandonat', 'lavori bloccati')) { r.ritardo = true; g.push({ etichetta: 'Ti preoccupa', valore: 'un lavoro in ritardo', campi: ['ritardo'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    return r.comune ? `I progetti con fondi europei a ${r.comune}: quanti, per cosa, a che punto sono.` : 'I progetti con fondi europei di un Comune: quanti, per cosa, a che punto sono.';
  },

  decisive: [
    { id: 'istat', tipo: 'comune', testo: 'Di quale Comune vuoi vedere i progetti?', imposta: (r, cm) => { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; } },
  ],

  async scoperte(r, L, c) {
    const { progettiComune, FONTI, MISSIONI } = await import('./regole.js');
    const { euroParole } = await import('./comune/schede.js');
    const out = [];
    if (/^\d{6}$/.test(r.istat || '') && r.sigla) {
      const prov = await datiJSON(`../dati/p/${r.sigla}.json`).catch(() => null);
      if (prov) {
        // l'elenco minimo per il motore: solo questo Comune, senza popolazione (il confronto lo fa lo strumento).
        // La data di estrazione dei dati sta nell'elenco completo: qui non serve, perché le scoperte non mostrano
        // i progetti oltre la data di fine prevista, che dipendono da quella data.
        const s = progettiComune({ elenco: { comuni: [[r.istat, r.comune || '', r.sigla, '', 0]], fasce: {}, estrazione: c.oggi }, province: { [r.sigla]: prov } }, r.istat, new Date(`${c.oggi}T12:00:00`));
        if (s.esito === 'nessuno') out.push({ tono: 'info', titolo: `Nei dati non risultano progetti con fondi europei localizzati a ${r.comune}.`, testo: 'Lo strumento ti dice dove controllare: i progetti di area vasta possono essere registrati a nome di altri enti.', fonte: breveFonte(FONTI.localizzazione) });
        if (s.esito === 'ok') {
          const fmt = (v) => euroParole(v);
          out.push({ tono: 'info', titolo: `A ${r.comune} ${s.n === 1 ? 'c\'è 1 progetto' : `ci sono ${L.intero(s.n)} progetti`} con fondi europei, per ${fmt(s.valore)} in tutto.`, testo: `Di questi, ${fmt(s.fondiUe)} vengono dal PNRR e da altri fondi europei; il resto da altre fonti.`, fonte: breveFonte(FONTI.progetti) });
          const t = (r.tema && s.temi.find((x) => x.codice === r.tema)) || s.temi[0];
          if (t) out.push({ tono: 'info', titolo: `${t.nome}: ${t.n === 1 ? '1 progetto' : `${L.intero(t.n)} progetti`}, ${String(Math.round(t.su100))} euro ogni 100.`, testo: `Missione del PNRR «${t.esteso}».`, fonte: breveFonte(FONTI.progetti) });
          const conclusi = s.stati.find((x) => x.codice === 'c');
          if (conclusi) out.push({ tono: 'info', titolo: `Conclusi: ${L.intero(conclusi.n)} su ${L.intero(s.n)}.`, testo: `${conclusi.spiega} Lo strumento mostra anche quelli oltre la data di fine prevista, con il link alla scheda di ogni CUP.`, fonte: breveFonte(FONTI.opencup) });
        }
      }
    }
    if (!out.length && r.tema && MISSIONI[r.tema]) out.push({ tono: 'info', titolo: `I progetti di «${MISSIONI[r.tema].breve}» sono nella missione ${r.tema.slice(1)} del PNRR.`, testo: 'Scegli il Comune: lo strumento ti mostra quanti sono, quanto valgono e a che punto sono.', fonte: breveFonte(FONTI.progetti) });
    return out.slice(0, 3);
  },

  esempi: [
    ['quali progetti del pnrr ci sono nel mio comune? abito a Matera', { istat: '077014', comune: 'Matera' }],
    ['a Bari i fondi europei per le scuole come sono stati spesi?', { comune: 'Bari', tema: 'M4' }],
    ['il cantiere della piazza a Treviso e fermo da mesi, era un progetto pnrr', { comune: 'Treviso', tema: 'M5', ritardo: true }],
    ['quanti soldi europei sono arrivati a San Giovanni in Persiceto', { comune: 'San Giovanni in Persiceto' }],
    ['casa di comunita pnrr a Lecce', { comune: 'Lecce', tema: 'M6' }],
    ['la pista ciclabile fatta con i fondi europei', { tema: 'M2' }],
    ['opere pubbliche finanziate dal next generation eu nel comune di Pescara', { comune: 'Pescara' }],
    ['voglio vedere i progetti del comune', {}],
  ],
};
