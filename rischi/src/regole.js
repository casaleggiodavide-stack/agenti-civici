// I rischi del mio territorio: dal Comune ai dati ufficiali su terremoti, frane, alluvioni e vulcani, con il confronto
// con la mediana della Regione e dei Comuni simili, e cosa fare. Funzioni pure (niente DOM): i dati li prepara
// scripts/rischi-dati.py (rischi/dati/comuni.json, confronto.json, p/<SIGLA>.json).
//
// Neutralità: solo dati e confronti con le mediane, mai giudizi sui Comuni né aggettivi allarmanti. Se un dato
// manca, l'esito dice «serve un dato». Le classi e gli scenari sono quelli della fonte, con le parole della fonte.

import { PIANI, ZONE as ZONE_VULCANI } from './dati/vulcani.js';

export const VERIFICATO = '2026-12-05';

const NORMATTIVA = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const DPC = 'https://rischi.protezionecivile.gov.it/it/';
const INR = 'https://iononrischio.protezionecivile.it/it/preparati/';

/** Norme e pagine ufficiali citate, lette il 5/12/2026 (testo vigente su Normattiva; siti del Dipartimento della Protezione Civile, ISPRA, IT-alert). */
export const FONTI = {
  pcArt12: { titolo: 'Codice della protezione civile (d.lgs. 1/2018), art. 12, commi 4 e 5: il Comune approva il piano di protezione civile con delibera del consiglio, che stabilisce anche come farlo conoscere ai cittadini; il sindaco informa la popolazione sugli scenari di rischio e sul piano', url: `${NORMATTIVA}stato:decreto.legislativo:2018-01-02;1~art12` },
  pcArt18: { titolo: 'Codice della protezione civile (d.lgs. 1/2018), art. 18, commi 1 e 2: cosa contiene il piano (anche l\'informazione alla popolazione) e la partecipazione dei cittadini alla sua preparazione', url: `${NORMATTIVA}stato:decreto.legislativo:2018-01-02;1~art18` },
  accesso: { titolo: 'D.lgs. 33/2013, art. 5, comma 2: chiunque può chiedere documenti e dati delle pubbliche amministrazioni (accesso civico generalizzato)', url: `${NORMATTIVA}stato:decreto.legislativo:2013-03-14;33~art5` },
  alluvioni: { titolo: 'D.lgs. 49/2010, art. 6, comma 2: i tre scenari delle mappe di pericolosità da alluvione (frequenti, tempo di ritorno 20-50 anni; poco frequenti, 100-200 anni; scarsa probabilità o eventi estremi)', url: `${NORMATTIVA}stato:decreto.legislativo:2010-02-23;49~art6` },
  classificazione: { titolo: 'Dipartimento della Protezione Civile, classificazione sismica: zone, accelerazioni (OPCM 3519/2006) e atti regionali aggiornati a maggio 2025', url: `${DPC}sismico/attivita/classificazione-sismica/` },
  opcm3519: { titolo: 'Ordinanza del Presidente del Consiglio dei Ministri n. 3519 del 28 aprile 2006: criteri per le zone sismiche', url: 'https://rischi.protezionecivile.gov.it/static/9b53084678011aa60f249f05e7e4d9ed/ordinanza-3519.pdf' },
  ispraIndicatori: { titolo: 'ISPRA, indicatori di rischio frane e alluvioni', url: 'https://www.isprambiente.gov.it/it/attivita/suolo-e-territorio/dissesto-idrogeologico/indicatori-di-rischio' },
  ispraRapporto: { titolo: 'ISPRA, Dissesto idrogeologico in Italia: pericolosità e indicatori di rischio, edizione 2024 (Rapporto 415/2025)', url: 'https://www.isprambiente.gov.it/it/pubblicazioni/rapporti/dissesto-idrogeologico-in-italia-pericolosita-e-indicatori-di-rischio-edizione-2024' },
  allerteRegioni: { titolo: 'Dipartimento della Protezione Civile, l\'allerta meteo-idro sui siti delle strutture regionali', url: `${DPC}meteo-idro/allertamento/allertamento-meteo-idro-sui-siti-delle-strutture-regionali/` },
  allerteColori: { titolo: 'Dipartimento della Protezione Civile, i colori delle allerte meteo-idro', url: `${DPC}meteo-idro/allertamento/infografica-allerta-meteo-idro/` },
  itAlert: { titolo: 'IT-alert, il sistema di allarme pubblico: quando si usa', url: 'https://www.it-alert.it/it/quando-si-usa/' },
  itAlertCome: { titolo: 'IT-alert: come funziona', url: 'https://www.it-alert.it/it/come-funziona/' },
  itAlertNorme: { titolo: 'IT-alert: la normativa (dalla direttiva del 23 ottobre 2020 alla direttiva del 12 febbraio 2026)', url: 'https://www.it-alert.it/it/normativa/' },
  inrTerremoto: { titolo: 'Io non rischio, terremoto: cosa fare', url: `${INR}terremoto/cosa-fare/` },
  inrAlluvione: { titolo: 'Io non rischio, alluvione: cosa fare', url: `${INR}alluvione/cosa-fare/` },
  inrVulcani: { titolo: 'Io non rischio, vulcani', url: `${INR}vulcani/` },
  vulnerabilita: { titolo: 'Dipartimento della Protezione Civile, la vulnerabilità sismica degli edifici', url: `${DPC}sismico/attivita/vulnerabilita-sismica/` },
  sismabonus: { titolo: 'D.l. 63/2013, art. 16, commi 1-bis e seguenti: detrazione per gli interventi antisismici (sismabonus)', url: `${NORMATTIVA}stato:decreto.legge:2013-06-04;63~art16` },
  guideEntrate: { titolo: 'Agenzia delle Entrate, guide alle agevolazioni', url: 'https://www.agenziaentrate.gov.it/portale/web/guest/agevolazioni' },
};

// ---------- testi e numeri ----------

export const normalizza = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const intero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' });
export const numero = (n) => (n === null || n === undefined ? '—' : intero.format(n));
/** Una percentuale leggibile: «12,3%», «meno di 0,1%» per i valori piccoli ma non nulli, «0%». */
export const pc = (x) => {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  if (x > 0 && x < 0.05) return 'meno di 0,1%';
  return `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(Math.round(x * 10) / 10)}%`;
};
const quota = (n, tot) => (n === null || n === undefined || !tot ? null : (n / tot) * 100);
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const dataLunga = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${Number(m[3])} ${MESI[Number(m[2]) - 1]} ${m[1]}` : '';
};

// ---------- la ricerca del Comune ----------

/** Prepara l'indice: comuni.json, confronto.json (quando c'è) e i file delle province già caricati. */
export function indicizza(comuni, confronto = null, province = {}) {
  return {
    aggiornato: comuni.aggiornato, regioni: comuni.regioni, confronto, province,
    righe: comuni.comuni.map(([istat, nome, sigla, regione]) => ({ istat, nome, sigla, regione, regioneNome: comuni.regioni[regione] || '', n: normalizza(nome) })),
  };
}

/** I Comuni che corrispondono a quello che hai scritto: prima il nome intero, poi chi comincia così, poi chi lo contiene. «Castro LE» distingue gli omonimi. */
export function cerca(indice, testo, limite = 8) {
  let t = normalizza(testo);
  if (!t) return [];
  let sigla = '';
  const m = t.match(/^(.*?)\s+([a-z]{2})$/);
  if (m && indice.righe.some((r) => r.sigla.toLowerCase() === m[2] && r.n.startsWith(m[1]))) { t = m[1]; sigla = m[2].toUpperCase(); }
  const punti = (r) => (r.n === t ? 3 : r.n.startsWith(t) ? 2 : r.n.includes(` ${t}`) ? 1 : r.n.includes(t) ? 0.5 : -1);
  return indice.righe
    .filter((r) => (!sigla || r.sigla === sigla) && punti(r) >= 0)
    .sort((a, b) => punti(b) - punti(a) || a.n.length - b.n.length || a.n.localeCompare(b.n))
    .slice(0, limite);
}

/** La sigla del file di provincia da caricare per un Comune (null se il codice non esiste). */
export function provinciaDi(indice, istat) {
  return indice.righe.find((r) => r.istat === String(istat))?.sigla || null;
}

// ---------- terremoti: la zona sismica ----------

/** Le quattro zone, con le parole del Dipartimento della Protezione Civile e l'accelerazione dell'OPCM 3519/2006 (probabilità di superamento del 10% in 50 anni). */
export const ZONE_SISMICHE = {
  1: { testo: 'È la zona più pericolosa: la probabilità che capiti un forte terremoto è alta.', ag: 'tra 0,25 e 0,35 g' },
  2: { testo: 'In questa zona forti terremoti sono possibili.', ag: 'tra 0,15 e 0,25 g' },
  3: { testo: 'In questa zona i forti terremoti sono meno probabili che nelle zone 1 e 2.', ag: 'tra 0,05 e 0,15 g' },
  4: { testo: 'È la zona meno pericolosa: la probabilità che capiti un terremoto è molto bassa.', ag: 'fino a 0,05 g' },
};

/** Legge il codice della fonte: «2», «3S», «2A-3A-3B», «1b». La zona è la cifra; la lettera è una sottozona regionale. */
export function leggiZona(codice) {
  const parti = String(codice || '').split('-').map((s) => s.trim()).filter(Boolean);
  const valide = parti.filter((p) => /^[1-4][A-Za-z]?$/.test(p));
  if (!valide.length || valide.length !== parti.length) return null;
  const zone = [...new Set(valide.map((p) => Number(p[0])))].sort();
  return { codici: valide, zone, piuAlta: zone[0], sottozone: valide.some((p) => p.length > 1), divisa: valide.length > 1 };
}

/**
 * La zona sismica del Comune e cosa vuol dire. perRegione: {codice: numero di Comuni} nella Regione (confronto.json).
 * Se la Regione divide il territorio comunale fra più (sotto)zone, si dicono tutte.
 */
export function zonaSismica(codice, regioneNome = '', perRegione = null) {
  const z = leggiZona(codice);
  if (!z) {
    return { stato: 'serve-dato', testo: 'Serve un dato: il Comune non è nell\'elenco della classificazione sismica aggiornato a maggio 2025 (per esempio perché è nato da una fusione dopo quella data). Chiedi la zona all\'ufficio tecnico del Comune o guarda gli atti della Regione.', fonti: [FONTI.classificazione] };
  }
  const zona = ZONE_SISMICHE[z.piuAlta];
  const etichetta = z.divisa ? `zone ${z.codici.join(', ')}` : `zona ${z.codici[0]}`;
  const righe = [];
  if (z.divisa) righe.push(`La Regione divide il territorio del Comune fra più zone: ${z.codici.join(', ')}. La zona più pericolosa presente è la ${z.piuAlta}.`);
  righe.push(zona.testo);
  righe.push(`Per la zona ${z.piuAlta} l'accelerazione massima del terreno attesa con una probabilità del 10% in 50 anni è ${zona.ag} (g è l'accelerazione di gravità).`);
  if (z.sottozone) righe.push(`Le lettere sono sottozone stabilite dalla Regione${regioneNome ? ` ${regioneNome}` : ''}: il loro significato preciso è nella delibera regionale.`);
  righe.push('La zona serve alle regole amministrative e ai controlli sul territorio. Per progettare un edificio, dal 2009 si usa la pericolosità calcolata per il punto preciso del terreno (Norme tecniche per le costruzioni), non la zona del Comune.');
  let regione = null;
  if (perRegione) {
    const tot = Object.values(perRegione).reduce((a, b) => a + b, 0);
    const conta = {};
    for (const [k, n] of Object.entries(perRegione)) {
      const l = leggiZona(k);
      if (l) conta[l.piuAlta] = (conta[l.piuAlta] || 0) + n;
    }
    regione = { totale: tot, perZona: conta, stessa: conta[z.piuAlta] || 0 };
  }
  return { stato: 'ok', codice: String(codice), ...z, etichetta, titolo: `Zona sismica ${z.divisa ? z.codici.join(', ') : z.codici[0]}`, righe, regione, fonti: [FONTI.classificazione, FONTI.opcm3519] };
}

// ---------- frane e alluvioni ----------

export const CLASSI_FRANA = [
  ['P4', 'molto elevata'], ['P3', 'elevata'], ['P2', 'media'], ['P1', 'moderata'], ['AA', 'aree di attenzione'],
];
export const SCENARI_ALLUVIONE = [
  ['P3', 'elevata', 'alluvioni frequenti, tempo di ritorno tra 20 e 50 anni'],
  ['P2', 'media', 'alluvioni poco frequenti, tempo di ritorno tra 100 e 200 anni'],
  ['P1', 'bassa', 'scarsa probabilità o eventi estremi'],
];
const ELEMENTI = [['pop', 'Abitanti'], ['fam', 'Famiglie'], ['ed', 'Edifici'], ['im', 'Imprese (unità locali)'], ['bc', 'Beni culturali']];

function righeElementi(dati, n) {
  return ELEMENTI.map(([k, etichetta]) => {
    const v = dati?.[k];
    if (!v) return { id: k, etichetta, totale: null, classi: Array(n).fill(null) };
    const totale = v[0] ?? null;
    return { id: k, etichetta, totale, classi: v.slice(1, n + 1).map((x) => ({ n: x ?? null, pc: quota(x, totale) })) };
  });
}

/**
 * Le frane: abitanti, famiglie, edifici, imprese e beni culturali per classe di pericolosità dei Piani di assetto
 * idrogeologico (PAI). Le classi sono separate: P3+P4 sono le aree a pericolosità più alta («a rischio» per ISPRA).
 */
export function frane(f) {
  if (!f?.pop) return { stato: 'serve-dato', testo: 'Serve un dato: ISPRA non ha ancora gli indicatori per questo Comune (per esempio perché è nato da una fusione recente).', fonti: [FONTI.ispraRapporto] };
  const righe = righeElementi(f, 5);
  const somma = (r) => (r.classi[0]?.n ?? 0) + (r.classi[1]?.n ?? 0);
  for (const r of righe) r.p3p4 = r.totale === null && r.classi.every((c) => c === null) ? null : { n: somma(r), pc: quota(somma(r), r.totale) };
  const pop = righe[0];
  const nessuna = righe.every((r) => r.classi.every((c) => !c || !c.n));
  return {
    stato: 'ok', nessuna, righe, classi: CLASSI_FRANA, base: 'Censimento 2021', aggiornato: 'Mosaicatura ISPRA v. 5.0 - 2024',
    sintesi: nessuna
      ? 'Nelle mappe dei Piani di assetto idrogeologico non ci sono abitanti, edifici o beni culturali del Comune in aree a pericolosità da frana.'
      : `In aree a pericolosità da frana elevata o molto elevata (P3 e P4) vivono ${numero(pop.p3p4.n)} abitanti (${pc(pop.p3p4.pc)} dei residenti).`,
    fonti: [FONTI.ispraRapporto, FONTI.ispraIndicatori],
  };
}

/** Le alluvioni: abitanti e altri elementi negli scenari P3, P2, P1 (d.lgs. 49/2010). Si mostrano scenario per scenario, senza sommarli. */
export function alluvioni(a) {
  if (!a?.pop) return { stato: 'serve-dato', testo: 'Serve un dato: ISPRA non ha gli indicatori sulle alluvioni per questo Comune (per esempio perché è nato dopo il 2020).', fonti: [FONTI.ispraIndicatori] };
  const righe = righeElementi(a, 3);
  const nd = a.nd || [];
  const nessuna = righe.every((r) => r.classi.every((c) => !c || !c.n)) && !nd.length;
  const p2 = righe[0].classi[1];
  return {
    stato: 'ok', nessuna, righe, scenari: SCENARI_ALLUVIONE, nonMappati: nd, base: 'Censimento 2011', aggiornato: 'Mosaicatura ISPRA v. 5.0 - 2020',
    sintesi: nessuna
      ? 'Nelle mappe delle Autorità di bacino non ci sono abitanti, edifici o beni culturali del Comune in aree allagabili, in nessuno dei tre scenari.'
      : `Nello scenario di pericolosità media (P2, alluvioni poco frequenti) vivono in aree allagabili ${numero(p2?.n)} abitanti (${pc(p2?.pc)} dei residenti).`,
    fonti: [FONTI.alluvioni, FONTI.ispraIndicatori],
  };
}

// ---------- il confronto con le mediane ----------

export const INDICATORI = [
  ['pop_fr', 'Abitanti in aree a pericolosità da frana P3 e P4'],
  ['ed_fr', 'Edifici in aree a pericolosità da frana P3 e P4'],
  ['pop_idr', 'Abitanti in aree allagabili, scenario P2'],
  ['ed_idr', 'Edifici in aree allagabili, scenario P2'],
];

/** I valori del Comune per gli indicatori del confronto (in %), calcolati come nello script dei dati. */
export function valori(c) {
  const v = {};
  const f = c?.f, a = c?.a;
  if (f?.pop) v.pop_fr = quota((f.pop[1] ?? 0) + (f.pop[2] ?? 0), f.pop[0]);
  if (f?.ed && f.ed[0]) v.ed_fr = quota((f.ed[1] ?? 0) + (f.ed[2] ?? 0), f.ed[0]);
  if (a?.pop) v.pop_idr = quota(a.pop[2], a.pop[0]);
  if (a?.ed && a.ed[0]) v.ed_idr = quota(a.ed[2], a.ed[0]);
  return v;
}

/** «più alta», «più bassa» o «uguale» rispetto alla mediana, a una cifra decimale. Null se manca uno dei due numeri. */
export function relazione(valore, mediana) {
  if (valore === null || valore === undefined || mediana === null || mediana === undefined) return null;
  const a = Math.round(valore * 10), b = Math.round(mediana * 10);
  return a > b ? 'più alta' : a < b ? 'più bassa' : 'uguale';
}

/** Il confronto con la mediana dei Comuni della Regione e dei Comuni con il territorio alla stessa altitudine. */
export function confronti(c, confronto, regione) {
  if (!confronto) return { stato: 'serve-dato', righe: [] };
  const v = valori(c);
  const reg = confronto.regioni?.[regione] || null;
  const fa = c?.fa ?? null;
  const sim = fa === null ? null : confronto.fasce_mediane?.[String(fa)] || null;
  const fascia = fa === null ? null : confronto.fasce?.[fa] || null;
  const righe = INDICATORI.filter(([k]) => v[k] !== undefined && v[k] !== null).map(([k, etichetta]) => ({
    id: k, etichetta, valore: v[k],
    regione: reg ? { mediana: reg[k] ?? null, relazione: relazione(v[k], reg[k]) } : null,
    simili: sim ? { mediana: sim[k] ?? null, relazione: relazione(v[k], sim[k]), fascia } : null,
    italia: confronto.italia ? { mediana: confronto.italia[k] ?? null, relazione: relazione(v[k], confronto.italia[k]) } : null,
  }));
  return { stato: righe.length ? 'ok' : 'serve-dato', fascia, altitudine: c?.alt ?? null, righe };
}

// ---------- vulcani ----------

/** Le zone rosse e i piani nazionali che riguardano il Comune (lista vuota se nessuno). */
export function vulcani(istat) {
  return (ZONE_VULCANI[String(istat)] || []).map(([id, parte]) => ({ id, ...PIANI[id], parte, intero: parte === null }));
}

// ---------- cosa fare ----------

/** I passi, sempre uguali per tutti, con qualche dettaglio in più dove c'è una zona rossa. */
export function cosaFare(e) {
  const vul = e.vulcani || [];
  const alert = vul.filter((v) => v.itAlert === 'attivo').map((v) => v.vulcano);
  const sper = vul.filter((v) => v.itAlert === 'sperimentazione').map((v) => v.vulcano);
  return [
    {
      id: 'piano', titolo: 'Leggi il piano di protezione civile del Comune',
      testo: 'Ogni Comune deve avere un piano di protezione civile approvato dal consiglio comunale: dice quali sono gli scenari di rischio, dove sono le aree di attesa, come si avvisa la popolazione e chi aiuta le persone fragili. La stessa delibera stabilisce come farlo conoscere ai cittadini, e il sindaco deve informare la popolazione. Cercalo sul sito del Comune (spesso nella sezione «Protezione civile»). Se non lo trovi, chiedilo: chiunque può chiedere documenti a un ente pubblico, senza spiegare perché.',
      richiesta: `Il piano comunale di protezione civile vigente del Comune di ${e.comune.nome}, con la delibera del consiglio comunale che lo ha approvato e gli eventuali aggiornamenti successivi, comprese le mappe delle aree di attesa e di accoglienza.`,
      fonti: [FONTI.pcArt12, FONTI.pcArt18, FONTI.accesso],
    },
    {
      id: 'allerte', titolo: 'Sapere dove leggere le allerte',
      testo: `Le allerte per pioggia, temporali, frane e piene le emette la Regione (Centro funzionale) con i bollettini quotidiani a colori: verde, giallo, arancione, rosso. Il Comune le rilancia sul suo sito e sui suoi canali. IT-alert è un'altra cosa: un messaggio che arriva sul telefono a chi si trova nella zona di un grave pericolo imminente, senza app e senza registrazione. Dal 13 febbraio 2024 si usa per incidenti nucleari o emergenze radiologiche, incidenti rilevanti in stabilimenti industriali, collasso di una grande diga e attività vulcanica ai Campi Flegrei, al Vesuvio e sull'isola di Vulcano; maremoto e Stromboli sono in sperimentazione fino al 31 dicembre 2026, e per le piogge intense è prevista un'applicazione dedicata.${alert.length ? ` Il tuo Comune è in un'area dove IT-alert è attivo per il rischio vulcanico (${alert.join(', ')}).` : ''}${sper.length && !alert.length ? ` Per ${sper.join(', ')} IT-alert è in sperimentazione.` : ''}`,
      fonti: [FONTI.allerteRegioni, FONTI.allerteColori, FONTI.itAlert, FONTI.itAlertCome, FONTI.itAlertNorme],
    },
    {
      id: 'comportamenti', titolo: 'Cosa fare prima, durante e dopo',
      testo: 'La campagna nazionale «Io non rischio» spiega i comportamenti da tenere. Qui una sintesi: il testo completo è sul sito ufficiale.',
      elenchi: [
        { titolo: 'Terremoto', voci: [
          'Prima: fissa al muro mobili alti e scaffali, sposta quelli pesanti lontano da letti e divani, impara a chiudere gas, acqua e luce, prepara un kit di emergenza.',
          'Durante: in casa riparati vicino a un muro portante, sotto una trave o sotto un tavolo robusto e non uscire di corsa; all\'aperto allontanati da edifici, alberi e linee elettriche.',
          'Dopo: esci con le scarpe, senza ascensore, chiudi gas, acqua e luce e raggiungi le aree di attesa del piano comunale.',
        ], fonte: FONTI.inrTerremoto },
        { titolo: 'Alluvione', voci: [
          'Prima: informati sul piano comunale (zone allagabili, vie di fuga), segui le allerte, non tenere oggetti di valore in cantina, prepara un kit di emergenza.',
          'Durante: non scendere in cantine, garage o seminterrati, non uscire per spostare l\'auto, sali ai piani alti, evita sottopassi, argini e ponti.',
          'Dopo: aspetta le indicazioni delle autorità prima di rientrare, non bere l\'acqua del rubinetto finché non è dichiarata sicura.',
        ], fonte: FONTI.inrAlluvione },
        ...(vul.length ? [{ titolo: 'Vulcani', voci: ['Conosci il piano della tua zona: le aree di attesa, i percorsi e la Regione gemellata che ti accoglie. Segui solo le comunicazioni ufficiali.'], fonte: FONTI.inrVulcani }] : []),
      ],
      fonti: [FONTI.inrTerremoto, FONTI.inrAlluvione],
    },
    {
      id: 'casa', titolo: 'La tua casa',
      testo: 'Quanto un edificio resiste a un terremoto (la sua vulnerabilità) lo valuta un tecnico abilitato, ingegnere o architetto. Per i lavori antisismici sulla casa c\'è una detrazione fiscale, il sismabonus: percentuali, tetti e documenti sono nelle guide dell\'Agenzia delle Entrate. Qui non facciamo calcoli fiscali. La legge di bilancio 2027 è in approvazione e può cambiare le regole dal 1° gennaio 2027, quando entrano in vigore anche i nuovi testi unici fiscali: controlla la guida aggiornata prima di decidere.',
      fonti: [FONTI.vulnerabilita, FONTI.sismabonus, FONTI.guideEntrate],
    },
  ];
}

// ---------- l'esito ----------

/**
 * Tutto quello che si sa del Comune: zona sismica, frane, alluvioni, vulcani, confronto con le mediane, cosa fare.
 * indice: indicizza(comuni, confronto, {SIGLA: dati della provincia}); istat: codice di sei cifre.
 */
export function rischiComune(indice, istat) {
  const codice = String(istat || '').padStart(6, '0');
  const riga = indice?.righe?.find((r) => r.istat === codice);
  if (!riga) return { errore: `Non trovo un Comune con codice ISTAT ${codice}: controlla il codice o cerca il Comune per nome.` };
  const prov = indice.province?.[riga.sigla];
  if (!prov) return { errore: `Servono i dati della provincia ${riga.sigla} (rischi/dati/p/${riga.sigla}.json).`, sigla: riga.sigla };
  const c = prov[codice];
  if (!c) return { errore: `Il Comune ${riga.nome} non è nei dati preparati: serve un dato.` };
  const conf = indice.confronto;
  const regione = conf?.regioni?.[riga.regione] || null;
  const esito = {
    comune: { istat: codice, nome: riga.nome, sigla: riga.sigla, regione: riga.regione, regioneNome: riga.regioneNome, abitanti: c.ab ?? null, altitudine: c.alt ?? null },
    sismica: zonaSismica(c.z, riga.regioneNome, regione?.zone || null),
    frane: frane(c.f),
    alluvioni: alluvioni(c.a),
    vulcani: vulcani(codice),
    confronto: confronti(c, conf, riga.regione),
    idrogeo: `https://idrogeo.isprambiente.it/app/pir/comuni/${Number(codice)}`,
    aggiornato: conf?.aggiornato || indice.aggiornato || null,
    fonti: conf?.fonti || {},
  };
  esito.cosaFare = cosaFare(esito);
  return esito;
}

// ---------- il riquadro per «Per te» (gruppo «Come va il tuo Comune») ----------

/**
 * Proposta per per-te: un riquadro con lo stesso formato degli altri (id, gruppo, etichetta, titolo, testo, azioni, fonte).
 * Riceve l'esito di rischiComune; per-te può anche costruirlo dai soli campi z, f, a del Comune.
 */
export function riquadro(e) {
  if (!e || e.errore) return null;
  const righe = [];
  if (e.frane.stato === 'ok') righe.push(e.frane.nessuna ? 'Nessun abitante in aree a pericolosità da frana.' : `In aree a pericolosità da frana P3 e P4: ${pc(e.frane.righe[0].p3p4.pc)} degli abitanti.`);
  if (e.alluvioni.stato === 'ok') righe.push(e.alluvioni.nessuna ? 'Nessun abitante in aree allagabili.' : `In aree allagabili (scenario P2): ${pc(e.alluvioni.righe[0].classi[1]?.pc)} degli abitanti.`);
  if (e.vulcani.length) righe.push(`${e.vulcani.map((v) => v.titolo).join(' e ')}.`);
  return {
    id: 'rischi', gruppo: 'comune', etichetta: 'Rischi naturali',
    titolo: e.sismica.stato === 'ok' ? `${e.sismica.titolo}: ${e.sismica.righe[e.sismica.divisa ? 1 : 0].charAt(0).toLowerCase()}${e.sismica.righe[e.sismica.divisa ? 1 : 0].slice(1)}` : 'I rischi del tuo territorio',
    testo: righe.join(' '),
    azioni: [{ strumento: 'rischi', ancora: `istat=${e.comune.istat}`, testo: 'Rischi e cosa fare' }],
    fonte: 'Dipartimento della Protezione Civile; ISPRA',
  };
}

// ---------- in testo semplice (assistente e server MCP) ----------

const rel = (r, chi) => (r && r.mediana !== null && r.relazione ? `${r.relazione === 'uguale' ? 'uguale alla' : `${r.relazione} della`} mediana ${chi} (${pc(r.mediana)})` : '');

/** L'esito in testo semplice, per l'assistente e il server MCP. */
export function testo(e) {
  if (!e) return '';
  if (e.errore) return e.errore;
  const c = e.comune;
  const out = [`I rischi del territorio di ${c.nome} (${c.sigla}, ${c.regioneNome}), dati ufficiali aperti.`];
  const s = e.sismica;
  out.push('', 'Terremoti.');
  if (s.stato === 'ok') {
    out.push(`${s.titolo}. ${s.righe.join(' ')}`);
    if (s.regione) out.push(`Nella Regione ${s.regione.stessa} Comuni su ${s.regione.totale} hanno la stessa zona più pericolosa.`);
  } else out.push(s.testo);
  out.push('', 'Frane.');
  out.push(e.frane.stato === 'ok' ? e.frane.sintesi : e.frane.testo);
  if (e.frane.stato === 'ok' && !e.frane.nessuna) {
    const ed = e.frane.righe.find((r) => r.id === 'ed');
    if (ed?.p3p4) out.push(`Edifici in P3 e P4: ${numero(ed.p3p4.n)} (${pc(ed.p3p4.pc)}).`);
  }
  out.push('', 'Alluvioni.');
  out.push(e.alluvioni.stato === 'ok' ? e.alluvioni.sintesi : e.alluvioni.testo);
  if (e.alluvioni.stato === 'ok' && !e.alluvioni.nessuna) {
    const pop = e.alluvioni.righe[0];
    out.push(`Scenario P3 (frequenti): ${numero(pop.classi[0]?.n)} abitanti; scenario P1 (eventi estremi): ${numero(pop.classi[2]?.n)} abitanti.`);
  }
  if (e.confronto.stato === 'ok') {
    out.push('', 'Confronto.');
    for (const r of e.confronto.righe) {
      const parti = [rel(r.regione, 'della Regione'), rel(r.simili, `dei Comuni con altitudine mediana ${r.simili?.fascia || ''}`.trim())].filter(Boolean);
      out.push(`${r.etichetta}: ${pc(r.valore)}${parti.length ? `, ${parti.join('; ')}` : ''}.`);
    }
  }
  out.push('', 'Vulcani.');
  if (e.vulcani.length) for (const v of e.vulcani) out.push(`${v.titolo}${v.parte ? ` (${v.parte})` : ''}: ${v.testo} Atto: ${v.atto}. ${v.url}`);
  else out.push('Il Comune non è in una zona rossa ufficiale (Vesuvio, Campi Flegrei) né nei piani nazionali delle isole di Vulcano e Stromboli.');
  out.push('', 'Cosa fare.');
  for (const p of e.cosaFare) out.push(`${p.titolo}: ${p.testo} (${p.fonti.map((f) => f.url).join(' ; ')})`);
  out.push('', `Fonti: Dipartimento della Protezione Civile (classificazione sismica, maggio 2025, CC BY 4.0); ISPRA (indicatori di rischio frane 2024 e alluvioni 2020, CC BY 4.0); ISTAT. Scheda ISPRA del Comune: ${e.idrogeo}. Regole verificate il ${dataLunga(VERIFICATO)}.`);
  return out.join('\n');
}
