// Regole di «NASpI: quanto e per quanto». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni numero e ogni testo viene da naspi/dati/fonti.json
// (d.lgs. 22/2015 letto su Normattiva il 13/12/2026, circolare INPS 4/2026, messaggio INPS
// 1414/2024; vedi scripts/naspi-dati.py).
//
//   valutaNaspi(situazione, { oggi })   requisiti, importo, durata, mese per mese, scadenze, passi, fonti
//   testo(esito)                        l'esito in testo semplice
//   retribuzioneMedia, importoMensile, settimaneIndennizzabili, termineDomanda, decorrenza, piano   i calcoli

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, giorniTra, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;
const V = FONTI.valori;
const N = FONTI.numeri;

export const TIPI = [
  ['dipendente', 'Lavoratore dipendente (anche a termine, apprendista, in somministrazione, socio di cooperativa)'],
  ['collaboratore', 'Collaboratore (co.co.co.), assegnista o dottorando di ricerca con borsa'],
  ['pubblico', 'Dipendente pubblico a tempo indeterminato'],
  ['agricolo', 'Operaio agricolo'],
];

export const MOTIVI = [
  ['licenziamento', 'Mi hanno licenziato (per qualunque motivo, anche disciplinare)'],
  ['scadenza', 'È finito il contratto a termine'],
  ['giusta_causa', 'Mi sono dimesso per giusta causa (es. stipendi non pagati, molestie)'],
  ['maternita', 'Mi sono dimesso nel periodo protetto di maternità o di congedo di paternità'],
  ['conciliazione', 'Risoluzione consensuale firmata all\'Ispettorato del lavoro (procedura di conciliazione)'],
  ['trasferimento', 'Risoluzione consensuale dopo aver rifiutato un trasferimento a più di 50 km'],
  ['dimissioni', 'Mi sono dimesso io (dimissioni volontarie)'],
  ['consensuale', 'Risoluzione consensuale firmata in azienda o altrove'],
  ['fatti_concludenti', 'Assenza ingiustificata che il datore considera dimissioni'],
];
const INVOLONTARI = ['licenziamento', 'scadenza', 'giusta_causa', 'maternita', 'conciliazione', 'trasferimento'];
const VOLONTARI = { dimissioni: 'le dimissioni volontarie', consensuale: 'una risoluzione consensuale fuori dalla procedura all\'Ispettorato', fatti_concludenti: 'le dimissioni «per fatti concludenti» (assenza ingiustificata)' };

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
/** «1.234,56 €». */
export function euro(n) {
  const [interi, cent] = Math.abs(Number(n)).toFixed(2).split('.');
  return `${Number(n) < 0 ? '-' : ''}${interi.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cent} €`;
}
const tondo = (n) => Math.round(n * 100) / 100;
const si = (x) => x === true || x === 'si';
const no = (x) => x === false || x === 'no';
const piu = (d, n) => iso(aggiungiGiorni(data(d), n));

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Aggiunge mesi «di calendario»: 31 gennaio + 1 mese = 28 (o 29) febbraio. Restituisce 'AAAA-MM-GG'. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return iso(new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12)));
}

// ---------- i calcoli ----------

/**
 * Retribuzione media mensile (art. 4, c. 1): imponibile degli ultimi 4 anni / settimane × 4,33.
 * Con il solo stipendio lordo mensile: stipendio × mensilità / 52 × 4,33 (stima).
 */
export function retribuzioneMedia({ imponibile = null, settimane = null, lordoMensile = null, mensilita = null } = {}) {
  const imp = num(imponibile), set = num(settimane), lordo = num(lordoMensile), mens = num(mensilita) || 13;
  if (imp !== null && set) return tondo((imp / Math.min(set, N.settimane_massime_osservazione)) * V.coefficiente);
  if (lordo !== null) return tondo(((lordo * mens) / 52) * V.coefficiente);
  return null;
}

/** Importo mensile iniziale (art. 4, c. 2; art. 15, c. 4) con i valori dell'anno (circolare INPS 4/2026). */
export function importoMensile(retribuzione) {
  const r = num(retribuzione);
  if (r === null || r < 0) return null;
  const s = V.retribuzione_riferimento;
  const base = r <= s ? r * V.quota_fino_soglia : s * V.quota_fino_soglia + (r - s) * V.quota_oltre_soglia;
  const tagliato = base > V.massimale;
  return {
    retribuzione: tondo(r),
    quota75: tondo(Math.min(r, s) * V.quota_fino_soglia),
    quota25: tondo(Math.max(0, r - s) * V.quota_oltre_soglia),
    calcolato: tondo(base),
    importo: tondo(Math.min(base, V.massimale)),
    tagliato,
  };
}

/** Settimane pagate di NASpI (art. 5): metà delle settimane dei 4 anni non già usate per un'altra indennità. */
export function settimaneIndennizzabili(settimane, usate = 0) {
  const s = num(settimane);
  if (s === null) return null;
  const utili = Math.max(0, Math.min(s, N.settimane_massime_osservazione) - Math.max(0, num(usate) || 0));
  const sett = utili * N.durata_frazione;
  return { settimane: sett, giorni: Math.floor(sett * 7) };
}

/**
 * Ultimo giorno per la domanda (art. 6, c. 1: 68 giorni; casi particolari dalla scheda INPS):
 * dalla fine di maternità, malattia o preavviso pagato se indicati, dal trentesimo giorno dopo
 * la cessazione nel licenziamento per giusta causa.
 */
export function termineDomanda({ cessazione, giustaCausa = false, fineEvento = null } = {}) {
  if (!data(cessazione)) return null;
  let partenza = cessazione, perche = 'dalla fine del lavoro';
  if (fineEvento && data(fineEvento) && fineEvento > cessazione) { partenza = fineEvento; perche = 'dalla fine del periodo pagato dopo il lavoro (maternità, malattia o preavviso)'; }
  else if (giustaCausa) { partenza = piu(cessazione, N.giorni_differimento_giusta_causa); perche = `dal trentesimo giorno dopo la fine del lavoro (licenziamento per giusta causa)`; }
  return { data: piu(partenza, N.giorni_domanda), partenza, perche };
}

/**
 * Primo giorno pagato (art. 6, c. 2): l'ottavo giorno dopo la cessazione (il trentottesimo nel
 * licenziamento per giusta causa, l'ottavo dopo la fine di maternità, malattia o preavviso
 * pagato) oppure, se la domanda arriva dopo, il giorno dopo la domanda. Senza la data della
 * domanda e con quel giorno già passato, si suppone la domanda oggi.
 */
export function decorrenza({ cessazione, giustaCausa = false, fineEvento = null, domanda = null, oggi = null } = {}) {
  if (!data(cessazione)) return null;
  let primo;
  if (fineEvento && data(fineEvento) && fineEvento > cessazione) primo = piu(fineEvento, N.giorni_decorrenza);
  else if (giustaCausa) primo = piu(cessazione, N.giorni_differimento_giusta_causa + N.giorni_decorrenza);
  else primo = piu(cessazione, N.giorni_decorrenza);
  if (domanda && data(domanda)) return { data: domanda > primo ? piu(domanda, 1) : primo, primo, ipotesi: null };
  const o = oggi ? iso(oggiDi(oggi)) : null;
  if (o && o > primo) return { data: piu(o, 1), primo, ipotesi: 'oggi' };
  return { data: primo, primo, ipotesi: 'in_tempo' };
}

/**
 * Mese per mese, dall'inizio alla fine. Ogni mese di fruizione dal `meseRiduzione` in poi cala
 * del 3% rispetto al mese prima (art. 4, c. 3; art. 15, c. 15-quinquies). L'ultimo mese può
 * essere incompleto: l'importo è in proporzione ai giorni.
 */
export function piano({ importo, dal, giorni = null, mesi = null, meseRiduzione = N.mese_riduzione }) {
  if (!importo || !data(dal)) return { righe: [], fine: null, totale: 0 };
  const fine = giorni !== null ? piu(dal, giorni - 1) : piu(aggiungiMesi(dal, mesi), -1);
  if (giorni !== null && giorni <= 0) return { righe: [], fine: null, totale: 0 };
  const righe = [];
  let mensile = importo, totale = 0;
  for (let k = 1; k <= 30; k += 1) {
    const inizio = aggiungiMesi(dal, k - 1);
    if (inizio > fine) break;
    if (k >= meseRiduzione) mensile = tondo(mensile * (1 - N.riduzione_mensile));
    const pieno = piu(aggiungiMesi(dal, k), -1);
    const al = pieno < fine ? pieno : fine;
    const lunghezza = giorniTra(data(inizio), data(pieno)) + 1;
    const usati = giorniTra(data(inizio), data(al)) + 1;
    const pagato = usati < lunghezza ? tondo((mensile * usati) / lunghezza) : mensile;
    totale += pagato;
    righe.push({ mese: k, dal: inizio, al, mensile, pagato, ridotto: k >= meseRiduzione, intero: usati >= lunghezza, giorni: usati });
  }
  return { righe, fine, totale: tondo(totale) };
}

// ---------- la valutazione ----------

const req = (esito, titolo, spiegazione, extra = {}) => ({ esito, titolo, spiegazione, ...extra });

function requisitiNaspi(s, fonti, cessazione) {
  const out = [];
  const motivo = s.motivo;
  // chi è coperto
  out.push(req('si', 'Lavoro dipendente coperto dalla NASpI', R.destinatari.testo, { fonte: 'destinatari' }));
  // perdita involontaria
  if (!motivo) out.push(req('dato', 'Come è finito il lavoro', 'La NASpI spetta solo se hai perso il lavoro senza volerlo.', { dato: 'motivo' }));
  else if (INVOLONTARI.includes(motivo)) {
    const testi = {
      licenziamento: 'Il licenziamento è una perdita involontaria del lavoro, anche quello disciplinare o per giusta causa.',
      scadenza: 'La fine del contratto a termine è una perdita involontaria del lavoro.',
      giusta_causa: R.involontaria.testo,
      maternita: R.involontaria.testo,
      conciliazione: R.conciliazione.testo,
      trasferimento: R.involontaria.testo,
    };
    out.push(req('si', 'Hai perso il lavoro senza volerlo', testi[motivo], { fonte: motivo === 'conciliazione' ? 'conciliazione' : 'involontaria' }));
  } else out.push(req('no', 'Hai lasciato il lavoro per tua scelta', `Con ${VOLONTARI[motivo]} la NASpI non spetta. ${R.involontaria.testo}`, { fonte: 'involontaria', dato: 'motivo' }));
  // 13 settimane
  const set = num(s.settimane);
  if (set === null) out.push(req('dato', 'Almeno 13 settimane di contributi negli ultimi 4 anni', `${R.requisiti.testo} Le settimane le trovi nell'estratto conto contributivo su MyINPS.`, { dato: 'settimane' }));
  else if (set >= N.settimane_minime) out.push(req('si', `${set} settimane di contributi negli ultimi 4 anni`, `Ne servono almeno ${N.settimane_minime}.`, { fonte: 'requisiti' }));
  else out.push(req('no', `Solo ${set} settimane di contributi negli ultimi 4 anni`, `${R.requisiti.testo}`, { fonte: 'requisiti', dato: 'settimane' }));
  out.push(req('si', 'Le 30 giornate di lavoro non servono più', R.trenta_giornate.testo, { fonte: 'trenta_giornate' }));
  // dimissioni nei 12 mesi prima (dal 2025)
  if ((!cessazione || cessazione >= N.requisito_dimissioni_dal) && !VOLONTARI[motivo]) {
    if (s.dimissioni_12_mesi === undefined || s.dimissioni_12_mesi === null || s.dimissioni_12_mesi === 'non_so') out.push(req('dato', 'Dimissioni da un altro lavoro nei 12 mesi prima', R.dimissioni_precedenti.testo, { dato: 'dimissioni_12_mesi' }));
    else if (no(s.dimissioni_12_mesi)) out.push(req('si', 'Nessuna dimissione volontaria nei 12 mesi prima', R.dimissioni_precedenti.testo, { fonte: 'dimissioni_precedenti' }));
    else {
      const dopo = num(s.settimane_dopo_dimissioni);
      if (dopo === null) out.push(req('dato', 'Settimane di contributi dopo le dimissioni', R.dimissioni_precedenti.testo, { dato: 'settimane_dopo_dimissioni' }));
      else if (dopo >= N.settimane_dopo_dimissioni) out.push(req('si', `${dopo} settimane di contributi dopo le dimissioni dell'altro lavoro`, R.dimissioni_precedenti.testo, { fonte: 'dimissioni_precedenti' }));
      else out.push(req('no', `Solo ${dopo} settimane di contributi dopo le dimissioni dell'altro lavoro`, R.dimissioni_precedenti.testo, { fonte: 'dimissioni_precedenti', dato: 'settimane_dopo_dimissioni' }));
    }
  }
  // pensione
  if (si(s.pensione)) out.push(req('no', 'Hai già i requisiti per la pensione', R.pensione_lavoro.testo, { fonte: 'pensione_lavoro', dato: 'pensione' }));
  for (const r of out) if (r.fonte) fonti.push(fonte(r.fonte));
  return out;
}

function requisitiDiscoll(s, fonti) {
  const out = [];
  out.push(req(no(s.solo_gestione_separata) ? 'no' : si(s.solo_gestione_separata) ? 'si' : 'dato', 'Iscritto solo alla Gestione separata', R.discoll.testo, { fonte: 'discoll', dato: 'solo_gestione_separata' }));
  out.push(req(si(s.partita_iva) ? 'no' : no(s.partita_iva) ? 'si' : 'dato', si(s.partita_iva) ? 'Hai una partita IVA' : 'Senza partita IVA', 'La DIS-COLL è solo per chi non ha la partita IVA.', { fonte: 'discoll', dato: 'partita_iva' }));
  if (!s.motivo_coll) out.push(req('dato', 'Come è finita la collaborazione', 'La DIS-COLL spetta solo se hai perso la collaborazione senza volerlo.', { dato: 'motivo_coll' }));
  else if (s.motivo_coll === 'fine') out.push(req('si', 'Hai perso la collaborazione senza volerlo', 'Il contratto è scaduto o il committente lo ha interrotto.', { fonte: 'discoll' }));
  else out.push(req('no', 'Hai interrotto tu la collaborazione', 'La DIS-COLL spetta solo a chi perde la collaborazione senza volerlo.', { fonte: 'discoll', dato: 'motivo_coll' }));
  const mesi = num(s.mesi_contributi);
  if (mesi === null) out.push(req('dato', 'Almeno un mese di contributi', 'Dal 1° gennaio dell\'anno prima alla fine della collaborazione. Li trovi nell\'estratto conto della Gestione separata su MyINPS.', { dato: 'mesi_contributi' }));
  else if (mesi >= 1) out.push(req('si', `${mesi} ${mesi === 1 ? 'mese' : 'mesi'} di contributi dal 1° gennaio dell'anno prima`, 'Ne basta uno.', { fonte: 'discoll' }));
  else out.push(req('no', 'Nessun mese di contributi', 'Serve almeno un mese di contributi dal 1° gennaio dell\'anno prima alla fine della collaborazione.', { fonte: 'discoll', dato: 'mesi_contributi' }));
  if (si(s.pensione)) out.push(req('no', 'Sei pensionato o hai i requisiti per la pensione', 'La DIS-COLL non è per i pensionati.', { fonte: 'discoll', dato: 'pensione' }));
  for (const r of out) if (r.fonte) fonti.push(fonte(r.fonte));
  return out;
}

function scad(titolo, d, testoS, oggiIso, tipo = 'termine', fonteId = null) {
  return { titolo, data: d, testo: testoS, tipo, fonte: fonteId, scaduta: d < oggiIso, giorniMancanti: giorniTra(data(oggiIso), data(d)) };
}

/** La valutazione completa. `s` sono le risposte del questionario (vedi src/domande.js). */
export function valutaNaspi(s = {}, opz = {}) {
  const oggiIso = iso(oggiDi(opz.oggi));
  const e = {
    verificato: VERIFICATO, prestazione: null, nome: '', verdetto: null, requisiti: [], calcolo: null, durata: null,
    piano: [], totale: null, voci: [], scadenze: [], passi: [], rimandi: [], fonti: [], avvertenze: [...FONTI.avvertenze],
  };
  const tipo = s.tipo_lavoro;
  if (!tipo) {
    e.verdetto = { tono: 'neutro', titolo: 'Inizia da qui', testo: 'Dimmi che lavoro facevi e come è finito: controllo i requisiti, calcolo quanto prendi al mese e per quanto, e ti segno la scadenza per la domanda.' };
    return e;
  }
  if (tipo === 'pubblico' || tipo === 'agricolo') {
    e.verdetto = { tono: 'no', titolo: tipo === 'pubblico' ? 'La NASpI non è per i dipendenti pubblici a tempo indeterminato' : 'Per gli operai agricoli c\'è la disoccupazione agricola', testo: R.destinatari.testo };
    e.fonti = unici([fonte('destinatari')]);
    e.rimandi.push({ titolo: 'Mi spetta: altri aiuti per chi è senza lavoro', url: '../mi-spetta/' });
    return e;
  }
  const discoll = tipo === 'collaboratore';
  e.prestazione = discoll ? 'discoll' : 'naspi';
  e.nome = discoll ? 'DIS-COLL' : 'NASpI';
  const fonti = [];
  const cessazione = data(s.data_cessazione) ? s.data_cessazione : null;
  const giustaCausa = !discoll && s.motivo === 'licenziamento' && si(s.licenziamento_giusta_causa);
  const fineEvento = !discoll && s.evento_dopo && s.evento_dopo !== 'no' && data(s.data_fine_evento) ? s.data_fine_evento : null;
  const domanda = data(s.data_domanda) ? s.data_domanda : null;

  // requisiti
  e.requisiti = discoll ? requisitiDiscoll(s, fonti) : requisitiNaspi(s, fonti, cessazione);

  // la domanda e i suoi 68 giorni
  let termine = null, dec = null;
  if (cessazione) {
    termine = termineDomanda({ cessazione, giustaCausa, fineEvento });
    dec = decorrenza({ cessazione, giustaCausa, fineEvento, domanda, oggi: oggiIso });
    fonti.push(fonte('domanda'), fonte('decorrenza'));
    if (giustaCausa || fineEvento) fonti.push(fonte('termine_casi'));
    const fuori = domanda ? domanda > termine.data : oggiIso > termine.data;
    e.requisiti.push(req(fuori ? 'no' : 'si', domanda ? `Domanda presentata il ${lungo(domanda)}` : fuori ? `Il termine per la domanda è passato il ${lungo(termine.data)}` : `Domanda entro il ${lungo(termine.data)}`,
      `${R.domanda.testo} I 68 giorni si contano ${termine.perche}.`, { fonte: 'domanda', dato: fuori ? 'data_domanda' : undefined }));
    if (!domanda) e.scadenze.push(scad(`Ultimo giorno per la domanda di ${e.nome}`, termine.data, `Online sul sito INPS con SPID, CIE o CNS, oppure tramite un patronato (gratis). Dopo questa data la ${e.nome} è persa.`, oggiIso, 'termine', 'domanda'));
    if (!domanda && dec.ipotesi === 'in_tempo' && dec.primo >= oggiIso) e.scadenze.push(scad('Domanda entro questo giorno per non perdere nessun giorno', dec.primo, `Se la domanda arriva entro l'ottavo giorno la ${e.nome} parte da qui; se arriva dopo, dal giorno dopo la domanda.`, oggiIso, 'info', 'decorrenza'));
    if (domanda) e.scadenze.push(scad('Patto di servizio al centro per l\'impiego', piu(domanda, N.giorni_patto_servizio), 'Nei 15 giorni dopo la domanda vai al centro per l\'impiego per il patto di servizio personalizzato; se non vai, ti convocano.', oggiIso, 'termine', 'stato_disoccupazione'));
  } else {
    e.requisiti.push(req('dato', 'La data in cui è finito il lavoro', 'Serve per calcolare i 68 giorni per la domanda e il primo giorno pagato.', { dato: 'data_cessazione' }));
  }

  // l'importo
  let retr = null;
  if (discoll) {
    const mesi = num(s.mesi_contributi), red = num(s.reddito_collaborazioni);
    if (mesi && red !== null) retr = tondo(red / mesi);
  } else if (s.modo_retribuzione === 'mensile') retr = retribuzioneMedia({ lordoMensile: s.lordo_mensile, mensilita: s.mensilita });
  else retr = retribuzioneMedia({ imponibile: s.imponibile_4anni, settimane: s.settimane });
  const imp = retr !== null ? importoMensile(retr) : null;
  if (imp) {
    fonti.push(fonte(discoll ? 'discoll' : 'calcolo'));
    const righe = [];
    if (discoll) righe.push(`Reddito medio mensile: ${euro(num(s.reddito_collaborazioni))} / ${num(s.mesi_contributi)} mesi = ${euro(retr)}`);
    else if (s.modo_retribuzione === 'mensile') righe.push(`Retribuzione media mensile stimata: ${euro(num(s.lordo_mensile))} × ${num(s.mensilita) || 13} mensilità / 52 settimane × ${String(V.coefficiente).replace('.', ',')} = ${euro(retr)}`);
    else righe.push(`Retribuzione media mensile: ${euro(num(s.imponibile_4anni))} / ${Math.min(num(s.settimane), N.settimane_massime_osservazione)} settimane × ${String(V.coefficiente).replace('.', ',')} = ${euro(retr)}`);
    righe.push(`75% fino a ${euro(V.retribuzione_riferimento)}: ${euro(imp.quota75)}`);
    if (imp.quota25 > 0) righe.push(`25% della parte sopra ${euro(V.retribuzione_riferimento)}: ${euro(imp.quota25)}`);
    righe.push(imp.tagliato ? `Totale ${euro(imp.calcolato)}, sopra il massimale: si paga il massimo, ${euro(V.massimale)}` : `Totale: ${euro(imp.importo)} lordi al mese`);
    const fig = Math.min(retr, V.massimale * V.figurativi_multiplo_massimale);
    e.calcolo = { retribuzione: retr, ...imp, massimale: V.massimale, soglia: V.retribuzione_riferimento, anno: V.anno, righe, figurativi: tondo(fig) };
    fonti.push(fonte('figurativi'));
  }

  // la durata
  let giorni = null, mesiDiscoll = null;
  if (discoll) {
    const m = num(s.mesi_contributi);
    if (m !== null && m >= 1) {
      mesiDiscoll = Math.min(Math.floor(m), N.discoll_mesi_massimi);
      e.durata = { mesi: mesiDiscoll, breve: `${mesiDiscoll} ${mesiDiscoll === 1 ? 'mese' : 'mesi'}`, testo: `${mesiDiscoll} ${mesiDiscoll === 1 ? 'mese' : 'mesi'}${m > N.discoll_mesi_massimi ? ' (il massimo)' : ''}` };
    }
  } else {
    const d = settimaneIndennizzabili(s.settimane, s.settimane_usate);
    if (d && d.giorni > 0) {
      giorni = d.giorni;
      const mesiCirca = Math.round((d.giorni / 30.4375) * 10) / 10;
      const tondi = Math.max(1, Math.round(mesiCirca));
      e.durata = { settimane: d.settimane, giorni: d.giorni, mesi: mesiCirca, breve: `circa ${tondi} ${tondi === 1 ? 'mese' : 'mesi'}`, testo: `${String(d.settimane).replace('.', ',')} settimane, cioè ${d.giorni} giorni (circa ${String(mesiCirca).replace('.', ',')} mesi)` };
      fonti.push(fonte('durata'));
    }
  }

  // mese per mese
  const eta = num(s.eta);
  const meseRid = discoll ? N.mese_riduzione : eta !== null && eta >= N.eta_riduzione_ritardata ? N.mese_riduzione_55 : N.mese_riduzione;
  if (imp && dec && (giorni || mesiDiscoll)) {
    const p = piano({ importo: imp.importo, dal: dec.data, giorni: discoll ? null : giorni, mesi: discoll ? mesiDiscoll : null, meseRiduzione: meseRid });
    e.piano = p.righe;
    e.totale = p.totale;
    if (e.durata) { e.durata.dal = dec.data; e.durata.al = p.fine; e.durata.ipotesi = dec.ipotesi; }
    fonti.push(fonte('riduzione'));
    const primoRidotto = p.righe.find((r) => r.ridotto);
    if (primoRidotto) e.scadenze.push(scad(`Da qui la ${e.nome} cala del 3% al mese`, primoRidotto.dal, `È ${meseRid === 8 ? 'l\'ottavo' : 'il sesto'} mese di fruizione${!discoll && meseRid === N.mese_riduzione_55 ? ': hai almeno 55 anni' : ''}.`, oggiIso, 'info', 'riduzione'));
    if (p.fine) e.scadenze.push(scad(`Ultimo giorno di ${e.nome}`, p.fine, 'Se nel frattempo non cambia niente (nuovo lavoro, pensione).', oggiIso, 'info', discoll ? 'discoll' : 'durata'));
  } else if (dec && e.durata) { e.durata.dal = dec.data; e.durata.ipotesi = dec.ipotesi; }
  if (!discoll && eta === null && imp) e.requisiti.push(req('dato', 'La tua età il giorno della domanda', R.riduzione.testo, { dato: 'eta' }));

  // un lavoro durante l'indennità
  lavoroDurante(s, e, { discoll, oggiIso, fonti, dec });

  // il verdetto
  const noR = e.requisiti.find((r) => r.esito === 'no');
  const datoR = e.requisiti.filter((r) => r.esito === 'dato');
  if (noR) {
    e.verdetto = { tono: 'no', titolo: /termine per la domanda è passato/.test(noR.titolo) ? noR.titolo : `Con questi dati la ${e.nome} non spetta`, testo: noR.titolo.startsWith('Il termine') ? `${R.domanda.testo} Se pensi che la data sia un'altra (malattia, maternità, preavviso pagato, vertenza), fatti controllare da un patronato.` : `${noR.titolo}. ${noR.spiegazione}` };
  } else if (imp && e.durata && !datoR.length) {
    e.verdetto = { tono: 'si', titolo: `Circa ${euro(imp.importo)} lordi al mese per ${e.durata.breve}`, testo: `Con i dati che hai indicato i requisiti ci sono${termine && !domanda ? `: fai la domanda entro il ${lungo(termine.data)}` : ''}. ${e.totale ? `In tutto circa ${euro(e.totale)} lordi. ` : ''}Decide l'INPS, sui contributi del tuo estratto conto.` };
  } else if (imp && e.durata) {
    e.verdetto = { tono: 'forse', titolo: `Circa ${euro(imp.importo)} lordi al mese, se confermi i requisiti`, testo: `Manca ancora: ${datoR.map((r) => r.titolo.toLowerCase()).join('; ')}.` };
  } else {
    const manca = [...datoR.map((r) => r.titolo.toLowerCase())];
    if (!imp) manca.push(discoll ? 'il reddito delle collaborazioni' : 'la retribuzione');
    if (!e.durata) manca.push(discoll ? 'i mesi di contributi' : 'le settimane di contributi');
    e.verdetto = { tono: 'forse', titolo: 'Serve ancora qualche dato', testo: `Per fare i conti mi manca: ${[...new Set(manca)].join('; ')}.` };
  }

  // i passi
  const dove = discoll ? 'DIS-COLL' : 'NASpI';
  e.passi.push({ titolo: 'Fai la domanda online', testo: `Sul sito INPS, servizio «${dove}», con SPID, CIE o CNS, oppure tramite un patronato (gratis) o il Contact Center INPS. ${termine && !domanda ? `Entro il ${lungo(termine.data)}.` : ''} La domanda vale anche come dichiarazione di disponibilità al lavoro (DID).`.trim() });
  e.passi.push({ titolo: 'Vai al centro per l\'impiego', testo: 'Nei 15 giorni dopo la domanda, per il patto di servizio. Poi partecipa alle iniziative che ti propongono: se manchi senza motivo puoi perdere una parte dell\'indennità.' });
  e.passi.push({ titolo: 'Controlla l\'esito', testo: 'Su MyINPS trovi l\'esito, l\'importo esatto e la durata; la lettera arriva anche a casa.' });
  e.passi.push({ titolo: 'Comunica ogni lavoro', testo: `Prima di iniziare un lavoro, o entro i termini indicati sopra, comunica all'INPS il reddito previsto (modello ${discoll ? 'DIS-COLL-Com' : 'NASpI-Com'}), anche se è zero: senza la comunicazione l'indennità finisce.` });
  fonti.push(fonte('stato_disoccupazione'), fonte('condizionalita'), fonte('decadenza'));
  if (!discoll && s.motivo === 'licenziamento') {
    e.voci.push({ esito: 'forse', titolo: 'La NASpI non ti impedisce di contestare il licenziamento', spiegazione: 'Per impugnarlo hai 60 giorni dalla lettera. Con lo strumento «Lavoro: i tuoi diritti» calcoli il termine e prepari la lettera.' });
    e.rimandi.push({ titolo: 'Lavoro: i tuoi diritti, se vuoi contestare il licenziamento', url: '../lavoro/' });
  }
  if (!discoll && s.motivo === 'giusta_causa') e.rimandi.push({ titolo: 'Lavoro: i tuoi diritti, per le dimissioni per giusta causa', url: '../lavoro/' });
  if (!discoll && s.motivo === 'conciliazione') fonti.push(fonte('conciliazione'));
  e.rimandi.push({ titolo: 'Mi spetta: gli altri aiuti per chi è senza lavoro (Assegno di inclusione, Assegno unico, esenzione dal ticket)', url: '../mi-spetta/' });
  for (const r of FONTI.rimandi) if (discoll ? !/anticipata/i.test(r.titolo) : true) e.rimandi.push(r);
  fonti.push({ titolo: `Circolare INPS 4/2026: importi ${V.anno}`, url: V.url });
  e.fonti = unici(fonti);
  e.scadenze.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  return e;
}

function lavoroDurante(s, e, { discoll, oggiIso, fonti, dec }) {
  const l = s.lavoro_nuovo;
  if (!l || l === 'no') return;
  const inizio = data(s.data_inizio_lavoro) ? s.data_inizio_lavoro : null;
  const red = num(s.reddito_previsto);
  const nome = e.nome;
  const riduzione = (soglia) => {
    if (red === null) return null;
    if (red > soglia) return null;
    const alMese = tondo((red * N.riduzione_reddito) / 12);
    return alMese;
  };
  if (l === 'occasionale') {
    e.voci.push({ esito: 'si', titolo: `Lavoro occasionale: si somma alla ${nome}`, spiegazione: R.occasionale.testo });
    fonti.push(fonte('occasionale'));
    return;
  }
  if (l === 'dipendente') {
    const dur = s.durata_contratto;
    if (discoll) {
      fonti.push(fonte('discoll_lavoro'));
      if (!dur) e.voci.push({ esito: 'dato', titolo: 'Quanto dura il nuovo contratto', spiegazione: R.discoll_lavoro.testo, dato: 'durata_contratto' });
      else if (dur === 'fino5g') e.voci.push({ esito: 'si', titolo: 'Un lavoro dipendente fino a 5 giorni sospende la DIS-COLL', spiegazione: 'Poi riprende da dove si era fermata.' });
      else e.voci.push({ esito: 'no', titolo: 'Un lavoro dipendente di più di 5 giorni fa finire la DIS-COLL', spiegazione: R.discoll_lavoro.testo });
      return;
    }
    fonti.push(fonte('lavoro_breve'), fonte('lavoro_reddito_basso'));
    if (!dur) { e.voci.push({ esito: 'dato', titolo: 'Quanto dura il nuovo contratto', spiegazione: `${R.lavoro_breve.testo} ${R.lavoro_reddito_basso.testo}`, dato: 'durata_contratto' }); return; }
    if (dur !== 'oltre') { e.voci.push({ esito: 'si', titolo: 'Un lavoro fino a 6 mesi sospende la NASpI', spiegazione: R.lavoro_breve.testo }); return; }
    if (si(s.stesso_datore)) { e.voci.push({ esito: 'no', titolo: 'Con lo stesso datore di prima la NASpI finisce', spiegazione: R.lavoro_reddito_basso.testo }); return; }
    if (red === null) { e.voci.push({ esito: 'dato', titolo: 'Il reddito che prevedi dal nuovo lavoro', spiegazione: R.lavoro_reddito_basso.testo, dato: 'reddito_previsto' }); return; }
    const m = riduzione(V.soglia_reddito_dipendente);
    if (m === null) { e.voci.push({ esito: 'no', titolo: `Sopra ${euro(V.soglia_reddito_dipendente)} l'anno la NASpI finisce`, spiegazione: R.lavoro_reddito_basso.testo }); return; }
    e.voci.push({ esito: 'si', titolo: `La NASpI continua, circa ${euro(m)} in meno al mese`, spiegazione: `L'80% del reddito previsto (${euro(red)} l'anno), ripartito sui mesi. ${R.lavoro_reddito_basso.testo}` });
    if (inizio) e.scadenze.push(scad('Comunica all\'INPS il reddito del nuovo lavoro', piu(inizio, N.giorni_comunicazione_reddito), 'Modello NASpI-Com, con il reddito annuo previsto. Senza la comunicazione la NASpI finisce.', oggiIso, 'termine', 'lavoro_reddito_basso'));
    return;
  }
  if (l === 'autonomo') {
    fonti.push(fonte(discoll ? 'discoll_lavoro' : 'autonomo'));
    if (red === null) { e.voci.push({ esito: 'dato', titolo: 'Il reddito che prevedi dall\'attività', spiegazione: discoll ? R.discoll_lavoro.testo : R.autonomo.testo, dato: 'reddito_previsto' }); return; }
    const m = riduzione(V.soglia_reddito_autonomo);
    if (m === null) e.voci.push({ esito: 'no', titolo: `Sopra ${euro(V.soglia_reddito_autonomo)} l'anno l'indennità finisce`, spiegazione: discoll ? R.discoll_lavoro.testo : R.autonomo.testo });
    else e.voci.push({ esito: 'si', titolo: `La ${nome} continua, circa ${euro(m)} in meno al mese`, spiegazione: `L'80% del reddito previsto (${euro(red)} l'anno), ripartito sui mesi. ${discoll ? R.discoll_lavoro.testo : R.autonomo.testo}` });
    if (inizio && m !== null) {
      e.scadenze.push(scad('Comunica all\'INPS il reddito dell\'attività', discoll ? piu(inizio, N.giorni_comunicazione_reddito) : piu(aggiungiMesi(inizio, 1), 0), `Modello ${discoll ? 'DIS-COLL-Com' : 'NASpI-Com'}, anche se il reddito previsto è zero. Senza la comunicazione l'indennità finisce.`, oggiIso, 'termine', discoll ? 'discoll_lavoro' : 'autonomo'));
      e.scadenze.push(scad('Autodichiarazione del reddito all\'INPS, se non fai la dichiarazione dei redditi', `${Number(inizio.slice(0, 4)) + 1}-03-31`, 'Solo per chi è esonerato dalla dichiarazione dei redditi: senza, devi restituire l\'indennità presa dall\'inizio dell\'attività.', oggiIso, 'info', discoll ? 'discoll_lavoro' : 'autonomo'));
    }
    return;
  }
  if (l === 'anticipata') {
    if (discoll) { e.voci.push({ esito: 'no', titolo: 'La DIS-COLL non si può avere in anticipo', spiegazione: 'La liquidazione anticipata c\'è solo per la NASpI (d.lgs. 22/2015, art. 8).' }); fonti.push(fonte('anticipata')); return; }
    fonti.push(fonte('anticipata'), fonte('anticipata_restituzione'));
    const resto = e.piano.filter((r) => !inizio || r.al >= inizio);
    const tot = resto.reduce((a, r) => a + (inizio && r.dal < inizio && r.al >= inizio ? (r.pagato * (giorniTra(data(inizio), data(r.al)) + 1)) / r.giorni : r.pagato), 0);
    if (e.piano.length) {
      const t = tondo(tot);
      e.anticipata = { totale: t, prima: tondo(t * N.anticipata_prima_rata), seconda: tondo(t - tondo(t * N.anticipata_prima_rata)) };
      e.voci.push({ esito: 'si', titolo: `NASpI anticipata: circa ${euro(e.anticipata.prima)} subito e ${euro(e.anticipata.seconda)} dopo`, spiegazione: `Su circa ${euro(t)} lordi di NASpI ${inizio ? 'che restano dal ' + lungo(inizio) : 'in tutto'}. ${R.anticipata.testo} ${R.anticipata_restituzione.testo}` });
    } else e.voci.push({ esito: 'dato', titolo: 'NASpI anticipata', spiegazione: `${R.anticipata.testo} Per la cifra servono importo e durata.` });
    if (inizio) e.scadenze.push(scad('Domanda di NASpI anticipata', piu(inizio, N.giorni_domanda_anticipata), 'Entro 30 giorni dall\'inizio dell\'attività o dalla sottoscrizione delle quote della cooperativa, online sul sito INPS. Serve la domanda di NASpI già presentata.', oggiIso, 'termine', 'anticipata'));
    else e.voci.push({ esito: 'dato', titolo: 'Quando inizi l\'attività', spiegazione: 'Da quel giorno hai 30 giorni per chiedere l\'anticipo.', dato: 'data_inizio_lavoro' });
    if (dec) { /* la decorrenza resta quella della NASpI */ }
  }
}

// ---------- testo semplice ----------

const SEGNO = { si: 'sì', no: 'no', dato: 'serve un dato', forse: 'da verificare' };

/** L'esito in testo semplice, per il server MCP e per chi copia. */
export function testo(esito) {
  if (!esito?.verdetto) return '';
  const r = [];
  r.push(`${esito.verdetto.titolo}.`.replace(/\.\.$/, '.'));
  if (esito.verdetto.testo) r.push(esito.verdetto.testo);
  if (esito.requisiti?.length) {
    r.push('', 'Requisiti:');
    for (const q of esito.requisiti) r.push(`- ${q.titolo}: ${SEGNO[q.esito] || q.esito}`);
  }
  if (esito.calcolo) {
    r.push('', `Importo (valori ${esito.calcolo.anno}):`);
    for (const x of esito.calcolo.righe) r.push(`- ${x}`);
    r.push(`- Contributi figurativi su ${euro(esito.calcolo.figurativi)} al mese`);
  }
  if (esito.durata) r.push('', `Durata: ${esito.durata.testo}${esito.durata.dal ? `, dal ${lungo(esito.durata.dal)}` : ''}${esito.durata.al ? ` al ${lungo(esito.durata.al)}` : ''}.`);
  if (esito.piano?.length) {
    r.push('', 'Mese per mese (lordo):');
    for (const p of esito.piano) r.push(`- ${p.mese}° mese, dal ${lungo(p.dal)} al ${lungo(p.al)}: ${euro(p.pagato)}${p.ridotto ? ' (ridotto del 3%)' : ''}${p.intero ? '' : ` (${p.giorni} giorni)`}`);
    if (esito.totale) r.push(`Totale stimato: ${euro(esito.totale)}`);
  }
  if (esito.voci?.length) {
    r.push('', 'Da sapere:');
    for (const v of esito.voci) r.push(`- ${v.titolo}. ${v.spiegazione}`);
  }
  if (esito.scadenze?.length) {
    r.push('', 'Scadenze:');
    for (const s of esito.scadenze) r.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    r.push('', 'I passi:');
    esito.passi.forEach((p, i) => r.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.fonti?.length) {
    r.push('', `Fonti (verificate il ${lungo(esito.verificato)}):`);
    for (const f of esito.fonti) r.push(`- ${f.titolo}: ${f.url}`);
  }
  if (esito.avvertenze?.length && esito.prestazione) {
    r.push('', 'Avvertenze:');
    for (const a of esito.avvertenze) r.push(`- ${a}`);
  }
  return r.join('\n');
}
