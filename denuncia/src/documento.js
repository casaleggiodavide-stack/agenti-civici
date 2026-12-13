// La traccia della querela (o della denuncia) scritta di «Denuncia e querela»: da completare, firmare
// e depositare. I campi mancanti restano evidenziati. Nessun dato lascia il dispositivo; il documento non
// porta il nome del sito. Non contiene valutazioni su chi abbia colpa: espone i fatti e chiede di procedere.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ')) : vuoto(t));
const righe = (x, t) => (x ? esc(x).replace(/\n/g, '<br>') : vuoto(t));

export const TITOLI = { querela: 'La querela scritta', denuncia: 'La denuncia scritta' };

/** Oggetto, per la PEC o la mail. */
export function oggetto(r, esito) {
  const tipo = esito?.documento?.tipo === 'denuncia' ? 'Denuncia' : 'Denuncia-querela';
  return `${tipo}${esito?.reato ? ` - ${esito.reato.nome}` : ''}`;
}

/** La traccia, in HTML. */
export function traccia(r = {}, esito = {}) {
  const querela = esito.documento?.tipo !== 'denuncia';
  const reato = esito.reato ? `${esc(esito.reato.nome.toLowerCase())} (${esc(esito.reato.articolo)})` : vuoto('reato');
  const contro = r.autore === 'ignoto' ? 'persone al momento sconosciute' : null;
  return `
    <p class="destra">Alla Procura della Repubblica presso il Tribunale di ${vuoto('città del luogo del fatto')}<br>
    oppure: al Comando Stazione Carabinieri / alla Questura / al Commissariato di ${vuoto('luogo')}</p>
    <p><b>Oggetto: atto di ${querela ? 'denuncia-querela' : 'denuncia'}</b></p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, nato/a a ${v(r.nascita, 'luogo e data di nascita')},
    ai sensi dell'art. 153-bis c.p.p. dichiara il proprio domicilio per le comunicazioni e le notificazioni presso: ${v(r.notifiche, 'indirizzo o PEC')},</p>
    <p class="centro"><b>espone quanto segue</b></p>
    <p><b>1. I fatti.</b> ${righe(r.racconto, 'i fatti in ordine di tempo: cosa è successo, quando, dove, in che ordine')}</p>
    <p><b>2. Luogo e ora.</b> ${v(r.luogo_fatto, 'dove e a che ora')}. Il/La sottoscritto/a è venuto/a a conoscenza del fatto il ${giorno(r.data_conoscenza, 'giorno in cui lo hai saputo')}.</p>
    <p><b>3. Persone presenti e testimoni.</b> ${righe(r.presenti, 'nomi e recapiti, oppure «nessuno»')}</p>
    <p><b>4. Chi ha commesso il fatto.</b> ${contro ? esc(contro.charAt(0).toUpperCase() + contro.slice(1)) + '.' : v(r.autore_descrizione, 'nome, profilo, targa o descrizione')}</p>
    <p><b>5. I danni.</b> ${righe(r.danni, 'i danni subiti')}</p>
    <p><b>6. Le prove.</b> Allega o mette a disposizione: ${righe(r.prove, 'referti, screenshot con data e ora, ricevute, foto')}</p>
    <p class="centro"><b>Tutto ciò premesso</b></p>
    ${querela
      ? `<p>propone formale <b>querela</b> nei confronti di ${contro ? esc(contro) : v(r.autore_descrizione, 'chi ha commesso il fatto')} e di chiunque risulti responsabile dei fatti esposti, per il reato di ${reato} e per ogni altro reato che l'Autorità giudiziaria riterrà di ravvisare, e <b>chiede che si proceda penalmente e che i responsabili siano puniti</b> a norma di legge.</p>`
      : `<p>presenta <b>denuncia</b> dei fatti esposti, per il reato di ${reato} e per ogni altro reato che l'Autorità giudiziaria riterrà di ravvisare, nei confronti di ${contro ? esc(contro) : v(r.autore_descrizione, 'chi ha commesso il fatto')} e di chiunque risulti responsabile, e chiede che si proceda penalmente nei loro confronti.</p>`}
    <p>Chiede, ai sensi dell'art. 408, comma 2, c.p.p., di <b>essere avvisato/a dell'eventuale richiesta di archiviazione</b>, e di ricevere le comunicazioni sulle iscrizioni previste dall'art. 335 c.p.p.</p>
    ${esito.violenza ? '<p>Chiede inoltre di essere informato/a, ai sensi dell\'art. 90-ter c.p.p., dei provvedimenti di scarcerazione o di cessazione delle misure e dell\'eventuale evasione della persona indagata, e di essere sentito/a personalmente dal pubblico ministero (art. 362, comma 1-ter, c.p.p.).</p>' : ''}
    <p>Si riserva di nominare un difensore, di costituirsi parte civile e di produrre ulteriori documenti.</p>
    <p>${v(r.luogo_firma, 'luogo')}, ${vuoto('data')}</p>
    <p class="destra">Firma<br>${vuoto('firma')}</p>
    <p class="nota-doc">Allegati: copia del documento d'identità; ${righe(r.prove, 'elenco delle prove')}.<br>
    Se non la consegni di persona, la firma va autenticata (art. 337 c.p.p.). Tieni una copia con il timbro e la data di ricezione.</p>`;
}
