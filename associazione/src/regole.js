// Regole di «Fondare un'associazione». Funzioni pure, senza DOM: le usano la pagina, i test, lo
// sportello e il server MCP. Ogni soglia, termine e importo viene da associazione/dati/fonti.json
// (norme lette sul testo vigente di Normattiva il 13/12/2026, vedi scripts/associazione-dati.py).
// Niente pareri: lo strumento dice quale forma corrisponde a quello che il gruppo vuole fare,
// cosa comporta e cosa costa, con la norma. La scelta e le firme sono del gruppo.
//
//   valutaAssociazione(r, { oggi, comune })  forma adatta, controlli, passi, costi, obblighi, fisco, documenti
//   scegliForma(r)                          solo la forma (e le alternative)
//   comuneDa(dati, istat)                   il Comune dai dati preparati (Regione, Prefettura, enti RUNTS)
//   ufficioRunts(regione, sigla)            l'ufficio del RUNTS competente
//   testo(esito)                            l'esito in testo semplice
//   riquadroPerTe(comune)                   il riquadro per «Per te»

import DATI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, aggiungiGiorni, giorniTra } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
const R = DATI.regole;

/** Le fonti: id → { titolo, url, testo, dal_2027? }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo, ...(r.dal_2027 ? { dal_2027: r.dal_2027 } : {}) }]));

// ---------- le soglie, tutte con la loro fonte ----------

export const SOGLIE = {
  persone_odv_aps: 7,            // d.lgs. 117/2017, artt. 32 e 35
  lavoratori_su_volontari: 0.5,  // artt. 33 e 36
  lavoratori_su_soci_aps: 0.2,   // art. 36 (venti per cento)
  patrimonio_associazione: 15000, // art. 22, comma 4
  forfetario_86: 85000,          // art. 86, comma 1
  coeff_odv: 0.01,               // art. 86, comma 3
  coeff_aps: 0.03,
  l398: 400000,                  // legge 398/1991, art. 1
  coeff_l398: 0.03,              // legge 398/1991, art. 2, comma 5
  rendiconto_cassa: 300000,      // art. 13, comma 2
  rendiconto_aggregato: 60000,   // art. 13, comma 2-bis
  registro_fisso: 200,           // d.l. 104/2013, art. 26
  bollo_foglio: 16,              // d.l. 43/2013, art. 7-bis; foglio = 4 facciate (D.P.R. 642/1972, art. 5)
  giorni_registrazione: 30,      // D.P.R. 131/1986, art. 13; dal 2027 d.lgs. 123/2025, art. 17
  giorni_eas: 60,                // d.l. 185/2008, art. 30
  giorni_bilancio: 180,          // d.lgs. 117/2017, art. 48, comma 3
  giorni_runts: 60,              // art. 47, commi 3 e 4
  giorni_prefettura: 120,        // D.P.R. 361/2000, art. 1, comma 5
  giorni_registro_sport: 45,     // d.lgs. 39/2021, art. 6, comma 4
};

// esempio per il bollo: atto costitutivo e statuto di 12 facciate (3 fogli), in due originali
const FOGLI_ESEMPIO = 3, ORIGINALI = 2;

export const SCOPI = [
  ['quartiere', 'Un comitato o un\'associazione di quartiere'],
  ['cultura', 'Cultura, musica, teatro, tempo libero'],
  ['volontariato', 'Aiutare altre persone: assistenza, ambiente, protezione civile'],
  ['sport', 'Uno sport dilettantistico'],
  ['scuola', 'Genitori di una scuola'],
  ['altro', 'Altro'],
];

export const FORME = {
  comitato: { nome: 'Comitato', breve: 'per un solo scopo, poi si chiude', ets: false },
  non_riconosciuta: { nome: 'Associazione non riconosciuta', breve: 'la forma più semplice, senza registri', ets: false },
  aps: { nome: 'Associazione di promozione sociale (APS)', breve: 'iscritta al RUNTS, per i soci e per gli altri', ets: true, sigla: 'APS', parole: /\baps\b|promozione sociale/i },
  odv: { nome: 'Organizzazione di volontariato (ODV)', breve: 'iscritta al RUNTS, soprattutto per gli altri', ets: true, sigla: 'ODV', parole: /\bodv\b|organizzazione di volontariato/i },
  altro_ets: { nome: 'Associazione del Terzo settore («altri enti»)', breve: 'iscritta al RUNTS, senza il numero minimo di APS e ODV', ets: true, sigla: 'ETS', parole: /\bets\b|terzo settore/i },
  asd: { nome: 'Associazione sportiva dilettantistica (ASD)', breve: 'iscritta al Registro delle attività sportive', ets: false, sigla: 'ASD', parole: /sportiv[ao] dilettantistic[ao]|\basd\b/i },
};

// ---------- utilità ----------

const lungo = (d) => (d ? d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const eur = (n) => `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: 'always' }).format(n)} euro`;
const pct = (x) => `${(x * 100).toLocaleString('it-IT', { maximumFractionDigits: 0 })}%`;

/** Numero da stringa o numero; accetta la virgola decimale. null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };
const intero = (x) => { const n = pos(x); return n === null ? null : Math.floor(n); };
const fonte = (id) => FONTI[id] ? { id, titolo: FONTI[id].titolo, url: FONTI[id].url } : null;
const vero = (x) => x === true;
const falso = (x) => x === false;

/** C'è sport nell'attività? */
export const conSport = (r = {}) => r.scopo === 'sport' || r.sport === true;

// ---------- la forma ----------

/**
 * La forma che corrisponde alle risposte, con le alternative.
 * @returns {{ forma: string|null, perche: string, alternative: {forma, perche}[], mancano: string[] }}
 */
export function scegliForma(r = {}) {
  const mancano = [];
  const persone = intero(r.persone);
  const sport = conSport(r);
  const vuoleRunts = vero(r.contributi_pubblici) || vero(r.cinque_mille) || r.scopo === 'volontariato';
  if (!r.scopo) return { forma: null, perche: 'Serve sapere cosa volete fare.', alternative: [], mancano: ['scopo'] };
  if (!sport && !r.durata) mancano.push('durata');

  if (r.durata === 'temporaneo' && !sport) {
    return {
      forma: 'comitato', mancano,
      perche: 'Avete un solo obiettivo, che poi finisce: il comitato è fatto per questo (soccorso, beneficenza, un\'opera, una festa).',
      alternative: [{ forma: 'non_riconosciuta', perche: 'Se pensate di continuare anche dopo, meglio un\'associazione: ha regole sui soci e un fondo comune.' }],
    };
  }
  if (sport) {
    const alt = [];
    if (persone !== null && persone >= SOGLIE.persone_odv_aps && !falso(r.volontari)) alt.push({ forma: 'aps', perche: 'Un\'APS iscritta al RUNTS che fa sport dilettantistico può iscriversi anche al Registro delle attività sportive (d.lgs. 36/2021, art. 6, comma 1, lettera c-bis): avete le regole del Terzo settore e quelle dello sport.' });
    alt.push({ forma: 'non_riconosciuta', perche: 'Se volete solo giocare tra amici, senza affiliazione né campionati, basta un\'associazione non riconosciuta: ma niente agevolazioni sportive.' });
    return { forma: 'asd', mancano, perche: 'Fate sport dilettantistico: l\'associazione sportiva dilettantistica è la forma pensata per questo, con le sue agevolazioni.', alternative: alt };
  }
  if (!vuoleRunts) {
    if (r.contributi_pubblici === undefined) mancano.push('contributi_pubblici');
    if (r.cinque_mille === undefined) mancano.push('cinque_mille');
    const alt = [];
    if (persone !== null && persone >= SOGLIE.persone_odv_aps && !falso(r.volontari)) alt.push({ forma: r.beneficiari === 'altri' ? 'odv' : 'aps', perche: `Siete almeno ${SOGLIE.persone_odv_aps}: potete iscrivervi al RUNTS come ${r.beneficiari === 'altri' ? 'ODV' : 'APS'}, anche più avanti. Servono più adempimenti, ma arrivano 5 per mille, convenzioni con il Comune e agevolazioni fiscali.` });
    else alt.push({ forma: 'altro_ets', perche: 'Se più avanti vorrete il 5 per mille o i contributi riservati al Terzo settore, potete iscrivervi al RUNTS.' });
    return { forma: 'non_riconosciuta', mancano, perche: 'Non vi servono registri: un\'associazione non riconosciuta nasce con un accordo scritto tra i soci, costa poco e si gestisce con poche regole.', alternative: alt };
  }
  // vogliono contributi pubblici, 5 per mille o fare volontariato: Terzo settore
  if (persone === null) mancano.push('persone');
  if (r.volontari === undefined) mancano.push('volontari');
  const perAltri = r.beneficiari === 'altri' || (r.scopo === 'volontariato' && r.beneficiari !== 'soci');
  const odvAps = perAltri ? 'odv' : 'aps';
  if (persone !== null && persone < SOGLIE.persone_odv_aps) {
    return {
      forma: 'altro_ets', mancano,
      perche: `Siete in ${persone}: per essere ${odvAps === 'odv' ? 'ODV' : 'APS'} servono almeno ${SOGLIE.persone_odv_aps} persone. Intanto potete iscrivervi al RUNTS nella sezione «altri enti del Terzo settore», che non ha un numero minimo.`,
      alternative: [{ forma: odvAps, perche: `Quando sarete almeno ${SOGLIE.persone_odv_aps} potrete chiedere di passare alla sezione ${odvAps === 'odv' ? 'ODV' : 'APS'}.` }, { forma: 'non_riconosciuta', perche: 'Se rinunciate a 5 per mille e contributi riservati al Terzo settore, basta un\'associazione non riconosciuta.' }],
    };
  }
  if (falso(r.volontari)) {
    return {
      forma: 'altro_ets', mancano,
      perche: 'ODV e APS lavorano soprattutto con i volontari: se l\'attività la fanno persone pagate, la sezione giusta del RUNTS è «altri enti del Terzo settore».',
      alternative: [{ forma: 'non_riconosciuta', perche: 'Senza il RUNTS restate un\'associazione non riconosciuta, con meno obblighi ma senza 5 per mille.' }],
    };
  }
  return {
    forma: odvAps, mancano,
    perche: odvAps === 'odv'
      ? 'Lavorate soprattutto per altre persone, con i volontari: è la definizione di organizzazione di volontariato.'
      : 'Lavorate per i soci, le loro famiglie e anche per altri, con i volontari: è la definizione di associazione di promozione sociale.',
    alternative: [{ forma: odvAps === 'odv' ? 'aps' : 'odv', perche: odvAps === 'odv' ? 'Se le attività sono soprattutto per i soci e le loro famiglie, la forma è l\'APS.' : 'Se le attività sono soprattutto per altre persone (chi ha bisogno), la forma è l\'ODV.' }, { forma: 'non_riconosciuta', perche: 'Se rinunciate a 5 per mille e convenzioni, basta un\'associazione non riconosciuta.' }],
  };
}

// ---------- il territorio ----------

/** L'ufficio del RUNTS competente: della Regione o, in Trentino-Alto Adige, della Provincia autonoma (art. 47, comma 1). */
export function ufficioRunts(regione, sigla) {
  if (sigla === 'TN') return 'ufficio del RUNTS della Provincia autonoma di Trento';
  if (sigla === 'BZ') return 'ufficio del RUNTS della Provincia autonoma di Bolzano';
  if (!regione) return null;
  return `ufficio regionale del RUNTS della Regione ${regione}`;
}

/** Il Comune dai dati preparati (src/dati/comuni.js): { istat, nome, sigla, regione, prefettura, runts }. */
export function comuneDa(dati, istat) {
  if (!dati || !istat) return null;
  const c = dati.comuni.find((x) => x[0] === istat);
  if (!c) return null;
  const [, nome, sigla] = c;
  const p = dati.prefetture?.[sigla];
  const conti = dati.runts?.perComune?.[istat];
  return {
    istat, nome, sigla, regione: dati.regioni?.[sigla] || '',
    prefettura: p ? { nome: p[0], pec: p[1], indirizzo: p[2] } : null,
    runts: conti ? Object.fromEntries(dati.runts.sezioni.map((s, i) => [s, conti[i]])) : null,
    runts_letto: dati.runts?.letto || null,
    runts_motivo: dati.runts ? '' : (dati.runts_motivo || ''),
  };
}

const NOMI_SEZIONI = { odv: 'organizzazioni di volontariato', aps: 'associazioni di promozione sociale', filantropici: 'enti filantropici', imprese_sociali: 'imprese sociali', reti: 'reti associative', mutuo_soccorso: 'società di mutuo soccorso', altri: 'altri enti del Terzo settore' };

// ---------- la valutazione ----------

/**
 * Tutto l'esito per il gruppo.
 * @param {object} r risposte del questionario (vedi src/domande.js)
 * @param {{ oggi?: string, comune?: object }} o comune = comuneDa(...) se il gruppo ha scelto il Comune
 */
export function valutaAssociazione(r = {}, { oggi, comune = null } = {}) {
  const oggiD = oggiDi(oggi);
  const s = scegliForma(r);
  const f = s.forma;
  const F = f ? FORME[f] : null;
  const ets = Boolean(F?.ets);
  const persone = intero(r.persone);
  const lavoratori = intero(r.lavoratori);
  const nVol = intero(r.n_volontari);
  const ricavi = pos(r.ricavi);
  const patrimonio = pos(r.patrimonio);
  const voci = [], passi = [], costi = [], obblighi = [], fiscale = [], scadenze = [], avvisi = [], documenti = [];
  const usate = new Set();
  const usa = (...ids) => { ids.forEach((i) => usate.add(i)); return fonte(ids[0]); };

  if (!f) {
    return {
      forma: null, scelta: s, verdetto: { tono: 'dato', titolo: 'Dicci cosa volete fare', testo: 'Rispondi alla prima domanda: dallo scopo dipende la forma giusta.' },
      voci: [{ esito: 'dato', titolo: 'Serve lo scopo', spiegazione: 'Comitato di quartiere, cultura, volontariato, sport, genitori di una scuola: la forma cambia.', dato: 'scopo' }],
      passi, costi, totale: null, obblighi, fiscale, responsabilita: null, riconoscimento: null, scadenze, documenti, avvisi, territorio: null, fonti: [], verificato: VERIFICATO,
    };
  }

  // ---- i controlli ----
  if (s.mancano.includes('durata')) voci.push({ esito: 'dato', titolo: 'Un solo obiettivo o un\'attività che continua?', spiegazione: 'Per un solo scopo basta un comitato; per un\'attività stabile serve un\'associazione.', dato: 'durata' });
  if (['aps', 'odv', 'altro_ets'].includes(f) || s.alternative.some((a) => ['aps', 'odv'].includes(a.forma))) {
    if (persone === null) voci.push({ esito: 'dato', titolo: 'Quante persone fondano l\'associazione?', spiegazione: `ODV e APS ne vogliono almeno ${SOGLIE.persone_odv_aps}.`, dato: 'persone', fonte: usa('odv', 'aps') });
    else if (['aps', 'odv'].includes(f)) voci.push({ esito: 'si', titolo: `Siete ${persone}: il minimo è ${SOGLIE.persone_odv_aps}`, spiegazione: 'Se dopo la costituzione scendete sotto sette, avete un anno per tornare al numero minimo, altrimenti si cambia sezione del RUNTS.', fonte: usa(f === 'odv' ? 'odv' : 'aps') });
    else if (f === 'altro_ets' && persone < SOGLIE.persone_odv_aps) voci.push({ esito: 'no', titolo: `Siete ${persone}: per ODV e APS servono almeno ${SOGLIE.persone_odv_aps} persone`, spiegazione: 'La sezione «altri enti del Terzo settore» non ha un numero minimo.', fonte: usa('odv', 'aps', 'sezioni_runts') });
  }
  if (['aps', 'odv'].includes(f)) {
    if (r.volontari === undefined) voci.push({ esito: 'dato', titolo: 'Le attività le fanno i soci volontari?', spiegazione: 'ODV e APS devono lavorare soprattutto con il volontariato dei soci.', dato: 'volontari', fonte: usa(f) });
    else voci.push({ esito: 'si', titolo: 'Il lavoro lo fanno soprattutto i volontari', spiegazione: 'È un requisito di ODV e APS. I volontari non si pagano: si rimborsano solo le spese.', fonte: usa('volontari') });
  }
  if (vero(r.pagati) && ['aps', 'odv'].includes(f)) {
    if (lavoratori === null || nVol === null) voci.push({ esito: 'dato', titolo: 'Quante persone pagate e quanti volontari?', spiegazione: f === 'odv' ? 'In un\'ODV i lavoratori non possono superare la metà dei volontari.' : 'In un\'APS i lavoratori non possono superare la metà dei volontari o il 20% dei soci.', dato: lavoratori === null ? 'lavoratori' : 'n_volontari', fonte: usa(f === 'odv' ? 'odv_risorse' : 'aps_risorse') });
    else {
      const maxVol = Math.floor(nVol * SOGLIE.lavoratori_su_volontari);
      const maxSoci = persone !== null ? Math.floor(persone * SOGLIE.lavoratori_su_soci_aps) : 0;
      const max = f === 'aps' ? Math.max(maxVol, maxSoci) : maxVol;
      const ok = lavoratori <= max;
      voci.push({
        esito: ok ? 'si' : 'no',
        titolo: ok ? `${lavoratori} ${lavoratori === 1 ? 'persona pagata' : 'persone pagate'}: dentro il limite di ${max}` : `${lavoratori} persone pagate: il limite è ${max}`,
        spiegazione: f === 'odv' ? `Con ${nVol} volontari, al massimo ${maxVol} lavoratori (la metà).` : `Con ${nVol} volontari e ${persone ?? '?'} soci, al massimo ${max} lavoratori (la metà dei volontari o il ${pct(SOGLIE.lavoratori_su_soci_aps)} dei soci, il più alto dei due).`,
        fonte: usa(f === 'odv' ? 'odv_risorse' : 'aps_risorse'),
      });
    }
  }
  if (f === 'asd') {
    if (r.affiliazione === 'si') voci.push({ esito: 'si', titolo: 'Vi affiliate a un organismo sportivo', spiegazione: 'È l\'organismo affiliante a mandare la domanda di iscrizione al Registro delle attività sportive. L\'affiliazione si rinnova ogni anno.', fonte: usa('asd_iscrizione', 'asd_forma') });
    else if (r.affiliazione === 'no') voci.push({ esito: 'no', titolo: 'Senza affiliazione niente Registro sportivo', spiegazione: 'Senza iscrizione al Registro l\'associazione non è riconosciuta come dilettantistica: niente legge 398/1991, niente 5 per mille sportivo, niente esenzione dal bollo.', fonte: usa('asd_registro', 'asd_iscrizione') });
    else voci.push({ esito: 'dato', titolo: 'A chi vi affilierete?', spiegazione: 'Federazione sportiva nazionale, Disciplina sportiva associata o Ente di promozione sportiva: serve per il Registro.', dato: 'affiliazione', fonte: usa('asd_forma') });
  }
  if (vero(r.eventi)) {
    if (ricavi === null) voci.push({ esito: 'dato', titolo: 'Quanto pensate di incassare da eventi, bar e vendite?', spiegazione: 'Le soglie fiscali dipendono da questi incassi.', dato: 'ricavi' });
    else if (['aps', 'odv'].includes(f)) {
      const ok = ricavi <= SOGLIE.forfetario_86;
      const coeff = f === 'odv' ? SOGLIE.coeff_odv : SOGLIE.coeff_aps;
      voci.push({ esito: ok ? 'si' : 'forse', titolo: ok ? `${eur(ricavi)} di incassi: potete usare il regime forfetario` : `${eur(ricavi)}: oltre gli ${eur(SOGLIE.forfetario_86)} del regime forfetario`, spiegazione: ok ? `Il reddito tassabile sarebbe il ${pct(coeff)} degli incassi commerciali: ${eur(Math.round(ricavi * coeff))}. Niente IVA da versare sulle operazioni in Italia.` : 'Sopra la soglia si applicano le regole ordinarie: serve un commercialista.', fonte: usa('forfetario_86') });
    } else if (f === 'asd') {
      const ok = ricavi <= SOGLIE.l398;
      voci.push({ esito: ok ? 'si' : 'forse', titolo: ok ? `${eur(ricavi)} di proventi commerciali: potete scegliere la legge 398/1991` : `${eur(ricavi)}: oltre i ${eur(SOGLIE.l398)} della legge 398/1991`, spiegazione: ok ? `Reddito tassabile pari al ${pct(SOGLIE.coeff_l398)} dei proventi commerciali (${eur(Math.round(ricavi * SOGLIE.coeff_l398))}) più le plusvalenze; serve l'affiliazione.` : 'Sopra la soglia si applicano le regole ordinarie: serve un commercialista.', fonte: usa('l398') });
    } else if (f === 'altro_ets') {
      voci.push({ esito: 'forse', titolo: 'Incassi commerciali in un ente del Terzo settore', spiegazione: 'Il regime forfetario dell\'art. 86 è solo per ODV e APS: per gli altri enti valgono le regole del titolo X del Codice, con un commercialista.', fonte: usa('fiscale_ets', 'forfetario_86') });
    } else {
      voci.push({ esito: 'forse', titolo: 'Eventi a pagamento e vendite sono attività commerciale', spiegazione: 'Per un\'associazione che non è del Terzo settore né sportiva non c\'è un regime forfetario dedicato: se l\'attività è abituale servono la partita IVA e un commercialista.', fonte: usa('tuir_148', 'codice_fiscale') });
    }
  }
  if (vero(r.cinque_mille)) {
    if (ets) voci.push({ esito: 'si', titolo: 'Il 5 per mille: sì, dopo l\'iscrizione al RUNTS', spiegazione: 'Lo chiedete nella domanda di iscrizione; per l\'anno in corso conta entro il 10 aprile.', fonte: usa('cinque_mille', 'cinque_mille_termini') });
    else if (f === 'asd') voci.push({ esito: 'forse', titolo: 'Il 5 per mille: solo con una rilevante attività di interesse sociale', spiegazione: 'Le ASD iscritte al Registro possono riceverlo se svolgono una rilevante attività di interesse sociale; la domanda si fa sul sito del CONI entro il 10 aprile.', fonte: usa('cinque_mille', 'cinque_mille_termini') });
    else voci.push({ esito: 'no', titolo: 'Il 5 per mille non arriva senza registro', spiegazione: 'Possono riceverlo gli enti iscritti al RUNTS e le ASD iscritte al Registro sportivo.', fonte: usa('cinque_mille') });
  }
  if (vero(r.contributi_pubblici)) {
    if (['aps', 'odv'].includes(f)) voci.push({ esito: 'si', titolo: 'Convenzioni con il Comune: dopo sei mesi di iscrizione', spiegazione: 'Le convenzioni per servizi sociali sono riservate a ODV e APS iscritte al RUNTS da almeno sei mesi, con il solo rimborso delle spese.', fonte: usa('convenzioni') });
    else voci.push({ esito: 'forse', titolo: 'Contributi pubblici: dipende dal bando', spiegazione: 'Molti bandi chiedono l\'iscrizione a un registro; le convenzioni dell\'art. 56 sono solo per ODV e APS. Leggi il bando prima di scegliere.', fonte: usa('convenzioni') });
  }
  // nome
  const nome = (r.nome_associazione || '').trim();
  if (nome && F?.parole && f !== 'altro_ets' && !F.parole.test(nome)) {
    voci.push({ esito: 'forse', titolo: `Nel nome manca «${F.sigla}»`, spiegazione: f === 'asd' ? 'Il nome di un\'ASD deve indicare la finalità sportiva e la natura dilettantistica, per esempio «… associazione sportiva dilettantistica».' : `Il nome deve contenere «${F.sigla}» o la forma estesa, per esempio «${nome} ${F.sigla}».`, fonte: usa(f === 'asd' ? 'asd_forma' : f) });
  }

  // ---- responsabilità e personalità giuridica ----
  let responsabilita, riconoscimento = null;
  const conPersonalita = vero(r.tutela) && (ets ? patrimonio !== null && patrimonio >= SOGLIE.patrimonio_associazione : false);
  if (f === 'comitato') responsabilita = { titolo: 'Chi organizza risponde di persona', testo: 'Organizzatori e chi gestisce i fondi rispondono personalmente che i soldi vadano allo scopo annunciato; i componenti di un comitato non riconosciuto rispondono personalmente e in solido dei debiti. Chi dona deve solo versare quanto promesso.', fonte: usa('comitato') };
  else if (conPersonalita) responsabilita = { titolo: 'Con la personalità giuridica risponde solo l\'associazione', testo: 'Per i debiti risponde soltanto l\'associazione con il suo patrimonio.', fonte: usa('personalita_ets') };
  else responsabilita = { titolo: 'Chi firma per l\'associazione risponde anche con i propri beni', testo: 'Per i debiti rispondono il fondo comune e, personalmente e in solido, le persone che hanno agito in nome e per conto dell\'associazione: di solito il presidente e chi firma i contratti. Per questo conviene decidere in assemblea le spese importanti e non fare debiti oltre il fondo.', fonte: usa('responsabilita_38') };
  if (vero(r.tutela) && f !== 'comitato') {
    if (ets) {
      if (patrimonio === null) voci.push({ esito: 'dato', titolo: 'Quanto patrimonio potete mettere?', spiegazione: `Per la personalità giuridica un'associazione del Terzo settore deve avere almeno ${eur(SOGLIE.patrimonio_associazione)} liquidi e disponibili.`, dato: 'patrimonio', fonte: usa('personalita_ets') });
      else voci.push({ esito: patrimonio >= SOGLIE.patrimonio_associazione ? 'si' : 'no', titolo: patrimonio >= SOGLIE.patrimonio_associazione ? `${eur(patrimonio)}: basta per la personalità giuridica` : `${eur(patrimonio)}: ne servono almeno ${eur(SOGLIE.patrimonio_associazione)}`, spiegazione: 'Se poi il patrimonio cala di oltre un terzo per perdite, l\'assemblea deve ricostituirlo o cambiare forma.', fonte: usa('personalita_ets') });
      riconoscimento = { titolo: 'Personalità giuridica con il notaio', testo: `Atto costitutivo per atto pubblico dal notaio, patrimonio minimo di ${eur(SOGLIE.patrimonio_associazione)}; il notaio controlla e chiede lui l'iscrizione al RUNTS entro 20 giorni.`, fonte: usa('personalita_ets') };
    } else {
      voci.push({ esito: 'forse', titolo: 'Personalità giuridica: decide la Prefettura', spiegazione: 'Per le associazioni fuori dal Terzo settore la legge chiede un patrimonio «adeguato» allo scopo, senza una cifra: lo valuta la Prefettura.', fonte: usa('riconoscimento_dpr361') });
      riconoscimento = { titolo: 'Personalità giuridica dalla Prefettura', testo: `Domanda alla Prefettura della provincia della sede${comune?.prefettura ? ` (${comune.prefettura.nome})` : ''}, con copia autentica di atto e statuto e la prova del patrimonio; risposta entro ${SOGLIE.giorni_prefettura} giorni.`, fonte: usa('riconoscimento_dpr361') };
    }
  }

  // ---- costi ----
  const bolloEsempio = SOGLIE.bollo_foglio * FOGLI_ESEMPIO * ORIGINALI;
  const notaio = Boolean(riconoscimento);
  costi.push(notaio
    ? { voce: 'Atto costitutivo dal notaio', euro: null, nota: 'Per la personalità giuridica serve l\'atto pubblico: chiedete un preventivo al notaio.', fonte: usa(ets ? 'personalita_ets' : 'riconoscimento_dpr361') }
    : { voce: 'Atto costitutivo e statuto', euro: 0, nota: 'Una scrittura privata firmata da tutti i fondatori: potete scriverla voi, qui sotto trovi le bozze.', fonte: usa(ets ? 'atto_ets' : f === 'asd' ? 'asd_statuto' : 'contenuto_statuto_cc') });
  if (f === 'odv') costi.push({ voce: 'Imposta di registro', euro: 0, nota: 'Le ODV ne sono esenti, anche prima dell\'iscrizione al RUNTS.', fonte: usa('registro_ets', 'registro_pratica') });
  else costi.push({ voce: f === 'comitato' ? 'Imposta di registro, se registrate l\'atto' : 'Imposta di registro', euro: SOGLIE.registro_fisso, facoltativo: f === 'comitato', nota: f === 'asd' ? 'In misura fissa per gli atti costitutivi delle ASD.' : ets ? 'In misura fissa per gli enti del Terzo settore. Si paga con il modello F24.' : 'In misura fissa. Si paga con il modello F24.', fonte: usa(f === 'asd' ? 'asd_registro_imposta' : ets ? 'registro_ets' : 'registro_pratica', 'misura_fissa') });
  costi.push({
    voce: f === 'comitato' ? 'Marche da bollo, se registrate l\'atto' : 'Marche da bollo', euro: bolloEsempio, facoltativo: f === 'comitato',
    nota: f === 'asd'
      ? `${SOGLIE.bollo_foglio} euro ogni 4 facciate su ogni originale (esempio: 12 facciate in due originali = ${eur(bolloEsempio)}). Gli atti delle ASD riconosciute ai fini sportivi ne sono esenti: chiedete all'ufficio se vale già alla costituzione.`
      : ets ? `${SOGLIE.bollo_foglio} euro ogni 4 facciate su ogni originale (esempio: 12 facciate in due originali = ${eur(bolloEsempio)}). Gli atti degli enti del Terzo settore sono esenti dal bollo: chiedete all'ufficio se lo applica già prima dell'iscrizione al RUNTS.`
        : `${SOGLIE.bollo_foglio} euro ogni 4 facciate su ogni originale (esempio: 12 facciate in due originali = ${eur(bolloEsempio)}).`,
    fonte: usa(f === 'asd' ? 'asd_bollo' : ets ? 'registro_ets' : 'bollo', 'bollo'),
  });
  if (ets) costi.push({ voce: 'PEC e firma digitale del presidente', euro: null, nota: 'Servono per la domanda al RUNTS: il prezzo lo fa il fornitore che scegliete.', fonte: usa('requisiti_tecnici_runts') });
  if (vero(r.volontari) || ets || f === 'asd') costi.push({ voce: 'Assicurazione dei volontari', euro: null, nota: f === 'asd' ? 'Responsabilità civile verso terzi: il premio lo fa la compagnia.' : 'Infortuni, malattie e responsabilità civile: il premio lo fa la compagnia.', fonte: usa(f === 'asd' ? 'asd_volontari' : 'assicurazione') });
  const totale = costi.reduce((t, c) => t + (c.facoltativo ? 0 : c.euro || 0), 0);

  // ---- passi ----
  const nomeForma = F.nome;
  passi.push({ quando: 'prima', titolo: f === 'comitato' ? 'Scrivete l\'atto costitutivo del comitato' : 'Scrivete insieme atto costitutivo e statuto', testo: ets ? 'Descrivete le attività con le parole dell\'elenco dell\'art. 5 del Codice del Terzo settore e mettete tutte le clausole dell\'art. 21: le bozze qui sotto le hanno già.' : f === 'asd' ? 'Lo statuto deve avere le clausole dell\'art. 7 del d.lgs. 36/2021, altrimenti il Registro sportivo non vi iscrive. Molti organismi sportivi danno un modello.' : f === 'comitato' ? 'Scrivete lo scopo, chi organizza, chi tiene i soldi e a chi andranno i fondi che avanzano.' : 'Mettete nello statuto le clausole dell\'art. 148 del TUIR: servono perché le quote e le attività per i soci non siano tassate.', fonte: usa(ets ? 'atto_ets' : f === 'asd' ? 'asd_statuto' : f === 'comitato' ? 'comitato' : 'tuir_148', ets ? 'attivita_interesse_generale' : 'contenuto_statuto_cc') });
  passi.push({ quando: 'giorno', titolo: notaio ? 'Firmate l\'atto dal notaio' : 'Fate l\'assemblea dei fondatori', testo: notaio ? 'Il notaio riceve l\'atto pubblico e controlla patrimonio e requisiti.' : 'Firmate atto e statuto in due originali, eleggete consiglio direttivo e presidente, fissate la quota. Mettete tutto a verbale.', fonte: usa(notaio ? (ets ? 'personalita_ets' : 'riconoscimento_dpr361') : 'registro_pratica') });
  passi.push({ quando: 'trenta', titolo: 'Chiedete il codice fiscale dell\'associazione', testo: 'Modello AA5/6 all\'Agenzia delle Entrate, firmato dal presidente, con copia di atto e statuto: in ufficio, per posta, per PEC o dall\'area riservata. Se venderete beni o servizi in modo abituale, chiedete anche la partita IVA.', fonte: usa('codice_fiscale') });
  if (!notaio) passi.push({ quando: 'trenta', titolo: f === 'comitato' ? 'Se volete, registrate l\'atto' : `Registrate atto e statuto entro ${SOGLIE.giorni_registrazione} giorni`, testo: 'All\'Agenzia delle Entrate con il modello 69 e i due originali; l\'imposta di registro si paga con F24. Un originale vi torna con gli estremi della registrazione.', fonte: usa('termine_registrazione', 'registro_pratica') });
  passi.push({ quando: 'trenta', titolo: 'Aprite un conto intestato all\'associazione', testo: 'Con il codice fiscale dell\'associazione. Così il fondo comune resta separato dai soldi di ognuno.', fonte: usa(f === 'comitato' ? 'comitato' : 'non_riconosciuta') });
  if (!ets && f !== 'comitato') passi.push({ quando: 'trenta', titolo: `Inviate il modello EAS entro ${SOGLIE.giorni_eas} giorni`, testo: f === 'asd' ? 'Serve perché quote e corrispettivi dei soci non siano tassati. Non serve alle ASD iscritte che non svolgono attività commerciale. Dal 2027 l\'articolo è abrogato: verificate dove è finito l\'obbligo.' : 'Serve perché quote e corrispettivi dei soci non siano tassati. Dal 2027 l\'articolo è abrogato: verificate dove è finito l\'obbligo.', fonte: usa('eas') });
  if (ets) {
    passi.push({ quando: 'poi', titolo: `Chiedete l'iscrizione al RUNTS come ${F.sigla === 'ETS' ? '«altro ente del Terzo settore»' : F.sigla}`, testo: `Domanda online del presidente, con SPID o CIE, firma digitale e PEC dell'associazione, all'${comune ? ufficioRunts(comune.regione, comune.sigla) : 'ufficio del RUNTS della vostra Regione'}. Risposta entro ${SOGLIE.giorni_runts} giorni; se non arriva, l'iscrizione è accolta.${vero(r.cinque_mille) ? ' Nella domanda dite che volete il 5 per mille.' : ''}`, fonte: usa('iscrizione_runts', 'requisiti_tecnici_runts', 'portale_runts') });
    passi.push({ quando: 'poi', titolo: 'Dopo l\'iscrizione aggiungete la sigla al nome', testo: F.sigla === 'ETS' ? 'Indicate gli estremi dell\'iscrizione al RUNTS negli atti, nella corrispondenza e nelle comunicazioni.' : `«${F.sigla}» va nel nome e in ogni comunicazione, insieme agli estremi dell'iscrizione.`, fonte: usa(f === 'altro_ets' ? 'ets' : f) });
    passi.push({ quando: 'poi', titolo: 'Assicurate i volontari e iscriveteli nel registro', testo: 'Infortuni, malattie e responsabilità civile; nel registro vanno i volontari non occasionali. Tenete anche il libro dei soci e i libri delle assemblee e del consiglio.', fonte: usa('assicurazione', 'volontari', 'libri_sociali') });
  }
  if (f === 'asd') {
    passi.push({ quando: 'poi', titolo: 'Affiliatevi e chiedete l\'iscrizione al Registro sportivo', testo: `L'organismo a cui vi affiliate manda la domanda al Dipartimento per lo sport, che decide entro ${SOGLIE.giorni_registro_sport} giorni.`, fonte: usa('asd_iscrizione', 'portale_sport') });
    passi.push({ quando: 'poi', titolo: 'Assicurate i volontari', testo: 'Per la responsabilità civile verso terzi. I rimborsi forfettari fino a 400 euro al mese valgono solo per eventi riconosciuti e vanno comunicati al Registro.', fonte: usa('asd_volontari') });
  }
  if (riconoscimento && !ets) passi.push({ quando: 'poi', titolo: 'Chiedete la personalità giuridica', testo: riconoscimento.testo, fonte: riconoscimento.fonte });
  if (vero(r.cinque_mille) && f === 'asd') passi.push({ quando: 'poi', titolo: 'Iscrivetevi al 5 per mille entro il 10 aprile', testo: 'Sul sito del CONI, se svolgete una rilevante attività di interesse sociale.', fonte: usa('cinque_mille_termini') });

  // ---- obblighi di ogni anno ----
  if (ets) {
    obblighi.push({ titolo: 'Bilancio o rendiconto ogni anno, depositato al RUNTS', testo: `Con entrate fino a ${eur(SOGLIE.rendiconto_cassa)} basta il rendiconto per cassa (fino a ${eur(SOGLIE.rendiconto_aggregato)} anche aggregato), sui modelli del Ministero. Va depositato entro ${SOGLIE.giorni_bilancio} giorni dalla chiusura dell'esercizio.`, fonte: usa('bilancio', 'deposito_bilancio') });
    obblighi.push({ titolo: 'Aggiornare il RUNTS', testo: 'Ogni modifica (statuto, cariche, sede) va comunicata entro 30 giorni.', fonte: usa('deposito_bilancio') });
    obblighi.push({ titolo: 'Organo di controllo e bilancio sociale, solo se crescete', testo: 'L\'organo di controllo serve oltre due di questi limiti per due anni: 150.000 euro di attivo, 300.000 di entrate, 7 dipendenti. Il bilancio sociale oltre 1 milione di entrate.', fonte: usa('organo_controllo', 'bilancio_sociale') });
  } else if (f === 'asd') {
    obblighi.push({ titolo: 'Rendiconto ogni anno', testo: 'Lo statuto deve prevedere i rendiconti economico-finanziari e come l\'assemblea li approva.', fonte: usa('asd_statuto') });
    obblighi.push({ titolo: 'Affiliazione e Registro ogni anno', testo: 'L\'affiliazione si rinnova ogni anno; entro il 31 gennaio si aggiornano i dati del Registro (amministratori, modifiche).', fonte: usa('asd_forma', 'asd_iscrizione') });
  } else if (f === 'non_riconosciuta') {
    obblighi.push({ titolo: 'Rendiconto approvato dall\'assemblea ogni anno', testo: 'È una delle clausole dello statuto che servono perché quote e attività per i soci non siano tassate.', fonte: usa('tuir_148') });
  } else {
    obblighi.push({ titolo: 'Rendete conto dei fondi raccolti', testo: 'Chi gestisce i fondi risponde della loro destinazione allo scopo annunciato: tenete le ricevute e scrivete a chi andrà quello che avanza.', fonte: usa('comitato') });
  }

  // ---- fisco ----
  if (ets) {
    fiscale.push({ titolo: 'Le regole fiscali del Terzo settore', testo: 'Dal 2026 valgono le regole del titolo X del Codice per gli enti iscritti al RUNTS. La legge 398/1991 non si applica.', fonte: usa('fiscale_ets', 'no_398_ets') });
    if (['aps', 'odv'].includes(f)) fiscale.push({ titolo: 'Regime forfetario fino a 85.000 euro di ricavi commerciali', testo: `Reddito tassabile pari al ${pct(f === 'odv' ? SOGLIE.coeff_odv : SOGLIE.coeff_aps)} dei ricavi commerciali, senza IVA da versare sulle operazioni in Italia e senza scritture contabili.`, fonte: usa('forfetario_86') });
  } else if (f === 'asd') {
    fiscale.push({ titolo: 'Legge 398/1991, con l\'affiliazione', testo: `Con proventi commerciali fino a ${eur(SOGLIE.l398)} potete scegliere il regime forfetario: reddito al ${pct(SOGLIE.coeff_l398)} dei proventi, IVA con le regole forfettarie. La scelta si comunica e vale almeno tre anni.`, fonte: usa('l398') });
    fiscale.push({ titolo: 'Quote e attività per i soci', testo: 'Non sono reddito, se lo statuto ha le clausole dell\'art. 148 del TUIR (dal 2027: art. 157 del nuovo testo unico).', fonte: usa('tuir_148') });
  } else {
    fiscale.push({ titolo: 'Quote e attività per i soci', testo: 'Le quote non sono reddito; l\'attività per i soci conforme agli scopi non è commerciale. Servono le clausole dell\'art. 148 del TUIR nello statuto registrato (dal 2027: art. 157 del nuovo testo unico).', fonte: usa('tuir_148') });
  }

  // ---- scadenze dalla data di costituzione ----
  const dc = data(r.data_costituzione);
  const scad = (id, d, titolo, testoS, fonteId, importante = true) => {
    if (!d) return;
    const g = giorniTra(oggiD, d);
    scadenze.push({ id, data: iso(d), titolo, testo: testoS, scaduta: g < 0, giorniMancanti: g, importante, fonte: usa(fonteId) });
  };
  if (dc) {
    if (!notaio && f !== 'comitato') scad('registrazione', aggiungiGiorni(dc, SOGLIE.giorni_registrazione), 'Ultimo giorno per registrare atto e statuto', 'All\'Agenzia delle Entrate, con il modello 69.', 'termine_registrazione');
    if (!ets && f !== 'comitato') scad('eas', aggiungiGiorni(dc, SOGLIE.giorni_eas), 'Ultimo giorno per il modello EAS', 'Dal 2027 l\'obbligo è stato spostato nel testo unico adempimenti: verificalo.', 'eas', false);
    if (ets) {
      const fine = new Date(Date.UTC(dc.getUTCFullYear(), 11, 31, 12));
      scad('bilancio', aggiungiGiorni(fine, SOGLIE.giorni_bilancio), 'Ultimo giorno per depositare il primo rendiconto al RUNTS', 'Se l\'esercizio chiude al 31 dicembre e siete già iscritti.', 'deposito_bilancio', false);
    }
    if (f === 'asd') scad('registro_sport', new Date(Date.UTC(dc.getUTCFullYear() + 1, 0, 31, 12)), 'Aggiornamento annuale del Registro sportivo', 'Dati, amministratori e modifiche dell\'anno.', 'asd_iscrizione', false);
  }
  if (vero(r.cinque_mille) && (ets || f === 'asd')) {
    const base = dc && dc > oggiD ? dc : oggiD;
    let d = new Date(Date.UTC(base.getUTCFullYear(), 3, 10, 12));
    if (d < base) d = new Date(Date.UTC(base.getUTCFullYear() + 1, 3, 10, 12));
    scad('cinque_mille', d, '5 per mille: termine per l\'anno', ets ? 'Conta la dichiarazione fatta nella domanda al RUNTS entro questa data.' : 'Domanda sul sito del CONI.', 'cinque_mille_termini', false);
  }
  if (!dc) voci.push({ esito: 'dato', titolo: 'Quando vi costituite?', spiegazione: 'Con la data dell\'assemblea calcolo le scadenze: 30 giorni per registrare l\'atto e le altre.', dato: 'data_costituzione' });
  scadenze.sort((a, b) => a.data.localeCompare(b.data));

  // ---- documenti ----
  if (f === 'comitato') documenti.push('verbale', 'codice_fiscale');
  else if (ets) documenti.push('atto_ets', 'statuto_ets', 'verbale', 'codice_fiscale');
  else documenti.push('atto_nr', 'statuto_nr', 'verbale', 'codice_fiscale');

  // ---- avvisi ----
  avvisi.push('Dal 1° gennaio 2027 imposta di registro e bollo passano nel nuovo testo unico (d.lgs. 123/2025), l\'art. 148 del TUIR nell\'art. 157 del d.lgs. 117/2026 e l\'obbligo del modello EAS nel testo unico adempimenti (d.lgs. 141/2026). Termini e importi letti oggi sono gli stessi; la legge di bilancio 2027 è ancora in approvazione e potrebbe cambiare qualcosa.');
  if (dc && dc < oggiD && giorniTra(dc, oggiD) > SOGLIE.giorni_registrazione && !notaio && f !== 'comitato') avvisi.push(`Sono passati più di ${SOGLIE.giorni_registrazione} giorni dalla costituzione: la registrazione tardiva comporta una sanzione. Chiedete all'ufficio dell'Agenzia come regolarizzare con il ravvedimento.`);

  // ---- territorio ----
  let territorio = null;
  if (comune) {
    territorio = {
      comune: comune.nome, sigla: comune.sigla, regione: comune.regione,
      ufficio: ufficioRunts(comune.regione, comune.sigla),
      prefettura: comune.prefettura,
      enti: comune.runts ? Object.entries(comune.runts).filter(([, n]) => n > 0).map(([k, n]) => ({ sezione: k, nome: NOMI_SEZIONI[k] || k, n })) : null,
      enti_letto: comune.runts_letto,
      enti_motivo: comune.runts ? '' : comune.runts_motivo,
      fonte: usa('iscrizione_runts', 'portale_runts'),
    };
  }

  // ---- verdetto ----
  const no = voci.some((v) => v.esito === 'no');
  const verdetto = {
    tono: no ? 'forse' : 'si',
    titolo: `${nomeForma}`,
    testo: `${s.perche}${F.breve ? ` In breve: ${F.breve}.` : ''}`,
  };

  for (const x of [...voci, ...passi, ...costi, ...obblighi, ...fiscale]) if (x.fonte) usate.add(x.fonte.id);
  const viste = new Set();
  const fonti = [...usate].filter((id) => FONTI[id]).map((id) => ({ id, titolo: FONTI[id].titolo, url: FONTI[id].url, ...(FONTI[id].dal_2027 ? { dal_2027: FONTI[id].dal_2027 } : {}) }))
    .filter((x) => !viste.has(x.url) && viste.add(x.url))
    .sort((a, b) => a.titolo.localeCompare(b.titolo, 'it', { numeric: true }));

  return {
    forma: f, nome: nomeForma, scelta: s, verdetto, voci, passi, costi, totale, obblighi, fiscale,
    responsabilita, riconoscimento, scadenze, documenti, avvisi, territorio, fonti, verificato: VERIFICATO,
  };
}

// ---------- testo semplice ----------

/** L'esito in testo semplice, per l'assistente e il server MCP. */
export function testo(e) {
  if (!e || !e.forma) return 'Per indicarti la forma giusta serve sapere cosa volete fare: comitato di quartiere, cultura, volontariato, sport, genitori di una scuola.';
  const r = [];
  r.push(`Forma adatta: ${e.nome}.`, e.verdetto.testo);
  if (e.scelta.alternative.length) r.push('', 'In alternativa:', ...e.scelta.alternative.map((a) => `- ${FORME[a.forma].nome}: ${a.perche}`));
  const parte = (t, v) => { if (v.length) r.push('', t, ...v); };
  parte('Controlli:', e.voci.map((v) => `- ${v.titolo}. ${v.spiegazione}`));
  parte('Passi:', e.passi.map((p, i) => `${i + 1}. ${p.titolo}. ${p.testo}${p.fonte ? ` (${p.fonte.titolo})` : ''}`));
  parte('Costi:', e.costi.map((c) => `- ${c.voce}: ${c.euro === null ? 'dipende dal fornitore' : c.euro === 0 ? '0 euro' : `${c.euro.toLocaleString('it-IT')} euro`}. ${c.nota}`));
  r.push(`Totale delle voci obbligatorie con un importo: ${e.totale.toLocaleString('it-IT')} euro.`);
  if (e.responsabilita) r.push('', `Responsabilità: ${e.responsabilita.titolo}. ${e.responsabilita.testo} (${e.responsabilita.fonte.titolo})`);
  if (e.riconoscimento) r.push(`Personalità giuridica: ${e.riconoscimento.testo}`);
  parte('Ogni anno:', e.obblighi.map((o) => `- ${o.titolo}. ${o.testo}`));
  parte('Fisco:', e.fiscale.map((o) => `- ${o.titolo}. ${o.testo}`));
  parte('Scadenze:', e.scadenze.map((s) => `- ${lungo(data(s.data))}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}.`));
  if (e.territorio) {
    r.push('', `${e.territorio.comune} (${e.territorio.sigla}): per il RUNTS è competente l'${e.territorio.ufficio}.${e.territorio.prefettura ? ` Prefettura: ${e.territorio.prefettura.nome}${e.territorio.prefettura.pec ? `, PEC ${e.territorio.prefettura.pec}` : ''}.` : ''}`);
    if (e.territorio.enti) r.push(`Enti iscritti al RUNTS nel Comune: ${e.territorio.enti.map((x) => `${x.n} ${x.nome}`).join(', ')}.`);
    else if (e.territorio.enti_motivo) r.push(e.territorio.enti_motivo);
  }
  parte('Da sapere:', e.avvisi.map((a) => `- ${a}`));
  parte(`Fonti verificate il ${lungo(data(e.verificato))}:`, e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole, non una consulenza: per uno statuto su misura rivolgetevi a un Centro di servizio per il volontariato (CSV), alla vostra rete associativa o, per lo sport, all\'organismo a cui vi affiliate.');
  return r.join('\n');
}

// ---------- «Per te» ----------

/**
 * Il riquadro per «Per te» (gruppo «Come va il tuo Comune»): dove si iscrive un'associazione del Terzo
 * settore che ha sede nel Comune e, se i dati ci sono, quanti enti sono già iscritti.
 * comune = { istat, nome, sigla, regione, runts? } come comuneDa(...) o per-te/dati/comuni.json.
 */
export function riquadroPerTe(comune) {
  if (!comune?.istat || !comune.sigla) return null;
  const ufficio = ufficioRunts(comune.regione, comune.sigla);
  if (!ufficio) return null;
  const enti = comune.runts ? Object.values(comune.runts).reduce((a, b) => a + b, 0) : null;
  return {
    id: 'associazione', gruppo: 'comune', etichetta: 'Associazioni',
    titolo: enti !== null ? `${enti.toLocaleString('it-IT')} enti del Terzo settore con sede a ${comune.nome}` : `Fondare un'associazione a ${comune.nome}`,
    testo: `Comitato, associazione, APS, ODV o sportiva: quale forma vi serve, quanto costa (registro 200 euro, ODV esenti) e dove iscrivervi. Per il RUNTS è competente l'${ufficio}.`,
    tono: null,
    azioni: [{ strumento: 'associazione', ancora: `istat=${comune.istat}`, testo: 'Fondare un\'associazione' }],
    fonte: 'D.lgs. 117/2017, artt. 32, 35, 47 e 82',
  };
}
