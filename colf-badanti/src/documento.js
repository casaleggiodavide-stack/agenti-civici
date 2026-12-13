// I documenti di «Colf, badanti e baby sitter»: la lettera di assunzione (CCNL art. 6) e il prospetto
// paga del mese (CCNL art. 34). I campi mancanti restano evidenziati da completare. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { FONTI, fmtEur, fmtNum, minimo } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const L = FONTI.minimi.livelli;
const CONV = {
  convivente: 'convivente, a tempo pieno (art. 14, comma 1, lettera a)',
  convivente_ridotto: 'convivente con orario fino a 30 ore settimanali (art. 14, comma 2), con la retribuzione della tabella B',
  non_convivente: 'non convivente (art. 14, comma 1, lettera b)',
};

export const TITOLO_LETTERA = 'Lettera di assunzione (contratto individuale di lavoro domestico)';
export const TITOLO_PROSPETTO = 'Prospetto paga';

/** La lettera di assunzione in HTML, dalle risposte r e dall'esito di calcolaCosto. */
export function lettera(r, esito) {
  const liv = L[r.livello];
  if (!liv || !r.convivenza) return '';
  const c = esito.conto || {};
  const mensile = minimo(r.livello, r.convivenza)?.tipo === 'mensile';
  const paga = c.paga ? `${fmtEur(c.paga)} lordi ${mensile ? 'al mese' : 'l\'ora'}` : null;
  const convive = r.convivenza !== 'non_convivente';
  const prova = esito.prova || (convive || ['D', 'DS'].includes(r.livello) ? FONTI.ccnl.prova_lunga : FONTI.ccnl.prova_breve);
  const ind = (c.righe || []).filter((x) => /Indennità|Superminimo|scatt/i.test(x.voce)).map((x) => `${esc(x.voce)}: ${fmtEur(x.importo)} ${x.unita === 'mese' ? 'al mese' : 'l\'ora'}`);
  const td = r.tempo_determinato === true;
  return `<p class="oggetto">${esc(TITOLO_LETTERA)}</p>
  <p>Tra ${v(r.datore, 'nome e cognome del datore di lavoro')}, codice fiscale ${vuoto('codice fiscale del datore')}, residente in ${vuoto('indirizzo del datore')} (datore di lavoro)</p>
  <p>e ${v(r.lavoratore, 'nome e cognome del lavoratore')}, codice fiscale ${vuoto('codice fiscale del lavoratore')}, residente in ${vuoto('residenza del lavoratore')}${convive ? `, con domicilio, se diverso da quello della convivenza, in ${vuoto('domicilio o «stesso indirizzo della convivenza»')}` : ''} (lavoratore)</p>
  <p>si conviene quanto segue.</p>
  <ol>
    <li><b>Contratto applicato.</b> Al rapporto si applica il Contratto collettivo nazionale di lavoro sulla disciplina del rapporto di lavoro domestico stipulato da FIDALDO e DOMINA con Filcams-CGIL, Fisascat-CISL, UILTuCS e FEDERCOLF (codice CNEL H501), per tutto quanto non previsto qui.</li>
    <li><b>Inizio e durata.</b> Il rapporto inizia il ${giorno(r.data_inizio, 'data di inizio')}${td ? ` ed è a tempo determinato fino al ${vuoto('data di fine')}, per ${r.sostituzione === true ? `la sostituzione di ${vuoto('lavoratore assente e motivo')}` : vuoto('motivo del termine')}` : ' a tempo indeterminato'}.</li>
    <li><b>Livello e mansioni.</b> Livello ${esc(liv.nome)} del contratto collettivo: ${esc(liv.profilo.toLowerCase())}. Mansioni: ${v(r.mansioni, 'mansioni')}.</li>
    <li><b>Periodo di prova.</b> ${prova} giorni di lavoro effettivo, retribuiti (art. 12).</li>
    <li><b>Convivenza.</b> Il rapporto è ${esc(CONV[r.convivenza])}.${convive ? ` Vitto e alloggio ${r.vitto_alloggio === 'denaro' ? 'non sono forniti e sono sostituiti dall\'indennità convenzionale' : 'sono forniti dal datore di lavoro in natura'}.` : ''}</li>
    <li><b>Orario.</b> ${r.ore_settimana ? `${fmtNum(r.ore_settimana)} ore settimanali` : vuoto('ore settimanali')}, così distribuite: ${v(r.orario_testo, 'giorni e orari')}.${convive ? ` Riposo settimanale: 24 ore la domenica e 12 ore il ${vuoto('giorno della mezza giornata di riposo')} (art. 13).` : ''}</li>
    <li><b>Retribuzione.</b> ${paga ? esc(paga) : vuoto('paga lorda')}${ind.length ? `, di cui ${ind.join('; ')}` : ''}, pagata ${vuoto('ogni mese / ogni settimana')} con ${vuoto('bonifico o altro mezzo')}. Spettano inoltre la tredicesima mensilità a dicembre, il TFR, gli scatti di anzianità e le maggiorazioni previste dal contratto collettivo. A ogni pagamento il datore consegna il prospetto paga.</li>
    <li><b>Luogo di lavoro.</b> ${v(r.luogo_lavoro, 'indirizzo dove si lavora')}. Eventuali spostamenti temporanei (villeggiatura o altri motivi familiari): ${vuoto('sì, dove e quando / no')}.</li>
    <li><b>Ferie.</b> 26 giorni lavorativi l'anno; periodo concordato: ${v(r.ferie_periodo, 'periodo delle ferie')}.</li>
    <li><b>Effetti personali.</b> Il lavoratore dispone di ${vuoto('spazio adeguato per riporre le sue cose')}.</li>
    <li><b>Tenuta di lavoro.</b> ${vuoto('fornita dal datore / non richiesta')}.</li>
    <li><b>Impianti audiovisivi.</b> In casa ${vuoto('sono / non sono')} presenti telecamere o altri impianti audiovisivi: ${vuoto('dove')}.</li>
    <li><b>Contributi di assistenza contrattuale.</b> Il datore versa con i contributi INPS i contributi di assistenza contrattuale obbligatori (Fondo Colf, Cassa Colf, Ebincolf), ${fmtEur(FONTI.cassacolf.orario)} per ogni ora, di cui ${fmtEur(FONTI.cassacolf.lavoratore)} a carico del lavoratore (art. 54).</li>
    <li><b>Preavviso.</b> In caso di recesso valgono i termini dell'art. 40 del contratto collettivo.</li>
  </ol>
  <p>La presente lettera, firmata dalle parti, è redatta in due copie, una per ciascuna.</p>
  <p>${vuoto('luogo')}, ${vuoto('data')}</p>
  <p>Il datore di lavoro ${vuoto('firma')}</p>
  <p>Il lavoratore ${vuoto('firma')}</p>`;
}

/** Il prospetto paga di un mese, in HTML: lordo, trattenute del lavoratore, netto, ratei. */
export function prospetto(r, esito) {
  const p = esito.prospetto;
  if (!p) return '';
  const k = p.contr;
  const oreMese = p.ore ? p.ore * 52 / 12 : null;
  const righe = p.righe.map((x) => `<tr><td>${esc(x.voce)}</td><td class="num">${x.unita === 'ora' ? `${fmtEur(x.importo)} × ${oreMese === null ? vuoto('ore') : fmtNum(oreMese)} ore` : ''}</td><td class="num">${fmtEur(x.unita === 'ora' ? x.importo * (oreMese || 0) : x.importo)}</td></tr>`).join('');
  const trattInps = k ? Math.round(k.lavoratore * k.ore * 52 / 12 * 100) / 100 : null;
  const trattCassa = k ? Math.round(FONTI.cassacolf.lavoratore * k.ore * 52 / 12 * 100) / 100 : null;
  return `<p class="oggetto">${esc(TITOLO_PROSPETTO)} di ${v(r.mese, 'mese e anno')}</p>
  <p>Datore di lavoro: ${v(r.datore, 'nome e cognome')}<br>Lavoratore: ${v(r.lavoratore, 'nome e cognome')}<br>Livello ${esc(L[r.livello]?.nome || '')}, ${r.convivenza === 'non_convivente' ? 'non convivente' : 'convivente'}, ${p.ore ? `${fmtNum(p.ore)} ore a settimana` : vuoto('ore a settimana')}. Contratto collettivo del lavoro domestico (CNEL H501).</p>
  <table class="prospetto"><thead><tr><th>Voce</th><th class="num">Calcolo</th><th class="num">Importo</th></tr></thead><tbody>
    ${righe}
    ${p.vittoMese && p.vittoDenaro ? `<tr><td>Indennità di vitto e alloggio</td><td class="num">${fmtEur(FONTI.vitto_alloggio.totale)} × 30</td><td class="num">${fmtEur(p.vittoMese)}</td></tr>` : ''}
    <tr><td><b>Totale lordo in denaro</b></td><td></td><td class="num"><b>${fmtEur(p.denaroMese)}</b></td></tr>
    ${k ? `<tr><td>Trattenuta contributi INPS a carico del lavoratore</td><td class="num">${fmtEur(k.lavoratore)} × ore pagate</td><td class="num">− ${fmtEur(trattInps)}</td></tr>
    <tr><td>Trattenuta Cassa Colf a carico del lavoratore</td><td class="num">${fmtEur(FONTI.cassacolf.lavoratore)} × ore pagate</td><td class="num">− ${fmtEur(trattCassa)}</td></tr>
    <tr><td><b>Netto da pagare</b></td><td></td><td class="num"><b>${fmtEur(p.nettoMese)}</b></td></tr>` : `<tr><td colspan="3">${vuoto('servono le ore settimanali per le trattenute')}</td></tr>`}
  </tbody></table>
  ${p.vittoMese && !p.vittoDenaro ? `<p>Vitto e alloggio forniti in natura: valore convenzionale ${fmtEur(p.vittoMese)} al mese, non pagato in denaro, compreso nella base di tredicesima, TFR e contributi.</p>` : ''}
  <p>Maturati nel mese: ferie ${fmtNum(p.ferieMese)} giorni; rateo di tredicesima ${fmtEur(p.tredicesimaMese)}; quota di TFR ${fmtEur(p.tfrMese)}.</p>
  <p>Le trattenute sono una media mensile: quelle vere dipendono dalle ore pagate nel trimestre. Nessuna ritenuta IRPEF: il datore di lavoro domestico non è sostituto d'imposta.</p>
  <p>Firma del datore ${vuoto('firma')} &nbsp; Firma del lavoratore per ricevuta ${vuoto('firma')}</p>`;
}
