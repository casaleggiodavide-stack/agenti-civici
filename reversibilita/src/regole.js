// Regole di «Pensione di reversibilità». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni percentuale, soglia e termine viene da
// reversibilita/dati/fonti.json (norme lette su Normattiva il 13/12/2026, trattamento minimo
// 2026 dalla circolare INPS 153/2025, termini dal regolamento INPS; vedi
// scripts/reversibilita-dati.py). Dal 1/1/2027 cambiano trattamento minimo e soglie: l'esito lo dice.
//
//   valutaReversibilita(situazione, { oggi })  chi ha diritto, percentuali, importi, riduzione per redditi,
//                                               decorrenza, prescrizione, tempi INPS, passi, documenti, fonti
//   aliquote(famiglia)                          le percentuali per chi resta (r.d.l. 636/1939 art. 13; l. 335/1995 art. 1 c. 41)
//   soglie()                                    i limiti di reddito della Tabella F con il trattamento minimo dell'anno
//   riduzionePerRedditi(annuo, reddito)         la pensione annua dopo la Tabella F, la salvaguardia e il tetto della Corte (162/2022)
//   requisitiIndiretta(anni, ultimiCinque)      15 anni di contributi, oppure 5 di cui 3 negli ultimi cinque
//   decorrenza(dataDecesso)                     il primo giorno del mese dopo la morte
//   testo(esito)                                l'esito in testo semplice

import DATI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, giorniTra, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
export { DATI as FONTI };
const R = DATI.regole;
const V = DATI.valori;
const N = DATI.numeri;

export const DEFUNTI = [
  ['pensionato', 'Era in pensione (pensione di vecchiaia, anticipata, di invalidità o altra pensione da lavoro)'],
  ['lavoratore', 'Lavorava o aveva contributi, ma non era ancora in pensione'],
];

export const CONIUGI = [
  ['si', 'Sì: eravamo sposati o in unione civile'],
  ['separato', 'Sì, ma eravamo separati'],
  ['risposato', 'Sì, ma dopo mi sono risposato o risposata'],
  ['convivente', 'No: convivevamo senza matrimonio né unione civile'],
  ['no', 'No, non era sposato né in unione civile'],
];

export const DIVORZIATI = [
  ['no', 'No'],
  ['assegno', 'Sì, con l\'assegno di divorzio stabilito dal tribunale'],
  ['senza_assegno', 'Sì, ma senza assegno di divorzio (o con un accordo una tantum)'],
];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** «3 marzo 2027» da 'AAAA-MM-GG'. */
export function lungo(s) {
  if (!s) return '';
  const [a, m, g] = String(s).split('-').map(Number);
  return `${g === 1 ? '1°' : g} ${MESI[m - 1]} ${a}`;
}
/** «il 3 marzo 2027», «l'8 marzo 2027», «l'11 marzo 2027». */
export const ilGiorno = (s) => { const x = lungo(s); return /^(8|11) /.test(x) ? `l'${x}` : `il ${x}`; };
/** «marzo 2027» da 'AAAA-MM-GG'. */
export const mese = (s) => { const [a, m] = String(s).split('-').map(Number); return `${MESI[m - 1]} ${a}`; };
/** «1.234,56 €». */
export function euro(n) {
  const [interi, cent] = Math.abs(Number(n)).toFixed(2).split('.');
  return `${Number(n) < 0 ? '-' : ''}${interi.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cent} €`;
}
/** «60%», «12,5%». */
export const perc = (x) => `${String(Math.round(x * 1000) / 10).replace('.', ',')}%`;
const tondo = (n) => Math.round(n * 100) / 100;

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const intero = (x) => { const n = num(x); return n === null ? null : Math.max(0, Math.floor(n)); };

/** Aggiunge anni di calendario (29 febbraio → 28 febbraio). */
function aggiungiAnni(s, n) {
  const x = data(s);
  const a = x.getUTCFullYear() + n, m = x.getUTCMonth();
  const ultimo = new Date(Date.UTC(a, m + 1, 0, 12)).getUTCDate();
  return iso(new Date(Date.UTC(a, m, Math.min(x.getUTCDate(), ultimo), 12)));
}
const piu = (s, n) => iso(aggiungiGiorni(data(s), n));

// ---------- i calcoli ----------

/** Il primo giorno del mese dopo la morte (scheda INPS, «Decorrenza»). */
export function decorrenza(dataDecesso) {
  const d = data(dataDecesso);
  if (!d) return null;
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 12)));
}

/** Requisiti della pensione indiretta: true, false o null (serve un dato). */
export function requisitiIndiretta(anni, ultimiCinque) {
  const a = num(anni), u = num(ultimiCinque);
  if (a === null) return null;
  if (a >= N.indiretta_anni_contributi) return true;
  if (a < N.indiretta_anni_minimi) return false;
  if (u === null) return null;
  return u >= N.indiretta_anni_ultimi_cinque;
}

/** I limiti di reddito della Tabella F con il trattamento minimo annuo dell'anno (13 volte il mensile). */
export function soglie() {
  return N.fasce.map((f) => ({ ...f, limite: tondo(V.trattamento_minimo_annuo * f.oltre_volte) }));
}

/**
 * La pensione ai superstiti annua dopo i limiti di reddito (l. 335/1995, art. 1, c. 41 e Tabella F):
 * la percentuale della fascia, poi la salvaguardia (reddito + pensione non meno di quanto si avrebbe con
 * il reddito al limite della fascia precedente), poi il tetto della Corte costituzionale (sentenza
 * 162/2022): il taglio non supera i redditi.
 * @returns {{ annuo, ridotto, fascia, riduzione, limite, salvaguardia, tetto, taglio }}
 */
export function riduzionePerRedditi(annuo, reddito) {
  const P = num(annuo), Y = Math.max(0, num(reddito) ?? 0);
  if (P === null) return null;
  const S = soglie();
  const tratta = (y) => {
    let k = 0;
    while (k < S.length && y > S[k].limite) k += 1;
    if (k === 0) return { ridotto: P, fascia: 0, salvaguardia: false, tetto: false };
    const base = P * S[k - 1].cumulabile;
    const limite = S[k - 1].limite;
    const prima = tratta(limite).ridotto;
    const salva = limite + prima - y;
    let ridotto = Math.max(base, salva);
    const salvaguardia = salva > base;
    const tetto = P - ridotto > y;
    if (tetto) ridotto = P - y;
    return { ridotto: Math.min(P, ridotto), fascia: k, salvaguardia: salvaguardia && !tetto, tetto };
  };
  const t = tratta(Y);
  const ridotto = tondo(t.ridotto);
  return {
    annuo: tondo(P),
    ridotto,
    taglio: tondo(P - ridotto),
    fascia: t.fascia,
    riduzione: t.fascia ? S[t.fascia - 1].riduzione : 0,
    limite: t.fascia ? S[t.fascia - 1].limite : S[0].limite,
    salvaguardia: t.salvaguardia,
    tetto: t.tetto,
  };
}

/**
 * Chi ha diritto e con quale percentuale.
 * famiglia: { coniuge: bool (coniuge, unito civilmente, separato o ex coniuge che ne prende il posto),
 *             figli: n (minorenni + studenti + inabili a carico), genitori: n, fratelli: n }
 * @returns {{ gruppi: [{ chi, n, totale, ciascuno }], totale, fonti }}
 */
export function aliquote({ coniuge = false, figli = 0, genitori = 0, fratelli = 0 } = {}) {
  const F = intero(figli) || 0, G = Math.min(2, intero(genitori) || 0), S = intero(fratelli) || 0;
  const gruppi = [];
  const fonti = [];
  if (coniuge) {
    gruppi.push({ chi: 'coniuge', n: 1, totale: N.aliquota_coniuge, ciascuno: N.aliquota_coniuge });
    if (F) {
      const tot = Math.min(N.aliquota_massima, N.aliquota_coniuge + N.aliquota_figlio_con_coniuge * F) - N.aliquota_coniuge;
      gruppi.push({ chi: 'figli', n: F, totale: tot, ciascuno: tot / F });
    }
    fonti.push('aliquote');
  } else if (F) {
    const tot = N.aliquote_soli_figli[Math.min(F, N.aliquote_soli_figli.length) - 1];
    gruppi.push({ chi: 'figli', n: F, totale: tot, ciascuno: tot / F });
    fonti.push('soli_figli');
  } else if (G) {
    gruppi.push({ chi: 'genitori', n: G, totale: N.aliquota_genitore_fratello * G, ciascuno: N.aliquota_genitore_fratello });
    fonti.push('genitori_fratelli');
  } else if (S) {
    const tot = Math.min(N.aliquota_massima, N.aliquota_genitore_fratello * S);
    gruppi.push({ chi: 'fratelli', n: S, totale: tot, ciascuno: tot / S });
    fonti.push('genitori_fratelli');
  }
  return { gruppi, totale: gruppi.reduce((s, g) => s + g.totale, 0), fonti };
}

// ---------- la valutazione ----------

const voce = (esito, titolo, spiegazione, extra = {}) => ({ esito, titolo, spiegazione, ...extra });
const ETICHETTE = { coniuge: 'Coniuge', divorziato: 'Ex coniuge divorziato', figli: 'Figli', genitori: 'Genitori', fratelli: 'Fratelli e sorelle' };
const UNO = { coniuge: 'il coniuge', divorziato: 'l\'ex coniuge', figli: 'ogni figlio', genitori: 'ogni genitore', fratelli: 'ogni fratello o sorella' };

/**
 * La valutazione completa.
 * Situazione (gli id delle domande): defunto, data_decesso, pensione_lorda, contributi_anni, contributi_ultimi5,
 * (pensione_lorda_ind per il lavoratore), cumulo_gestioni, coniuge, divorziato, divorziato_risposato, divorziato_prima, figli_minori, figli_studenti,
 * figli_inabili, genitori, fratelli, reddito_superstite, domanda_fatta, data_domanda, risposta_inps.
 */
export function valutaReversibilita(s = {}, { oggi = null } = {}) {
  const o = iso(oggiDi(oggi || undefined));
  const fonti = [];
  const requisiti = [];
  const voci = [];
  const mancano = [];
  const usa = (...ids) => ids.forEach((id) => fonti.push(fonte(id)));
  const e = {
    verificato: VERIFICATO, anno: V.anno, minimo: { mensile: V.trattamento_minimo_mensile, annuo: V.trattamento_minimo_annuo },
    tipo: null, verdetto: null, requisiti, voci, beneficiari: [], aliquota_totale: 0, base: null, totale_mensile: null,
    divorziato: null, nuove_nozze: null, decorrenza: null, prescrizione: null, termine: null, scadenze: [], passi: [],
    documenti: [], avvertenze: DATI.avvertenze, rimandi: DATI.rimandi, fonti: [], mancano, lettera: false,
  };

  if (!s.defunto) {
    e.verdetto = { tono: 'info', titolo: 'Rispondi alle domande', testo: 'Ti diciamo chi ha diritto alla pensione ai superstiti, quanto spetta e entro quando fare la domanda.' };
    return e;
  }
  e.tipo = s.defunto === 'lavoratore' ? 'indiretta' : 'reversibilita';
  usa('superstiti', 'estensione');

  // 1. la persona morta: pensionato o lavoratore con i contributi
  let titoloOk = true;
  if (e.tipo === 'reversibilita') {
    requisiti.push(voce('si', 'Era in pensione: spetta la pensione di reversibilità', 'Si calcola come percentuale della pensione che riceveva, compresa l\'eventuale integrazione al minimo.', { fonte: 'integrata_minimo' }));
    usa('integrata_minimo');
  } else {
    usa('indiretta');
    const ok = requisitiIndiretta(s.contributi_anni, s.contributi_ultimi5);
    const a = num(s.contributi_anni);
    if (ok === null) {
      titoloOk = null;
      const dato = a === null ? 'contributi_anni' : 'contributi_ultimi5';
      mancano.push(dato);
      requisiti.push(voce('dato', 'Gli anni di contributi del lavoratore', `${R.indiretta.testo} Li trovi nell'estratto conto contributivo (te lo legge il patronato).`, { fonte: 'indiretta', dato }));
    } else if (ok) {
      requisiti.push(voce('si', a >= N.indiretta_anni_contributi ? `${a} anni di contributi: spetta la pensione indiretta` : `${a} anni di contributi, ${num(s.contributi_ultimi5)} negli ultimi cinque: spetta la pensione indiretta`, R.indiretta.testo, { fonte: 'indiretta' }));
    } else {
      titoloOk = false;
      usa('una_tantum');
      requisiti.push(voce('no', 'Mancano i contributi per la pensione indiretta', `${R.indiretta.testo} ${R.una_tantum.testo}`, { fonte: 'indiretta', dato: 'contributi_anni' }));
    }
  }

  // 2. la data
  if (s.data_decesso && data(s.data_decesso)) {
    e.decorrenza = decorrenza(s.data_decesso);
    usa('decorrenza');
  } else mancano.push('data_decesso');

  // 3. chi resta
  const minori = intero(s.figli_minori) || 0, studenti = intero(s.figli_studenti) || 0, inabili = intero(s.figli_inabili) || 0;
  const F = minori + studenti + inabili;
  const coniugeOk = s.coniuge === 'si' || s.coniuge === 'separato';
  const div = s.divorziato === 'assegno' ? (s.divorziato_risposato === true ? 'risposato' : s.divorziato_prima === false ? 'dopo' : s.divorziato_prima === true ? 'ok' : 'dato') : s.divorziato;
  if (coniugeOk) {
    usa(s.coniuge === 'separato' ? 'separato' : 'unione_civile');
    voci.push(voce('si', s.coniuge === 'separato' ? 'Il coniuge separato ha diritto' : 'Il coniuge o la parte dell\'unione civile ha diritto', s.coniuge === 'separato' ? R.separato.testo : R.unione_civile.testo.split('. ')[0] + '.', { fonte: s.coniuge === 'separato' ? 'separato' : 'unione_civile' }));
  } else if (s.coniuge === 'convivente') {
    usa('unione_civile');
    voci.push(voce('no', 'Il convivente di fatto non ha la reversibilità', R.unione_civile.testo, { fonte: 'unione_civile' }));
  } else if (s.coniuge === 'risposato') {
    usa('nuove_nozze');
    voci.push(voce('no', 'Chi si risposa perde la pensione ai superstiti', R.nuove_nozze.testo, { fonte: 'nuove_nozze' }));
  } else if (!s.coniuge) mancano.push('coniuge');

  // l'ex coniuge divorziato
  let divorziatoAlPosto = false;
  if (s.divorziato === 'assegno') {
    if (div === 'risposato') { usa('divorziato_solo'); e.divorziato = { esito: 'no', testo: 'L\'ex coniuge che si è risposato non ha diritto alla reversibilità.' }; }
    else if (div === 'dopo') { usa('divorziato_solo'); e.divorziato = { esito: 'no', testo: 'Il rapporto di lavoro da cui nasce la pensione è cominciato dopo la sentenza di divorzio: l\'ex coniuge non ha diritto.' }; }
    else if (div === 'dato') { mancano.push('divorziato_prima'); e.divorziato = { esito: 'dato', testo: 'Serve sapere se il lavoro (o i contributi) del defunto erano cominciati prima della sentenza di divorzio.' }; usa('divorziato_solo'); }
    else if (coniugeOk) { usa('divorziato_tribunale'); e.divorziato = { esito: 'tribunale', testo: `${R.divorziato_tribunale.testo} Non facciamo stime: la divisione dipende dalla decisione del giudice.` }; }
    else { usa('divorziato_solo'); divorziatoAlPosto = true; e.divorziato = { esito: 'si', testo: R.divorziato_solo.testo }; }
  } else if (s.divorziato === 'senza_assegno') {
    usa('divorziato_solo');
    e.divorziato = { esito: 'no', testo: 'Senza l\'assegno di divorzio riconosciuto dal tribunale l\'ex coniuge non ha diritto alla reversibilità.' };
  }
  if (e.divorziato) voci.push(voce(e.divorziato.esito === 'si' ? 'si' : e.divorziato.esito === 'no' ? 'no' : e.divorziato.esito === 'dato' ? 'dato' : 'forse', e.divorziato.esito === 'tribunale' ? 'La quota dell\'ex coniuge la decide il tribunale' : e.divorziato.esito === 'si' ? 'L\'ex coniuge divorziato prende il posto del coniuge' : 'L\'ex coniuge divorziato', e.divorziato.testo, { fonte: e.divorziato.esito === 'tribunale' ? 'divorziato_tribunale' : 'divorziato_solo', dato: e.divorziato.esito === 'dato' ? 'divorziato_prima' : undefined }));

  if (F) {
    const parti = [minori && `${minori} minorenn${minori === 1 ? 'e' : 'i'}`, studenti && `${studenti} student${studenti === 1 ? 'e' : 'i'} a carico`, inabili && `${inabili} inabil${inabili === 1 ? 'e' : 'i'} a carico`].filter(Boolean).join(', ');
    voci.push(voce('si', `${F === 1 ? 'Un figlio ha' : `${F} figli hanno`} diritto (${parti})`, `${R.superstiti.testo}${studenti ? ` ${R.a_carico.testo}` : ''}`, { fonte: 'superstiti' }));
    if (studenti) usa('a_carico');
  }
  const coniugeRuolo = coniugeOk || divorziatoAlPosto;
  const altriSenza = !coniugeRuolo && !F && (s.divorziato !== 'assegno' || div !== 'dato');
  const genitori = altriSenza ? Math.min(2, intero(s.genitori) || 0) : 0;
  const fratelli = altriSenza && !genitori ? intero(s.fratelli) || 0 : 0;
  if (genitori || fratelli) {
    usa('genitori_fratelli', 'a_carico');
    voci.push(voce('si', genitori ? `${genitori === 1 ? 'Un genitore ha' : 'Due genitori hanno'} diritto` : `${fratelli === 1 ? 'Un fratello o una sorella ha' : `${fratelli} fratelli o sorelle hanno`} diritto`, R.genitori_fratelli.testo, { fonte: 'genitori_fratelli' }));
  }

  // 4. le percentuali
  const q = aliquote({ coniuge: coniugeRuolo, figli: F, genitori, fratelli });
  usa(...q.fonti);
  e.aliquota_totale = q.totale;

  // 5. la base: la pensione del defunto
  const base = e.tipo === 'indiretta' ? num(s.pensione_lorda_ind ?? s.pensione_lorda) : num(s.pensione_lorda);
  const datoBase = e.tipo === 'indiretta' ? 'pensione_lorda_ind' : 'pensione_lorda';
  e.base = base;
  if (base === null && titoloOk !== false && q.gruppi.length) {
    mancano.push(datoBase);
    voci.push(voce('dato', e.tipo === 'indiretta' ? 'La pensione che sarebbe spettata al lavoratore' : 'L\'importo lordo della pensione', e.tipo === 'indiretta' ? 'La calcola l\'INPS sui contributi: se un patronato te l\'ha già stimata scrivila, altrimenti ti diciamo solo le percentuali.' : 'Il lordo mensile lo trovi nel cedolino della pensione (su MyINPS) o nel modello ObisM.', { dato: datoBase }));
  }

  // 6. la riduzione per redditi
  const conFigli = F > 0;
  const reddito = num(s.reddito_superstite);
  const ridurre = (chi) => !conFigli && ['coniuge', 'genitori', 'fratelli'].includes(chi);
  if (titoloOk !== false) {
    for (const g of q.gruppi) {
      const chi = g.chi === 'coniuge' && divorziatoAlPosto ? 'divorziato' : g.chi;
      const b = { chi, etichetta: ETICHETTE[chi], n: g.n, aliquota: g.totale, aliquota_ciascuno: g.ciascuno, mensile_ciascuno: null, mensile: null, riduzione: null, ridotto_ciascuno: null };
      if (base !== null) {
        b.mensile_ciascuno = tondo(base * g.ciascuno);
        b.mensile = tondo(base * g.totale);
      }
      if (ridurre(g.chi) && !(g.chi === 'coniuge' && e.divorziato?.esito === 'tribunale')) {
        usa('cumulo', 'salvaguardia', 'tetto_redditi');
        if (reddito === null) { b.riduzione = { dato: true }; if (!mancano.includes('reddito_superstite')) mancano.push('reddito_superstite'); }
        else if (b.mensile_ciascuno !== null) {
          const r = riduzionePerRedditi(b.mensile_ciascuno * V.mensilita, reddito);
          b.riduzione = r;
          b.ridotto_ciascuno = tondo(r.ridotto / V.mensilita);
        } else b.riduzione = { senza_base: true, fascia: riduzionePerRedditi(1000, reddito).fascia };
      }
      e.beneficiari.push(b);
    }
    if (conFigli && q.gruppi.some((g) => g.chi === 'coniuge')) usa('senza_riduzione');
  }
  if (base !== null && e.beneficiari.length) {
    e.totale_mensile = tondo(e.beneficiari.reduce((t, b) => t + (b.ridotto_ciascuno ?? b.mensile_ciascuno) * b.n, 0));
  }

  // voci sulla riduzione
  const conRid = e.beneficiari.find((b) => b.riduzione);
  if (conRid) {
    const S = soglie();
    const r = conRid.riduzione;
    const chi = conRid.n > 1 ? `per ${UNO[conRid.chi]}` : `per ${UNO[conRid.chi]}`;
    if (r.dato) voci.push(voce('dato', 'I tuoi redditi dell\'anno', `${R.cumulo.testo} Con i valori ${V.anno}: oltre ${euro(S[0].limite)}, ${euro(S[1].limite)} e ${euro(S[2].limite)} l'anno.`, { fonte: 'cumulo', dato: 'reddito_superstite' }));
    else if (r.senza_base) voci.push(voce(r.fascia ? 'forse' : 'si', r.fascia ? `Con i tuoi redditi la pensione si riduce del ${perc(N.fasce[r.fascia - 1].riduzione)}` : 'Con i tuoi redditi la pensione non si riduce', R.cumulo.testo, { fonte: 'cumulo' }));
    else if (!r.fascia) voci.push(voce('si', `Reddito fino a ${euro(S[0].limite)}: nessuna riduzione`, `${R.cumulo.testo}`, { fonte: 'cumulo' }));
    else {
      const extra = r.tetto ? ` ${R.tetto_redditi.testo} Per questo il taglio è di ${euro(r.taglio)} l'anno, quanto i tuoi redditi.` : r.salvaguardia ? ` ${R.salvaguardia.testo} Per questo il taglio è più piccolo: ${euro(r.taglio)} l'anno invece di ${euro(r.annuo * r.riduzione)}.` : '';
      voci.push(voce('forse', `Reddito oltre ${euro(r.limite)}: pensione ridotta del ${perc(r.riduzione)} ${chi}`, `${R.cumulo.testo}${extra}`, { fonte: r.tetto ? 'tetto_redditi' : r.salvaguardia ? 'salvaguardia' : 'cumulo' }));
    }
    if (conRid.n > 1) voci.push(voce('forse', 'Lo stesso reddito per tutti', `Abbiamo usato il reddito che hai indicato per ${UNO[conRid.chi]}: l'INPS guarda i redditi di ciascuno.`));
  } else if (conFigli && q.gruppi.some((g) => g.chi === 'coniuge')) {
    voci.push(voce('si', 'Con figli minorenni, studenti o inabili i redditi non riducono la pensione', R.senza_riduzione.testo, { fonte: 'senza_riduzione' }));
  }

  // 7. nuove nozze: due annualità una volta sola
  if (s.coniuge === 'risposato' && base !== null && titoloOk !== false) {
    const quota = tondo(base * N.aliquota_coniuge);
    e.nuove_nozze = { quota, una_tantum: tondo(quota * V.mensilita * N.annualita_nuove_nozze) };
  }

  // 8. date: prescrizione, termini INPS
  const domanda = s.domanda_fatta === true && s.data_domanda && data(s.data_domanda) ? s.data_domanda : null;
  if (e.decorrenza && q.gruppi.length && titoloOk !== false) {
    usa('prescrizione');
    const limite = aggiungiAnni(e.decorrenza, N.anni_prescrizione_ratei);
    const rif = domanda || o;
    let persi = null;
    if (rif >= limite) {
      const dal = aggiungiAnni(rif, -N.anni_prescrizione_ratei);
      persi = { fino_a: dal };
    }
    e.prescrizione = { limite, persi, rif: domanda ? 'domanda' : 'oggi' };
    if (!domanda) e.scadenze.push({ tipo: 'termine', data: piu(limite, -1), titolo: 'Domanda entro questo giorno per non perdere nessun mese', testo: `Ogni mese di pensione non chiesto si perde dopo cinque anni. La pensione decorre dal ${lungo(e.decorrenza)}.` });
  }
  if (domanda) {
    usa('termini', 'interessi', 'silenzio', 'sostitutivo');
    const giorni = s.cumulo_gestioni === true ? N.giorni_termine_cumulo : e.tipo === 'indiretta' ? N.giorni_termine_indiretta : N.giorni_termine_reversibilita;
    const termine = piu(domanda, giorni);
    const silenzio = piu(domanda, N.giorni_silenzio_rifiuto);
    e.termine = { giorni, data: termine, silenzio, passato: o > termine, silenzio_passato: o > silenzio, risposta: s.risposta_inps === true };
    if (!e.termine.risposta) {
      e.scadenze.push({ tipo: 'inps', data: termine, titolo: `L'INPS deve decidere entro ${giorni} giorni`, testo: 'Dalla domanda completa. Dopo questa data puoi mandare il sollecito e maturano gli interessi legali.' });
      e.scadenze.push({ tipo: 'inps', data: silenzio, titolo: 'Dopo 120 giorni senza risposta la domanda si considera respinta', testo: 'Da lì puoi fare ricorso: il patronato ti aiuta gratis.' });
      e.lettera = e.termine.passato;
    }
  }
  for (const sc of e.scadenze) { sc.giorniMancanti = giorniTra(data(o), data(sc.data)); sc.scaduta = sc.giorniMancanti < 0; }

  // 9. verdetto
  const nb = q.gruppi.length && titoloOk !== false;
  if (titoloOk === false) {
    e.verdetto = { tono: 'no', titolo: 'La pensione indiretta non spetta', testo: 'Il lavoratore non aveva i contributi richiesti. Se era nel sistema contributivo (contributi solo dal 1996) e chi resta ha redditi bassi, può spettare un\'indennità una tantum: chiedi a un patronato.' };
  } else if (!nb) {
    if (mancano.includes('coniuge') || (!coniugeRuolo && !F && s.divorziato === 'assegno' && div === 'dato')) e.verdetto = { tono: 'info', titolo: 'Servono altre risposte', testo: 'Dicci chi è rimasto della famiglia: coniuge, figli, genitori, fratelli o sorelle.' };
    else if (e.nuove_nozze) e.verdetto = { tono: 'forse', titolo: 'Ti spetta un assegno una volta sola', testo: `Chi si risposa perde la pensione ai superstiti, ma riceve due annualità della sua quota: circa ${euro(e.nuove_nozze.una_tantum)} lordi, una volta sola.` };
    else e.verdetto = { tono: 'no', titolo: 'Con queste risposte nessuno ha diritto alla pensione ai superstiti', testo: 'La legge la riconosce a coniuge o parte dell\'unione civile, figli minorenni, studenti o inabili, e in loro mancanza a genitori con più di 65 anni o fratelli e sorelle inabili, a carico e senza pensione.' };
  } else {
    const lista = e.beneficiari.map((b) => `${b.etichetta.toLowerCase()} ${perc(b.aliquota)}`).join(', ');
    const tot = e.totale_mensile !== null ? `: circa ${euro(e.totale_mensile)} lordi al mese in tutto` : '';
    e.verdetto = {
      tono: 'si',
      titolo: `Spetta la pensione ${e.tipo === 'indiretta' ? 'indiretta' : 'di reversibilità'}, il ${perc(q.totale)} della pensione${tot}`,
      testo: `Le quote: ${lista}.${e.decorrenza ? ` Decorre dal ${lungo(e.decorrenza)}.` : ''}${e.divorziato?.esito === 'tribunale' ? ' La quota del coniuge si divide con l\'ex coniuge: decide il tribunale.' : ''} È una stima lorda: l'importo lo calcola l'INPS e lo tassa con l'IRPEF.`,
    };
  }

  // 10. passi e documenti
  usa('domanda');
  if (nb || e.nuove_nozze) {
    if (!domanda) e.passi.push({ titolo: 'Fai la domanda all\'INPS', testo: `${R.domanda.testo}` });
    if (e.divorziato?.esito === 'tribunale') e.passi.push({ titolo: 'Per l\'ex coniuge: la domanda al tribunale', testo: 'La quota dell\'ex coniuge la stabilisce il tribunale, con un atto notorio che elenca tutti gli aventi diritto. Serve un avvocato.' });
    if (e.beneficiari.some((b) => b.riduzione)) e.passi.push({ titolo: 'Ogni anno dichiara i tuoi redditi all\'INPS', testo: 'Per la riduzione l\'INPS usa i redditi dell\'anno: li prende dalla dichiarazione o te li chiede. Se cambiano, la pensione cambia.' });
    if (studenti) e.passi.push({ titolo: 'Per i figli studenti: il certificato di iscrizione', testo: 'La quota spetta per l\'anno scolastico o accademico e per la durata legale del corso: va confermata ogni anno.' });
    if (domanda && !e.termine.risposta && e.termine.passato) e.passi.push({ titolo: 'Manda il sollecito', testo: `Sono passati più di ${e.termine.giorni} giorni dalla domanda. Qui sotto trovi la lettera: mandala con PEC alla sede INPS o con il modulo «Reclami» della Carta dei servizi INPS, oppure fatti aiutare dal patronato.` });
    if (domanda && !e.termine.risposta && e.termine.silenzio_passato) e.passi.push({ titolo: 'Valuta il ricorso', testo: 'Dopo 120 giorni senza risposta la domanda si considera respinta (legge 533/1973, art. 7): il patronato ti aiuta a fare ricorso.' });
  }
  e.documenti = documenti(s, e, { F, studenti, inabili, genitori, fratelli });

  e.fonti = unici(fonti);
  return e;
}

/** La lista dei documenti da preparare per la domanda (da controllare con il patronato). */
export function documenti(s, e, { F = 0, studenti = 0, inabili = 0, genitori = 0, fratelli = 0 } = {}) {
  if (!e.beneficiari.length && !e.nuove_nozze) return [];
  const d = [
    'SPID, CIE o CNS per fare la domanda online (oppure un patronato)',
    'Documento d\'identità e codice fiscale di chi fa la domanda e del defunto',
    'Data e luogo della morte (il certificato di morte, se te lo chiedono)',
    e.tipo === 'reversibilita' ? 'Numero e categoria della pensione del defunto (dal cedolino o dal modello ObisM)' : 'Estratto conto contributivo del defunto (lo legge il patronato)',
    'IBAN del conto intestato a chi riceve la pensione',
    'Stato di famiglia e stato civile alla data della morte (anche con autocertificazione)',
  ];
  if (e.beneficiari.some((b) => b.riduzione)) d.push('I redditi dell\'anno di chi riceve la pensione (dichiarazione dei redditi o Certificazione Unica)');
  if (s.coniuge === 'separato') d.push('Sentenza o accordo di separazione');
  if (e.divorziato && e.divorziato.esito !== 'no') d.push('Sentenza di divorzio con l\'assegno stabilito dal tribunale');
  if (F) d.push('Codice fiscale dei figli; per i minorenni firma il genitore o il tutore');
  if (studenti) d.push('Certificato di iscrizione e frequenza a scuola o all\'università (con la durata legale del corso)');
  if (inabili) d.push('Documentazione sanitaria sull\'inabilità al lavoro: la riconosce il medico dell\'INPS');
  if (studenti || inabili || genitori || fratelli) d.push('Dichiarazione che il defunto provvedeva al mantenimento (a carico) e, per genitori e fratelli, che non hanno una pensione');
  if (s.cumulo_gestioni === true) d.push('Gli enti e le casse in cui il defunto aveva contributi');
  return d;
}

// ---------- testo semplice (MCP, promemoria) ----------

/** L'esito in testo semplice. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [`${e.verdetto.titolo}.`, e.verdetto.testo];
  for (const b of e.beneficiari) {
    let t = `- ${b.etichetta}: ${perc(b.aliquota)}${b.n > 1 ? ` (${perc(b.aliquota_ciascuno)} ciascuno)` : ''}`;
    if (b.mensile_ciascuno !== null) t += `, circa ${euro(b.mensile_ciascuno)} lordi al mese${b.n > 1 ? ' ciascuno' : ''}`;
    if (b.ridotto_ciascuno !== null && b.ridotto_ciascuno < b.mensile_ciascuno) t += `, ridotti a ${euro(b.ridotto_ciascuno)} per i redditi`;
    r.push(`${t}.`);
  }
  if (e.divorziato) r.push(`Ex coniuge: ${e.divorziato.testo}`);
  if (e.nuove_nozze) r.push(`Nuove nozze: assegno una tantum di circa ${euro(e.nuove_nozze.una_tantum)} lordi.`);
  for (const v of [...e.requisiti, ...e.voci].filter((x) => x.esito === 'dato')) r.push(`Serve un dato: ${v.titolo}.`);
  for (const s of e.scadenze) r.push(`${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}.`);
  if (e.prescrizione?.persi) r.push(`I mesi fino a ${mese(e.prescrizione.persi.fino_a)} sono prescritti (più vecchi di cinque anni).`);
  for (const p of e.passi) r.push(`${p.titolo}: ${p.testo}`);
  if (e.documenti.length) r.push(`Documenti: ${e.documenti.join('; ')}.`);
  r.push(`Regole verificate il ${lungo(e.verificato)}, trattamento minimo ${e.anno} di ${euro(e.minimo.mensile)} al mese. Dal 1° gennaio 2027 cambiano trattamento minimo e soglie.`);
  if (e.fonti.length) r.push(`Fonti: ${e.fonti.map((f) => `${f.titolo} (${f.url})`).join('; ')}.`);
  return r.join('\n');
}
