// Le lettere di «Incidente stradale e assicurazione»: richiesta di risarcimento, sollecito e messa
// in mora, reclamo all'assicurazione, reclamo all'IVASS. I campi mancanti restano evidenziati, da
// completare. Nessun dato lascia il dispositivo; le lettere non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { ALTRI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ')) : vuoto(t));
const EURO = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
const euro = (n) => (n === undefined || n === null || n === '' ? vuoto('importo') : esc(EURO.format(Number(n))));
const righe = (t) => esc(t).replace(/\n/g, '<br>');
const PERSONA = ['lievi', 'gravi', 'decesso'];

export const TITOLI = {
  richiesta: 'La richiesta di risarcimento',
  sollecito: 'Il sollecito e messa in mora',
  reclamo: 'Il reclamo all\'assicurazione',
  ivass: 'Il reclamo all\'IVASS',
};

const OGGETTI = {
  richiesta: 'Richiesta di risarcimento danni da sinistro stradale',
  sollecito: 'Sollecito e costituzione in mora - sinistro stradale',
  reclamo: 'Reclamo - gestione del sinistro',
  ivass: 'Reclamo nei confronti di impresa di assicurazione - sinistro R.C. auto',
};

const NORME = {
  diretto: 'dell\'art. 149 del d.lgs. 209/2005 (procedura di risarcimento diretto)',
  ordinaria: 'degli artt. 144, 145 e 148 del d.lgs. 209/2005',
  trasportato: 'dell\'art. 141 del d.lgs. 209/2005 (risarcimento del terzo trasportato)',
  uci: 'degli artt. 125 e 126 del d.lgs. 209/2005',
  estero: 'degli artt. 151 e 152 del d.lgs. 209/2005',
  fondo: 'degli artt. 283 e 287 del d.lgs. 209/2005 (Fondo di garanzia per le vittime della strada)',
};

export function oggetto(tipo, r) {
  return `${OGGETTI[tipo] || 'Sinistro stradale'} del ${r.data_incidente && data(r.data_incidente) ? data(r.data_incidente).toLocaleDateString('it-IT', { timeZone: 'UTC' }) : '...'}${r.numero_sinistro ? ` - sinistro n. ${r.numero_sinistro}` : ''}`;
}

/** A chi va la lettera: { nome, recapito, copia } */
export function destinatario(tipo, r, esito) {
  const proc = esito?.procedura?.id;
  if (tipo === 'ivass') return { nome: 'IVASS - Servizio Tutela del Consumatore, Via del Quirinale 21, 00187 Roma', recapito: 'tutela.consumatore@pec.ivass.it', copia: null };
  if (proc === 'uci' && tipo !== 'reclamo') return { nome: 'UCI - Ufficio Centrale Italiano, Corso Sempione 39, 20145 Milano', recapito: 'uci@pec.ucimi.it', copia: null };
  if (proc === 'fondo' && tipo === 'richiesta') return { nome: r.compagnia ? `${r.compagnia}, impresa designata per il Fondo di garanzia per le vittime della strada` : null, recapito: r.pec_compagnia || null, copia: 'CONSAP - Fondo di garanzia per le vittime della strada, PEC richiestedirisarcimento@pec.consap.it' };
  const ufficio = tipo === 'reclamo' ? 'Ufficio reclami' : 'Ufficio sinistri';
  return {
    nome: r.compagnia ? `${r.compagnia}, ${ufficio}` : null,
    recapito: r.pec_compagnia || null,
    copia: proc === 'diretto' && tipo === 'richiesta' ? `per conoscenza: ${r.compagnia_altro || '[assicurazione dell\'altro veicolo]'}, assicurazione del veicolo antagonista` : null,
  };
}

const testa = (tipo, r, esito) => {
  const d = destinatario(tipo, r, esito);
  return `<p class="destra">Spett.le ${d.nome ? esc(d.nome) : vuoto(tipo === 'reclamo' ? 'nome dell\'assicurazione, ufficio reclami' : 'nome dell\'assicurazione o dell\'impresa designata')}<br>${tipo === 'ivass' ? 'PEC' : 'PEC o indirizzo'}: ${d.recapito ? esc(d.recapito) : vuoto('PEC o indirizzo')}${d.copia ? `<br>e, ${esc(d.copia)}` : ''}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(tipo, r))}</p>`;
};
const chi = (r) => `Il/la sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${vuoto('codice fiscale')}, recapito ${v(r.recapito, 'indirizzo, PEC o email')},`;
const firma = (r) => `<p>${v(r.luogo_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const fatti = (r) => {
  const altro = ALTRI.find(([k]) => k === r.altro_veicolo)?.[1];
  return `<p>in relazione al sinistro avvenuto il ${giorno(r.data_incidente, 'data dell\'incidente')} in ${v(r.luogo_incidente, 'luogo e ora')}, tra ${r.ruolo === 'conducente' ? `il veicolo ${v(r.targa_mia, 'tuo veicolo e targa')}, condotto dal/dalla sottoscritto/a, e ` : r.ruolo === 'trasportato' ? `il veicolo su cui il/la sottoscritto/a viaggiava come passeggero/a, ${vuoto('veicolo e targa')}, e ` : 'il/la sottoscritto/a, pedone o ciclista, e '}${r.altro_veicolo === 'non_identificato' ? 'un veicolo rimasto non identificato' : `il veicolo ${v(r.targa_altro, 'altro veicolo e targa')}`}${altro && !['assicurato', 'non_identificato'].includes(r.altro_veicolo) ? ` (${esc(altro.toLowerCase())})` : ''},</p>`;
};

export function lettera(tipo, r, esito) {
  const proc = esito?.procedura?.id;
  const persona = PERSONA.includes(r.danni);
  const T = testa(tipo, r, esito);

  if (tipo === 'richiesta') {
    return `${T}
      <p>${chi(r)}</p>
      ${fatti(r)}
      <p>descrive così l'accaduto: ${r.dinamica ? righe(r.dinamica) : vuoto('come è andata')}.</p>
      ${r.cai === 'entrambi' ? '<p>Allega il modulo di constatazione amichevole sottoscritto da entrambi i conducenti.</p>' : r.cai === 'uno' ? '<p>Allega il modulo di denuncia del sinistro compilato dal/dalla sottoscritto/a.</p>' : ''}
      ${r.polizia === true ? `<p>Sul luogo sono intervenute le autorità: ${vuoto('comando intervenuto (polizia, carabinieri, polizia locale) e località')}.</p>` : ''}
      <p>CHIEDE</p>
      <p>ai sensi ${NORME[proc] || NORME.ordinaria}, il risarcimento dei danni subiti${r.importo_richiesto ? `, che quantifica in ${euro(r.importo_richiesto)} salvo maggior danno` : `, da quantificare in ${vuoto('importo o voci di danno')}`}.</p>
      ${r.ruolo === 'conducente' ? `<p>Il veicolo danneggiato è a disposizione per l'ispezione presso ${v(r.visione_veicolo, 'luogo, giorni e orari, per almeno cinque giorni non festivi')}.</p>` : ''}
      ${r.testimoni === true ? `<p>Indica come testimoni presenti sul luogo dell'incidente (art. 135, comma 3-bis, d.lgs. 209/2005): ${r.nomi_testimoni ? righe(r.nomi_testimoni) : vuoto('nomi e recapiti dei testimoni')}.</p>` : r.danni === 'cose' ? '<p>Dichiara che non vi sono testimoni del sinistro.</p>' : ''}
      ${persona ? `<p>Quanto alle lesioni personali, comunica età ${vuoto('età')}, attività ${vuoto('lavoro')} e reddito ${vuoto('reddito annuo')}, e allega la documentazione medica e il certificato di guarigione ${vuoto('con o senza postumi')}. Dichiara, ai sensi dell'art. 142, comma 2, d.lgs. 209/2005, di ${vuoto('avere / non avere')} diritto a prestazioni da parte di istituti che gestiscono assicurazioni sociali obbligatorie (INPS, INAIL).</p>` : ''}
      <p>Chiede che sia formulata congrua e motivata offerta di risarcimento, o comunicati specificamente i motivi del diniego, entro i termini dell'art. 148 del d.lgs. 209/2005. La presente vale anche come atto interruttivo della prescrizione ai sensi dell'art. 2943 c.c.</p>
      <p>Allega: ${vuoto('copia del documento d\'identità, foto, preventivo o fatture, constatazione amichevole o denuncia, verbale delle autorità se c\'è')}.</p>
      ${firma(r)}`;
  }

  if (tipo === 'sollecito') {
    const off = r.risposta === 'offerta' && r.importo_offerto ? `<p>L'offerta ricevuta, pari a ${euro(r.importo_offerto)}, non è congrua rispetto ai danni documentati${r.importo_richiesto ? `, quantificati in ${euro(r.importo_richiesto)}` : ''}${r.offerta_accettata !== 'si' ? ', e la eventuale somma corrisposta sarà trattenuta in acconto sul maggior dovuto (art. 148, comma 7, d.lgs. 209/2005)' : ''}.</p>` : '';
    const rif = r.risposta === 'rifiuto' ? `<p>Contesta il diniego comunicato, per i seguenti motivi: ${vuoto('perché il rifiuto non è fondato')}.</p>` : '';
    const pag = r.risposta === 'offerta' && r.offerta_accettata === 'si' ? `<p>Ha accettato l'offerta con comunicazione ricevuta il ${giorno(r.data_accettazione, 'data in cui hanno ricevuto il sì')} e il pagamento, dovuto entro quindici giorni (art. 148, comma 6), non è ancora avvenuto.</p>` : '';
    const silenzio = !off && !rif && !pag ? `<p>Rileva che è decorso il termine previsto dall'art. ${proc === 'uci' ? '125, comma 5-bis' : proc === 'estero' ? '152, comma 5' : '148'} del d.lgs. 209/2005 senza che sia stata formulata un'offerta motivata né comunicato un diniego motivato.</p>` : '';
    return `${T}
      <p>${chi(r)}</p>
      ${fatti(r)}
      <p>richiamata la richiesta di risarcimento ricevuta il ${giorno(r.data_richiesta, 'data in cui hanno ricevuto la richiesta')}${r.numero_sinistro ? ` (sinistro n. ${esc(r.numero_sinistro)})` : ''},</p>
      ${silenzio}${off}${rif}${pag}
      <p>INTIMA E COSTITUISCE IN MORA</p>
      <p>${proc === 'fondo' ? 'l\'impresa designata' : 'codesta impresa'} ai sensi dell'art. 1219 c.c. a ${pag ? 'pagare la somma concordata' : `corrispondere il risarcimento dovuto${r.importo_richiesto ? `, pari a ${euro(r.importo_richiesto)} salvo maggior danno` : ''}`} entro quindici giorni dal ricevimento della presente.</p>
      <p>La presente vale come atto interruttivo della prescrizione ai sensi degli artt. 2943 e 2945 c.c. In mancanza, si riserva di presentare reclamo all'IVASS e di tutelare i propri diritti nelle sedi competenti${proc !== 'fondo' ? ', anche tramite l\'Arbitro Assicurativo o la negoziazione assistita' : ', previa negoziazione assistita'}.</p>
      ${firma(r)}`;
  }

  if (tipo === 'reclamo') {
    return `${T}
      <p>${chi(r)}</p>
      ${fatti(r)}
      <p>presenta RECLAMO in merito alla gestione del sinistro${r.numero_sinistro ? ` n. ${esc(r.numero_sinistro)}` : ''}, per il quale la richiesta di risarcimento è stata ricevuta il ${giorno(r.data_richiesta, 'data in cui hanno ricevuto la richiesta')}.</p>
      <p>Motivo del reclamo: ${r.risposta === 'offerta' ? `l'offerta di ${euro(r.importo_offerto)} non è congrua e non è motivata in modo specifico` : r.risposta === 'rifiuto' ? 'il diniego non è motivato in modo specifico' : r.risposta === 'controlli' ? 'non sono state comunicate le determinazioni conclusive nei trenta giorni previsti dall\'art. 148, comma 2-bis, d.lgs. 209/2005' : 'non è stata formulata offerta né comunicato un diniego motivato nei termini dell\'art. 148 d.lgs. 209/2005'}; ${vuoto('altri fatti precisi, con le date')}.</p>
      <p>CHIEDE</p>
      <p>una risposta scritta entro 45 giorni e ${r.risposta === 'offerta' || r.risposta === 'rifiuto' ? 'la revisione della posizione assunta' : 'la formulazione di un\'offerta motivata'}, con la liquidazione del danno${r.importo_richiesto ? ` quantificato in ${euro(r.importo_richiesto)}` : ''}.</p>
      <p>Chiede inoltre, ai sensi dell'art. 146 del d.lgs. 209/2005, di poter prendere visione ed estrarre copia degli atti relativi alla valutazione e liquidazione del danno, a conclusione del procedimento.</p>
      ${firma(r)}`;
  }

  if (tipo === 'ivass') {
    return `${T}
      <p>${chi(r)} in qualità di ${r.ruolo === 'trasportato' ? 'danneggiato/a trasportato/a' : 'danneggiato/a'},</p>
      <p>presenta reclamo nei confronti dell'impresa ${v(r.compagnia, 'nome dell\'assicurazione')}${r.numero_sinistro ? `, sinistro n. ${esc(r.numero_sinistro)}` : ''}, relativo al sinistro stradale del ${giorno(r.data_incidente, 'data dell\'incidente')}.</p>
      <p>La richiesta di risarcimento è stata ricevuta dall'impresa il ${giorno(r.data_richiesta, 'data')}. Il reclamo all'impresa è stato ricevuto il ${giorno(r.data_reclamo, 'data del reclamo')} e ${r.risposta_reclamo === 'insoddisfacente' ? 'la risposta non è soddisfacente per i motivi indicati di seguito' : 'non ha avuto risposta entro 45 giorni'}.</p>
      <p>Il comportamento che si ritiene irregolare è il seguente: ${r.risposta === 'offerta' ? 'offerta non motivata in modo specifico' : r.risposta === 'rifiuto' ? 'diniego non motivato in modo specifico' : 'mancata formulazione dell\'offerta o del diniego motivato nei termini dell\'art. 148 d.lgs. 209/2005'}; ${vuoto('fatti precisi, con le date')}.</p>
      <p>Allega: copia della richiesta di risarcimento, del reclamo all'impresa e dell'eventuale risposta, copia di un documento d'identità. Non allega documentazione medica.</p>
      ${firma(r)}`;
  }
  return '';
}
