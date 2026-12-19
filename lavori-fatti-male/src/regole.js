// Regole di «Ditte e artigiani: lavori fatti male». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Termini, frazioni e testi vengono da
// lavori-fatti-male/dati/fonti.json (norme lette su Normattiva il 19/12/2026,
// vedi scripts/lavori-fatti-male-dati.py).
//
//   terminiDifetti(s, {oggi})   entro quando denunciare i difetti e agire, per ogni tipo di contratto
//   prezzoInPiu(s)              quanto dell'aumento si può contestare (artt. 1657-1664 c.c.)
//   pianoPagamenti(s)           acconto, stati di avanzamento e trattenuta per il contratto
//   mediazione(s), giudice(s)   la strada prima e durante la causa
//   valutaLavori(s, {oggi})     tutto insieme: verdetto, voci, scadenze, conto, passi, lettera, fonti
//   testo(esito)                l'esito in testo semplice

import FONTI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, giorniTra, aggiungiGiorni } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const CASI = [
  ['vizi', 'I lavori sono finiti, ma fatti male o diversi dai patti'],
  ['in_corso', 'I lavori sono in corso e stanno andando male'],
  ['ritardo', 'La ditta è in ritardo o ha lasciato il cantiere'],
  ['sparita', 'Ho pagato un acconto e non si fa più viva'],
  ['prezzo', 'Mi chiedono più del preventivo, o un conto mai concordato'],
  ['documenti', 'Non mi danno la dichiarazione di conformità o la fattura'],
  ['detrazione', 'Ho perso la detrazione per colpa della ditta'],
  ['recesso', 'Ho cambiato idea: voglio fermare i lavori'],
  ['prima', 'Devo ancora cominciare e voglio fare le cose per bene'],
];
export const NOME_CASO = Object.fromEntries(CASI);

export const LAVORI = [
  ['ristrutturazione', 'Ristrutturazione, bagno, cucina'],
  ['idraulico', 'Idraulico'],
  ['elettrico', 'Impianto elettrico'],
  ['caldaia', 'Caldaia, climatizzatore, pompa di calore'],
  ['fotovoltaico', 'Fotovoltaico'],
  ['infissi', 'Finestre, porte, infissi'],
  ['mobili', 'Cucina o mobili su misura'],
  ['tetto', 'Tetto, facciata, cappotto'],
  ['finiture', 'Pavimenti, piastrelle, pittura'],
  ['altro', 'Altro lavoro'],
];
/** Lavori su impianti: alla fine spetta la dichiarazione di conformità (d.m. 37/2008, artt. 1 e 7). */
const IMPIANTI = new Set(['ristrutturazione', 'idraulico', 'elettrico', 'caldaia', 'fotovoltaico']);
/** Lavori in cui spesso conta soprattutto l'oggetto fornito: può valere la garanzia di due anni. */
const OGGETTI = new Set(['caldaia', 'fotovoltaico', 'infissi', 'mobili']);

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo, f])).values()];
const legge = (id) => (R[id] ? { id, testo: R[id].testo, fonte: fonte(id) } : null);
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');
const articolo = (prep, d) => (/^(8|11) /.test(lungo(d)) ? `${prep} l'${lungo(d)}`.replace("al l'", "all'") : `${prep === 'al' ? 'al' : `${prep} il`} ${lungo(d)}`);
const entroIl = (d) => articolo('entro', d);
const finoAl = (d) => `fino ${articolo('al', d)}`;
const cent = (n) => Math.round(n * 100) / 100;
export const euro = (n) => `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always' }).format(n)} euro`;

/** Numero da stringa o numero («1.234,50»); null se manca, non è valido o è negativo. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(/[\s€%]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Aggiunge mesi «secondo il calendario comune»: se il giorno manca, l'ultimo del mese (art. 2963 c.c.). */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const a = x.getUTCFullYear(), m = x.getUTCMonth() + n;
  const ultimo = new Date(Date.UTC(a, m + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(a, m, Math.min(x.getUTCDate(), ultimo), 12));
}
const anni = (d, n) => aggiungiMesi(d, 12 * n);

// ---------- 1. Che contratto è ----------

/** appalto (impresa), opera (artigiano), vendita (oggetto venduto e montato) o incerto. */
export const contratto = (s = {}) => ({ impresa: 'appalto', artigiano: 'opera', venditore: 'vendita' }[s.esecutore] || 'incerto');

const REGIMI = {
  appalto: { nome: 'Impresa (contratto di appalto)', giorni: R.vizi_appalto.giorni, anni: R.vizi_appalto.anni, norma: 'vizi_appalto' },
  opera: { nome: 'Artigiano (contratto d\'opera)', giorni: R.vizi_opera.giorni, anni: R.vizi_opera.anni, norma: 'vizi_opera' },
};

// ---------- 2. I termini per i difetti ----------

/**
 * Entro quando denunciare i difetti e fare causa.
 * @param {object} s esecutore, consumatore, gravita, data_consegna, data_scoperta, riconosciuto,
 *   denunciato, data_denuncia
 * @returns {Array<{tipo, nome, norma, denuncia: Date|null, azione: Date|null,
 *   stato: 'in_tempo'|'fatta'|'non_serve'|'scaduta'|'tardiva'|'dato', azioneScaduta: boolean|null, aperta: boolean|null}>}
 */
export function terminiDifetti(s = {}, { oggi } = {}) {
  const o = oggiDi(oggi);
  const consegna = data(s.data_consegna), scoperta = data(s.data_scoperta);
  const scritta = s.denunciato === true ? data(s.data_denuncia) : null;
  const tipo = contratto(s);
  const out = [];
  const stato = (limite) => {
    if (s.riconosciuto === true) return 'non_serve';
    if (!limite) return 'dato';
    if (s.denunciato === true) return !scritta ? 'dato' : scritta <= limite ? 'fatta' : 'tardiva';
    return o <= limite ? 'in_tempo' : 'scaduta';
  };
  const chiudi = (r) => {
    r.azioneScaduta = r.azione ? r.azione < o : null;
    const persa = r.stato === 'scaduta' || r.stato === 'tardiva' || r.azioneScaduta === true;
    r.aperta = persa ? false : r.stato === 'dato' || r.azione === null ? null : true;
    return r;
  };
  for (const k of tipo === 'incerto' ? ['opera', 'appalto'] : [tipo]) {
    const g = REGIMI[k];
    if (!g) continue;
    const limite = scoperta ? aggiungiGiorni(scoperta, g.giorni) : null;
    out.push(chiudi({ tipo: k, nome: g.nome, norma: g.norma, giorni: g.giorni, anni: g.anni, denuncia: limite, stato: stato(limite), azione: consegna ? anni(consegna, g.anni) : null }));
  }
  if (tipo === 'vendita') {
    if (s.consumatore === false) {
      const limite = scoperta ? aggiungiGiorni(scoperta, R.vendita_vizi.giorni) : null;
      out.push(chiudi({ tipo: 'vendita', nome: 'Vendita tra imprese', norma: 'vendita_vizi', giorni: R.vendita_vizi.giorni, anni: R.vendita_vizi.anni, denuncia: limite, stato: stato(limite), azione: consegna ? anni(consegna, R.vendita_vizi.anni) : null }));
    } else {
      // Codice del consumo: nessun termine per la denuncia; il difetto deve uscire entro 2 anni, azione entro 26 mesi
      const fine = consegna ? anni(consegna, R.consumo_garanzia.anni) : null;
      const r = chiudi({ tipo: 'consumo', nome: 'Oggetto venduto e montato (Codice del consumo)', norma: 'consumo_garanzia', giorni: null, anni: R.consumo_garanzia.anni, denuncia: null, stato: 'non_serve', fineGaranzia: fine, azione: consegna ? aggiungiMesi(consegna, R.consumo_garanzia.mesi_azione) : null });
      if (fine && (scoperta || o) > fine) r.aperta = false;
      out.push(r);
    }
  }
  if (s.gravita === 'edificio') {
    const fine = consegna ? anni(consegna, R.gravi_difetti.anni) : null;
    const limite = scoperta ? anni(scoperta, R.gravi_difetti.anni_denuncia) : null;
    const fatta = s.denunciato === true ? scritta : null;
    // la legge chiede la denuncia entro un anno; il riconoscimento della ditta impedisce la decadenza (art. 2966)
    const r = chiudi({ tipo: 'gravi', nome: 'Gravi difetti dell\'edificio', norma: 'gravi_difetti', giorni: null, anni: R.gravi_difetti.anni, denuncia: limite, stato: stato(limite), fineGaranzia: fine, azione: fatta ? anni(fatta, R.gravi_difetti.anni_azione) : null });
    if (fine && scoperta && scoperta > fine) r.aperta = false;
    else if (r.aperta === null && r.stato === 'in_tempo' && fine) r.aperta = true;
    out.push(r);
  }
  return out;
}

// ---------- 3. Il prezzo in più ----------

/**
 * Quanto dell'aumento è contestabile.
 * @param {object} s prezzo, prezzo_chiesto, tipo_prezzo (corpo|misura|nessuno),
 *   motivo_extra (ditta|mie|necessarie|costi|niente), extra_scritto, esecutore
 */
export function prezzoInPiu(s = {}) {
  const p = num(s.prezzo), c = num(s.prezzo_chiesto);
  const extra = p !== null && c !== null ? cent(c - p) : null;
  const sesto = p !== null ? cent(p / R.variazioni_necessarie.frazione) : null;
  const decimo = p !== null ? cent(p / R.rincari.frazione) : null;
  const out = { prezzo: p, chiesto: c, extra, sesto, decimo, revisione: null, contestabile: null };
  if (s.tipo_prezzo === 'nessuno') return { ...out, tono: 'forse', regola: contratto(s) === 'opera' ? 'prezzo_mancante_opera' : 'prezzo_mancante', titolo: 'Senza un prezzo concordato non decide la ditta da sola', spiegazione: 'Si guarda alle tariffe e agli usi della zona; se non bastano decide il giudice. Chiedi il dettaglio di ore e materiali e confrontalo con altri due preventivi.' };
  if (extra !== null && extra <= 0) return { ...out, tono: 'no', regola: 'variazioni_ditta', titolo: 'Non ti chiedono più del prezzo concordato', spiegazione: 'Controlla se il prezzo concordato comprendeva l\'IVA e confronta le due cifre allo stesso modo.' };
  const tutto = { contestabile: extra };
  switch (s.motivo_extra) {
    case 'ditta':
      if (s.extra_scritto === undefined) return { ...out, tono: 'dato', regola: 'variazioni_ditta', dato: 'extra_scritto', titolo: 'Avevi autorizzato i lavori in più per iscritto?', spiegazione: 'È la domanda decisiva: senza autorizzazione provata per iscritto la ditta non può cambiare il lavoro.' };
      if (s.extra_scritto === false) return { ...out, ...tutto, tono: 'si', regola: 'variazioni_ditta', titolo: 'I lavori in più che non hai autorizzato si possono contestare', spiegazione: 'La ditta non può cambiare il lavoro senza la tua autorizzazione, e l\'autorizzazione va provata per iscritto.' };
      if (s.tipo_prezzo === 'corpo') return { ...out, ...tutto, tono: 'si', regola: 'variazioni_ditta', titolo: 'Con un prezzo unico le aggiunte non si pagano, salvo accordo diverso', spiegazione: 'Anche se le hai autorizzate, quando il prezzo era stabilito per tutta l\'opera la ditta non ha diritto a un compenso in più. Controlla però se nei messaggi o nel contratto avevate concordato un prezzo per le aggiunte: in quel caso vale l\'accordo.' };
      return { ...out, tono: 'forse', regola: 'variazioni_ditta', titolo: 'A misura si pagano le quantità vere', spiegazione: 'Se hai autorizzato i lavori in più e il prezzo è a misura, si pagano ai prezzi concordati. Chiedi le misure e ricontrollale: spesso l\'errore è lì.' };
    case 'mie':
      return { ...out, tono: extra !== null && extra > sesto ? 'forse' : 'no', regola: 'variazioni_mie', titolo: 'Le modifiche chieste da te si pagano', spiegazione: `La ditta ha diritto al compenso per i lavori in più che hai ordinato, anche se il prezzo era unico. Puoi pretendere il conteggio voce per voce e contestare quello che non hai chiesto.${extra !== null && extra > sesto ? ` L'aumento supera un sesto del prezzo (${euro(sesto)}): oltre quella misura non potevi imporre modifiche da solo, serviva un accordo. Cercalo negli scritti.` : ''}` };
    case 'necessarie':
      return { ...out, tono: 'forse', regola: 'variazioni_necessarie', titolo: 'Se non c\'è accordo sulle modifiche indispensabili, decide il giudice', spiegazione: `La ditta non può fissare il prezzo da sola: deve dimostrare che servivano per un lavoro a regola d'arte.${extra !== null ? (extra > sesto ? ` L'aumento supera un sesto del prezzo (${euro(sesto)}): la ditta può anche recedere. Se le modifiche sono di notevole entità puoi recedere tu, pagando un equo indennizzo.` : ` L'aumento resta sotto un sesto del prezzo (${euro(sesto)}).`) : ''}` };
    case 'costi': {
      if (extra === null) return { ...out, tono: 'dato', regola: 'rincari', dato: p === null ? 'prezzo' : 'prezzo_chiesto', titolo: 'Servono il prezzo concordato e quello chiesto', spiegazione: 'I rincari contano solo se superano un decimo del prezzo: mi servono le due cifre.' };
      const revisione = cent(Math.max(0, extra - decimo));
      if (!revisione) return { ...out, ...tutto, revisione: 0, tono: 'si', regola: 'rincari', titolo: 'Un rincaro fino al 10% resta a carico della ditta', spiegazione: `L'aumento è di ${euro(extra)}, entro un decimo del prezzo (${euro(decimo)}): la revisione non è prevista, salvo che il contratto dica altro.` };
      return { ...out, revisione, contestabile: cent(extra - revisione), tono: 'forse', regola: 'rincari', titolo: `Al massimo puoi dover riconoscere ${euro(revisione)} su ${euro(extra)}`, spiegazione: `La revisione copre solo la parte che supera un decimo del prezzo (${euro(decimo)}), e solo se i rincari erano imprevedibili: lo deve provare la ditta. Il contratto può contenere regole diverse.` };
    }
    case 'niente':
      return { ...out, ...tutto, tono: 'si', regola: 'variazioni_ditta', titolo: 'Un aumento senza spiegazione si può contestare', spiegazione: 'Il prezzo concordato vale per tutti e due. Chiedi per iscritto da che cosa dipende ogni voce e chi l\'ha autorizzata.' };
    default:
      return { ...out, tono: 'dato', regola: 'variazioni_ditta', dato: s.tipo_prezzo ? 'motivo_extra' : 'tipo_prezzo', titolo: 'Come giustificano l\'aumento?', spiegazione: 'Le regole cambiano se i lavori in più li ha decisi la ditta, li hai chiesti tu, erano indispensabili o sono rincarati i materiali.' };
  }
}

// ---------- 4. Prima di cominciare ----------

export const ACCONTO_PROPOSTO = 10; // % alla firma: proposta prudente dello strumento, non una regola di legge
export const TRATTENUTA_PROPOSTA = 10; // % dopo la verifica finale: idem

/**
 * Il piano dei pagamenti a stato di avanzamento. Le percentuali sono una proposta da trattare.
 * @returns {{righe: Array<{quando, percento, importo}>, fine: Date|null, penale: object|null, errore?: string}|null}
 */
export function pianoPagamenti(s = {}) {
  const acconto = num(s.acconto_percento) ?? ACCONTO_PROPOSTO;
  const trattenuta = num(s.trattenuta_percento) ?? TRATTENUTA_PROPOSTA;
  if (acconto + trattenuta >= 100) return { righe: [], fine: null, penale: null, errore: 'Acconto e trattenuta insieme arrivano al 100%: riducili.' };
  const prezzo = num(s.prezzo);
  const resto = 100 - acconto - trattenuta;
  const quote = [
    ['Alla firma, come acconto', acconto],
    ['A un terzo dei lavori, dopo la verifica', resto / 3],
    ['A due terzi dei lavori, dopo la verifica', resto / 3],
    ['Alla fine dei lavori, con i documenti', resto / 3],
    ['Trattenuta a garanzia, dopo la verifica finale senza difetti', trattenuta],
  ].filter(([, p]) => p > 0);
  let dato = 0;
  const righe = quote.map(([quando, percento], i) => {
    if (prezzo === null) return { quando, percento, importo: null };
    const importo = i === quote.length - 1 ? cent(prezzo - dato) : cent((prezzo * percento) / 100);
    dato = cent(dato + importo);
    return { quando, percento, importo };
  });
  const g = num(s.giorni_lavori), inizio = data(s.data_inizio), penale = num(s.penale_giorno);
  return {
    righe, acconto, trattenuta, prezzo,
    fine: g && inizio ? aggiungiGiorni(inizio, g) : null,
    penale: penale ? { giorno: penale, dieci: penale * 10, trenta: penale * 30, quota: prezzo ? (penale * 30) / prezzo : null } : null,
  };
}

/** La lista di controllo: [id, cosa, perché, norma o null]. */
export const LISTA = [
  ['preventivi', 'Chiedi almeno tre preventivi scritti con le stesse voci', 'Quantità, marche, misure, smaltimento, IVA: così li confronti davvero.', null],
  ['visura', 'Controlla che la ditta esista e faccia quel lavoro', 'Chiedi la visura della Camera di commercio: sede, attività, chi la rappresenta. Per gli impianti deve risultare l\'abilitazione.', 'impianti_abilitati'],
  ['durc', 'Chiedi DURC, documenti sulla sicurezza e patente a crediti', 'Per i lavori edili verificarli è un compito di chi dà i lavori, anche per casa propria.', 'verifica_ditta'],
  ['coordinatore', 'Se lavorano più imprese, serve il coordinatore per la sicurezza', 'Vale anche se non lavorano insieme nello stesso momento. Chiedilo al tecnico prima di firmare.', 'coordinatore'],
  ['permessi', 'Controlla se serve una pratica in Comune', 'CILA, SCIA o permesso di costruire: lo vedi in «Permessi edilizi».', null, '../permessi-edilizi/'],
  ['condominio', 'Se abiti in condominio, avvisa prima l\'amministratore', 'Le regole sono in «Condominio: i tuoi diritti».', null, '../condominio/'],
  ['contratto', 'Firma un contratto, anche breve', 'Lavori descritti, prezzo, date di inizio e fine, penale, pagamenti: la traccia è qui sotto.', 'diffida'],
  ['extra', 'Scrivi che ogni modifica vale solo se concordata per iscritto, con il prezzo', 'È la difesa migliore contro il conto che lievita.', 'variazioni_ditta'],
  ['acconto', 'Tieni basso l\'acconto e paga a lavori fatti', 'Mai saldare prima della verifica finale. Non esiste una percentuale di legge.', 'partite'],
  ['bonus', 'Se vuoi la detrazione, prepara bonifico e documenti prima di pagare', 'Il bonifico dev\'essere quello «parlante»: le regole sono in «Bonus per la casa».', null, '../lavori-casa/'],
  ['assicurazione', 'Chiedi la polizza di responsabilità civile della ditta', 'Copre i danni a te e ai vicini: guarda massimale e scadenza.', null],
  ['foto', 'Fotografa tutto, prima e durante', 'Tubi e cavi prima che vengano coperti: serviranno se qualcosa non va.', null],
];

// ---------- 5. La strada ----------

/** Quanto vale la lite, con i dati che ci sono. */
export function valoreLite(s = {}) {
  if (s.caso === 'prezzo') return prezzoInPiu(s).contestabile ?? (prezzoInPiu(s).extra > 0 ? prezzoInPiu(s).extra : null);
  if (s.caso === 'detrazione') return num(s.importo_bonus);
  if (['sparita', 'ritardo', 'recesso'].includes(s.caso)) return daRestituire(s);
  if (s.caso === 'vizi' && s.rimedio === 'sciogliere') return num(s.pagato);
  return num(s.costo_rimedio);
}

/** Pagato meno valore dei lavori fatti bene: positivo = da restituire a te, negativo = ancora dovuto alla ditta. */
export function daRestituire(s = {}) {
  const p = num(s.pagato);
  if (p === null) return null;
  const fatti = s.cantiere === 'mai' || (s.caso === 'recesso' && s.iniziati === false) ? 0 : num(s.lavori_fatti);
  return fatti === null ? null : cent(p - fatti);
}

/** Mediazione e negoziazione prima della causa. */
export function mediazione(s = {}) {
  const tipo = contratto(s), v = valoreLite(s);
  const f = [fonte('mediazione'), fonte('mediazione_ctp')];
  if (tipo === 'opera') return { obbligatoria: 'si', testo: 'Le liti sul contratto d\'opera sono tra le materie in cui la mediazione è obbligatoria prima della causa, con un avvocato. Non serve per la consulenza tecnica preventiva né per il decreto ingiuntivo.', fonti: f };
  if (tipo === 'appalto' || tipo === 'incerto') return { obbligatoria: 'forse', testo: 'La legge elenca le liti in materia di «opera» ma non nomina l\'appalto, cioè il lavoro affidato a un\'impresa: se la mediazione sia obbligatoria fattelo dire dall\'avvocato. Puoi sempre proporla tu. Non serve per la consulenza tecnica preventiva.', fonti: f };
  if (s.consumatore === false && v !== null && v > R.gdp_da_soli.euro && v <= R.negoziazione.euro) return { obbligatoria: 'negoziazione', testo: `Per chiedere somme fino a ${euro(R.negoziazione.euro)} fuori dai contratti con i consumatori serve prima l'invito alla negoziazione assistita, tramite avvocato.`, fonti: [fonte('negoziazione')] };
  return { obbligatoria: 'no', testo: 'Per un oggetto comprato e montato da un negozio la mediazione non è obbligatoria, e la negoziazione assistita non lo è nei contratti tra professionisti e consumatori. Puoi comunque proporre una conciliazione.', fonti: [fonte('mediazione'), fonte('negoziazione')] };
}

export function giudice(s = {}) {
  const v = valoreLite(s);
  const f = [fonte('gdp_valore'), fonte('gdp_da_soli')];
  const foro = s.consumatore === false ? '' : ' Se hai firmato da consumatore, di regola la causa si fa dove abiti: lo puoi chiedere anche se il contratto indica un\'altra città.';
  if (s.consumatore !== false) f.push(fonte('foro_consumatore'));
  if (v === null || v <= 0) return { chi: 'valore', valore: null, testo: `Per chiedere una somma decide il giudice di pace fino a ${euro(R.gdp_valore.euro)}, oltre il tribunale. Fino a ${euro(R.gdp_da_soli.euro)} puoi andarci senza avvocato.${foro}`, fonti: f };
  if (v > R.gdp_valore.euro) return { chi: 'tribunale', valore: v, testo: `Sono in gioco circa ${euro(v)}: oltre ${euro(R.gdp_valore.euro)} decide il tribunale, con un avvocato.${foro}`, fonti: f };
  return { chi: 'giudice_pace', valore: v, testo: `Sono in gioco circa ${euro(v)}: per chiedere una somma fino a ${euro(R.gdp_valore.euro)} decide il giudice di pace.${v <= R.gdp_da_soli.euro ? ` Fino a ${euro(R.gdp_da_soli.euro)} puoi andarci senza avvocato.` : ' Serve un avvocato.'} Se invece chiedi che rifacciano il lavoro, chiedi all'avvocato quale giudice è competente.${foro}`, fonti: f };
}

// ---------- 6. La valutazione ----------

const RIMANDI = {
  garanzia: { href: '../garanzia/', testo: 'Garanzia di due anni sugli oggetti: lettera al venditore e termini' },
  crediti: { href: '../crediti/', testo: 'Recupero crediti: se la somma che ti devono è certa, dalla messa in mora al decreto ingiuntivo' },
  denuncia: { href: '../denuncia/', testo: 'Denuncia e querela: come si presentano' },
  truffe: { href: '../truffe/', testo: 'È una truffa? I segnali da controllare' },
  bonus: { href: '../lavori-casa/', testo: 'Bonus per la casa: requisiti, bonifico, documenti' },
  permessi: { href: '../permessi-edilizi/', testo: 'Permessi edilizi: se serve una pratica in Comune' },
  condominio: { href: '../condominio/', testo: 'Condominio: se i lavori riguardano parti comuni' },
  patrocinio: { href: '../patrocinio/', testo: 'Avvocato pagato dallo Stato, se hai un reddito basso' },
  vicini: { href: '../vicini/', testo: 'Liti con i vicini: se il danno è arrivato anche a loro' },
};

/** Le voci comuni sul pagamento: quanto si può trattenere. */
function trattenere(s, e) {
  const costo = num(s.costo_rimedio), prezzo = num(s.prezzo), pagato = num(s.pagato);
  const resta = prezzo !== null && pagato !== null ? cent(Math.max(0, prezzo - pagato)) : null;
  if (resta !== null) e.conto.push(['Prezzo concordato', prezzo], ['Già pagato', pagato], ['Ancora da pagare', resta]);
  if (costo !== null) e.conto.push(['Costo per rimediare', costo]);
  if (resta === 0) { e.voci.push({ esito: 'info', titolo: 'Hai già pagato tutto', spiegazione: 'Non hai più una somma da trattenere: devi chiedere il rimedio, lo sconto o i danni.', norma: 'rimedi' }); return; }
  if (costo !== null && resta !== null) {
    const t = Math.min(costo, resta);
    e.conto.push(['Somma che puoi proporre di trattenere', t]);
    e.voci.push({ esito: 'si', titolo: `Puoi sospendere una parte del pagamento: circa ${euro(t)}`, spiegazione: 'Il rifiuto di pagare dev\'essere in buona fede, cioè proporzionato al difetto. Scrivi alla ditta quanto trattieni e perché, e paga il resto.', norma: 'eccezione' });
  } else e.voci.push({ esito: 'forse', titolo: 'Non saldare tutto, ma nemmeno bloccare tutto per un difetto piccolo', spiegazione: 'Puoi sospendere una parte del pagamento in proporzione al difetto. Fatti fare un preventivo per il rimedio: è la misura da usare.', norma: 'eccezione' });
}

function vizi(s, e, scad, o) {
  const t = terminiDifetti(s, { oggi: iso(o) });
  e.termini = t;
  const tipo = contratto(s);
  for (const r of t) {
    const chi = t.length > 1 ? ` (${r.tipo === 'opera' ? 'se è un artigiano' : r.tipo === 'appalto' ? 'se è un\'impresa' : r.tipo === 'gravi' ? 'gravi difetti' : 'vendita'})` : '';
    if (r.denuncia && r.stato !== 'non_serve' && s.denunciato !== true) scad(`Denuncia scritta dei difetti${chi}`, r.denuncia, `${r.giorni ? `${r.giorni} giorni` : 'Un anno'} dalla scoperta. La ditta deve riceverla in tempo: non aspettare l'ultimo giorno.`, r.norma);
    if (r.fineGaranzia) scad(r.tipo === 'gravi' ? 'Fine dei dieci anni per i gravi difetti' : 'Fine della garanzia sull\'oggetto', r.fineGaranzia, r.tipo === 'gravi' ? 'Il difetto deve comparire entro dieci anni dal compimento.' : 'Il difetto deve comparire entro due anni dalla consegna.', r.norma);
    if (r.azione) scad(`Ultimo giorno per la causa${chi}`, r.azione, r.tipo === 'gravi' ? 'Un anno dalla denuncia.' : r.tipo === 'consumo' ? 'Ventisei mesi dalla consegna.' : `${r.anni === 1 ? 'Un anno' : 'Due anni'} dalla consegna. Una lettera che chiede il rimedio interrompe la prescrizione e la fa ripartire: fattelo confermare da un avvocato.`, r.norma);
  }
  const visto = s.visibile === 'si' && (s.accettazione === 'accettato' || s.accettazione === 'niente') && tipo !== 'vendita' && s.riconosciuto !== true;
  const buone = t.filter((r) => r.aperta === true && (!visto || r.tipo === 'gravi')), incerte = t.filter((r) => r.aperta === null), perse = t.filter((r) => r.aperta === false);
  const soloEdificio = buone.length && buone.every((r) => r.tipo === 'gravi');
  const prossima = buone.filter((r) => r.stato === 'in_tempo').sort((a, b) => a.denuncia - b.denuncia)[0];

  if (!s.data_consegna || !s.data_scoperta) e.verdetto = { tono: 'dato', titolo: 'Scrivi subito alla ditta, poi dammi le date', testo: `I termini sono brevi: ${tipo === 'appalto' ? '60 giorni dalla scoperta' : tipo === 'opera' ? '8 giorni dalla scoperta' : tipo === 'vendita' ? 'contano la consegna e il giorno in cui è uscito il difetto' : '8 giorni dalla scoperta con un artigiano, 60 con un\'impresa'}. Con la data di consegna e quella della scoperta calcolo tutte le scadenze.` };
  else if (visto && s.gravita !== 'edificio') e.verdetto = { tono: 'no', titolo: 'Un difetto visibile, accettato senza riserve, è difficile da contestare', testo: 'Se hai preso il lavoro senza contestare e il difetto si vedeva, la garanzia di regola non c\'è, salvo che la ditta lo abbia taciuto in mala fede. Per i difetti nascosti invece resta.' };
  else if (prossima) e.verdetto = { tono: perse.length && !soloEdificio ? 'forse' : 'si', titolo: `Sei in tempo: scrivi alla ditta ${entroIl(prossima.denuncia)}`, testo: perse.length ? 'Alcuni termini sono già passati, altri no: guarda la tabella. La denuncia dei difetti va fatta subito, per raccomandata o PEC.' : 'Manda la denuncia dei difetti per raccomandata o PEC, con le foto. Poi la ditta deve rimediare a sue spese o ridurre il prezzo.' };
  else if (buone.length) e.verdetto = { tono: perse.length && !soloEdificio ? 'forse' : 'si', titolo: buone.some((r) => r.stato === 'fatta') ? 'Hai contestato in tempo: ora puoi chiedere il rimedio' : 'Puoi chiedere il rimedio', testo: buone.some((r) => r.tipo === 'consumo') ? 'L\'oggetto venduto e montato è coperto per due anni, anche se il difetto viene da un montaggio sbagliato. Chiedi la riparazione o la sostituzione gratis.' : 'La ditta deve eliminare i difetti a sue spese o ridurre il prezzo. Se non risponde, guarda i passi qui sotto.' };
  else if (incerte.length) e.verdetto = { tono: 'forse', titolo: 'Dipende da una data che manca', testo: 'Indica quando hai scritto alla ditta: se l\'hai fatto in tempo la garanzia resta.' };
  else e.verdetto = { tono: 'no', titolo: 'I termini per la garanzia risultano passati', testo: 'Con queste date la ditta può opporti che è tardi. Controlla due cose: se ha ammesso il difetto, anche in un messaggio, e se il difetto lo hai capito davvero solo più tardi, per esempio con la relazione di un tecnico. Parlane con un avvocato prima di rinunciare.' };

  if (tipo === 'incerto') e.voci.push({ esito: 'forse', titolo: 'Impresa o artigiano? Nel dubbio vale il termine più breve', spiegazione: 'Se chi ha lavorato lo ha fatto soprattutto con le sue mani i giorni sono 8; se ha operai e mezzi sono 60. Guarda la visura, e intanto scrivi.', norma: 'opera' });
  if (s.riconosciuto === true) e.voci.push({ esito: 'si', titolo: 'La ditta ha ammesso o nascosto il difetto', spiegazione: 'In questo caso per la legge sull\'appalto la denuncia non serve. Conserva i messaggi e scrivi lo stesso: la prova tocca a te.', norma: tipo === 'opera' ? 'decadenza' : 'vizi_appalto' });
  else if (s.riconosciuto === 'non_so' || s.riconosciuto === undefined) e.voci.push({ esito: 'dato', titolo: 'La ditta ha mai ammesso il difetto?', spiegazione: 'Un «veniamo a sistemarlo» scritto può salvarti dalla scadenza.', dato: 'riconosciuto', norma: 'decadenza' });
  if (s.accettazione === 'riserve') e.voci.push({ esito: 'si', titolo: 'Hai contestato alla consegna', spiegazione: 'Il lavoro non si considera accettato per i difetti che hai indicato.', norma: 'accettazione' });
  else if (s.accettazione && s.visibile !== 'si') e.voci.push({ esito: 'forse', titolo: 'Hai preso il lavoro senza riserve', spiegazione: 'Si considera accettato, ma i difetti che non si potevano riconoscere restano coperti.', norma: 'accettazione' });
  if (s.gravita === 'edificio') e.voci.push({ esito: 'si', titolo: 'Per i gravi difetti dell\'edificio la ditta risponde per dieci anni', spiegazione: 'Vale per i difetti che compromettono l\'uso normale della casa, anche dopo una ristrutturazione (Cassazione, Sezioni Unite, n. 7756 del 2017). Serve la denuncia entro un anno dalla scoperta, poi la causa entro un anno dalla denuncia. Fatti fare subito la relazione di un tecnico. Se c\'è pericolo, chiama i Vigili del fuoco.', norma: 'gravi_difetti' });
  if (s.rimedio === 'sciogliere') e.voci.push(s.gravita === 'inutile'
    ? { esito: 'si', titolo: 'Puoi chiedere di sciogliere il contratto', spiegazione: 'È previsto quando i difetti rendono il lavoro del tutto inadatto al suo uso.', norma: 'rimedi' }
    : { esito: 'forse', titolo: 'Sciogliere il contratto è l\'ultima strada', spiegazione: 'Si può solo se il lavoro è del tutto inadatto al suo uso. Altrimenti puoi chiedere il rimedio a spese della ditta o uno sconto, più i danni se è in colpa.', norma: 'rimedi' });
  if (s.consumatore !== false && tipo !== 'vendita' && OGGETTI.has(s.lavoro)) { e.voci.push({ esito: 'forse', titolo: 'Può valere anche la garanzia di due anni', spiegazione: 'Se il contratto serviva a fornirti un oggetto da fabbricare, come infissi o mobili su misura, valgono le regole sulla garanzia dei beni di consumo, più comode: niente termine per la denuncia.', norma: 'consumo_equiparati' }); }
  if (s.consumatore !== false && (tipo === 'vendita' || OGGETTI.has(s.lavoro))) e.rimandi.push('garanzia');
  if (s.chiede_saldo === true) e.voci.push({ esito: 'si', titolo: 'Se ti fanno causa per il saldo puoi opporre i difetti', spiegazione: tipo === 'opera' ? 'Con un\'impresa la legge lo dice espressamente. Con un artigiano fatti seguire da un avvocato: i termini sono più brevi.' : 'Vale se li hai denunciati entro 60 giorni dalla scoperta e prima di due anni dalla consegna. Non ignorare un decreto ingiuntivo: ha una scadenza per opporsi.', norma: 'eccezione_pagamento' });
  trattenere(s, e);
  if (s.gravita === 'edificio') e.rimandi.push('condominio', 'vicini');
  e.lettera = 'vizi';
}

function diffidaCalcolo(s, e, scad, o) {
  const g = num(s.giorni_diffida);
  const giorni = g && g > 0 ? Math.round(g) : R.diffida.giorni;
  if (g && g < R.diffida.giorni) e.voci.push({ esito: 'forse', titolo: `Meno di ${R.diffida.giorni} giorni è rischioso`, spiegazione: 'Un termine più breve vale solo se l\'avete concordato o se è giustificato dal tipo di contratto o dagli usi. Nel dubbio dai 15 giorni.', norma: 'diffida' });
  if (s.diffidato !== true) return { giorni, stato: 'da_fare' };
  if (!s.data_diffida) { e.voci.push({ esito: 'dato', titolo: 'Quando hanno ricevuto la diffida?', spiegazione: 'Da quel giorno corre il termine.', dato: 'data_diffida', norma: 'diffida' }); return { giorni, stato: 'dato' }; }
  const fine = aggiungiGiorni(data(s.data_diffida), giorni);
  scad('Scade la diffida', fine, `${giorni} giorni da quando l'hanno ricevuta. Se passano senza che la ditta rimedi, il contratto si scioglie, purché la lettera lo dicesse.`, 'diffida');
  return { giorni, stato: fine < o ? 'scaduta' : 'in_corso', fine };
}

function restituzione(s, e) {
  const r = daRestituire(s), p = num(s.pagato);
  if (p !== null) e.conto.push(['Già pagato', p]);
  if (num(s.lavori_fatti) !== null && s.cantiere !== 'mai') e.conto.push(['Valore dei lavori fatti bene', num(s.lavori_fatti)]);
  if (r !== null) e.conto.push(r >= 0 ? ['Da chiedere indietro', r] : ['Ancora dovuto alla ditta', -r]);
  return r;
}

function in_corso(s, e, scad, o) {
  const d = diffidaCalcolo(s, e, scad, o);
  const opera = contratto(s) === 'opera';
  const base = opera ? 'verifica_corso_opera' : 'verifica_corso';
  if (d.stato === 'scaduta') e.verdetto = { tono: 'si', titolo: `Il termine è scaduto: ${opera ? 'puoi recedere' : 'il contratto è sciolto'} e puoi chiedere i danni`, testo: 'Vale se la ditta non si è messa in regola e se lo scostamento è importante. Fai verificare lo stato dei lavori prima di chiamare un\'altra ditta.' };
  else if (d.stato === 'in_corso') e.verdetto = { tono: 'forse', titolo: `Aspetta ${finoAl(d.fine)}`, testo: 'La ditta ha ancora tempo per mettersi in regola. Intanto documenta tutto e non pagare la parte contestata.' };
  else e.verdetto = { tono: 'si', titolo: 'Non devi aspettare la fine dei lavori per farti sentire', testo: `Puoi controllare il cantiere e dare alla ditta un termine scritto per mettersi in regola. Se lo lascia passare, ${opera ? 'puoi recedere' : 'il contratto è sciolto'} e puoi chiedere i danni.` };
  e.voci.push({ esito: 'si', titolo: 'Fai vedere il cantiere a un tecnico', spiegazione: 'Hai diritto di controllare i lavori, a tue spese. La relazione di un geometra o di un ingegnere vale più di mille foto.', norma: base });
  trattenere(s, e);
  e.lettera = d.stato === 'scaduta' ? 'risoluzione' : 'diffida';
  e.legge.push(base);
}

function ritardo(s, e, scad, o) {
  const d = diffidaCalcolo(s, e, scad, o);
  const termine = data(s.data_termine);
  const passato = termine && termine < o;
  if (termine) scad(passato ? 'Dovevano finire' : 'Data concordata', termine, 'La data che avevate stabilito.', null);
  if (passato && s.essenziale === true) scad('Ultimo giorno per dire che vuoi ancora il lavoro', aggiungiGiorni(termine, R.termine_essenziale.giorni), 'Tre giorni dalla data essenziale: se non dici niente il contratto si scioglie.', 'termine_essenziale');
  if (passato && s.essenziale === true) e.verdetto = { tono: 'si', titolo: 'La data era essenziale: il contratto si scioglie da solo', testo: 'Se entro tre giorni non hai chiesto lo stesso il lavoro, il contratto è sciolto e puoi chiedere indietro i soldi e i danni. Comunicalo per iscritto.' };
  else if (d.stato === 'scaduta') e.verdetto = { tono: 'si', titolo: 'La diffida è scaduta: il contratto è sciolto', testo: 'Puoi chiedere indietro quello che hai pagato in più dei lavori fatti, e i danni. Prima di far entrare un\'altra ditta documenta lo stato del cantiere.' };
  else if (d.stato === 'in_corso') e.verdetto = { tono: 'forse', titolo: `La ditta ha tempo ${finoAl(d.fine)}, poi la diffida scade`, testo: 'Fino a quel giorno la ditta può ancora rimediare. Se non lo fa, il contratto si scioglie.' };
  else if (termine && !passato) e.verdetto = { tono: 'forse', titolo: 'La data concordata non è ancora passata', testo: 'Puoi però controllare l\'andamento e contestare per iscritto se è evidente che non ce la faranno.' };
  else if (!termine) e.verdetto = { tono: 'si', titolo: 'Anche senza una data scritta puoi fissare un termine', testo: 'Manda una diffida: di regola almeno 15 giorni per riprendere o finire i lavori. Se passano a vuoto il contratto si scioglie.' };
  else e.verdetto = { tono: 'si', titolo: `La ditta è in ritardo di ${giorniTra(termine, o)} giorni: manda la diffida`, testo: 'Di regola almeno 15 giorni per finire, con la frase che altrimenti il contratto si intende sciolto. È il passo che ti permette di chiamare un\'altra ditta.' };
  if (!termine) e.voci.push({ esito: 'forse', titolo: 'Nessuna data scritta', spiegazione: 'Se il tempo non è stabilito si può chiedere subito la prestazione, salvo che per il tipo di lavoro serva un termine: in quel caso, senza accordo, lo fissa il giudice.', norma: 'tempo' });
  e.voci.push({ esito: 'forse', titolo: 'Il ritardo dev\'essere importante', spiegazione: 'Per pochi giorni di ritardo il contratto non si scioglie. Pesano la durata, la fase dei lavori e il disagio che ti crea.', norma: 'importanza' });
  e.voci.push({ esito: 'forse', titolo: 'C\'è una penale nel contratto?', spiegazione: 'Se è scritta, ti spetta per ogni giorno di ritardo senza provare il danno. Se non c\'è devi provarlo: affitto, mobili in deposito, ferie perse.', norma: 'penale' });
  const r = restituzione(s, e);
  if (r !== null && r < 0) e.voci.push({ esito: 'info', titolo: 'I lavori fatti valgono più di quanto hai pagato', spiegazione: 'Se il contratto si scioglie può restare una somma dovuta alla ditta, da cui togliere i danni.', norma: 'effetti_risoluzione' });
  if (s.anticipo === 'caparra') caparra(s, e);
  if (s.cantiere === 'fermo' || s.cantiere === 'mai') { e.voci.push({ esito: 'info', titolo: 'Controlla se la ditta esiste ancora', spiegazione: 'Una visura alla Camera di commercio dice se è stata cancellata o è in liquidazione giudiziale: in quel caso il credito si chiede nella procedura, con termini propri.' }); e.rimandi.push('crediti'); }
  e.lettera = d.stato === 'scaduta' || (passato && s.essenziale === true) ? 'risoluzione' : 'diffida';
}

function caparra(s, e) {
  const p = num(s.pagato);
  e.voci.push({ esito: 'si', titolo: p ? `Se è una caparra confirmatoria puoi chiedere il doppio: ${euro(p * 2)}` : 'Se è una caparra confirmatoria puoi chiedere il doppio', spiegazione: 'Solo se la somma versata alla firma è chiamata caparra e se scegli di recedere. Chi chiede il doppio di regola non chiede anche gli altri danni.', norma: 'caparra' });
}

function sparita(s, e, scad, o) {
  const d = diffidaCalcolo(s, e, scad, o);
  const p = num(s.pagato);
  if (d.stato === 'scaduta') e.verdetto = { tono: 'si', titolo: 'Puoi chiedere indietro i soldi', testo: 'Il termine della diffida è passato: il contratto è sciolto e la ditta deve restituire l\'acconto, meno il valore di eventuali lavori utili. Manda la richiesta scritta.' };
  else if (d.stato === 'in_corso') e.verdetto = { tono: 'forse', titolo: `La ditta ha tempo ${finoAl(d.fine)}`, testo: 'Se non si presenta, il contratto si scioglie e puoi chiedere indietro l\'acconto.' };
  else e.verdetto = { tono: 'si', titolo: 'Manda subito una diffida, poi chiedi indietro l\'acconto', testo: 'La ditta ha 15 giorni per cominciare o finire. Se non lo fa il contratto si scioglie e deve restituirti i soldi. Scrivi alla PEC: vale anche se non la leggono.' };
  restituzione(s, e);
  if (s.anticipo === 'caparra') caparra(s, e);
  else if (p !== null) e.voci.push({ esito: 'info', titolo: 'Un acconto si restituisce, senza raddoppio', spiegazione: 'Il doppio spetta solo per la caparra confirmatoria. Per l\'acconto puoi chiedere la somma, gli interessi e i danni che provi.', norma: 'caparra' });
  if (s.data_pagamento) {
    scad('Prescrizione della richiesta di restituzione', anni(s.data_pagamento, R.prescrizione.anni), 'Dieci anni, contati per prudenza dal pagamento. Non aspettare: più passa il tempo, meno trovi.', 'prescrizione');
  }
  e.voci.push({ esito: 'forse', titolo: 'Non ogni ritardo è una truffa', spiegazione: 'Non finire un lavoro è di regola una questione civile. Può esserci un reato se la ditta ti ha ingannato fin dall\'inizio: nomi falsi, altri clienti nella stessa situazione, lavori mai iniziati da nessuno. La querela va fatta entro tre mesi da quando lo hai saputo.', norma: 'querela' });
  if (contratto(s) === 'vendita' && s.consumatore !== false) e.voci.push({ esito: 'si', titolo: 'Se aspettavi un oggetto, dovevano consegnarlo entro 30 giorni', spiegazione: 'Salvo un termine diverso nell\'ordine. Dai un termine in più per iscritto: se passa, puoi sciogliere il contratto e riavere tutte le somme versate.', norma: 'consegna_oggetti' });
  e.rimandi.push('crediti', 'denuncia', 'truffe');
  e.lettera = d.stato === 'scaduta' ? 'risoluzione' : 'diffida';
}

function prezzo(s, e) {
  const x = prezzoInPiu(s);
  e.prezzo = x;
  e.verdetto = { tono: x.tono, titolo: x.titolo, testo: x.spiegazione, dato: x.dato };
  if (x.prezzo !== null && s.tipo_prezzo !== 'nessuno') e.conto.push(['Prezzo concordato', x.prezzo]);
  if (x.chiesto !== null) e.conto.push(['Prezzo chiesto adesso', x.chiesto]);
  if (x.extra !== null && x.extra > 0 && s.tipo_prezzo !== 'nessuno') {
    e.conto.push(['In più', x.extra]);
    if (s.motivo_extra === 'costi') e.conto.push(['Un decimo del prezzo', x.decimo]);
    if (['mie', 'necessarie'].includes(s.motivo_extra)) e.conto.push(['Un sesto del prezzo', x.sesto]);
    if (x.revisione) e.conto.push(['Revisione massima', x.revisione]);
    if (x.contestabile !== null) e.conto.push(['Somma che puoi contestare', x.contestabile]);
  }
  if (contratto(s) === 'opera' && s.tipo_prezzo !== 'nessuno') e.voci.push({ esito: 'forse', titolo: 'Con un artigiano le regole sul prezzo sono meno precise', spiegazione: 'Le norme su modifiche e rincari sono scritte per l\'appalto, cioè per le imprese. Con chi lavora da solo conta prima di tutto quello che avevate concordato: prezzo e modifiche scritte.', norma: 'opera' });
  if (contratto(s) === 'vendita') e.voci.push({ esito: 'forse', titolo: 'Per un oggetto venduto e montato vale il prezzo dell\'ordine', spiegazione: 'Le norme su modifiche e rincari sono scritte per l\'appalto. Controlla la conferma d\'ordine: il prezzo non si cambia senza il tuo accordo.', norma: 'appalto' });
  e.voci.push({ esito: 'si', titolo: 'Paga la parte che non contesti', spiegazione: 'Scrivi quali voci contesti e versa il resto con la causale «saldo della parte non contestata»: mostra buona fede.', norma: 'eccezione' });
  if (s.accordo === 'niente' || s.accordo === 'messaggi') e.voci.push({ esito: 'forse', titolo: 'Messaggi ed email sono una prova', spiegazione: 'Se vengono dalla ditta e rendono credibile l\'accordo, si possono far sentire anche i testimoni. Salvali tutti.', norma: 'testimoni' });
  e.lettera = 'extra';
}

function documenti(s, e, scad) {
  const conf = s.documento !== 'fattura', fatt = s.documento === 'fattura' || s.documento === 'entrambi';
  const imp = !s.lavoro || IMPIANTI.has(s.lavoro);
  if (conf && !imp && s.documento) e.verdetto = { tono: 'forse', titolo: 'La dichiarazione di conformità riguarda solo gli impianti', testo: 'Elettrico, gas, acqua, riscaldamento, climatizzazione, antenne, ascensori, antincendio. Per altri lavori chiedi le schede e le certificazioni dei materiali promesse nel contratto.' };
  else if (conf) e.verdetto = { tono: 'si', titolo: 'La dichiarazione di conformità ti spetta alla fine dei lavori', testo: 'Chi installa o rifà un impianto deve rilasciarla, con la relazione sui materiali e il progetto o lo schema. Chiedila per iscritto: se non arriva puoi segnalarlo alla Camera di commercio.' };
  else e.verdetto = { tono: 'si', titolo: 'Chiedi la fattura per iscritto, prima di pagare', testo: 'Per i lavori fatti a casa dei clienti la fattura è obbligatoria se la chiedi al più tardi quando paghi. Se devi ancora pagare, scrivilo prima di fare il bonifico; se hai già pagato, chiedila subito lo stesso.' };
  if (conf && imp) {
    e.voci.push({ esito: 'info', titolo: 'Che cosa rischia chi non la rilascia', spiegazione: 'Una sanzione da 100 a 1.000 euro, decisa dalla Camera di commercio e annotata nel registro delle imprese.', norma: 'conformita_sanzioni' });
    e.voci.push({ esito: 'forse', titolo: 'Per un impianto nuovo non basta la dichiarazione di rispondenza', spiegazione: 'Quella di un professionista sostituisce la conformità solo per gli impianti fatti prima del 27 marzo 2008. Se la ditta è sparita, fatti dire da un tecnico o da un\'impresa abilitata che cosa serve per metterti in regola.', norma: 'conformita' });
    e.voci.push({ esito: 'forse', titolo: 'Se attivi una nuova fornitura hai 30 giorni', spiegazione: 'Dall\'allacciamento di luce, gas o acqua devi consegnare copia della dichiarazione al distributore o al venditore: senza, possono sospendere la fornitura.', norma: 'conformita_fornitura' });
    e.voci.push({ esito: 'forse', titolo: 'La ditta era abilitata?', spiegazione: 'Gli accordi con imprese non abilitate per quegli impianti sono nulli, salvo il risarcimento dei danni. L\'abilitazione si legge nella visura.', norma: 'impianti_abilitati' });
    if (s.data_consegna) scad('La ditta doveva depositare la dichiarazione in Comune', aggiungiGiorni(data(s.data_consegna), R.conformita_deposito.giorni), 'Trenta giorni dalla fine dei lavori, se l\'impianto è in un edificio che ha già l\'agibilità. Puoi chiederne copia allo sportello unico per l\'edilizia.', 'conformita_deposito');
  }
  if (fatt) e.voci.push({ esito: 'si', titolo: 'Senza fattura perdi detrazione e prova', spiegazione: 'Conserva comunque bonifici, messaggi e foto. Se la ditta rifiuta puoi segnalarlo alla Guardia di Finanza, al 117.', norma: 'fattura' });
  if (s.chiede_saldo === true) e.voci.push({ esito: 'forse', titolo: 'Puoi legare il saldo ai documenti', spiegazione: 'Se mancano documenti dovuti puoi sospendere una parte proporzionata del saldo, in buona fede, e scriverlo nella lettera.', norma: 'eccezione' });
  e.rimandi.push('bonus');
  e.lettera = 'conformita';
}

function detrazione(s, e) {
  const c = s.causa_bonus, v = num(s.importo_bonus);
  if (v !== null) e.conto.push(['Detrazione persa', v]);
  if (!c) e.verdetto = { tono: 'dato', titolo: 'Da che cosa dipende la detrazione persa?', testo: 'Se è colpa della ditta puoi chiederle il danno; se l\'errore è tuo, no.', dato: 'causa_bonus' };
  else if (c === 'mie') e.verdetto = { tono: 'no', titolo: 'Se l\'errore è tuo, la ditta non risponde', testo: 'Prima di arrenderti controlla se si può rimediare: in «Bonus per la casa» trovi requisiti, documenti e termini.' };
  else e.verdetto = { tono: 'forse', titolo: v ? `Puoi chiedere alla ditta il danno: fino a ${euro(v)}` : 'Puoi chiedere alla ditta la detrazione persa come danno', testo: 'Devi provare tre cose: che la ditta aveva quell\'obbligo, che non l\'ha rispettato e che per questo, e non per altro, hai perso il beneficio.' };
  if (c && c !== 'mie') {
    e.voci.push({ esito: 'forse', titolo: 'Prima prova a salvare la detrazione', spiegazione: 'Fattura da correggere, certificazione o documento mancante: chiedi subito alla ditta di rimediare, con un termine. Se potevi evitare il danno con poco e non l\'hai fatto, il risarcimento si riduce.', norma: 'concorso' });
    e.voci.push({ esito: 'forse', titolo: 'Che cosa diceva il contratto?', spiegazione: 'Se la ditta aveva promesso i requisiti o i documenti per il bonus, la richiesta è molto più forte. Cerca preventivo, pubblicità e messaggi.', norma: 'danni' });
    if (c === 'carte') e.voci.push({ esito: 'info', titolo: 'Lavori edili oltre 70.000 euro', spiegazione: 'Nel contratto e nelle fatture dev\'essere indicato il contratto collettivo applicato agli operai: se manca, i bonus edilizi sono a rischio.', norma: 'bonus_ccnl' });
    if (c === 'lavori') e.voci.push({ esito: 'forse', titolo: 'Attento ai termini brevi sui difetti', spiegazione: 'Se il bonus è saltato perché il lavoro è fatto male valgono anche i termini per i difetti: 60 giorni dalla scoperta con un\'impresa, 8 con un artigiano.', norma: contratto(s) === 'opera' ? 'vizi_opera' : 'vizi_appalto' });
  }
  e.rimandi.push('bonus');
  e.lettera = !c || c === 'mie' ? null : c === 'lavori' ? 'diffida' : 'conformita';
}

function recesso(s, e, scad, o) {
  const tipo = contratto(s), norma = tipo === 'opera' ? 'recesso_opera' : 'recesso';
  const fuori = ['casa', 'visita', 'distanza'].includes(s.dove_firmato) && s.consumatore !== false;
  let ripensamento = null;
  if (fuori && s.data_contratto && tipo !== 'vendita') {
    const base = aggiungiGiorni(data(s.data_contratto), s.dove_firmato === 'visita' ? R.ripensamento.giorni_visita : R.ripensamento.giorni);
    ripensamento = s.informato === false ? anni(base, 1) : base;
    scad('Ultimo giorno per ripensarci senza motivo', ripensamento, `${s.dove_firmato === 'visita' ? 'Trenta giorni dal contratto, perché la ditta si è presentata senza essere chiamata' : 'Quattordici giorni dal contratto firmato da consumatore a distanza o fuori dalla sede'}${s.informato === false ? ', più dodici mesi perché non ti hanno informato del diritto' : ''}.`, 'ripensamento');
  }
  if (ripensamento && ripensamento >= o) e.verdetto = { tono: 'forse', titolo: `Puoi forse ripensarci senza motivo ${entroIl(ripensamento)}`, testo: 'Vale per i contratti firmati a casa o a distanza. Non vale per i lavori che trasformano in modo sostanziale un edificio, per gli oggetti su misura e per le riparazioni urgenti che hai chiesto tu.' };
  else e.verdetto = { tono: 'si', titolo: 'Puoi fermare i lavori quando vuoi, ma devi pagare la ditta', testo: 'Le devi le spese sostenute, i lavori già fatti e il mancato guadagno. Se però la ditta è in ritardo o lavora male non recedere: contesta l\'inadempimento, così non le devi il guadagno perso.' };
  if (fuori && !s.data_contratto && tipo !== 'vendita') e.voci.push({ esito: 'dato', titolo: 'Quando hai firmato?', spiegazione: 'Se hai firmato a casa o a distanza potresti avere 14 giorni per ripensarci.', dato: 'data_contratto', norma: 'ripensamento' });
  if (fuori && tipo === 'vendita') e.voci.push({ esito: 'forse', titolo: 'Per un oggetto i 14 giorni partono dalla consegna', spiegazione: 'Non valgono per gli oggetti fatti su misura. Lettera e termini sono in «Si è rotto o ci ho ripensato».', norma: 'ripensamento_esclusi' });
  if (fuori) e.voci.push({ esito: 'forse', titolo: 'Se i lavori sono cominciati prima che tu ci ripensassi', spiegazione: 'Paghi una parte proporzionale se avevi chiesto tu, espressamente, di cominciare subito; niente se non ti avevano informato del recesso.', norma: 'ripensamento_costi' });
  e.voci.push({ esito: 'forse', titolo: 'Chiedi il conto scritto del mancato guadagno', spiegazione: 'Non è tutto il prezzo che resta: è il guadagno, tolti materiali e manodopera che la ditta non spenderà più. Deve dimostrarlo lei.', norma });
  restituzione(s, e);
  e.legge.push(norma);
  if (tipo === 'vendita') e.rimandi.push('garanzia');
  e.ripensamento = !!ripensamento && ripensamento >= o;
  e.lettera = 'recesso';
}

function prima(s, e, scad) {
  e.piano = pianoPagamenti(s);
  e.lista = LISTA.map(([id, cosa, perche, norma, href]) => ({ id, cosa, perche, fonte: norma ? fonte(norma) : null, href: href || null }));
  e.verdetto = { tono: 'si', titolo: 'Prima di firmare, controlla la ditta e metti tutto per iscritto', testo: 'Poi paga a lavori fatti, non prima. Qui sotto trovi la lista di controllo, il piano dei pagamenti e la traccia di contratto da completare.' };
  if (e.piano.errore) e.voci.push({ esito: 'dato', titolo: e.piano.errore, spiegazione: 'Una parte del prezzo deve restare da pagare durante i lavori.', dato: 'acconto_percento' });
  if (e.piano.acconto > 30) e.voci.push({ esito: 'forse', titolo: `Un acconto del ${e.piano.acconto}% è alto`, spiegazione: 'Se la ditta sparisce o fallisce è la somma che rischi di più. Prova a legare una parte all\'arrivo dei materiali.', norma: 'partite' });
  if (e.piano.penale?.quota > 0.3) e.voci.push({ esito: 'forse', titolo: 'La penale è molto alta rispetto al prezzo', spiegazione: 'Con 30 giorni di ritardo supererebbe il 30% del prezzo: il giudice può ridurre una penale manifestamente eccessiva.', norma: 'penale' });
  if (e.piano.fine) scad('Fine lavori da scrivere nel contratto', e.piano.fine, 'La data di inizio più i giorni che hai indicato.', null);
  e.voci.push({ esito: 'forse', titolo: 'Se la ditta non paga i suoi operai', spiegazione: 'Possono chiedere a te quello che devi ancora alla ditta, non di più. La responsabilità più larga, anche per i contributi, non vale per chi fa lavori come privato.', norma: 'operai' });
  if (s.consumatore === false) e.voci.push({ esito: 'forse', titolo: 'Se i lavori sono per la tua attività rispondi di più', spiegazione: 'Chi è impresa o datore di lavoro risponde insieme alla ditta di stipendi e contributi degli operai per due anni dalla fine dell\'appalto.', norma: 'solidale' });
  e.rimandi.push('permessi', 'bonus', 'condominio');
  e.legge.push('verifica_ditta', 'variazioni_ditta', 'accettazione', 'penale', 'clausola_risolutiva', 'operai', 'solidale');
  e.lettera = 'contratto';
}

const FUNZIONI = { vizi, in_corso, ritardo, sparita, prezzo, documenti, detrazione, recesso, prima };

const LEGGE = {
  vizi: (s) => ({ appalto: ['vizi_appalto'], opera: ['vizi_opera'], vendita: s.consumatore === false ? ['vendita_vizi'] : ['consumo_garanzia', 'consumo_montaggio'], incerto: ['vizi_opera', 'vizi_appalto'] }[contratto(s)]).concat(contratto(s) === 'vendita' ? [] : ['rimedi'], s.gravita === 'edificio' ? ['gravi_difetti'] : [], ['accettazione', 'eccezione', 'messa_in_mora']),
  in_corso: () => ['importanza', 'eccezione', 'danni'],
  ritardo: () => ['diffida', 'inadempimento', 'importanza', 'effetti_risoluzione', 'penale'],
  sparita: () => ['diffida', 'inadempimento', 'effetti_risoluzione', 'caparra'],
  prezzo: (s) => (s.tipo_prezzo === 'nessuno' ? ['prezzo_mancante', 'prezzo_mancante_opera'] : ['variazioni_ditta', 'variazioni_mie', 'variazioni_necessarie', 'rincari']),
  documenti: (s) => (s.documento === 'fattura' ? ['fattura'] : ['conformita', 'conformita_deposito', 'conformita_sanzioni']),
  detrazione: () => ['danni', 'concorso'],
  recesso: () => ['ripensamento', 'ripensamento_esclusi'],
  prima: () => [],
};

function passi(s, e) {
  const P = [];
  const più = (titolo, testoPasso, norma) => P.push({ titolo, testo: testoPasso, fonte: norma ? fonte(norma) : null });
  if (s.caso === 'prima') {
    più('Scegli la ditta', 'Tre preventivi con le stesse voci e la lista di controllo qui sopra.');
    più('Firma il contratto', 'Completa la traccia, falla leggere a un tecnico di fiducia e allega il preventivo.');
    più('Segui il cantiere', 'Foto ogni settimana. Le modifiche solo per iscritto, con il prezzo.', 'variazioni_ditta');
    più('Verifica prima di saldare', 'Guarda tutto con calma, prova gli impianti, scrivi le riserve e fatti dare i documenti.', 'accettazione');
    return P;
  }
  if (s.caso === 'detrazione' && !e.lettera) return P;
  più('Raccogli le prove', 'Foto e video con la data, preventivo, bonifici, messaggi. Non far sistemare il lavoro da altri prima di averlo documentato.');
  if (s.caso === 'recesso') {
    più('Chiedi alla ditta il conto', 'Lavori fatti, materiali già comprati, guadagno perso: voce per voce, per iscritto.');
    più('Comunica il recesso', 'Per raccomandata o PEC: la lettera è qui sotto. Documenta lo stato del cantiere quel giorno.', e.ripensamento ? 'ripensamento' : 'recesso');
  } else {
    const doc = { vizi: 'la denuncia dei difetti', diffida: 'la diffida', risoluzione: 'la richiesta di restituzione', conformita: 'la richiesta dei documenti', extra: 'la contestazione' }[e.lettera];
    più(`Manda ${doc}`, 'Per raccomandata con ricevuta di ritorno o PEC. La trovi pronta qui sotto. La PEC della ditta si cerca gratis su inipec.gov.it.', { vizi: e.legge[0], diffida: 'diffida', risoluzione: 'effetti_risoluzione', conformita: 'conformita', extra: 'variazioni_ditta' }[e.lettera]);
  }
  if (['vizi', 'in_corso', 'ritardo', 'detrazione'].includes(s.caso)) {
    più('Fatti fare una relazione da un tecnico', 'Geometra, architetto, ingegnere o perito: che cosa non va, perché, quanto costa rimediare.');
    più('Chiedi al giudice una consulenza tecnica preventiva', 'Un consulente nominato dal giudice accerta i difetti e i costi e prova a farvi trovare un accordo. Si può fare prima della causa, con un avvocato.', 'ctp_preventiva');
  }
  if (!['sparita', 'documenti'].includes(s.caso)) {
    if (e.mediazione?.obbligatoria === 'si') più('Fai la mediazione', 'Prima della causa è obbligatoria, con un avvocato. Il primo incontro si tiene tra 20 e 40 giorni dalla domanda.', 'mediazione');
    else più('Prova un accordo', 'Mediazione, negoziazione tra avvocati o conciliazione: costano meno di una causa.', 'mediazione');
  }
  if (s.caso === 'sparita') più('Recupera la somma', 'Se l\'importo è certo e provato per iscritto si può chiedere un decreto ingiuntivo: i passi sono in «Recupero crediti».', 'ingiunzione');
  if (s.caso === 'documenti') più('Segnala alla Camera di commercio', 'Se la dichiarazione non arriva, o se la ditta non è abilitata, la Camera di commercio applica le sanzioni.', 'conformita_sanzioni');
  else più('Rivolgiti al giudice', e.giudice?.testo || '', 'gdp_valore');
  return P;
}

/**
 * La valutazione completa.
 * @param {object} s risposte del questionario (vedi src/domande.js)
 * @param {{oggi?: string}} opz oggi = 'AAAA-MM-GG'
 * @returns {{caso, verdetto, voci, termini, scadenze, conto, prezzo, piano, lista, mediazione, giudice, passi, lettera, legge, rimandi, fonti}}
 */
export function valutaLavori(s = {}, { oggi } = {}) {
  const o = oggiDi(oggi);
  const caso = FUNZIONI[s.caso] ? s.caso : null;
  const e = { caso, contratto: contratto(s), verdetto: null, voci: [], termini: [], scadenze: [], conto: [], prezzo: null, piano: null, lista: [], mediazione: null, giudice: null, passi: [], lettera: null, legge: [], rimandi: [], fonti: [] };
  if (!caso) {
    e.verdetto = { tono: 'dato', titolo: 'Che cosa è successo con la ditta?', testo: 'Difetti, ritardi, acconto sparito, conto lievitato, documenti che mancano: per ognuno ti dico che cosa prevede la legge, entro quando muoverti e che cosa scrivere.' };
    return e;
  }
  const scad = (titolo, d, testoScad, norma) => {
    if (!d) return;
    const g = giorniTra(o, d);
    e.scadenze.push({ titolo, data: iso(d), testo: testoScad, scaduta: g < 0, giorniMancanti: g, fonte: norma ? fonte(norma) : null });
  };
  FUNZIONI[caso](s, e, scad, o);
  if (caso !== 'prima' && !s.esecutore) e.voci.unshift({ esito: 'dato', titolo: 'Chi ha fatto i lavori?', spiegazione: 'Impresa, artigiano da solo o negozio: cambiano i termini e le regole.', dato: 'esecutore' });
  if (caso !== 'prima' && !(caso === 'detrazione' && !e.lettera)) {
    e.mediazione = mediazione(s);
    e.giudice = giudice(s);
    e.rimandi.push('patrocinio');
    if (['vizi', 'ritardo', 'in_corso', 'detrazione'].includes(caso)) e.rimandi.unshift('crediti');
  }
  const ids = [...LEGGE[caso](s), ...e.legge];
  e.legge = [...new Set(ids)];
  e.passi = passi(s, e);
  e.legge = e.legge.map(legge).filter(Boolean);
  e.voci = e.voci.map((v) => ({ ...v, fonte: v.norma ? fonte(v.norma) : null }));
  e.rimandi = [...new Set(e.rimandi)].map((k) => RIMANDI[k]);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  e.fonti = unici([...e.legge.map((x) => x.fonte), ...e.voci.map((x) => x.fonte), ...e.scadenze.map((x) => x.fonte), ...e.lista.map((x) => x.fonte), ...e.passi.map((x) => x.fonte), ...(e.mediazione?.fonti || []), ...(e.giudice?.fonti || [])]);
  return e;
}

// ---------- 7. Testo semplice (MCP, sportello) ----------

const SEGNO = { si: 'Sì', forse: 'Da verificare', no: 'No', dato: 'Serve un dato', info: 'Da sapere' };
const STATO = { in_tempo: 'in tempo', fatta: 'denuncia fatta in tempo', non_serve: 'denuncia non necessaria', scaduta: 'termine passato', tardiva: 'denuncia tardiva', dato: 'serve una data' };
export const STATO_TERMINE = STATO;

/** L'esito di valutaLavori in testo semplice. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [`${e.caso ? `${NOME_CASO[e.caso]}. ` : ''}${e.verdetto.titolo}${/[.?!]$/.test(e.verdetto.titolo) ? '' : '.'}`, e.verdetto.testo];
  for (const t of e.termini) r.push(`- ${t.nome}: ${t.aperta === false ? 'termini passati' : STATO[t.stato]}${t.denuncia && t.stato !== 'non_serve' ? `, denuncia entro il ${iso(t.denuncia)}` : ''}${t.azione ? `, causa entro il ${iso(t.azione)}` : ''}.`);
  for (const v of e.voci) r.push(`- ${SEGNO[v.esito]}: ${v.titolo}${/[.?!]$/.test(v.titolo) ? '' : '.'} ${v.spiegazione}`);
  for (const s of e.scadenze) r.push(`- Scadenza ${s.data}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  if (e.conto.length) r.push(`Conto: ${e.conto.map(([k, v]) => `${k} ${euro(v)}`).join('; ')}.`);
  if (e.piano?.righe.length) r.push(`Piano dei pagamenti (proposta, non regola di legge): ${e.piano.righe.map((x) => `${x.quando} ${Math.round(x.percento * 10) / 10}%${x.importo !== null ? ` (${euro(x.importo)})` : ''}`).join('; ')}.`);
  if (e.lista.length) r.push(`Lista di controllo: ${e.lista.map((x) => x.cosa).join('; ')}.`);
  if (e.mediazione) r.push(`Mediazione: ${e.mediazione.testo}`);
  if (e.giudice) r.push(`Giudice: ${e.giudice.testo}`);
  if (e.passi.length) r.push(`Passi: ${e.passi.map((x, i) => `${i + 1}. ${x.titolo}`).join('; ')}.`);
  if (e.rimandi.length) r.push(`Vedi anche: ${e.rimandi.map((x) => x.href).join(', ')}.`);
  if (e.fonti.length) r.push(`Fonti: ${e.fonti.map((f) => f.titolo).join('; ')}. Verificate il ${VERIFICATO}.`);
  return r.join('\n');
}
