// Le lettere di «Liti con i vicini»: lettera cortese, diffida, esposto, traccia della domanda di
// mediazione. I campi mancanti restano evidenziati, da completare. Nessun dato lascia il dispositivo.
// Niente giudizi sulle persone: le lettere descrivono fatti e regole.

import { esc } from './comune/interfaccia.js';
import { FONTI } from './regole.js';

const R = FONTI.regole;
const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || String(x).trim() === '' ? vuoto(t) : esc(String(x)));
const paragrafi = (x, t) => (x && String(x).trim() ? String(x).trim().split(/\n+/).map((p) => esc(p)).join('<br>') : vuoto(t));

export const TITOLI = {
  cortese: 'Lettera al vicino',
  diffida: 'Diffida',
  esposto: 'Esposto',
  mediazione: 'Domanda di mediazione (traccia)',
};

// La regola principale da citare, problema per problema.
const NORMA = {
  rumori: ['immissioni'], odori: ['immissioni'], alberi: ['alberi_distanze', 'alberi_estirpare'], costruzioni: ['costruzioni_distanza', 'costruzioni_rimedi'],
  vedute: ['vedute_dirette', 'vedute_laterali', 'luci_irregolari'], infiltrazioni: ['custodia'], animali: ['immissioni', 'animali_danni'],
  telecamere: ['telecamere_garante'], confini: ['regolamento_confini', 'servitu_non_diminuire'], parcheggio: ['sosta_passo_carrabile', 'uso_cosa_comune'],
};
const NORMA_SPECIFICA = (r) => {
  if (r.problema === 'alberi' && r.problema_albero === 'rami') return ['rami_radici'];
  if (r.problema === 'alberi' && r.problema_albero === 'pericolo') return ['danno_temuto'];
  if (r.problema === 'vedute') return [{ veduta_diretta: 'vedute_dirette', veduta_laterale: 'vedute_laterali', luce: 'luci_irregolari', costruzione_davanti: 'costruzioni_vedute' }[r.tipo_apertura] || 'vedute_specie'];
  if (r.problema === 'infiltrazioni') return [{ terreno: 'scolo_acque', tetto_vicino: 'acque_piovane' }[r.provenienza] || 'custodia'];
  if (r.problema === 'animali') return [['aggressivo', 'danni'].includes(r.problema_animale) ? 'animali_danni' : 'immissioni'];
  if (r.problema === 'confini') return [{ incerto: 'regolamento_confini', termini: 'apposizione_termini', passaggio_serve: 'passaggio_coattivo' }[r.problema_confine] || 'servitu_non_diminuire'];
  if (r.problema === 'parcheggio') return [{ passo_carrabile: 'sosta_passo_carrabile', cortile_comune: 'uso_cosa_comune', passaggio: 'servitu_non_diminuire' }[r.dove_parcheggio] || 'negatoria'];
  return NORMA[r.problema] || [];
};
const norme = (r) => NORMA_SPECIFICA(r).filter((id) => R[id]).map((id) => R[id].norma.titolo);

const ARGOMENTO = {
  rumori: 'rumori', odori: 'fumo e odori', alberi: 'alberi e siepi vicino al confine', costruzioni: 'distanze tra costruzioni',
  vedute: 'finestre e vedute verso il confine', infiltrazioni: 'infiltrazioni d\'acqua', animali: 'animali', telecamere: 'telecamere di videosorveglianza',
  confini: 'confine e passaggio', parcheggio: 'parcheggio',
};
const OGGETTO = { cortese: 'Richiesta', diffida: 'Diffida', esposto: 'Esposto', mediazione: 'Domanda di mediazione' };

export function oggetto(r, tipo = r.lettera) {
  return `${OGGETTO[tipo] || 'Comunicazione'}: ${ARGOMENTO[r.problema] || 'questione di vicinato'}`;
}

const intestazione = (r, a) => `<p class="destra">${a}</p><p class="oggetto">Oggetto: ${esc(oggetto(r))}</p>`;
const mittente = (r) => `${v(r.nome, 'nome e cognome')}, ${v(r.indirizzo, 'indirizzo')}`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const allegati = (lista) => `<p>Allegati:</p><ul>${lista.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function cortese(r) {
  return `${intestazione(r, `Gentile ${v(r.vicino_nome, 'nome del vicino')}<br>${v(r.vicino_indirizzo, 'indirizzo del vicino')}`)}
    <p>Le scrivo, da vicino di casa, per una questione che vorrei risolvere insieme e senza formalità.</p>
    <p>${paragrafi(r.descrizione, 'racconta i fatti: cosa succede, da quando, in che orari')}</p>
    <p>Le chiederei, se possibile: ${paragrafi(r.richiesta, 'cosa chiedi')}.</p>
    <p>Per Sua informazione, la regola che riguarda la situazione è: ${esc(norme(r).join('; ') || 'il codice civile')}.</p>
    <p>Sono disponibile a parlarne quando preferisce. Può rispondermi a ${v(r.recapito, 'email o telefono')}.</p>
    <p>Grazie e un saluto cordiale.</p>
    ${firma(r)}`;
}

function diffida(r) {
  const g = Number(r.termine_giorni) > 0 ? Number(r.termine_giorni) : null;
  return `${intestazione(r, `Spett.le ${v(r.vicino_nome, 'nome del vicino')}<br>${v(r.vicino_indirizzo, 'indirizzo del vicino')}<br>Raccomandata A/R o PEC`)}
    <p>Il sottoscritto ${mittente(r)},</p>
    <p class="centro"><b>premesso che</b></p>
    <p>${paragrafi(r.descrizione, 'i fatti, con date, orari e misure')}</p>
    <p>e che la situazione descritta contrasta con ${esc(norme(r).join('; ') || vuoto('norma'))},</p>
    <p class="centro"><b>invita e diffida</b></p>
    <p>la S.V. a ${paragrafi(r.richiesta, 'cosa chiedi')} entro ${g ? `${g} giorni` : vuoto('numero')} dal ricevimento della presente.</p>
    <p>In mancanza, il sottoscritto si riserva di avviare il procedimento di mediazione previsto dal d.lgs. 28/2010 e, se necessario, di rivolgersi all'autorità giudiziaria per la tutela dei propri diritti e il risarcimento degli eventuali danni.</p>
    <p>Recapito per la risposta: ${v(r.recapito, 'email, PEC o telefono')}.</p>
    ${firma(r)}
    ${allegati(['fotografie e misure', 'eventuale corrispondenza precedente'])}`;
}

function esposto(r) {
  const cosa = r.problema === 'rumori' ? 'rumori che disturbano il riposo e le occupazioni' : r.problema === 'odori' ? 'fumi e odori molesti' : r.problema === 'animali' ? 'disturbo e problemi igienici causati da animali' : 'una situazione che richiede un controllo';
  return `${intestazione(r, `Al ${v(r.comune_esposto, 'Comune di …')}<br>Polizia locale e Ufficio ambiente`)}
    <p>Il sottoscritto ${mittente(r)}, recapito ${v(r.recapito, 'email, PEC o telefono')},</p>
    <p>segnala ${esc(cosa)} che provengono da ${v(r.vicino_indirizzo, 'indirizzo da cui provengono')}.</p>
    <p>${paragrafi(r.descrizione, 'fatti, giorni e orari: allega un diario')}</p>
    <p>Chiede che vengano effettuati i controlli di competenza, anche sul rispetto del regolamento comunale${r.problema === 'rumori' ? ', degli orari di quiete e delle eventuali autorizzazioni, con misure fonometriche dell\'agenzia regionale per l\'ambiente se necessario (legge 447/1995, art. 14)' : ''}, e di essere informato sull'esito.</p>
    <p>Il presente esposto non costituisce querela.</p>
    ${firma(r)}
    ${allegati(['diario con date e orari', 'eventuali registrazioni, fotografie o firme di altri residenti'])}`;
}

function mediazioneDoc(r, esito) {
  const obbl = esito?.mediazione?.obbligatoria === 'si';
  return `${intestazione(r, `All'organismo di mediazione ${v(r.organismo, 'nome e sede dell\'organismo')}`)}
    <p class="centro"><b>Domanda di mediazione</b><br><small>ai sensi del d.lgs. 28/2010, art. 4</small></p>
    <p><b>Parte che chiede la mediazione:</b> ${mittente(r)}, recapito ${v(r.recapito, 'email o PEC')}${obbl ? `, assistito dall'avvocato ${vuoto('nome dell\'avvocato e PEC')}` : ''}.</p>
    <p><b>Altra parte:</b> ${v(r.vicino_nome, 'nome del vicino')}, ${v(r.vicino_indirizzo, 'indirizzo del vicino')}.</p>
    <p><b>Oggetto della lite:</b> ${esc(ARGOMENTO[r.problema] || 'lite tra vicini')}${r.provincia ? `, immobile in provincia di ${esc(r.provincia)}` : ''}.</p>
    <p><b>Ragioni della richiesta:</b> ${paragrafi(r.descrizione, 'i fatti, con date e misure')}</p>
    <p>Norme di riferimento: ${esc(norme(r).join('; ') || '…')}.</p>
    <p><b>Cosa si chiede:</b> ${paragrafi(r.richiesta, 'cosa chiedi')}.</p>
    <p><b>Valore della lite:</b> ${vuoto('importo o «indeterminabile»')}.</p>
    <p>${obbl ? 'La mediazione è condizione di procedibilità (d.lgs. 28/2010, art. 5, comma 1).' : 'Mediazione volontaria.'}</p>
    ${firma(r)}
    ${allegati(['documenti, fotografie e misure', 'corrispondenza con l\'altra parte', 'ricevuta delle spese di avvio'])}`;
}

/** Il documento scelto (r.lettera), in HTML da stampare o copiare. Restituisce '' se non c'è problema o lettera. */
export function lettera(r = {}, esito = null) {
  if (!r.problema || !r.lettera) return '';
  if (r.lettera === 'cortese') return cortese(r);
  if (r.lettera === 'diffida') return diffida(r);
  if (r.lettera === 'esposto') return esposto(r);
  if (r.lettera === 'mediazione') return mediazioneDoc(r, esito);
  return '';
}
