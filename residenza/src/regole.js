// Regole di «Cambio di residenza: chi avvisare»: dalla data del trasloco, dai due Comuni e da
// cosa hai (auto, figli, medico, utenze, casa, lavoro, pensione, animali) la lista delle cose da
// fare con le scadenze: dichiarazione di residenza entro 20 giorni, controlli e silenzio-assenso a
// 45 giorni, chi lo sa già da solo grazie ad ANPR, chi va avvisato a mano, TARI, IMU, mutuo,
// addizionali. Ogni regola cita la sua fonte (residenza/dati/fonti.json, verificata il 13/12/2026
// su Normattiva, ANPR, MIT, INPS, ARERA). Niente DOM: le stesse funzioni servono al server MCP.

import DATI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, aggiungiGiorni, giorniTra, festivo } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
export const AVVERTENZE = DATI.avvertenze;
const R = DATI.regole;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));

export const TIPI = {
  altro_comune: 'Vado ad abitare in un altro Comune',
  stesso_comune: 'Cambio casa nello stesso Comune',
  estero: 'Torno a vivere in Italia dall\'estero',
};

export const REGIONI = {
  '01': 'Piemonte', '02': "Valle d'Aosta", '03': 'Lombardia', '04': 'Trentino-Alto Adige', '05': 'Veneto',
  '06': 'Friuli Venezia Giulia', '07': 'Liguria', '08': 'Emilia-Romagna', '09': 'Toscana', 10: 'Umbria',
  11: 'Marche', 12: 'Lazio', 13: 'Abruzzo', 14: 'Molise', 15: 'Campania', 16: 'Puglia', 17: 'Basilicata',
  18: 'Calabria', 19: 'Sicilia', 20: 'Sardegna',
};

// ---------- date ----------

const breve = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
export { breve as dataBreve };

/** Aggiunge mesi a una data 'AAAA-MM-GG' (fermandosi all'ultimo giorno del mese). */
export function piuMesi(s, n) {
  const x = data(s);
  if (!x) return null;
  const g = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + n);
  const ultimo = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0, 12)).getUTCDate();
  x.setUTCDate(Math.min(g, ultimo));
  return iso(x);
}
export const piuGiorni = (s, n) => (data(s) ? iso(aggiungiGiorni(data(s), n)) : null);

/** n giorni lavorativi dopo una data: niente sabati, domeniche e festivi nazionali. */
export function piuLavorativi(s, n) {
  let d = data(s);
  if (!d) return null;
  let contati = 0;
  while (contati < n) {
    d = aggiungiGiorni(d, 1);
    if (d.getUTCDay() !== 6 && !festivo(d)) contati += 1;
  }
  return iso(d);
}

/** Il primo 1° gennaio che cade nello stesso giorno o dopo una data: l'anno delle addizionali. */
export function annoDal(s) {
  const d = data(s);
  if (!d) return null;
  return d.getUTCMonth() === 0 && d.getUTCDate() === 1 ? d.getUTCFullYear() : d.getUTCFullYear() + 1;
}

/**
 * Da quando la casa che lasci paga l'IMU (comma 761: il mese conta se la situazione dura più della metà dei giorni)
 * e la prima rata. Restituisce { anno, mese (1-12), rata: 'AAAA-06-16' | 'AAAA-12-16', semestre: 'acconto' | 'saldo' }.
 */
export function imuDalMese(trasloco) {
  const d = data(trasloco);
  if (!d) return null;
  const giorniMese = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12)).getUTCDate();
  const ancoraPrincipale = d.getUTCDate() - 1; // fino al giorno prima del trasloco ci abitavi
  let anno = d.getUTCFullYear(), mese = d.getUTCMonth() + 1;
  if (ancoraPrincipale > giorniMese / 2) mese += 1;
  if (mese > 12) { mese = 1; anno += 1; }
  const acconto = mese <= 6;
  return { anno, mese, rata: `${anno}-${acconto ? '06' : '12'}-16`, semestre: acconto ? 'acconto' : 'saldo' };
}

// ---------- Comuni ----------

/** Normalizza un nome per la ricerca. */
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Da una riga di residenza/dati/comuni.json all'oggetto Comune usato dalle regole. */
export function comuneDaRiga(r) {
  if (!r) return null;
  const [istat, nome, sigla, regione, pec, sito, pec_anagrafe, ufficio_anagrafe] = r;
  return { istat, nome, sigla, regione, pec: pec || '', sito: sito || '', pec_anagrafe: pec_anagrafe || '', ufficio_anagrafe: ufficio_anagrafe || '' };
}

/** Cerca un Comune per nome (con la sigla della provincia in fondo, se serve: «Castro LE»). */
export function cercaComune(righe, testo, limite = 8) {
  let t = norm(testo), sigla = '';
  const m = t.match(/^(.*?)\s+([a-z]{2})$/);
  if (m && righe.some((c) => c[2].toLowerCase() === m[2] && norm(c[1]).startsWith(m[1]))) { t = m[1]; sigla = m[2].toUpperCase(); }
  if (!t) return [];
  const punti = (n) => (n === t ? 3 : n.startsWith(t) ? 2 : n.includes(` ${t}`) ? 1 : -1);
  return righe
    .map((c) => ({ c, p: punti(norm(c[1])) }))
    .filter((x) => x.p >= 0 && (!sigla || x.c[2] === sigla))
    .sort((a, b) => b.p - a.p || a.c[1].localeCompare(b.c[1], 'it'))
    .slice(0, limite)
    .map((x) => comuneDaRiga(x.c));
}

const nomeRegione = (c) => (c ? REGIONI[c.regione] || c.regione || '' : '');
const diA = (c) => (c ? `${/^[AEIOUaeiou]/.test(c.nome) ? 'ad' : 'a'} ${c.nome}` : '');

/** Il tipo di trasloco: quello scelto o, se mancano, quello che si capisce dai due Comuni. */
export function tipoDi(r = {}) {
  if (r.tipo && TIPI[r.tipo]) return r.tipo;
  if (r.partenza?.istat && r.arrivo?.istat) return r.partenza.istat === r.arrivo.istat ? 'stesso_comune' : 'altro_comune';
  return null;
}

/** L'ufficio a cui mandare la dichiarazione per PEC: anagrafe o servizi demografici, altrimenti il protocollo del Comune. */
export function ufficioAnagrafe(c) {
  if (!c) return null;
  if (c.pec_anagrafe) return { nome: c.ufficio_anagrafe || 'Ufficio anagrafe', pec: c.pec_anagrafe, tipo: 'anagrafe' };
  if (c.pec) return { nome: `Protocollo del Comune di ${c.nome}`, pec: c.pec, tipo: 'comune' };
  return null;
}

// ---------- la lista ----------

const fonte = (...id) => id.map((x) => FONTI[x]).filter(Boolean);
const vero = (x) => x === true;

/**
 * La lista delle cose da fare quando cambi residenza.
 * @param {object} r le risposte:
 *   tipo: 'altro_comune' | 'stesso_comune' | 'estero';  data_trasloco: 'AAAA-MM-GG'
 *   partenza, arrivo: { istat, nome, sigla, regione, pec, pec_anagrafe, ufficio_anagrafe, sito } (dalla ricerca)
 *   casa: 'proprieta' | 'affitto' | 'comodato' | 'famiglia';  data_acquisto: 'AAAA-MM-GG';  mutuo_nuova, prima_casa: true|false
 *   vecchia: 'mia_tengo' | 'mia_vendo' | 'affitto' | 'altri';  mutuo_vecchia, per_lavoro: true|false
 *   figli_minori, scuola, cambia_scuola, medico, auto, utenze_vecchia, internet, lavoro, pensione, animale: true|false
 *   utenze_nuova: 'attive' | 'chiuse' | 'tue' | 'non_so'
 *   dichiarata: true|false;  data_dichiarazione: 'AAAA-MM-GG';  esito: 'attesa' | 'vigili' | 'confermata' | 'preavviso'
 * @param {{oggi?: string}} opz
 */
export function cambioResidenza(r = {}, opz = {}) {
  const oggi = iso(oggiDi(opz.oggi));
  const tipo = tipoDi(r);
  const t = data(r.data_trasloco) ? iso(data(r.data_trasloco)) : null;
  const { partenza = null, arrivo = null } = r;
  const fuori = tipo === 'altro_comune';
  const stesso = tipo === 'stesso_comune';
  const estero = tipo === 'estero';
  const altraRegione = fuori && partenza && arrivo && String(partenza.regione) !== String(arrivo.regione);
  const serve = [];
  if (!tipo) serve.push({ dato: 'tipo', titolo: 'Dove vai: in un altro Comune, nello stesso Comune o dall\'estero' });
  if (!t) serve.push({ dato: 'data_trasloco', titolo: 'Il giorno del trasloco' });
  if (!arrivo) serve.push({ dato: 'arrivo', titolo: 'Il Comune in cui vai ad abitare' });
  if (fuori && !partenza) serve.push({ dato: 'partenza', titolo: 'Il Comune da cui parti' });

  const scadenze = [];
  const scadenza = (id, titolo, giorno, testo, f) => {
    if (!giorno) return;
    const g = giorniTra(data(oggi), data(giorno));
    scadenze.push({ id, titolo, data: giorno, testo, fonte: f, scaduta: g < 0, giorniMancanti: g });
  };
  const gruppi = { dichiarazione: [], soli: [], mano: [], tasse: [] };
  const voce = (gruppo, v) => gruppi[gruppo].push({ esito: 'info', fonti: [], ...v });

  // ---------- 1. la dichiarazione di residenza ----------
  const fatta = vero(r.dichiarata);
  const dd = fatta && data(r.data_dichiarazione) ? iso(data(r.data_dichiarazione)) : null;
  const termine = t ? piuGiorni(t, R.termine20.giorni) : null;
  const ritardoMax = termine ? piuGiorni(termine, R.sanzione.giorni_ritardo) : null;
  const uff = ufficioAnagrafe(arrivo);
  const dove = arrivo ? `all'anagrafe del Comune di ${arrivo.nome}` : 'all\'anagrafe del Comune in cui vai ad abitare';

  if (!fatta) {
    if (termine) {
      const tardi = oggi > termine;
      voce('dichiarazione', {
        id: 'termine', esito: tardi ? 'no' : 'si',
        titolo: tardi ? `Il termine dei 20 giorni è passato il ${breve(termine)}: falla subito` : `Fai la dichiarazione entro il ${breve(termine)}`,
        testo: tardi
          ? `Dichiarala comunque ${dove}. ${oggi <= ritardoMax ? `Se la presenti entro il ${breve(ritardoMax)} (90 giorni di ritardo) e nessuno te l'ha ancora contestato, la sanzione scende a ${R.sanzione.ridotta} euro invece di ${R.sanzione.minimo}-${R.sanzione.massimo}.` : `La sanzione va da ${R.sanzione.minimo} a ${R.sanzione.massimo} euro: la decide il Comune.`}`
          : `Sono 20 giorni dal trasloco, da fare ${dove}. Puoi farla anche prima, dal giorno in cui abiti lì.`,
        fonti: fonte('termine20', ...(tardi ? ['sanzione'] : [])), data: termine,
      });
      scadenza('dichiarazione', 'Dichiarazione di residenza', termine, `Entro 20 giorni dal trasloco, ${dove}: online su ANPR, per PEC o allo sportello. È gratuita.`, FONTI.termine20);
    } else {
      voce('dichiarazione', { id: 'termine', esito: 'dato', titolo: 'Entro 20 giorni dal trasloco', testo: 'Dimmi il giorno del trasloco e ti calcolo la data.', fonti: fonte('termine20'), dato: 'data_trasloco' });
    }
    voce('dichiarazione', {
      id: 'come', esito: 'info', titolo: 'Come farla',
      testo: `Online sul portale ANPR con SPID, CIE o CNS (servizio «Cambio di residenza»); oppure per PEC, email o raccomandata con la copia del documento${uff ? ` (${uff.nome}: ${uff.pec})` : ''}; oppure allo sportello dell'anagrafe. Ognuno dichiara per sé e per i figli minorenni; gli altri maggiorenni che vengono con te confermano dalla loro area ANPR.`,
      fonti: fonte('anpr', 'modalita', 'responsabili'),
      link: { url: 'https://www.anagrafenazionale.interno.it/servizi-al-cittadino/', testo: 'Servizi di ANPR' },
    });
    const documenti = {
      proprieta: 'i dati catastali della casa (foglio, particella, subalterno: li trovi nell\'atto o nella visura)',
      affitto: 'gli estremi del contratto d\'affitto registrato e la copia del documento del proprietario',
      comodato: 'il contratto di comodato registrato o una dichiarazione del proprietario con la copia del suo documento',
      famiglia: 'i dati di chi abita già lì: chi è intestatario della scheda di famiglia conferma il tuo ingresso',
    }[r.casa];
    voce('dichiarazione', {
      id: 'documenti', esito: documenti ? 'info' : 'dato', titolo: 'Cosa ti serve',
      testo: `${documenti ? `Per la casa: ${documenti}.` : 'Dipende da come stai nella casa nuova (proprietà, affitto, comodato, con una famiglia che ci abita già).'} Il documento d'identità e il codice fiscale di chi si trasferisce. Chi viene da un Paese fuori dall'Unione europea deve allegare il permesso di soggiorno.`,
      fonti: fonte('anpr'), dato: documenti ? null : 'casa',
    });
  } else if (dd) {
    const reg = piuLavorativi(dd, R.due_giorni.giorni_lavorativi);
    const silenzio = piuGiorni(dd, R.silenzio45.giorni);
    const inRitardo = termine && dd > termine;
    voce('dichiarazione', {
      id: 'fatta', esito: inRitardo ? 'forse' : 'si',
      titolo: `Dichiarazione presentata il ${breve(dd)}${inRitardo ? ', dopo i 20 giorni' : ''}`,
      testo: `Il Comune la registra entro il ${breve(reg)} (due giorni lavorativi) e la residenza vale dal ${breve(dd)}.${inRitardo ? ` Il termine era il ${breve(termine)}: ${dd <= ritardoMax ? `con meno di 90 giorni di ritardo, se non era già stato contestato, la sanzione è ridotta a ${R.sanzione.ridotta} euro.` : `la sanzione va da ${R.sanzione.minimo} a ${R.sanzione.massimo} euro.`}` : ''}`,
      fonti: fonte('due_giorni', ...(inRitardo ? ['sanzione'] : [])),
    });
    if (r.esito === 'confermata') {
      voce('dichiarazione', { id: 'confermata', esito: 'si', titolo: 'La residenza è confermata', testo: 'I controlli sono finiti: non devi fare altro con l\'anagrafe.', fonti: fonte('silenzio45') });
    } else if (r.esito === 'preavviso') {
      voce('dichiarazione', {
        id: 'preavviso', esito: 'no', titolo: 'Ti è arrivato un preavviso di rigetto: hai 10 giorni',
        testo: 'Dal giorno in cui l\'hai ricevuto hai 10 giorni per mandare osservazioni e documenti che provano che abiti lì (contratto, bollette, testimoni). Se non le accolgono, torni alla residenza di prima dalla data della dichiarazione. Per farti aiutare: lo strumento Reclami alla PA.',
        fonti: fonte('preavviso', 'ripristino'), link: { strumento: 'reclami-pa', ancora: '', testo: 'Reclami alla PA' },
      });
    } else {
      const passato = oggi > silenzio;
      voce('dichiarazione', {
        id: 'silenzio', esito: passato ? 'si' : 'info',
        titolo: passato ? `Dal ${breve(silenzio)} vale il silenzio-assenso` : `Controlli entro il ${breve(silenzio)}, poi silenzio-assenso`,
        testo: passato
          ? 'Sono passati 45 giorni: se non ti è arrivato un preavviso di rigetto, quello che hai dichiarato si considera confermato.'
          : `Il Comune verifica che abiti davvero lì: di solito passano i vigili${r.esito === 'vigili' ? ' (da te sono già passati)' : ''}. Metti il nome sul campanello e sulla cassetta delle lettere. Se entro il ${breve(silenzio)} non ti arriva un preavviso di rigetto, la residenza è confermata.`,
        fonti: fonte('accertamento', 'silenzio45'),
      });
      if (!passato) scadenza('silenzio', 'Fine dei controlli sulla residenza (silenzio-assenso)', silenzio, 'Se entro oggi il Comune non ti ha mandato un preavviso di rigetto, la residenza è confermata.', FONTI.silenzio45);
    }
  } else {
    voce('dichiarazione', { id: 'fatta', esito: 'dato', titolo: 'Quando l\'hai presentata?', testo: 'Dalla data della dichiarazione calcolo la registrazione (due giorni lavorativi) e la fine dei controlli (45 giorni).', fonti: fonte('due_giorni', 'silenzio45'), dato: 'data_dichiarazione' });
  }

  // ---------- 2. lo sanno già da soli ----------
  if (fuori) {
    voce('soli', { id: 'cancellazione', esito: 'si', titolo: fuori && partenza ? `Il Comune di ${partenza.nome}` : 'Il Comune di partenza', testo: 'Non devi andare anche lì: la cancellazione dalla vecchia anagrafe segue la nuova iscrizione, dalla stessa data.', fonti: fonte('due_giorni') });
  }
  voce('soli', {
    id: 'entrate', esito: 'si', titolo: 'Agenzia delle Entrate',
    testo: 'Per il fisco abiti dove sei iscritto all\'anagrafe: il domicilio fiscale cambia da solo, dal sessantesimo giorno dopo il cambio. Non serve comunicarlo.',
    fonti: fonte('domicilio_fiscale'),
  });
  if (vero(r.auto)) {
    voce('soli', {
      id: 'motorizzazione', esito: 'si', titolo: 'Motorizzazione: patente, libretto dell\'auto e della moto',
      testo: 'Il Comune avvisa il Ministero dei trasporti, che aggiorna patente e veicoli intestati a te. Non arriva più nessun adesivo. Dopo qualche settimana controlla l\'indirizzo nell\'area riservata del Portale dell\'automobilista; se non è aggiornato, chiama il numero verde 800 232323.',
      fonti: fonte('patente', 'libretto'),
      link: { url: 'https://www.ilportaledellautomobilista.it', testo: 'Portale dell\'automobilista' },
    });
  }
  if (fuori || estero) {
    voce('soli', {
      id: 'tessera', esito: 'si', titolo: 'La tessera elettorale',
      testo: `Voterai ${arrivo ? diA(arrivo) : 'nel nuovo Comune'}: il nuovo Comune ti consegna una tessera elettorale nuova. Tieni la vecchia finché non arriva.`,
      fonti: fonte('tessera_elettorale'), link: { strumento: 'voto', ancora: arrivo ? `#istat=${arrivo.istat}` : '', testo: 'Come si vota' },
    });
  }

  // ---------- 3. da avvisare tu ----------
  const tari90 = t ? piuGiorni(t, R.tari.giorni) : null;
  const linkTari = { strumento: 'tari', ancora: arrivo ? `#istat=${arrivo.istat}` : '', testo: 'Lo strumento sulla TARI' };
  const linkRaccolta = { strumento: 'raccolta', ancora: arrivo ? `#istat=${arrivo.istat}` : '', testo: 'Chi raccoglie i rifiuti' };
  if (r.casa && r.casa !== 'famiglia') {
    voce('mano', {
      id: 'tari_nuova', esito: t ? 'si' : 'dato', titolo: `TARI della casa nuova${t ? `: entro il ${breve(tari90)}` : ''}`,
      testo: `Presenta la dichiarazione TARI ${arrivo ? `al Comune di ${arrivo.nome}` : 'al nuovo Comune'} o al gestore dei rifiuti entro 90 giorni da quando hai la casa (le chiavi o l'inizio del contratto: se è prima del trasloco, conta quella data). L'anagrafe non la fa per te. Se in casa siete in più, basta la dichiarazione di uno.`,
      fonti: fonte('tari'), data: tari90, link: linkTari, link2: linkRaccolta, dato: t ? null : 'data_trasloco',
    });
    scadenza('tari_nuova', 'Dichiarazione TARI della casa nuova', tari90, 'Entro 90 giorni dall\'inizio dell\'occupazione, al Comune o al gestore dei rifiuti. Se le chiavi le hai avute prima del trasloco, il termine parte da lì.', FONTI.tari);
  } else if (r.casa === 'famiglia') {
    voce('mano', {
      id: 'tari_nuova', esito: 'forse', titolo: 'TARI della casa in cui entri',
      testo: 'La paga già chi ci abita. Se la tariffa dipende dal numero degli occupanti, chi è intestatario dichiara la variazione entro 90 giorni, se il Comune non la prende da solo dall\'anagrafe: chiedi all\'ufficio tributi.',
      fonti: fonte('tari_variazione'), link: linkTari,
    });
  }
  if (['mia_tengo', 'mia_vendo', 'affitto'].includes(r.vecchia)) {
    const dove2 = stesso ? 'all\'ufficio tributi del Comune' : partenza ? `al Comune di ${partenza.nome} (o al suo gestore dei rifiuti)` : 'al Comune che lasci (o al suo gestore dei rifiuti)';
    voce('mano', {
      id: 'tari_vecchia', esito: t ? 'si' : 'dato',
      titolo: `${r.vecchia === 'mia_tengo' ? 'TARI della casa che tieni' : 'Chiudi la TARI della casa che lasci'}${t ? `: entro il ${breve(tari90)}` : ''}`,
      testo: r.vecchia === 'mia_tengo'
        ? `Se la casa resta arredata o con le utenze attive, di solito la TARI resta dovuta ma cambia il calcolo (non ci abita più nessuno o ci abita meno gente): dichiara la variazione ${dove2} entro 90 giorni.`
        : `Dichiara la cessazione ${dove2} entro 90 giorni, con la data di riconsegna delle chiavi o della vendita: altrimenti l'avviso continua ad arrivare a te.`,
      fonti: fonte('tari_variazione'), data: tari90, dato: t ? null : 'data_trasloco',
    });
    scadenza('tari_vecchia', r.vecchia === 'mia_tengo' ? 'Variazione TARI della casa che tieni' : 'Cessazione TARI della casa che lasci', tari90, `Entro 90 giorni dalla variazione, ${dove2}.`, FONTI.tari_variazione);
  }
  if (r.vecchia === 'affitto') {
    voce('mano', { id: 'affitto_vecchio', esito: 'info', titolo: 'Il contratto d\'affitto che lasci', testo: 'Preavviso, riconsegna delle chiavi con un verbale, restituzione del deposito con gli interessi: te li calcola lo strumento sull\'affitto.', link: { strumento: 'affitto', ancora: '', testo: 'Affitto: i tuoi diritti' } });
  }
  if (vero(r.medico) || vero(r.figli_minori)) {
    const chi = vero(r.figli_minori) ? (vero(r.medico) ? 'il medico di famiglia e il pediatra dei figli' : 'il pediatra dei figli') : 'il medico di famiglia';
    const v = estero
      ? { esito: 'si', titolo: `Iscriviti al Servizio sanitario e scegli ${chi}`, testo: 'Con la nuova residenza vai alla ASL (o usa i servizi online della Regione) per l\'iscrizione e la scelta.' }
      : altraRegione
        ? { esito: 'si', titolo: `Scegli ${chi} nella ASL di ${arrivo.nome}`, testo: `Cambi Regione (da ${nomeRegione(partenza)} a ${nomeRegione(arrivo)}): la scelta si fa tra i medici della ASL della nuova residenza, allo sportello o online. La vecchia scelta si chiude.` }
        : fuori
          ? { esito: 'forse', titolo: `Controlla ${chi}`, testo: `Il medico si sceglie tra quelli che lavorano nel tuo Comune o nel tuo ambito. Se ${arrivo ? arrivo.nome : 'il nuovo Comune'} è in un'altra ASL o in un altro ambito, scegline uno nuovo; se no puoi tenerlo. Chiedi all'ASL.` }
          : stesso
            ? { esito: 'info', titolo: `Puoi tenere ${chi}`, testo: 'Nello stesso Comune la scelta resta valida. Se vuoi, puoi cambiarlo con uno più vicino.' }
            : { esito: 'dato', titolo: `Il medico: ${chi}`, testo: 'Dipende da dove vai: dimmi i due Comuni.' };
    voce('mano', { id: 'medico', ...v, fonti: fonte('medico', ...(vero(r.figli_minori) ? ['pediatra'] : [])), link: { strumento: 'sanita', ancora: '', testo: 'Sanità: i tuoi diritti' } });
  }
  if (r.utenze_nuova && r.casa !== 'famiglia') {
    const u = {
      attive: { esito: 'si', titolo: 'Luce e gas della casa nuova: voltura', testo: 'Sono attive a nome di un altro: chiedi la voltura al venditore (o cambia offerta in quel momento). Ti servono i codici POD e PDR, la lettura dei contatori e il titolo sulla casa. Per l\'acqua chiedi la voltura al gestore del servizio idrico.' },
      chiuse: { esito: 'si', titolo: 'Luce e gas della casa nuova: subentro', testo: 'I contatori sono chiusi: chiedi il subentro a un venditore a tua scelta (se non c\'è mai stato un contatore, serve un nuovo allaccio). Per l\'acqua chiedi al gestore del servizio idrico. Muoviti qualche settimana prima del trasloco.' },
      tue: { esito: 'info', titolo: 'Luce e gas restano a nome di altri', testo: 'Se le bollette restano al proprietario o a chi ci abita, non devi fare niente con i venditori.' },
      non_so: { esito: 'forse', titolo: 'Luce e gas della casa nuova', testo: 'Chiedi al proprietario o all\'amministratore se i contatori sono attivi: se sì serve la voltura, se no il subentro.' },
    }[r.utenze_nuova];
    if (u) voce('mano', { id: 'utenze_nuova', ...u, fonti: fonte('voltura'), link: { strumento: 'bollette', ancora: arrivo ? `#istat=${arrivo.istat}` : '', testo: 'Quanto risparmi in bolletta?' } });
  }
  if (vero(r.utenze_vecchia)) {
    voce('mano', {
      id: 'utenze_vecchia', esito: r.vecchia === 'mia_tengo' ? 'info' : 'si',
      titolo: r.vecchia === 'mia_tengo' ? 'Le utenze della casa che tieni' : 'Chiudi o passa le utenze della casa che lasci',
      testo: r.vecchia === 'mia_tengo'
        ? 'Se la casa resta vuota puoi lasciarle attive o chiederne la chiusura; nel contratto della luce indica che non è più la tua residenza.'
        : 'Luce, gas, acqua: chiedi la chiusura con l\'autolettura del giorno in cui lasci la casa, oppure lascia che il prossimo occupante chieda la voltura. Fino ad allora le bollette sono tue.',
      link: { strumento: 'disdette', ancora: '', testo: 'Disdici un abbonamento' },
    });
  }
  if (vero(r.internet)) {
    voce('mano', { id: 'internet', esito: 'info', titolo: 'Internet e telefono fisso', testo: 'Chiedi all\'operatore il trasloco della linea, con qualche settimana di anticipo; se nella casa nuova non ti conviene, puoi recedere: le regole e la lettera sono nello strumento sulle disdette.', link: { strumento: 'disdette', ancora: '', testo: 'Disdici un abbonamento' } });
  }
  if (vero(r.lavoro)) {
    voce('mano', { id: 'lavoro', esito: 'si', titolo: 'Il datore di lavoro', testo: 'Comunica il nuovo indirizzo all\'ufficio del personale: serve per le lettere e, in busta paga, per trattenere le addizionali IRPEF del Comune e della Regione giusti.', fonti: fonte('addizionale_comunale') });
  }
  if (vero(r.pensione)) {
    voce('mano', { id: 'inps', esito: 'si', titolo: 'L\'INPS (pensione o assegni)', testo: 'Controlla e cambia l\'indirizzo nel servizio online «Anagrafica, indirizzi e recapiti» (o con un patronato): le comunicazioni e le trattenute delle addizionali dipendono da lì.', fonti: fonte('inps'), link: { url: R.inps.norma.url, testo: 'Servizio INPS' } });
  }
  if (vero(r.scuola)) {
    voce('mano', {
      id: 'scuola', esito: vero(r.cambia_scuola) ? 'si' : 'info', titolo: vero(r.cambia_scuola) ? 'La scuola dei figli: iscrizione e trasferimento' : 'La scuola dei figli',
      testo: vero(r.cambia_scuola)
        ? 'Chiedi alla segreteria della scuola nuova se c\'è posto e come iscriverli, poi chiedi il trasferimento alla scuola di adesso: le due segreterie si passano il fascicolo. Durante l\'anno conviene farlo prima del trasloco.'
        : 'Comunica alla segreteria il nuovo indirizzo e i recapiti.',
    });
  }
  if (vero(r.animale)) {
    voce('mano', { id: 'animali', esito: 'forse', titolo: 'Anagrafe degli animali (microchip)', testo: 'Comunica il nuovo indirizzo al servizio veterinario dell\'ASL o al tuo veterinario, che aggiorna l\'anagrafe degli animali da compagnia. Il termine lo fissa la Regione: chiedilo al servizio veterinario.', fonti: fonte('animali') });
  }
  voce('mano', { id: 'fornitori', esito: 'info', titolo: 'Banca, posta, assicurazioni e altri contratti', testo: `Mandagli il nuovo indirizzo con la lettera qui sotto: conto corrente, carte, polizze${vero(r.auto) ? ' (l\'RC auto compresa: leggi nella polizza se il cambio di residenza va comunicato)' : ''}, abbonamenti, palestra, giornali, siti dove compri.` });
  voce('mano', { id: 'domicilio_digitale', esito: 'info', titolo: 'Il domicilio digitale', testo: 'Se hai una PEC puoi eleggerla come domicilio digitale (indice INAD), anche dai servizi di ANPR: le comunicazioni ufficiali arrivano lì e non si perdono nel trasloco. Se ce l\'hai già, non cambia.', fonti: fonte('domicilio_digitale'), link: { url: 'https://domiciliodigitale.gov.it', testo: 'domiciliodigitale.gov.it' } });

  // ---------- 4. tasse e casa ----------
  if (r.vecchia === 'mia_tengo') {
    const imu = t ? imuDalMese(t) : null;
    const mesi = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
    voce('tasse', {
      id: 'imu_vecchia', esito: imu ? 'si' : 'dato',
      titolo: imu ? `IMU sulla casa che tieni: da ${mesi[imu.mese - 1]} ${imu.anno}` : 'IMU sulla casa che tieni',
      testo: imu
        ? `Non è più la tua abitazione principale: paghi l'IMU come seconda casa dal mese indicato, con le aliquote del Comune. La prima rata è il ${imu.semestre === 'acconto' ? 'acconto del 16 giugno' : 'saldo del 16 dicembre'} ${imu.anno}. Se ci resta a vivere qualcuno della famiglia, o la affitti o la dai in comodato, calcola il caso giusto con lo strumento IMU.`
        : 'Dal mese in cui non ci abiti più diventa una seconda casa e paghi l\'IMU: dimmi il giorno del trasloco.',
      fonti: fonte('imu_abitazione', 'imu_mesi'), data: imu?.rata, dato: imu ? null : 'data_trasloco',
      link: { strumento: 'imu', ancora: partenza || (stesso && arrivo) ? `#istat=${(partenza || arrivo).istat}` : '', testo: 'Quanto pago di IMU?' },
    });
    if (imu) scadenza('imu', `Prima rata IMU della casa che tieni (${imu.semestre})`, imu.rata, 'La casa che lasci non è più abitazione principale: si paga come seconda casa, in F24.', FONTI.imu_mesi);
  }
  if (r.casa === 'proprieta') {
    voce('tasse', {
      id: 'imu_nuova', esito: 'si', titolo: 'La casa nuova diventa abitazione principale',
      testo: `Da quando ci abiti e hai la residenza (vale dalla data della dichiarazione) non paghi l'IMU, se non è di categoria A/1, A/8 o A/9. Se prima la pagavi come seconda casa, smetti dal mese in cui hai tutte e due le cose per più di metà dei giorni.`,
      fonti: fonte('imu_abitazione', 'imu_mesi'), link: { strumento: 'imu', ancora: arrivo ? `#istat=${arrivo.istat}` : '', testo: 'Quanto pago di IMU?' },
    });
    if (vero(r.mutuo_nuova)) {
      const lim = data(r.data_acquisto) ? piuMesi(r.data_acquisto, R.mutuo_nuova.mesi) : null;
      const ok = lim && t ? t <= lim : null;
      voce('tasse', {
        id: 'mutuo_nuova', esito: ok === null ? 'dato' : ok ? 'si' : 'no',
        titolo: lim ? (ok === false ? `Ti trasferisci dopo il ${breve(lim)}: oltre l'anno dall'acquisto` : `Interessi del mutuo: abitaci entro il ${breve(lim)}`) : 'Interessi del mutuo: entro un anno dall\'acquisto',
        testo: ok === false
          ? 'La detrazione del 19% degli interessi chiede che la casa diventi abitazione principale entro un anno dall\'acquisto (due se la stai ristrutturando con un titolo edilizio): parlane con un CAF prima della dichiarazione dei redditi.'
          : 'Detrai il 19% degli interessi (fino a 4.000 euro l\'anno) se vai ad abitarci entro un anno dall\'acquisto (due anni se la ristrutturi con un titolo edilizio).',
        fonti: fonte('mutuo_nuova'), data: lim, dato: lim ? (t ? null : 'data_trasloco') : 'data_acquisto',
      });
      if (lim && (!t || t <= lim)) scadenza('mutuo', 'Abitare nella casa del mutuo (detrazione degli interessi)', lim, 'Entro un anno dall\'acquisto la casa deve diventare la tua abitazione principale (due anni se la ristrutturi).', FONTI.mutuo_nuova);
    }
    if (vero(r.prima_casa)) {
      const lim = data(r.data_acquisto) ? piuMesi(r.data_acquisto, R.prima_casa18.mesi) : null;
      const quando = dd || (!fatta ? termine : null);
      const ok = lim && quando ? quando <= lim : null;
      voce('tasse', {
        id: 'prima_casa', esito: lim ? (stesso ? 'info' : ok === false ? 'no' : 'si') : 'dato',
        titolo: lim ? `Prima casa: residenza nel Comune entro il ${breve(lim)}` : 'Prima casa: residenza entro 18 mesi',
        testo: `${stesso ? 'Se avevi già la residenza in quel Comune al rogito, sei a posto. ' : ''}Se nell'atto hai dichiarato che avresti spostato la residenza nel Comune della casa, devi farlo entro 18 mesi dall'acquisto, altrimenti perdi l'agevolazione e paghi le imposte piene con la sanzione.${ok === false ? ' Con la data che mi hai indicato saresti oltre il termine: verifica subito con il notaio o un CAF.' : ''}`,
        fonti: fonte('prima_casa18'), data: lim, dato: lim ? null : 'data_acquisto',
        link: { strumento: 'comprare-casa', ancora: '', testo: 'Comprare casa: tasse e controlli' },
      });
      if (lim && !stesso && !fatta) scadenza('prima_casa', 'Residenza nel Comune della casa comprata (prima casa)', lim, 'Entro 18 mesi dal rogito, se nell\'atto hai dichiarato che avresti spostato la residenza.', FONTI.prima_casa18);
    }
  }
  if (r.casa === 'proprieta' && r.prima_casa === 'non_so') {
    voce('tasse', { id: 'prima_casa', esito: 'forse', titolo: 'Prima casa: controlla l\'atto', testo: 'Se hai pagato il registro al 2% o l\'IVA al 4%, hai le agevolazioni prima casa: se nell\'atto hai dichiarato che avresti spostato la residenza nel Comune, hai 18 mesi dall\'acquisto.', fonti: fonte('prima_casa18'), link: { strumento: 'comprare-casa', ancora: '', testo: 'Comprare casa: tasse e controlli' } });
  }
  if (r.vecchia === 'mia_tengo' && vero(r.mutuo_vecchia)) {
    const anno = t ? Number(t.slice(0, 4)) : null;
    voce('tasse', {
      id: 'mutuo_vecchia', esito: vero(r.per_lavoro) ? 'si' : anno ? 'forse' : 'dato',
      titolo: vero(r.per_lavoro) ? 'Interessi del mutuo della casa che lasci: la detrazione resta' : anno ? `Interessi del mutuo della casa che lasci: detraibili fino al ${anno}` : 'Interessi del mutuo della casa che lasci',
      testo: vero(r.per_lavoro)
        ? 'Ti trasferisci per lavoro: la detrazione non si perde. Tieni le prove del motivo (contratto, lettera di trasferimento).'
        : `La detrazione spetta fino all'anno in cui cambi dimora${anno ? ` (il ${anno}, nella dichiarazione del ${anno + 1})` : ''}, poi non più. Fanno eccezione il trasferimento per lavoro e il ricovero permanente in una struttura, se la casa non è affittata.`,
      fonti: fonte('mutuo_vecchia'), dato: anno ? null : 'data_trasloco',
    });
  }
  if (fuori) {
    const base = dd || termine;
    const anno = base ? annoDal(piuGiorni(base, R.domicilio_fiscale.giorni)) : null;
    voce('tasse', {
      id: 'addizionali', esito: anno ? 'info' : 'dato',
      titolo: anno ? `Addizionali IRPEF ${altraRegione ? 'comunale e regionale' : 'comunale'}: al nuovo Comune dal ${anno}` : 'Addizionali IRPEF',
      testo: anno
        ? `Le addizionali di un anno vanno al Comune${altraRegione ? ' e alla Regione' : ''} del domicilio fiscale al 1° gennaio, e il domicilio cambia 60 giorni dopo la residenza${dd ? '' : ` (calcolo fatto con la dichiarazione al più tardi il ${breve(termine)})`}. Quindi quelle del ${anno} vanno a ${arrivo ? arrivo.nome : 'il nuovo Comune'}${altraRegione ? ` e alla Regione ${nomeRegione(arrivo)}` : ''}; quelle degli anni prima restano a ${partenza ? partenza.nome : 'il Comune di partenza'}.${altraRegione ? '' : ' La Regione non cambia.'} Quanto pesano: lo strumento Dove finiscono le mie tasse.`
        : 'Le addizionali vanno al Comune del domicilio fiscale al 1° gennaio: dimmi le date e ti dico da che anno cambiano.',
      fonti: fonte('addizionale_comunale', ...(altraRegione ? ['addizionale_regionale'] : []), 'domicilio_fiscale'),
      dato: anno ? null : 'data_trasloco',
      link: { strumento: 'tasse', ancora: arrivo ? `#istat=${arrivo.istat}` : '', testo: 'Dove finiscono le mie tasse' },
    });
  }

  // ---------- verdetto ----------
  let verdetto;
  if (!tipo || !t) {
    verdetto = { tono: 'neutro', titolo: 'Dimmi quando traslochi e dove vai', testo: 'Con la data del trasloco e i due Comuni preparo la lista di chi avvisare, con le scadenze da mettere in calendario.' };
  } else if (!fatta) {
    const tardi = oggi > termine;
    verdetto = tardi
      ? { tono: 'no', titolo: `Sei oltre i 20 giorni: fai subito la dichiarazione di residenza`, testo: `Il termine era il ${breve(termine)}. Falla oggi ${dove}: online su ANPR ci vogliono pochi minuti. Poi pensa a TARI, medico e utenze.` }
      : { tono: 'si', titolo: `Dichiarazione di residenza entro il ${breve(termine)}`, testo: `È il primo passo: ${giorniTra(data(oggi), data(termine))} giorni da oggi, ${dove}, online su ANPR o allo sportello. Molti uffici lo sapranno da soli; gli altri sono nella lista.` };
  } else if (r.esito === 'preavviso') {
    verdetto = { tono: 'no', titolo: 'Preavviso di rigetto: rispondi entro 10 giorni', testo: 'Manda al Comune osservazioni e documenti che provano che abiti lì. Intanto la lista qui sotto resta valida.' };
  } else {
    verdetto = { tono: 'si', titolo: 'Dichiarazione fatta: ora avvisa chi non lo sa da solo', testo: dd ? `La residenza vale dal ${breve(dd)}. Restano TARI, utenze e gli altri passi della lista, con le loro scadenze.` : 'Indica la data in cui l\'hai presentata per avere le scadenze dei controlli.' };
  }

  scadenze.sort((a, b) => a.data.localeCompare(b.data));
  const usate = new Map();
  for (const g of Object.values(gruppi)) for (const v of g) for (const f of v.fonti) usate.set(f.url + f.titolo, f);
  const collegamenti = [
    arrivo && { strumento: 'per-te', ancora: `#istat=${arrivo.istat}`, titolo: `Per te a ${arrivo.nome}`, testo: 'Il dato che conta da ogni strumento per il tuo nuovo Comune: rifiuti, tasse, scuole, rischi, chi ti rappresenta.' },
    arrivo && { strumento: 'raccolta', ancora: `#istat=${arrivo.istat}`, titolo: 'Chi raccoglie i rifiuti?', testo: 'Il gestore della raccolta del nuovo Comune, a cui di solito si presenta anche la TARI.' },
    { strumento: 'tari', ancora: arrivo ? `#istat=${arrivo.istat}` : '', titolo: 'TARI', testo: 'La dichiarazione e il calcolo della tassa sui rifiuti.' },
  ].filter(Boolean);
  return {
    tipo, etichetta: tipo ? TIPI[tipo] : '', partenza, arrivo, ufficio: uff, data_trasloco: t,
    verdetto, scadenze,
    gruppi: [
      { id: 'dichiarazione', occhiello: 'Il primo passo', titolo: 'La dichiarazione di residenza', voci: gruppi.dichiarazione },
      { id: 'soli', occhiello: 'Grazie all\'anagrafe nazionale (ANPR)', titolo: 'Lo sanno già da soli', voci: gruppi.soli },
      { id: 'mano', occhiello: 'Qui serve una tua mossa', titolo: 'Da avvisare tu', voci: gruppi.mano },
      { id: 'tasse', occhiello: 'Tasse e casa', titolo: 'Cosa cambia per IMU, mutuo e addizionali', voci: gruppi.tasse },
    ].filter((g) => g.voci.length),
    serve, collegamenti,
    fonti: [...usate.values()],
    avvertenze: AVVERTENZE,
    verificato: VERIFICATO,
  };
}

/** L'esito in testo semplice (per copiarlo, per il server MCP e per l'assistente). */
export function testo(e) {
  if (!e) return '';
  const r = [`${e.verdetto.titolo}.`, e.verdetto.testo];
  if (e.etichetta) r.push('', `${e.etichetta}${e.partenza && e.tipo === 'altro_comune' ? `: da ${e.partenza.nome} a ${e.arrivo?.nome || '?'}` : e.arrivo ? `: ${e.arrivo.nome}` : ''}${e.data_trasloco ? `, trasloco il ${breve(e.data_trasloco)}` : ''}.`);
  if (e.scadenze.length) r.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${breve(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  for (const g of e.gruppi) {
    r.push('', `${g.titolo}:`);
    for (const v of g.voci) r.push(`- [${{ si: 'x', no: '!', forse: '?', dato: '?', info: ' ' }[v.esito] || ' '}] ${v.titolo}. ${v.testo}`);
  }
  if (e.serve.length) r.push('', 'Serve un dato:', ...e.serve.map((s) => `- ${s.titolo}`));
  if (e.avvertenze?.length) r.push('', 'Da sapere:', ...e.avvertenze.map((a) => `- ${a}`));
  if (e.fonti?.length) r.push('', `Fonti verificate il ${breve(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole, non una consulenza: decide l\'ufficio anagrafe del Comune.');
  return r.join('\n');
}

/**
 * Il riquadro per «Per te» (gruppo «comune»): se ti trasferisci qui, a chi mandare la dichiarazione.
 * comune = { istat, nome, sigla, pec, pec_anagrafe, ufficio_anagrafe } come in residenza/dati/comuni.json.
 */
export function riquadroPerTe(comune) {
  if (!comune?.istat) return null;
  const uff = ufficioAnagrafe(comune);
  return {
    id: 'residenza', gruppo: 'comune', etichetta: 'Cambio di residenza',
    titolo: `Ti trasferisci a ${comune.nome}? Dichiaralo entro 20 giorni`,
    testo: `Online su ANPR, gratis, oppure per PEC${uff ? ` (${uff.nome}: ${uff.pec})` : ''}. Il Comune la registra in due giorni lavorativi e ha 45 giorni per i controlli. La TARI va dichiarata a parte, entro 90 giorni.`,
    tono: null,
    azioni: [{ strumento: 'residenza', ancora: `istat=${comune.istat}`, testo: 'Chi avvisare quando cambi casa' }],
    fonte: 'D.P.R. 223/1989, artt. 13, 18 e 18-bis; legge 147/2013, art. 1, comma 684',
  };
}
