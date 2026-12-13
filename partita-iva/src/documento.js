// I documenti di «Aprire la partita IVA: quanto pago»: la lista delle cose da fare per aprire
// e il calendario stampabile delle scadenze. Solo fatti dalle regole: niente consigli personali.

import { P, GRUPPI, fmtEur, FONTI } from './regole.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const lunga = (s) => { const [a, m, g] = s.split('-').map(Number); return `${g === 1 ? '1°' : g} ${MESI[m - 1]} ${a}`; };

export const TITOLO_LISTA = 'Le cose da fare per aprire la partita IVA';
export const TITOLO_CALENDARIO = 'Il calendario delle scadenze';

/** Le voci della lista per aprire, secondo la gestione previdenziale. Ogni voce: [titolo, testo, chiave della fonte]. */
export function vociApertura(r) {
  const impresa = r.previdenza === 'artigiani' || r.previdenza === 'commercianti';
  const v = [];
  v.push(['Scegli il codice ATECO', `Il codice ATECO 2025 della tua attività decide il coefficiente di redditività${r.gruppo ? ` (per te ${GRUPPI[r.gruppo].coeff}%)` : ''}. Se fai più attività, i ricavi si sommano e ognuna usa il suo coefficiente.`, 'dlgs81']);
  if (impresa) {
    v.push(['Presenta la Comunicazione unica (ComUnica) al Registro delle imprese', 'Con un solo invio telematico alla Camera di commercio ti iscrivi al Registro delle imprese, apri la partita IVA e ti iscrivi all\'INPS come artigiano o commerciante. Nella parte per l\'Agenzia delle Entrate scegli il regime forfettario.', 'comunica']);
    v.push(['Chiedi allo sportello unico del Comune (SUAP) se serve la SCIA', 'Molte attività di commercio, ristorazione e artigianato si avviano con una segnalazione certificata al SUAP: chiedi al tuo Comune quali requisiti servono per la tua.', null]);
    if (r.riduzione_35 === true) v.push(['Chiedi all\'INPS la riduzione del 35% dei contributi', 'Si chiede online all\'INPS subito dopo l\'iscrizione; chi è già attivo la chiede entro il 28 febbraio dell\'anno. Se poi la lasci, non puoi più rientrare.', 'l190_77']);
    v.push(['Attiva un indirizzo PEC (domicilio digitale)', 'Anche l\'impresa individuale indica il suo domicilio digitale quando si iscrive al Registro delle imprese o all\'albo delle imprese artigiane.', 'pec']);
  } else {
    v.push(['Invia la dichiarazione di inizio attività all\'Agenzia delle Entrate', `Entro 30 giorni dall'inizio, con il modello AA9/12 (online, anche tramite un intermediario). Nel quadro del regime indica che applichi il forfettario: basta presumere di avere i requisiti.`, 'inizio']);
    if (r.previdenza === 'gestione_separata') v.push(['Iscriviti alla Gestione separata INPS', 'Online sul sito dell\'INPS, con le tue credenziali, quando inizi l\'attività. I contributi li paghi alle scadenze delle imposte.', 'inps_gs']);
    if (r.previdenza === 'cassa') v.push(['Iscriviti alla cassa del tuo ordine', 'Termini, contributi minimi e scadenze li decide la cassa: controlla sul suo sito.', null]);
  }
  v.push(['Preparati a emettere fatture elettroniche', 'Dal 2024 anche nel forfettario le fatture sono solo elettroniche, tramite il Sistema di Interscambio (anche con i servizi gratuiti dell\'Agenzia delle Entrate).', 'fattura_el']);
  v.push(['Scrivi le fatture senza IVA', 'Nel forfettario non addebiti l\'IVA. In fattura indica che l\'operazione è senza IVA perché applichi il regime forfettario, con il riferimento alla norma (legge 190/2014, art. 1, commi 54-89; dal 2027 d.lgs. 117/2026, articoli 232-241).', 'l190_58']);
  v.push([`Metti il bollo da ${fmtEur(P.bollo.importo)} sulle fatture oltre ${fmtEur(P.bollo.soglia)}`, 'Le fatture senza IVA oltre questa cifra pagano il bollo. Sulle fatture elettroniche non si mette la marca: si paga con F24, alle scadenze indicate dall\'Agenzia delle Entrate.', 'bollo']);
  v.push(['Di\' ai clienti di non fare la ritenuta d\'acconto', 'Nel forfettario i compensi non hanno la ritenuta: lo scrivi in fattura o in una dichiarazione al cliente.', 'l190_67']);
  v.push(['Conserva fatture e ricevute', 'Niente registri contabili, ma le fatture emesse e ricevute vanno numerate e conservate.', 'l190_58']);
  v.push(['Tieni d\'occhio le soglie', `Oltre ${fmtEur(P.sogliaAccesso)} di incassi esci dal forfettario l'anno dopo; oltre ${fmtEur(P.sogliaUscita)} esci subito e applichi l'IVA dalla fattura che supera il limite.`, 'l190_71']);
  return v;
}

/** La lista per aprire, come foglio da stampare. */
export function lista(r) {
  const voci = vociApertura(r);
  return `<p><b>${esc(TITOLO_LISTA)}</b>${r.previdenza ? ` · ${esc({ gestione_separata: 'professionista con la Gestione separata', artigiani: 'impresa artigiana', commercianti: 'impresa commerciale', cassa: 'professionista con la cassa del suo ordine' }[r.previdenza])}` : ''}</p>
  <ol class="spunte">${voci.map(([t, x, f]) => `<li><b>☐ ${esc(t)}.</b> ${esc(x)}${f && FONTI[f] ? ` <small>(${esc(FONTI[f].titolo.split(':')[0])})</small>` : ''}</li>`).join('')}</ol>
  <p><small>Lista preparata con «Aprire la partita IVA: quanto pago» del Polpo civico: regole scritte, non un parere. Le pratiche le fai tu, o con un intermediario.</small></p>`;
}

/** Il calendario delle scadenze come foglio da stampare. */
export function calendarioStampabile(e) {
  const righe = (e.calendario || []).filter((s) => !s.scaduta);
  if (!righe.length) return '';
  return `<p><b>${esc(TITOLO_CALENDARIO)}</b> · calcolato per ricavi uguali ogni anno, con i valori ${esc(String(2026))}</p>
  <table class="prospetto"><thead><tr><th>Entro il</th><th>Cosa</th><th class="num">Quanto</th></tr></thead><tbody>
  ${righe.map((s) => `<tr><td>${esc(lunga(s.data))}</td><td><b>${esc(s.titolo)}</b><br><small>${esc(s.testo)}</small></td><td class="num">${s.importo === null ? 'vedi Cassetto INPS' : esc(fmtEur(s.importo))}</td></tr>`).join('')}
  </tbody></table>
  <p><small>Se una data cade di sabato o in un giorno festivo, il pagamento slitta al primo giorno lavorativo (già considerato qui). Saldo e primo acconto si possono pagare entro 30 giorni dopo con lo 0,40% in più. Gli importi veri li calcoli con la dichiarazione dei redditi.</small></p>`;
}
