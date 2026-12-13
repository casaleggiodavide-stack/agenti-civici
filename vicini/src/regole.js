// Regole di «Liti con i vicini». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni misura, termine e testo viene da vicini/dati/fonti.json
// (norme lette su Normattiva il 13/12/2026, vedi scripts/vicini-dati.py).
//
//   distanzaAlberi(d)            distanza minima di alberi e siepi dal confine (art. 892 c.c.)
//   distanzaCostruzioni(d)       3 metri tra costruzioni (art. 873 c.c.)
//   distanzaAperture(d)          vedute dirette, laterali, luci, costruzioni davanti a una veduta (artt. 900-907)
//   mediazione(s)                se la mediazione è obbligatoria (d.lgs. 28/2010, art. 5)
//   giudice(s)                   giudice di pace o tribunale (art. 7 c.p.c.)
//   valutaVicini(s, {oggi})      tutto insieme: verdetto, legge, misure, scadenze, passi, lettere, fonti
//   testo(esito)                 l'esito in testo semplice
//   riquadroPerTe(comune, indice) il riquadro per «Per te»: gli organismi di mediazione della provincia

import FONTI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const CASI = [
  ['rumori', 'Rumori'],
  ['odori', 'Odori, fumo, barbecue'],
  ['alberi', 'Alberi e siepi: distanze, rami, radici'],
  ['costruzioni', 'Una costruzione troppo vicina'],
  ['vedute', 'Finestre e balconi che guardano su di te'],
  ['infiltrazioni', 'Infiltrazioni d\'acqua'],
  ['animali', 'Animali: abbaiare, sporcizia, danni'],
  ['telecamere', 'Telecamere puntate sulla tua proprietà'],
  ['confini', 'Confini e passaggi'],
  ['parcheggio', 'Parcheggio nel cortile o davanti al passo carrabile'],
];
export const NOME_CASO = Object.fromEntries(CASI);

export const PIANTE = [
  ['alto_fusto', 'Albero di alto fusto (noce, castagno, quercia, pino, cipresso, olmo, pioppo, platano e simili)'],
  ['non_alto_fusto', 'Albero di non alto fusto (il fusto si divide in rami entro 3 metri di altezza)'],
  ['siepe_bassa', 'Vite, arbusto, siepe viva o pianta da frutto alta non più di 2,5 metri'],
  ['siepe_ceduo', 'Siepe di ontano, castagno o simili tagliata periodicamente vicino al ceppo'],
  ['siepe_robinia', 'Siepe di robinie'],
];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const metri = (n) => `${Number(n).toLocaleString('it-IT', { maximumFractionDigits: 2 })} ${Number(n) === 1 ? 'metro' : 'metri'}`;
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const legge = (id, titolo) => (R[id] ? { id, titolo: titolo || R[id].norma.titolo, testo: R[id].testo, fonte: fonte(id) } : null);

/** Numero da stringa o numero; accetta la virgola decimale. null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€|m$/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };

/** Aggiunge mesi «secondo il calendario comune» (31 gennaio + 1 mese = 28 o 29 febbraio). */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

// ---------- 1. Le misure ----------

/**
 * Distanza minima di alberi e siepi dal confine (art. 892 c.c.).
 * d.tipo_pianta: una delle PIANTE; d.distanza_pianta: metri misurati dal confine alla base del tronco;
 * d.muro_confine (bool), d.oltre_muro (bool): muro divisorio e piante più alte del muro;
 * d.regole_locali: true se regolamento o usi locali fissano altre distanze, 'non_so' se non lo sai.
 */
export function distanzaAlberi(d = {}) {
  const tabella = R.alberi_distanze.metri;
  const minima = tabella[d.tipo_pianta] ?? null;
  const misurata = pos(d.distanza_pianta);
  const out = { minima, misurata, manca: null, rispettata: null, motivo: '', fonti: [fonte('alberi_distanze')] };
  if (d.regole_locali === true) {
    out.motivo = 'locali';
    return out;
  }
  if (d.muro_confine === true && d.oltre_muro === false) {
    out.rispettata = true;
    out.motivo = 'muro';
    return out;
  }
  if (minima === null) { out.motivo = 'tipo'; return out; }
  if (misurata === null) { out.motivo = 'misura'; return out; }
  out.rispettata = misurata + 1e-9 >= minima;
  out.manca = out.rispettata ? 0 : Math.round((minima - misurata) * 100) / 100;
  out.motivo = d.muro_confine === true ? 'oltre_muro' : 'misura_fatta';
  return out;
}

/** 3 metri tra costruzioni su fondi vicini, se non unite o aderenti (art. 873 c.c.). */
export function distanzaCostruzioni(d = {}) {
  const minima = R.costruzioni_distanza.metri;
  const misurata = pos(d.distanza_costruzione);
  if (misurata === null) return { minima, misurata, rispettata: null, manca: null };
  if (misurata === 0) return { minima, misurata, rispettata: true, aderenza: true, manca: 0 };
  const ok = misurata + 1e-9 >= minima;
  return { minima, misurata, rispettata: ok, manca: ok ? 0 : Math.round((minima - misurata) * 100) / 100 };
}

/**
 * Aperture verso il fondo del vicino (artt. 900-907 c.c.).
 * d.tipo_apertura: veduta_diretta | veduta_laterale | luce | costruzione_davanti
 * d.distanza_apertura: metri; d.via_pubblica: c'è una via pubblica in mezzo;
 * per le luci: d.altezza_luce (metri dal pavimento), d.piano_luce ('terreno' | 'superiore'), d.grata (bool).
 */
export function distanzaAperture(d = {}) {
  const t = d.tipo_apertura;
  const misurata = pos(d.distanza_apertura);
  if (t === 'veduta_diretta' || t === 'veduta_laterale') {
    const id = t === 'veduta_diretta' ? 'vedute_dirette' : 'vedute_laterali';
    const minima = R[id].metri;
    if (t === 'veduta_diretta' && d.via_pubblica === true) return { tipo: t, minima, misurata, rispettata: true, motivo: 'via_pubblica', fonti: [fonte(id)] };
    if (misurata === null) return { tipo: t, minima, misurata, rispettata: null, motivo: 'misura', fonti: [fonte(id)] };
    const ok = misurata + 1e-9 >= minima;
    return { tipo: t, minima, misurata, rispettata: ok, manca: ok ? 0 : Math.round((minima - misurata) * 100) / 100, fonti: [fonte(id)] };
  }
  if (t === 'costruzione_davanti') {
    const minima = R.costruzioni_vedute.metri;
    if (misurata === null) return { tipo: t, minima, misurata, rispettata: null, motivo: 'misura', fonti: [fonte('costruzioni_vedute')] };
    const ok = misurata + 1e-9 >= minima;
    return { tipo: t, minima, misurata, rispettata: ok, manca: ok ? 0 : Math.round((minima - misurata) * 100) / 100, fonti: [fonte('costruzioni_vedute')] };
  }
  if (t === 'luce') {
    const m = R.luci_requisiti.metri;
    const minima = d.piano_luce === 'superiore' ? m.superiori : d.piano_luce === 'terreno' ? m.terreno : null;
    const h = pos(d.altezza_luce);
    const mancano = [];
    if (minima !== null && h !== null && h + 1e-9 < minima) mancano.push(`il lato inferiore è a ${metri(h)} dal pavimento: ne servono almeno ${metri(minima)}`);
    if (d.grata === false) mancano.push('manca l\'inferriata con la grata fissa di metallo (maglie fino a 3 centimetri quadrati)');
    const noti = minima !== null && h !== null && d.grata !== undefined && d.grata !== 'non_so';
    return { tipo: t, minima, misurata: h, rispettata: mancano.length ? false : noti ? true : null, mancano, fonti: [fonte('luci_requisiti'), fonte('luci_irregolari')] };
  }
  return { tipo: null, minima: null, misurata, rispettata: null, motivo: 'tipo', fonti: [] };
}

/** Usucapione: 20 anni di possesso continuato (art. 1158 c.c.). Restituisce gli anni che mancano. */
export function usucapione(anni) {
  const n = pos(anni);
  const soglia = R.usucapione.anni;
  if (n === null) return null;
  return { anni: n, soglia, passati: n >= soglia, mancano: Math.max(0, soglia - n) };
}

// ---------- 2. Mediazione e giudice ----------

const IMMISSIONI = ['rumori', 'odori'];

/**
 * Se la mediazione è condizione per fare causa (d.lgs. 28/2010, art. 5).
 * @returns {{ obbligatoria: 'si'|'forse'|'no', testo: string, fonti: object[] }}
 */
export function mediazione(s = {}) {
  const p = s.problema;
  const f = [fonte('mediazione_materie')];
  const si = (testo) => ({ obbligatoria: 'si', testo, fonti: f });
  const forse = (testo) => ({ obbligatoria: 'forse', testo, fonti: f });
  const no = (testo, extra = []) => ({ obbligatoria: 'no', testo, fonti: [...f, ...extra] });
  if (!p) return { obbligatoria: null, testo: 'Scegli il problema.', fonti: [] };
  if (p === 'alberi') return si('Le liti sulle distanze, i rami e le radici riguardano i diritti reali sul terreno: prima della causa serve la mediazione.');
  if (p === 'costruzioni') return si('Le distanze tra costruzioni sono una lite sui diritti reali: prima della causa serve la mediazione. Non serve per chiedere subito al giudice di fermare i lavori (denuncia di nuova opera), che è un provvedimento urgente.');
  if (p === 'vedute') return si('Luci e vedute riguardano i diritti reali: prima della causa serve la mediazione.');
  if (p === 'confini') {
    if (s.problema_confine === 'passaggio_chiuso') return no('Per l\'azione di reintegrazione o manutenzione nel possesso la mediazione non serve fino ai primi provvedimenti del giudice; dopo, se la causa continua, sì.', [fonte('mediazione_esclusioni')]);
    return si('Confini, termini, occupazioni e passaggi sono liti sui diritti reali: prima della causa serve la mediazione.');
  }
  if (p === 'parcheggio') {
    if (s.dove_parcheggio === 'passo_carrabile') return no('Per un\'auto davanti al passo carrabile su strada non serve una causa: si chiama la polizia locale.');
    if (s.dove_parcheggio === 'cortile_comune') return si('L\'uso di un cortile comune è una lite in materia di condominio o di comunione: prima della causa serve la mediazione.');
    if (s.dove_parcheggio === 'cortile_tuo') return no('Se qualcuno parcheggia nel tuo cortile o sul tuo terreno puoi chiedere al giudice la tutela del possesso entro un anno: qui la mediazione non serve fino ai primi provvedimenti.', [fonte('mediazione_esclusioni')]);
    if (s.dove_parcheggio === 'passaggio') return si('Se l\'auto blocca un passaggio su cui hai una servitù, la lite riguarda i diritti reali: prima della causa serve la mediazione.');
    return forse('Dipende da dove parcheggia: rispondi alla domanda sul luogo.');
  }
  if (p === 'infiltrazioni') {
    if (s.provenienza === 'parti_comuni') return si('Se l\'acqua arriva da tetto, lastrico, facciata o tubi comuni la lite è in materia di condominio: prima della causa serve la mediazione.');
    return forse('Se chiedi solo il risarcimento del danno, la lite non è tra le materie elencate dalla legge e la mediazione non è obbligatoria (puoi comunque proporla). Se chiedi anche lavori sul fondo o sull\'immobile del vicino, può rientrare nei diritti reali: fattelo confermare da un avvocato o dall\'organismo.');
  }
  if (p === 'animali' && ['aggressivo', 'danni'].includes(s.problema_animale)) return no('Per il risarcimento dei danni causati da un animale la mediazione non è obbligatoria; puoi comunque proporla.');
  if (p === 'telecamere') return no('La privacy non è tra le materie con mediazione obbligatoria. Puoi rivolgerti al Garante per la privacy o, per il reato, presentare querela.');
  if (IMMISSIONI.includes(p) || p === 'animali') return forse('Se chiedi di far cessare rumori, odori o fumo, la lite tutela la tua proprietà e di solito rientra nei diritti reali, quindi serve la mediazione. Se chiedi solo i danni, può non servire. Nel dubbio, falla: protegge dall\'improcedibilità.');
  return forse('Da verificare con un avvocato o con l\'organismo di mediazione.');
}

/**
 * Chi decide la causa (art. 7 c.p.c., testo applicabile fino al 30/10/2027).
 * @returns {{ chi: 'giudice_pace'|'tribunale'|'valore'|'polizia'|null, testo, fonti }}
 */
export function giudice(s = {}) {
  const p = s.problema;
  const gdp = (testo) => ({ chi: 'giudice_pace', testo, fonti: [fonte('gdp_materie')] });
  const trib = (testo, dal2027 = false) => ({ chi: 'tribunale', testo, fonti: [fonte('gdp_valore'), ...(dal2027 ? [fonte('gdp_2027')] : [])] });
  const valore = () => {
    const e = pos(s.importo_danno ?? s.importo_danno_animale);
    const soglia = R.gdp_valore.euro;
    const base = { fonti: [fonte('gdp_valore'), fonte('gdp_da_soli')] };
    if (e === null) return { chi: 'valore', testo: `Per chiedere i danni decide il giudice di pace fino a ${soglia.toLocaleString('it-IT')} euro, oltre il tribunale. Indica l'importo del danno.`, ...base };
    if (e <= soglia) return { chi: 'giudice_pace', testo: `Il danno è di ${e.toLocaleString('it-IT')} euro: decide il giudice di pace (fino a ${soglia.toLocaleString('it-IT')} euro).${e <= R.gdp_da_soli.euro ? ` Fino a ${R.gdp_da_soli.euro.toLocaleString('it-IT')} euro puoi stare in giudizio anche senza avvocato.` : ''}`, ...base };
    return { chi: 'tribunale', testo: `Il danno è di ${e.toLocaleString('it-IT')} euro: oltre ${soglia.toLocaleString('it-IT')} euro decide il tribunale, con un avvocato.`, ...base };
  };
  if (!p) return { chi: null, testo: '', fonti: [] };
  if (IMMISSIONI.includes(p) || (p === 'animali' && ['abbaia', 'odori_animali'].includes(s.problema_animale))) {
    if (['attivita'].includes(s.fonte_rumore) || ['attivita'].includes(s.fonte_odore)) return { chi: 'valore', testo: 'Tra abitazioni decide il giudice di pace, qualunque sia il valore. Se il disturbo viene da un\'attività (bar, laboratorio, negozio) e non da un\'abitazione, la competenza può essere del tribunale: fattelo confermare da un avvocato.', fonti: [fonte('gdp_materie'), fonte('gdp_valore')] };
    return gdp('Per rumori, fumo, odori e simili tra abitazioni decide il giudice di pace, qualunque sia il valore della causa.');
  }
  if (p === 'alberi') {
    if (['distanza', undefined, null, ''].includes(s.problema_albero)) return gdp('Per le distanze di alberi e siepi decide il giudice di pace, qualunque sia il valore.');
    if (s.problema_albero === 'pericolo') return trib('Per un pericolo grave e vicino (denuncia di danno temuto) ci si rivolge al tribunale con un ricorso urgente, tramite avvocato.');
    return trib('Per rami, radici e frutti oggi decide il tribunale (o il giudice di pace se chiedi solo soldi fino a 10.000 euro). Dal 31 ottobre 2027 sarà competente il giudice di pace.', true);
  }
  if (p === 'confini' && s.problema_confine === 'termini') return gdp('Per mettere o ristabilire i termini di confine decide il giudice di pace, qualunque sia il valore.');
  if (p === 'infiltrazioni' || p === 'animali') return valore();
  if (p === 'parcheggio' && s.dove_parcheggio === 'cortile_comune') return { chi: 'valore', testo: 'Per l\'uso del cortile comune può decidere il giudice di pace (cause sulla misura e sulle modalità d\'uso dei servizi del condominio) o il tribunale, secondo la richiesta: fattelo confermare da un avvocato.', fonti: [fonte('gdp_materie'), fonte('gdp_valore')] };
  if (p === 'parcheggio' && s.dove_parcheggio === 'passo_carrabile') return { chi: 'polizia', testo: 'Non serve un giudice: la sosta davanti a un passo carrabile la fa rimuovere la polizia locale.', fonti: [fonte('sosta_passo_carrabile')] };
  if (p === 'vedute') return trib('Per luci e vedute oggi decide il tribunale, con un avvocato. Dal 31 ottobre 2027 le luci passeranno al giudice di pace (non le distanze delle vedute).', true);
  if (p === 'telecamere') return trib('Per far spostare le telecamere decide il tribunale civile; in alternativa c\'è il reclamo al Garante per la privacy.');
  if (p === 'confini' && ['passaggio_aggravato', 'passaggio_chiuso'].includes(s.problema_confine)) return trib('Per il possesso e le servitù oggi decide il tribunale, con un avvocato. Dal 31 ottobre 2027 l\'esercizio delle servitù passerà al giudice di pace.', true);
  return trib('Per distanze tra costruzioni, confini, servitù e possesso decide il tribunale, con un avvocato.');
}

// ---------- 3. La valutazione ----------

function nuovoEsito(p) {
  return { problema: p || null, verdetto: null, legge: [], voci: [], misura: null, scadenze: [], passi: [], mediazione: null, giudice: null, lettere: [], rimandi: [], fonti: [] };
}

function scadenziere(e, o) {
  return (titolo, d, testo, idFonte) => {
    if (!d) return;
    const g = giorniTra(o, d);
    e.scadenze.push({ titolo, data: iso(d), testo, scaduta: g < 0, giorniMancanti: g, fonte: fonte(idFonte) });
  };
}

const RIMANDI = {
  condominio: { href: '../condominio/', testo: 'Le regole interne del condominio (assemblea, parti comuni, spese) sono in «Condominio: i tuoi diritti».' },
  privacy: { href: '../privacy/', testo: 'Per i tuoi diritti sui dati e il reclamo al Garante c\'è lo strumento sulla privacy.' },
  permessi: { href: '../permessi-edilizi/', testo: 'Per sapere se i lavori del vicino hanno il permesso giusto c\'è lo strumento sui permessi edilizi.' },
  denuncia: { href: '../denuncia/', testo: 'Per presentare una querela (entro tre mesi) c\'è lo strumento per denunce e querele.' },
  patrocinio: { href: '../patrocinio/', testo: 'Se hai un reddito basso puoi avere l\'avvocato a spese dello Stato, anche per la mediazione obbligatoria.' },
};

// La legge, problema per problema: quali regole mostrare.
const LEGGE = {
  rumori: ['immissioni', 'disturbo_riposo', 'rumore_controlli', 'rumore_deroga'],
  odori: ['immissioni', 'getto_fumo', 'fabbriche_nocive'],
  alberi: ['alberi_distanze', 'alberi_estirpare', 'rami_radici', 'alberi_ripiantare', 'usucapione'],
  costruzioni: ['costruzioni_distanza', 'costruzioni_rimedi', 'nuova_opera', 'danno_temuto', 'usucapione'],
  vedute: ['vedute_specie', 'vedute_dirette', 'vedute_laterali', 'luci_requisiti', 'luci_irregolari', 'costruzioni_vedute', 'usucapione'],
  infiltrazioni: ['custodia', 'acque_piovane', 'scolo_acque', 'ctp_preventiva', 'prescrizione_danni', 'messa_in_mora'],
  animali: ['immissioni', 'disturbo_riposo', 'animali_danni', 'animali_condominio'],
  telecamere: ['telecamere_garante', 'telecamere_reato'],
  confini: ['regolamento_confini', 'apposizione_termini', 'passaggio_coattivo', 'passaggio_non_intercluso', 'passaggio_indennita', 'servitu_non_diminuire', 'usucapione', 'servitu_non_apparenti', 'reintegrazione', 'manutenzione', 'chiusura_fondo'],
  parcheggio: ['sosta_passo_carrabile', 'uso_cosa_comune', 'servitu_non_diminuire', 'reintegrazione', 'manutenzione'],
};

function rumori(s, e) {
  const fonte_r = s.fonte_rumore;
  if (fonte_r === 'lavori') {
    e.verdetto = { tono: 'forse', titolo: 'Un cantiere può essere rumoroso, ma entro orari e limiti', testo: 'Il Comune può autorizzare lavori rumorosi anche oltre i limiti, con le sue prescrizioni (di solito sugli orari). Chiedi all\'ufficio ambiente o alla polizia locale se il cantiere è autorizzato e quali orari deve rispettare; fuori da quelli puoi fare un esposto.' };
  } else if (fonte_r === 'attivita' || fonte_r === 'impianto') {
    e.verdetto = { tono: 'si', titolo: 'Puoi chiedere al Comune di misurare il rumore', testo: 'Il rumore di attività e impianti fissi lo controlla il Comune, con le misure dell\'agenzia regionale per l\'ambiente (ARPA). Un esposto scritto è il primo passo; tra abitazioni vale anche la regola della normale tollerabilità (art. 844 c.c.).' };
  } else {
    e.verdetto = { tono: 'forse', titolo: 'Conta se il rumore supera la normale tollerabilità', testo: 'La legge non fissa i decibel per la vita di casa: il giudice valuta caso per caso, di solito con la misura di un tecnico, tenendo conto del luogo e dell\'ora. Tieni un diario con date, orari e durata, e se puoi fai sentire il rumore ad altri testimoni.' };
  }
  if (s.orario_rumore === 'notte' || s.orario_rumore === 'sempre') e.voci.push({ esito: 'forse', titolo: 'Rumori di notte', spiegazione: 'Disturbare il riposo delle persone può essere anche un reato (art. 659 c.p.), punibile solo se la persona offesa fa querela entro tre mesi. Il regolamento di polizia urbana del Comune di solito fissa gli orari di silenzio: cercalo sul sito del Comune.' });
  e.voci.push({ esito: 'forse', titolo: 'L\'esposto al Comune o alla polizia locale', spiegazione: 'Puoi chiedere un controllo con un esposto scritto: il modello è qui sotto. Non serve un avvocato.' });
  e.rimandi.push(RIMANDI.denuncia);
}

function odori(s, e) {
  const f = s.fonte_odore;
  e.verdetto = { tono: 'forse', titolo: 'Fumo e odori sono vietati solo oltre la normale tollerabilità', testo: 'Il codice civile tollera le immissioni normali, tenendo conto del luogo: un barbecue ogni tanto è diverso da un fumo quotidiano che entra in casa. Se il fumo o le esalazioni sono capaci di molestare le persone, può esserci anche un reato (art. 674 c.p.).' };
  if (f === 'camino') e.voci.push({ esito: 'forse', titolo: 'Camini, forni e canne fumarie', spiegazione: `${R.fabbriche_nocive.testo} Le regole tecniche sullo scarico dei fumi (per esempio lo sbocco sopra il tetto) sono nel regolamento edilizio del Comune: chiedi all'ufficio tecnico.` });
  if (f === 'attivita') e.voci.push({ esito: 'forse', titolo: 'Odori da un\'attività', spiegazione: 'Ristoranti, laboratori e allevamenti hanno autorizzazioni e prescrizioni del Comune e dell\'ARPA: un esposto al Comune chiede di controllarle.' });
  if (f === 'rifiuti') e.voci.push({ esito: 'forse', titolo: 'Rifiuti, letame, compost', spiegazione: 'Il regolamento comunale di igiene di solito disciplina depositi e compostaggio: con un esposto puoi chiedere un sopralluogo della polizia locale o dell\'ASL.' });
  if (f === 'fumo_sigaretta') e.voci.push({ esito: 'forse', titolo: 'Fumo di sigaretta dal balcone vicino', spiegazione: 'Non c\'è un divieto generale di fumare sul proprio balcone: conta se il fumo che entra in casa supera la normale tollerabilità. Il primo passo è parlarne; il regolamento di condominio può avere regole proprie.' });
}

function alberi(s, e) {
  const prob = s.problema_albero || 'distanza';
  if (prob === 'rami' || prob === 'radici') {
    e.verdetto = prob === 'rami'
      ? { tono: 'si', titolo: 'Puoi pretendere che il vicino tagli i rami che sporgono', testo: 'Lo puoi chiedere in qualunque momento: non c\'è un termine che scade. I rami non li tagli tu: se non lo fa, servono la mediazione e poi il giudice. Restano salvi i regolamenti e gli usi locali.' }
      : { tono: 'si', titolo: 'Le radici che entrano nel tuo terreno puoi tagliarle tu', testo: 'Il codice civile ti permette di tagliarle da solo, salvi i regolamenti e gli usi locali. Fallo senza danneggiare l\'albero oltre il necessario e avvisa prima il vicino per iscritto: eviti contestazioni.' };
    return;
  }
  if (prob === 'frutti_foglie') {
    e.verdetto = { tono: 'info', titolo: 'I frutti caduti sul tuo terreno sono tuoi; le foglie di solito si tollerano', testo: 'Salvo usi locali diversi, i frutti caduti naturalmente dai rami che sporgono appartengono a te. La caduta delle foglie di per sé non è vietata: conta se l\'albero rispetta le distanze e se i rami sporgono.' };
    return;
  }
  if (prob === 'pericolo') {
    e.verdetto = { tono: 'si', titolo: 'Un albero pericolante si può segnalare subito', testo: 'Se l\'albero del vicino minaccia un danno grave e vicino nel tempo puoi chiedere al giudice di intervenire (denuncia di danno temuto), senza mediazione prima. Se il pericolo riguarda la strada o le persone, chiama subito i Vigili del fuoco o la polizia locale.' };
    e.legge.unshift(legge('danno_temuto'));
    return;
  }
  // distanza
  const m = distanzaAlberi(s);
  e.misura = m;
  const nome = PIANTE.find(([k]) => k === s.tipo_pianta)?.[1].split(' (')[0];
  if (m.motivo === 'locali') e.verdetto = { tono: 'dato', titolo: 'Valgono le distanze del regolamento o degli usi locali', testo: 'Le misure del codice civile valgono solo se regolamento comunale e usi locali non dicono altro. Chiedi all\'ufficio tecnico del Comune o alla Camera di commercio (raccolta degli usi) quali distanze valgono da te.' };
  else if (m.motivo === 'muro') e.verdetto = { tono: 'no', titolo: 'Con un muro sul confine la distanza non conta', testo: 'Se sul confine c\'è un muro divisorio e la pianta non supera la sua altezza, le distanze non si applicano. Se la pianta cresce oltre il muro, il vicino deve tenerla bassa o rispettare la distanza.' };
  else if (m.motivo === 'tipo') e.verdetto = { tono: 'dato', titolo: 'Che pianta è?', testo: 'La distanza cambia secondo la pianta: 3 metri per gli alberi di alto fusto, 1,5 per quelli di non alto fusto, 0,5 per viti, arbusti e siepi basse.' };
  else if (m.motivo === 'misura') e.verdetto = { tono: 'dato', titolo: `Per ${nome ? nome.toLowerCase() : 'questa pianta'} servono ${metri(m.minima)} dal confine`, testo: 'Misura la distanza dalla linea del confine alla base esterna del tronco e scrivila: ti dico se è rispettata.' };
  else if (m.rispettata) e.verdetto = { tono: 'no', titolo: 'La distanza del codice civile è rispettata', testo: `Servono ${metri(m.minima)}, la pianta è a ${metri(m.misurata)}. Restano possibili le richieste per i rami che sporgono e le radici.` };
  else e.verdetto = { tono: 'si', titolo: `La pianta è troppo vicina al confine: mancano ${metri(m.manca)}`, testo: `Servono almeno ${metri(m.minima)}, è a ${metri(m.misurata)}. Puoi chiedere che venga spostata o estirpata, salvo che il vicino abbia acquistato il diritto di tenerla lì (20 anni) e salvo regolamenti o usi locali diversi.` };
  if (s.regole_locali === 'non_so' || s.regole_locali === undefined) e.voci.push({ esito: 'forse', titolo: 'Controlla regolamento e usi locali', spiegazione: 'Le misure del codice valgono «in mancanza» di regolamenti e usi locali, che possono fissare distanze diverse. Chiedi all\'ufficio tecnico del Comune.' });
  const u = usucapione(s.anni_pianta);
  if (u && m.rispettata === false) {
    if (u.passati) e.voci.push({ esito: 'forse', titolo: `La pianta c'è da ${u.anni} anni`, spiegazione: 'Dopo 20 anni di possesso continuato il vicino può aver acquistato il diritto di tenerla a distanza minore (usucapione). Se muore o viene tagliata, però, non può ripiantarla lì.' });
    else e.voci.push({ esito: 'si', titolo: `La pianta c'è da ${u.anni} anni: ne mancano ${u.mancano} ai 20`, spiegazione: 'Prima dei 20 anni il vicino non può aver acquistato il diritto di tenerla lì per usucapione. Se vuoi agire, fallo prima: quali atti fermano il tempo dell\'usucapione chiedilo a un avvocato.' });
  }
}

function costruzioni(s, e, scad, o) {
  const m = distanzaCostruzioni(s);
  e.misura = m;
  if (m.rispettata === null) e.verdetto = { tono: 'dato', titolo: 'Servono almeno 3 metri tra le costruzioni', testo: 'Misura la distanza tra le due costruzioni (non dal confine) e scrivila. Il regolamento edilizio del Comune può chiedere di più.' };
  else if (m.aderenza) e.verdetto = { tono: 'no', titolo: 'Costruzioni unite o in aderenza', testo: 'Il codice civile permette di costruire in aderenza o in appoggio, con le sue regole. Controlla comunque il regolamento edilizio e il permesso.' };
  else if (m.rispettata) e.verdetto = { tono: 'forse', titolo: 'I 3 metri del codice civile ci sono', testo: `Le costruzioni sono a ${metri(m.misurata)}. Il regolamento edilizio del Comune può chiedere distanze maggiori: controllalo all'ufficio tecnico.` };
  else e.verdetto = { tono: 'si', titolo: `Mancano ${metri(m.manca)} ai 3 metri del codice civile`, testo: `Le costruzioni sono a ${metri(m.misurata)}. Puoi chiedere il risarcimento e la riduzione in pristino (l'arretramento della parte irregolare); il regolamento edilizio può chiedere anche di più.` };
  if (s.lavori_stato === 'in_corso') {
    e.voci.push({ esito: 'si', titolo: 'I lavori sono ancora in corso', spiegazione: 'Puoi chiedere al giudice di sospenderli (denuncia di nuova opera), purché l\'opera non sia finita e non sia passato un anno dal suo inizio. È un ricorso urgente: serve un avvocato, ma non la mediazione prima.' });
    if (s.data_inizio_lavori) scad('Ultimo giorno per la denuncia di nuova opera', aggiungiMesi(s.data_inizio_lavori, 12), 'Un anno dall\'inizio dei lavori, e solo se l\'opera non è finita. Muoviti prima.', 'nuova_opera');
    else e.voci.push({ esito: 'dato', titolo: 'Quando sono iniziati i lavori?', spiegazione: 'Da quel giorno corre l\'anno per la denuncia di nuova opera.', dato: 'data_inizio_lavori' });
  }
  const u = usucapione(s.anni_costruzione);
  if (u && s.lavori_stato === 'finiti' && m.rispettata === false) {
    e.voci.push(u.passati
      ? { esito: 'forse', titolo: `La costruzione c'è da ${u.anni} anni`, spiegazione: 'Dopo 20 anni il vicino può aver acquistato il diritto di mantenerla a distanza minore (usucapione di una servitù apparente).' }
      : { esito: 'si', titolo: `La costruzione c'è da ${u.anni} anni`, spiegazione: `Mancano ${u.mancano} anni ai 20 dell'usucapione: se vuoi agire, fallo prima.` });
  }
  e.rimandi.push(RIMANDI.permessi);
}

function vedute(s, e) {
  const m = distanzaAperture(s);
  e.misura = m;
  const t = s.tipo_apertura;
  if (!t) e.verdetto = { tono: 'dato', titolo: 'Che tipo di apertura è?', testo: 'Una finestra o un balcone da cui ci si affaccia è una veduta; un\'apertura che fa passare solo luce e aria è una luce. Le regole cambiano.' };
  else if (t === 'luce') {
    if (m.rispettata === false) e.verdetto = { tono: 'si', titolo: 'La luce non rispetta i requisiti: puoi chiedere che sia messa a norma', testo: `${m.mancano.join('; ')}. Il vicino può tenerla, ma tu puoi sempre pretendere che sia resa regolare.` };
    else if (m.rispettata === true) e.verdetto = { tono: 'no', titolo: 'La luce rispetta i requisiti', testo: 'Una luce regolare si può aprire nel muro proprio, anche sul confine.' };
    else e.verdetto = { tono: 'dato', titolo: 'Controlla altezza e grata della luce', testo: `Il lato inferiore deve stare ad almeno ${metri(R.luci_requisiti.metri.terreno)} dal pavimento al piano terreno (${metri(R.luci_requisiti.metri.superiori)} ai piani superiori), con inferriata e grata fissa.` };
  } else if (m.motivo === 'via_pubblica') e.verdetto = { tono: 'no', titolo: 'Con una via pubblica in mezzo il divieto non vale', testo: 'Il limite di 1,5 metri per le vedute dirette cessa se tra i due fondi c\'è una via pubblica.' };
  else if (m.rispettata === null) e.verdetto = { tono: 'dato', titolo: `Servono almeno ${metri(m.minima)}`, testo: t === 'costruzione_davanti' ? 'Misura la distanza tra la nuova costruzione e la tua finestra.' : 'Misura la distanza tra il confine e il muro (o il bordo esterno del balcone).' };
  else if (m.rispettata) e.verdetto = { tono: 'no', titolo: 'La distanza del codice civile è rispettata', testo: `Ne servono ${metri(m.minima)}, ci sono ${metri(m.misurata)}.` };
  else if (t === 'costruzione_davanti') e.verdetto = { tono: 'si', titolo: `La costruzione è troppo vicina alla tua veduta: mancano ${metri(m.manca)}`, testo: `Se hai diritto alla veduta, il vicino non può costruire a meno di ${metri(m.minima)}. Se i lavori sono in corso, la denuncia di nuova opera può fermarli.` };
  else e.verdetto = { tono: 'si', titolo: `La veduta è troppo vicina al confine: mancano ${metri(m.manca)}`, testo: `Ne servono ${metri(m.minima)}, ci sono ${metri(m.misurata)}. Puoi chiedere che venga chiusa o arretrata, salvo che il vicino abbia acquistato il diritto con 20 anni di uso.` };
  const u = usucapione(s.anni_apertura);
  if (u && m.rispettata === false && t !== 'luce' && t !== 'costruzione_davanti') {
    e.voci.push(u.passati
      ? { esito: 'forse', titolo: `L'apertura c'è da ${u.anni} anni`, spiegazione: 'Dopo 20 anni il vicino può aver acquistato il diritto di veduta per usucapione: a quel punto sei tu a dover rispettare 3 metri se costruisci davanti.' }
      : { esito: 'si', titolo: `L'apertura c'è da ${u.anni} anni`, spiegazione: `Mancano ${u.mancano} anni ai 20 dell'usucapione: se vuoi agire, fallo prima.` });
  }
}

function infiltrazioni(s, e, scad) {
  const p = s.provenienza;
  if (p === 'parti_comuni') {
    e.verdetto = { tono: 'si', titolo: 'Acqua da parti comuni: risponde il condominio', testo: 'Se l\'acqua arriva da tetto, lastrico, facciata o tubi comuni, la richiesta va all\'amministratore. Chi paga i lavori lo dicono le regole del condominio.' };
    e.rimandi.push(RIMANDI.condominio);
  } else if (p === 'terreno') e.verdetto = { tono: 'forse', titolo: 'Acqua dal terreno più alto: dipende se è naturale', testo: 'Il fondo più basso deve ricevere le acque che scendono naturalmente; il vicino però non può peggiorare lo scolo con le sue opere (scavi, riporti, scarichi).' };
  else if (p === 'tetto_vicino') e.verdetto = { tono: 'si', titolo: 'Il tetto del vicino non può scaricare sul tuo terreno', testo: 'Chi costruisce un tetto deve far scolare l\'acqua piovana sul suo terreno o nei pubblici colatoi, non sul fondo del vicino.' };
  else e.verdetto = { tono: 'si', titolo: 'Chi ha il guasto in custodia risponde del danno', testo: 'Se l\'acqua viene dall\'appartamento di sopra (tubi, sanitari, impianti suoi), di solito risponde chi ne ha la custodia, salvo che provi il caso fortuito. Chiedi che faccia riparare il guasto e che avvisi la sua assicurazione.' };
  e.voci.push({ esito: 'forse', titolo: 'Raccogli le prove', spiegazione: 'Foto datate delle macchie, la relazione di un idraulico o di un tecnico, i preventivi. Per accertare il danno prima della causa puoi chiedere al giudice una consulenza tecnica preventiva (art. 696-bis c.p.c.).' });
  if (s.urgenza === true) e.voci.push({ esito: 'si', titolo: 'Il danno peggiora', spiegazione: 'Per i provvedimenti urgenti la mediazione non serve prima. Nel frattempo chiedi per iscritto l\'accesso per la riparazione e documenta tutto.' });
  if (s.data_danno) scad('Prescrizione del risarcimento', aggiungiMesi(s.data_danno, 12 * R.prescrizione_danni.anni), 'Cinque anni dal fatto: una lettera di richiesta (messa in mora) interrompe la prescrizione e la fa ripartire.', 'prescrizione_danni');
}

function animali(s, e, scad) {
  const p = s.problema_animale;
  if (p === 'abbaia') e.verdetto = { tono: 'forse', titolo: 'L\'abbaiare continuo può superare la normale tollerabilità', testo: 'Vale la stessa regola dei rumori: conta se il disturbo supera la normale tollerabilità. Non impedire gli strepiti di un animale che disturbano il riposo può essere anche un reato (art. 659 c.p.), punibile su querela entro tre mesi.' };
  else if (p === 'deiezioni') e.verdetto = { tono: 'si', titolo: 'Sporcizia degli animali: decide il regolamento comunale', testo: 'Raccogliere le deiezioni su strade e aree pubbliche è un obbligo dei regolamenti comunali, con multe della polizia locale. Se succede nel tuo giardino o nel cortile, puoi chiedere i danni e la pulizia.' };
  else if (p === 'aggressivo' || p === 'danni') e.verdetto = { tono: 'si', titolo: 'Dei danni risponde il proprietario dell\'animale', testo: 'Il proprietario (o chi lo usa) risponde dei danni causati dall\'animale, anche se è scappato, salvo il caso fortuito. Per un cane aggressivo segnala anche alla polizia locale e al servizio veterinario dell\'ASL.' };
  else if (p === 'odori_animali') e.verdetto = { tono: 'forse', titolo: 'Odori da animali: conta la normale tollerabilità', testo: 'Come per gli altri odori, conta se superano la normale tollerabilità, tenendo conto del luogo. Il regolamento comunale di igiene può fissare regole per stalle e ricoveri.' };
  else e.verdetto = { tono: 'dato', titolo: 'Che problema ti dà l\'animale?', testo: 'Rumore, sporcizia, odori o danni: le regole cambiano.' };
  e.voci.push({ esito: 'info', titolo: 'In condominio gli animali non si possono vietare', spiegazione: R.animali_condominio.testo + ' Si possono però chiedere pulizia, custodia e rispetto del riposo.' });
  if (['aggressivo', 'danni'].includes(p) && s.data_fatto) scad('Prescrizione del risarcimento', aggiungiMesi(s.data_fatto, 12 * R.prescrizione_danni.anni), 'Cinque anni dal fatto.', 'prescrizione_danni');
  if (p === 'abbaia') e.rimandi.push(RIMANDI.denuncia);
}

function telecamere(s, e) {
  const i = s.inquadra;
  if (i === 'casa_tua' || i === 'comuni' || i === 'strada') {
    e.verdetto = { tono: 'si', titolo: i === 'casa_tua' ? 'Una telecamera privata non può riprendere casa tua' : 'Una telecamera privata deve riprendere solo gli spazi del proprietario', testo: `Il Garante per la privacy chiede che l'inquadratura si limiti agli spazi di esclusiva pertinenza di chi la installa: niente ${i === 'comuni' ? 'cortili, scale o parti comuni' : i === 'strada' ? 'strade o marciapiedi' : 'case, giardini o finestre di altri'}, nemmeno senza registrare.${i === 'casa_tua' ? ' Riprendere la vita privata in casa d\'altri può essere anche un reato (art. 615-bis c.p.), su querela.' : ''}` };
  } else e.verdetto = { tono: 'dato', titolo: 'Cosa inquadra la telecamera?', testo: 'Casa tua, le parti comuni o la strada: il Garante chiede che il privato riprenda solo i propri spazi.' };
  e.voci.push({ esito: 'forse', titolo: 'Prima chiedi di vedere l\'inquadratura', spiegazione: 'Spesso basta orientare o oscurare una parte dell\'immagine (mascheramento). Chiedilo per iscritto: la lettera cortese è qui sotto.' });
  e.rimandi.unshift(RIMANDI.privacy);
}

function confini(s, e, scad) {
  const p = s.problema_confine;
  if (p === 'incerto') e.verdetto = { tono: 'si', titolo: 'Se il confine è incerto, lo può fissare il giudice', testo: 'Ogni prova è ammessa (atti, testimoni, rilievi di un geometra); se manca altro, il giudice segue le mappe catastali. Prima, un geometra di fiducia di entrambi spesso basta.' };
  else if (p === 'termini') e.verdetto = { tono: 'si', titolo: 'I termini di confine si rimettono a spese comuni', testo: 'Se i segni del confine mancano o non si riconoscono più, ciascuno può chiedere che siano messi o ristabiliti, dividendo la spesa.' };
  else if (p === 'occupato') e.verdetto = { tono: 'si', titolo: 'Se il vicino occupa una parte del tuo terreno, puoi chiederla indietro', testo: 'Con il rilievo di un geometra sulla base dell\'atto e del catasto. Attenzione: dopo 20 anni di possesso continuato il vicino potrebbe averla acquistata per usucapione.' };
  else if (p === 'passaggio_serve') e.verdetto = { tono: 'si', titolo: 'Chi non ha accesso alla strada ha diritto a un passaggio', testo: 'Se il tuo fondo è chiuso tra fondi altrui o l\'accesso è inadatto e non si può allargare, puoi ottenere un passaggio sul fondo vicino dove è più breve e fa meno danno, pagando un\'indennità. Case, cortili, giardini e aie sono esenti.' };
  else if (p === 'passaggio_chiuso') e.verdetto = { tono: 'si', titolo: 'Se ti hanno chiuso un passaggio che usavi, hai un anno per il giudice', testo: 'Chi è privato del possesso (anche di un passaggio) può chiedere di esservi rimesso entro un anno; chi è disturbato può chiedere che la molestia cessi entro un anno. Ricorda però che il proprietario può chiudere il suo fondo, se non c\'è una servitù.' };
  else if (p === 'passaggio_aggravato') e.verdetto = { tono: 'si', titolo: 'Chi ha una servitù non può aggravarla, chi la subisce non può ridurla', testo: 'Il passaggio va usato come previsto: niente usi più pesanti, ma nemmeno cancelli o ostacoli che lo rendano più scomodo.' };
  else e.verdetto = { tono: 'dato', titolo: 'Qual è il problema col confine?', testo: 'Confine incerto, termini spariti, terreno occupato, un passaggio chiuso o che ti serve.' };
  if (['passaggio_chiuso', 'occupato'].includes(p)) {
    if (s.data_fatto) scad(p === 'occupato' ? 'Un anno per l\'azione di reintegrazione' : 'Un anno per l\'azione nel possesso', aggiungiMesi(s.data_fatto, 12), 'Dal giorno dello spoglio o della molestia (dalla scoperta, se di nascosto). Dopo restano le azioni sulla proprietà o sulla servitù, più lunghe.', p === 'occupato' ? 'reintegrazione' : 'manutenzione');
    else e.voci.push({ esito: 'dato', titolo: 'Quando è successo?', spiegazione: 'Le azioni a tutela del possesso vanno proposte entro un anno.', dato: 'data_fatto' });
  }
  const u = usucapione(s.anni_uso);
  if (u && ['passaggio_chiuso', 'passaggio_serve', 'passaggio_aggravato'].includes(p)) {
    if (s.opere_visibili === false) e.voci.push({ esito: 'forse', titolo: 'Senza opere visibili niente usucapione', spiegazione: R.servitu_non_apparenti.testo });
    else if (u.passati) e.voci.push({ esito: 'si', titolo: `Usi il passaggio da ${u.anni} anni`, spiegazione: 'Se ci sono opere visibili e permanenti (un viottolo, un cancello, una strada) e lo usi da 20 anni in modo continuo, potresti aver acquistato la servitù per usucapione: lo accerta il giudice.' });
    else e.voci.push({ esito: 'forse', titolo: `Usi il passaggio da ${u.anni} anni`, spiegazione: `Per l'usucapione di una servitù apparente servono 20 anni: ne mancano ${u.mancano}.` });
  }
}

function parcheggio(s, e, scad) {
  const d = s.dove_parcheggio;
  if (d === 'passo_carrabile') e.verdetto = { tono: 'si', titolo: 'Davanti al passo carrabile chiama la polizia locale', testo: 'Sulla strada la sosta allo sbocco di un passo carrabile autorizzato è vietata: la polizia locale fa la multa e può far rimuovere l\'auto. Serve il cartello del passo carrabile.' };
  else if (d === 'cortile_comune') { e.verdetto = { tono: 'forse', titolo: 'Nel cortile comune ognuno può usarlo, senza impedirlo agli altri', testo: 'Ciascun comproprietario può usare la cosa comune senza cambiarne la destinazione e senza impedire agli altri di fare lo stesso. Il regolamento di condominio o un accordo possono assegnare i posti.' }; e.rimandi.push(RIMANDI.condominio); }
  else if (d === 'cortile_tuo') e.verdetto = { tono: 'si', titolo: 'Nel tuo cortile nessuno può parcheggiare senza permesso', testo: 'Se succede ripetutamente o ti impedisce di entrare e uscire, puoi chiedere al giudice di far cessare la molestia o lo spoglio entro un anno. Prima, una lettera.' };
  else if (d === 'passaggio') e.verdetto = { tono: 'si', titolo: 'Chi blocca un passaggio rende più scomoda la servitù', testo: 'Il proprietario del fondo su cui passa la servitù non può fare nulla che la renda più scomoda, come lasciare l\'auto nel passaggio.' };
  else e.verdetto = { tono: 'dato', titolo: 'Dove parcheggia?', testo: 'Davanti al tuo passo carrabile, nel cortile comune, nel tuo cortile o in un passaggio: cambiano le regole e a chi rivolgersi.' };
  if (d === 'cortile_tuo') {
    if (s.data_fatto) scad('Un anno per l\'azione nel possesso', aggiungiMesi(s.data_fatto, 12), 'Dalla molestia o dallo spoglio. Ogni nuovo episodio è una nuova molestia, ma muoviti presto.', 'manutenzione');
  }
}

const FUNZIONI = { rumori, odori, alberi, costruzioni, vedute, infiltrazioni, animali, telecamere, confini, parcheggio };

// I passi, dal più leggero al più impegnativo. «fatto» dice fin dove sei arrivato.
const ORDINE_FATTO = ['niente', 'parlato', 'lettera', 'diffida', 'esposto', 'mediazione', 'mediazione_fallita'];

function passi(s, e, med, giu) {
  const fatto = ORDINE_FATTO.indexOf(s.fatto || 'niente');
  const p = s.problema;
  const esposto = ['rumori', 'odori', 'animali'].includes(p) || (p === 'parcheggio' && s.dove_parcheggio === 'passo_carrabile');
  const lista = [
    { id: 'parlato', titolo: 'Parla con il vicino', testo: 'Con calma, descrivendo il problema e cosa ti servirebbe. Molte liti finiscono qui. Prendi nota di data e risposta.' },
    { id: 'lettera', titolo: 'Scrivi una lettera cortese', testo: 'Ricorda il colloquio e la regola, proponi una soluzione. Il modello è qui sotto.', lettera: 'cortese' },
    { id: 'diffida', titolo: 'Manda una diffida formale', testo: 'Per raccomandata con ricevuta di ritorno o PEC, con la norma e un termine per rimediare. Resta come prova della tua richiesta e, se chiedi dei danni, interrompe la prescrizione (art. 2943 c.c.).', lettera: 'diffida' },
  ];
  if (esposto) lista.push({ id: 'esposto', titolo: p === 'parcheggio' ? 'Chiama la polizia locale' : 'Fai un esposto al Comune o alla polizia locale', testo: p === 'parcheggio' ? 'Per la multa e la rimozione dell\'auto non serve una lettera.' : 'Chiede un controllo (orari, autorizzazioni, misure dell\'ARPA). Non è una querela e non serve un avvocato.', lettera: p === 'parcheggio' ? null : 'esposto' });
  if (!(p === 'parcheggio' && s.dove_parcheggio === 'passo_carrabile')) {
    lista.push({ id: 'mediazione', titolo: med.obbligatoria === 'si' ? 'Deposita la domanda di mediazione (obbligatoria)' : med.obbligatoria === 'forse' ? 'Deposita la domanda di mediazione' : 'Puoi proporre una mediazione volontaria', testo: `${med.obbligatoria === 'si' ? 'Prima della causa è obbligatoria, con un avvocato. ' : ''}Presso un organismo iscritto al registro del Ministero della Giustizia, nella provincia dove si trova l'immobile. Il primo incontro si tiene tra 20 e 40 giorni; se non c'è accordo al primo incontro non paghi altro oltre le spese iniziali.`, lettera: 'mediazione' });
  }
  if (giu.chi && giu.chi !== 'polizia') lista.push({ id: 'giudice', titolo: giu.chi === 'giudice_pace' ? 'Rivolgiti al giudice di pace' : giu.chi === 'tribunale' ? 'Rivolgiti al tribunale' : 'Rivolgiti al giudice', testo: giu.testo });
  // chi è già andato avanti: segna i passi fatti (la mediazione depositata è «in corso»)
  return lista.map((x) => {
    const i = ORDINE_FATTO.indexOf(x.id);
    let stato = null;
    if (x.id === 'mediazione') stato = s.fatto === 'mediazione' ? 'in_corso' : s.fatto === 'mediazione_fallita' ? 'fatto' : null;
    else if (x.id === 'esposto') stato = s.fatto === 'esposto' ? 'fatto' : null;
    else if (i >= 0 && i <= fatto) stato = 'fatto';
    // un esposto non fatto non blocca chi è già alla mediazione
    const saltabile = x.id === 'esposto' && fatto > ORDINE_FATTO.indexOf('esposto');
    return { ...x, fatto: stato === 'fatto', in_corso: stato === 'in_corso', saltabile };
  });
}

/**
 * La valutazione completa di una lite tra vicini.
 * @param {object} s risposte del questionario (vedi src/domande.js): problema, condominio, provincia,
 *   i campi del problema scelto, fatto, data_diffida, termine_giorni, data_mediazione.
 * @param {{oggi?: string}} opz
 */
export function valutaVicini(s = {}, { oggi } = {}) {
  const o = oggiDi(oggi);
  const p = FUNZIONI[s.problema] ? s.problema : null;
  const e = nuovoEsito(p);
  const scad = scadenziere(e, o);
  if (!p) {
    e.verdetto = { tono: 'dato', titolo: 'Scegli il problema con il vicino', testo: 'Rumori, odori, alberi, costruzioni, finestre, acqua, animali, telecamere, confini o parcheggio: per ognuno ti dico cosa dice la legge, con le misure, e cosa puoi fare passo per passo.' };
    return e;
  }
  FUNZIONI[p](s, e, scad, o);
  e.legge = [...e.legge, ...LEGGE[p].map((id) => legge(id))].filter(Boolean).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
  if (s.condominio === true && !e.rimandi.includes(RIMANDI.condominio) && ['rumori', 'odori', 'animali', 'infiltrazioni', 'parcheggio', 'telecamere'].includes(p)) {
    e.voci.push({ esito: 'info', titolo: 'Siete nello stesso condominio', spiegazione: 'Tra appartamenti valgono le stesse regole del codice civile; in più il regolamento di condominio può fissare orari e divieti. Per le parti comuni e l\'assemblea vedi lo strumento sul condominio.' });
    e.rimandi.push(RIMANDI.condominio);
  }
  const med = mediazione(s);
  const giu = giudice(s);
  e.mediazione = med;
  e.giudice = giu;
  // scadenze dei passi già fatti
  if (s.fatto === 'diffida' && s.data_diffida) {
    const n = pos(s.termine_giorni);
    if (n) { const d = data(s.data_diffida); d.setUTCDate(d.getUTCDate() + n); scad('Scade il termine che hai dato nella diffida', d, 'Il termine non lo fissa la legge: è quello scritto nella tua lettera. Dopo puoi passare alla mediazione.', null); }
  }
  if (['mediazione', 'mediazione_fallita'].includes(s.fatto) && s.data_mediazione) {
    if (s.fatto === 'mediazione') { const d = data(s.data_mediazione); d.setUTCDate(d.getUTCDate() + R.mediazione_incontro.giorni); scad('Entro questa data si tiene il primo incontro di mediazione', d, 'Tra 20 e 40 giorni dal deposito, salvo accordo diverso delle parti.', 'mediazione_incontro'); }
    scad('Fine della mediazione, se non prorogata', aggiungiMesi(s.data_mediazione, R.mediazione_durata.mesi), 'Sei mesi dal deposito, prorogabili con accordo scritto.', 'mediazione_durata');
  }
  e.passi = passi(s, e, med, giu);
  const prossimo = e.passi.find((x) => !x.fatto && !x.saltabile);
  if (prossimo) prossimo.prossimo = true;
  e.lettere = e.passi.map((x) => x.lettera).filter(Boolean);
  if (e.passi.some((x) => x.id === 'mediazione')) e.rimandi.push(RIMANDI.patrocinio);
  e.fonti = unici([
    ...e.legge.map((x) => x.fonte),
    ...(e.misura?.fonti || []),
    ...e.scadenze.map((x) => x.fonte),
    ...med.fonti, ...giu.fonti,
    fonte('mediazione_domanda'), fonte('mediazione_incontro'), fonte('mediazione_avvocato'), fonte('mediazione_costi'), fonte('mediazione_registro'),
  ]);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- 4. Testo semplice (MCP, sportello) ----------

const SEGNO = { si: 'Sì', forse: 'Da verificare', no: 'No', dato: 'Serve un dato', info: 'Da sapere' };

/** L'esito di valutaVicini in testo semplice. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const righe = [`${e.problema ? NOME_CASO[e.problema] + '. ' : ''}${e.verdetto.titolo}.`, e.verdetto.testo];
  if (e.misura?.minima != null) righe.push(`Misura: minimo ${metri(e.misura.minima)}${e.misura.misurata != null ? `, misurati ${metri(e.misura.misurata)}` : ''}.`);
  for (const v of e.voci) righe.push(`- ${SEGNO[v.esito] || ''}: ${v.titolo}. ${v.spiegazione}`);
  for (const s of e.scadenze) righe.push(`- Scadenza ${s.data}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  if (e.mediazione?.obbligatoria) righe.push(`Mediazione: ${e.mediazione.obbligatoria === 'si' ? 'obbligatoria' : e.mediazione.obbligatoria === 'no' ? 'non obbligatoria' : 'da verificare'}. ${e.mediazione.testo}`);
  if (e.giudice?.testo) righe.push(`Giudice: ${e.giudice.testo}`);
  if (e.passi.length) righe.push('Passi: ' + e.passi.map((x, i) => `${i + 1}. ${x.titolo}${x.fatto ? ' (fatto)' : ''}`).join('; ') + '.');
  if (e.rimandi.length) righe.push('Vedi anche: ' + e.rimandi.map((r) => r.href).join(', ') + '.');
  if (e.fonti.length) righe.push('Fonti: ' + e.fonti.map((f) => f.titolo).join('; ') + `. Verificate il ${VERIFICATO}.`);
  return righe.join('\n');
}

// ---------- 5. Per te ----------

/**
 * Il riquadro per «Per te»: quante sedi di organismi di mediazione ci sono nella provincia.
 * @param {{sigla: string, nome?: string}} comune
 * @param {{province: Object<string, {sedi: number, organismi: number}>, letto_il: string}} indice vicini/dati/organismi/indice.json
 */
export function riquadroPerTe(comune, indice) {
  if (!comune?.sigla || !indice?.province) return null;
  const p = indice.province[comune.sigla];
  if (!p) return null;
  return {
    id: 'vicini', gruppo: 'comune', etichetta: 'Liti con i vicini',
    titolo: `${p.sedi} ${p.sedi === 1 ? 'sede' : 'sedi'} di organismi di mediazione in provincia`,
    testo: `Per distanze di alberi e costruzioni, confini e passaggi, prima della causa serve la mediazione. Nella provincia ${comune.sigla} ci sono ${p.organismi} ${p.organismi === 1 ? 'organismo' : 'organismi'} con ${p.sedi} ${p.sedi === 1 ? 'sede' : 'sedi'}.`,
    tono: null,
    azioni: [{ strumento: 'vicini', ancora: `provincia=${comune.sigla}`, testo: 'Vedi gli organismi e cosa fare' }],
    fonte: `Ministero della Giustizia, Registro degli organismi di mediazione (letto il ${indice.letto_il})`,
  };
}
