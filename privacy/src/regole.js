// Regole di «I miei dati personali». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni termine e ogni testo viene da privacy/dati/fonti.json
// (norme lette il 13/12/2026 su EUR-Lex, Normattiva e sito del Garante privacy; vedi
// scripts/privacy-dati.py e l'elenco dei siti e dei robots.txt in fonti.json).
//
//   valutaPrivacy(situazione, { oggi })   il diritto giusto, a chi scrivere, entro quando deve rispondere,
//                                         cosa fare se non risponde (reclamo al Garante o giudice, non tutti e due),
//                                         voci, scadenze, passi, lettere, fonti
//   testo(esito)                          l'esito in testo semplice
//   termineRisposta(dataRichiesta, proroga) ultimo giorno per la risposta (1 mese, 3 con la proroga: GDPR art. 12)
//   aggiungiMesi(data, n)                 mesi «di calendario» (31 gennaio + 1 mese = 28 o 29 febbraio)
//
// Avvertenza: il Regolamento UE 2016/679 non è stato modificato (EUR-Lex, 13/12/2026), ma ci sono
// proposte della Commissione europea in discussione (COM(2025) 501 e 837): da ricontrollare nel 2027.
// La legge di bilancio 2027 e i testi unici fiscali del 1° gennaio 2027 non toccano questa materia.

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra, scadenza } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const CASI = [
  ['vedere', 'Voglio sapere quali dati hanno su di me'],
  ['cancellare', 'Voglio che cancellino i miei dati'],
  ['correggere', 'I miei dati sono sbagliati o incompleti'],
  ['opporsi', 'Non voglio che usino più i miei dati'],
  ['limitare', 'Voglio che li blocchino mentre si chiarisce'],
  ['portare', 'Voglio portare i miei dati a un altro servizio'],
  ['motore', 'Cercando il mio nome su internet escono notizie su di me'],
  ['telecamere', 'Telecamere di un vicino, del condominio o di altri'],
  ['sanitari', 'Dati sulla mia salute'],
  ['diffusi', 'Hanno diffuso miei dati, foto o video senza permesso'],
  ['violazione', 'Un\'azienda mi ha scritto che ha subito un furto o una perdita di dati'],
  ['minori', 'Foto o dati di mio figlio minorenne pubblicati'],
  ['pubblicita', 'Telefonate, SMS o email pubblicitarie'],
];
export const CHI = [
  ['azienda', 'Un\'azienda, un negozio o un servizio (banca, telefono, assicurazione, palestra…)'],
  ['ente', 'Un ente pubblico (Comune, INPS, ASL, Ministero…)'],
  ['lavoro', 'Il mio datore di lavoro, anche di prima'],
  ['scuola', 'Una scuola o un\'università'],
  ['sanita', 'Un medico, un ospedale o una struttura sanitaria'],
  ['web', 'Un sito, un social network o un\'app'],
  ['privato', 'Una persona privata (un vicino, un conoscente)'],
];
const NOMI_CASO = Object.fromEntries(CASI);

/** Il diritto che si esercita per ogni lettera, con gli articoli del Regolamento (UE) 2016/679. */
export const DIRITTI = {
  accesso: { nome: 'Diritto di accesso', articoli: 'art. 15' },
  rettifica: { nome: 'Diritto di rettifica', articoli: 'art. 16' },
  cancellazione: { nome: 'Diritto alla cancellazione', articoli: 'art. 17' },
  opposizione: { nome: 'Diritto di opposizione', articoli: 'art. 21' },
  limitazione: { nome: 'Diritto di limitazione', articoli: 'art. 18' },
  portabilita: { nome: 'Diritto alla portabilità', articoli: 'art. 20' },
  deindicizzazione: { nome: 'Diritto alla cancellazione e di opposizione verso il motore di ricerca (deindicizzazione)', articoli: 'artt. 17 e 21' },
  telecamere: { nome: 'Diritto di accesso e di opposizione alle riprese', articoli: 'artt. 15, 17 e 21' },
  violazione: { nome: 'Diritto di accesso dopo una violazione dei dati', articoli: 'artt. 15 e 34' },
  cyberbullismo: { nome: 'Richiesta di oscuramento o rimozione per cyberbullismo', articoli: 'legge 71/2017, art. 2' },
};

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
export const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const vero = (x) => x === true || x === 'si';

/** Aggiunge mesi «secondo il calendario comune»: 31 gennaio + 1 mese = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

/**
 * Ultimo giorno per la risposta a una richiesta sugli artt. 15-22: un mese dal ricevimento,
 * tre mesi se ti ha comunicato una proroga (Regolamento UE 2016/679, art. 12, par. 3).
 * @returns {Date|null}
 */
export function termineRisposta(dataRichiesta, proroga = false) {
  return aggiungiMesi(dataRichiesta, R.termine.mesi + (proroga ? R.termine.mesi_proroga : 0));
}

/** Ultimo giorno per ricorrere al tribunale: 30 giorni; se cade di sabato, domenica o festivo passa al primo giorno utile (art. 155 c.p.c.). */
export function termineRicorso(da, giorni = 30) {
  return scadenza(da, giorni, { slitta: true, sabato: true });
}

/** La lettera da preparare per la situazione, o null. */
export function lettera(s) {
  switch (s.caso) {
    case 'vedere': return 'accesso';
    case 'correggere': return 'rettifica';
    case 'cancellare': return 'cancellazione';
    case 'opporsi': return 'opposizione';
    case 'limitare': return 'limitazione';
    case 'portare': return s.chi === 'ente' ? 'accesso' : 'portabilita';
    case 'motore': return 'deindicizzazione';
    case 'telecamere': return s.tele_chi === 'vicino' && s.riprende === 'sua' ? null : s.tele_chi ? 'telecamere' : null;
    case 'sanitari': return s.sanitari_cosa === 'fse' ? null : s.sanitari_cosa === 'diffusi' ? 'cancellazione' : 'accesso';
    case 'diffusi': return vero(s.intime) ? null : 'cancellazione';
    case 'violazione': return 'violazione';
    case 'minori': return vero(s.intime) ? null : vero(s.bullismo) ? 'cyberbullismo' : 'cancellazione';
    default: return null;
  }
}

function nuovoEsito(caso) {
  return { caso, diritto: null, destinatario: null, verdetto: null, voci: [], scadenze: [], passi: [], fonti: [], documenti: [], rimandi: [] };
}

function strumenti(e, oggi) {
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione });
  const scad = (d, titolo, testo) => d && e.scadenze.push({ data: iso(d), titolo, testo, scaduta: d < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, d)) });
  const usa = (...ids) => e.fonti.push(...ids.map(fonte));
  const passo = (titolo, testo, link) => e.passi.push(link ? { titolo, testo, link } : { titolo, testo });
  const rimando = (titolo, url, testo) => { if (!e.rimandi.some((r) => r.url === url)) e.rimandi.push({ titolo, url, testo }); };
  return { voce, scad, usa, passo, rimando };
}

const LINK_RECLAMO = R.reclamo.norma.url;
const LINK_REVENGE = R.revenge_porn.link;

// ---------- a chi scrivere ----------

function destinatario(s, e, oggi) {
  const { voce, usa } = strumenti(e, oggi);
  const pubblico = s.chi === 'ente' || (s.caso === 'telecamere' && s.tele_chi === 'comune');
  if (s.caso === 'motore') return { chi: 'Il motore di ricerca', come: 'Con il suo modulo online per le richieste secondo la normativa europea sulla privacy, o per PEC o email al suo indirizzo privacy.' };
  if (s.caso === 'minori') return { chi: 'Il gestore del sito, del social o dell\'app (o chi ha pubblicato i contenuti)', come: 'Con il modulo di segnalazione della piattaforma o all\'indirizzo privacy indicato nell\'informativa, per email o PEC; conserva la ricevuta con data e ora.' };
  if (s.caso === 'telecamere') {
    if (s.tele_chi === 'condominio') return { chi: 'L\'amministratore del condominio', come: 'Il condominio è il titolare delle riprese sulle parti comuni: scrivi all\'amministratore per PEC o raccomandata.' };
    if (s.tele_chi === 'vicino') return { chi: 'Il vicino', come: 'Per raccomandata con ricevuta di ritorno o consegnata a mano con firma di ricevuta.' };
  }
  if (pubblico) {
    usa('dpo_pubblico');
    voce('si', 'Scrivi al responsabile della protezione dei dati dell\'ente', R.dpo_pubblico.testo);
    return { chi: 'Il responsabile della protezione dei dati (RPD) dell\'ente', come: 'Il recapito è nella pagina «Privacy» o in «Amministrazione trasparente» del sito dell\'ente; scrivi per PEC.' };
  }
  if (s.chi === 'scuola') {
    usa('dpo_pubblico', 'dpo_privato');
    voce('forse', 'Le scuole statali hanno sempre un responsabile della protezione dei dati', `${R.dpo_pubblico.testo} Per le scuole paritarie e le università private guarda l'informativa.`);
    return { chi: 'Il dirigente scolastico (o il rettore) e il responsabile della protezione dei dati', come: 'Il recapito del responsabile della protezione dei dati è nella pagina «Privacy» del sito della scuola; scrivi per PEC.' };
  }
  usa('dpo_privato');
  if (s.chi === 'sanita') voce('forse', 'Ospedali e ASL hanno il responsabile della protezione dei dati; un singolo medico di solito no', R.dpo_privato.testo);
  const chi = { lavoro: 'Il datore di lavoro (ufficio del personale)', web: 'Il gestore del sito, del social o dell\'app', privato: 'La persona che ha i tuoi dati', sanita: 'La struttura sanitaria o il medico' }[s.chi] || 'Chi ha i tuoi dati (il titolare del trattamento)';
  return { chi, come: 'All\'indirizzo privacy dell\'informativa; se l\'informativa indica un responsabile della protezione dei dati (RPD o DPO), scrivi a lui. Per PEC, email o raccomandata, e conserva la ricevuta.' };
}

// ---------- i casi ----------

function casi(s, e, oggi) {
  const { voce, usa, passo, rimando } = strumenti(e, oggi);
  const pubblico = s.chi === 'ente';
  switch (s.caso) {
    case 'vedere':
      usa('accesso', 'gratuito');
      voce('si', 'Hai diritto di vedere i tuoi dati e averne copia', R.accesso.testo);
      if (s.chi === 'lavoro') voce('forse', 'Vale anche con il datore di lavoro', 'Puoi chiedere i dati che ti riguardano conservati dal datore di lavoro, anche quelli del fascicolo personale. Per stipendi, contributi e licenziamenti c\'è lo strumento sul lavoro.');
      if (s.chi === 'lavoro') rimando('Lavoro: i tuoi diritti', '../lavoro/', 'Licenziamento, stipendi, TFR e controlli sul lavoro, con le lettere.');
      break;
    case 'correggere':
      usa('rettifica', 'notifica_destinatari');
      voce('si', 'Hai diritto di far correggere i dati sbagliati', `${R.rettifica.testo} ${R.notifica_destinatari.testo}`);
      voce('forse', 'Scrivi quali dati sono sbagliati e quelli giusti', 'Allega se puoi un documento che lo dimostri. Mentre verificano puoi chiedere anche di bloccare i dati (limitazione).');
      break;
    case 'cancellare': {
      usa('cancellazione', 'cancellazione_limiti', 'notifica_destinatari');
      const motivi = { non_servono: 'Non servono più allo scopo per cui li hanno raccolti (art. 17, par. 1, lett. a).', consenso: 'Ritiri il consenso e non c\'è un\'altra base per usarli (art. 17, par. 1, lett. b).', illeciti: 'Sono stati trattati senza averne il diritto (art. 17, par. 1, lett. d).', opposizione: 'Ti sei opposto e non ci sono motivi più forti dei tuoi (art. 17, par. 1, lett. c).', minore: 'Li hai dati da minorenne a un servizio online (art. 17, par. 1, lett. f).' };
      if (motivi[s.motivo_canc]) voce('si', 'Hai un motivo previsto per la cancellazione', motivi[s.motivo_canc]);
      else if (s.motivo_canc === 'non_so') voce('forse', 'Non sai quale motivo indicare', `${R.cancellazione.testo} Nella lettera puoi chiedere anche l'accesso: così sai cosa tengono e perché.`);
      else voce('dato', 'Perché vuoi che li cancellino?', 'Il motivo decide se devono farlo.', 'motivo_canc');
      if (pubblico || s.chi === 'lavoro' || s.chi === 'sanita' || s.chi === 'scuola') voce('forse', 'Alcuni dati vanno conservati per legge', R.cancellazione_limiti.testo);
      break;
    }
    case 'opporsi':
      usa('opposizione');
      if (vero(s.marketing)) {
        voce('si', 'Contro il marketing l\'opposizione vale sempre', 'Non devi dare motivi: devono smettere di usare i tuoi dati per pubblicità e profilazione commerciale (art. 21, parr. 2 e 3).');
        rimando('Basta telefonate e pubblicità', '../telemarketing/', 'Per telefonate, SMS ed email pubblicitarie: Registro delle opposizioni, lettera all\'azienda e reclamo.');
      } else if (s.marketing === false) {
        voce('forse', 'Spiega perché nel tuo caso devono smettere', `${R.opposizione.testo} Nella lettera scrivi i motivi legati alla tua situazione.`);
      } else voce('dato', 'Li usano per pubblicità?', 'Per il marketing l\'opposizione non richiede motivi.', 'marketing');
      break;
    case 'limitare':
      usa('limitazione');
      if (s.motivo_lim) voce('si', 'Puoi chiedere di bloccare i dati', R.limitazione.testo);
      else voce('dato', 'Perché vuoi bloccarli?', 'La limitazione vale solo in quattro casi.', 'motivo_lim');
      break;
    case 'portare':
      usa('portabilita');
      if (pubblico) {
        usa('accesso');
        voce('no', 'Con un ente pubblico la portabilità non vale', `${R.portabilita.testo} La lettera qui sotto chiede l'accesso con copia in formato elettronico.`);
      } else voce('si', 'Puoi chiedere i tuoi dati in formato elettronico per portarli altrove', R.portabilita.testo);
      break;
    case 'motore':
      usa('deindicizzazione', 'deindicizzazione_ue', 'moduli_motori');
      voce('si', 'Puoi chiedere al motore di ricerca di togliere i risultati', R.deindicizzazione.testo);
      if (vero(s.penale)) {
        usa('oblio_penale');
        voce('si', 'Chiedi l\'annotazione alla cancelleria', R.oblio_penale.testo);
        passo('Chiedi l\'annotazione alla cancelleria', 'Alla cancelleria del giudice che ha emesso la sentenza di proscioglimento, il non luogo a procedere o il decreto di archiviazione: con l\'annotazione dell\'art. 64-ter la richiesta al motore di ricerca è più solida.');
      }
      if (vero(s.inesatta)) voce('si', 'Le informazioni false vanno tolte', 'Se dimostri che sono manifestamente inesatte il motore di ricerca deve deindicizzarle (Corte di giustizia UE, C-460/20). Allega quello che lo prova.');
      if (vero(s.ruolo_pubblico)) voce('forse', 'Con un ruolo pubblico la richiesta è più difficile', 'L\'interesse del pubblico a trovare notizie su chi ha un ruolo pubblico pesa di più: il motore valuta caso per caso.');
      voce('forse', 'La pagina resta online', 'Per farla togliere o correggere scrivi anche al sito che l\'ha pubblicata, chiedendo la cancellazione o la rettifica; per le notizie di giornale conta la libertà di informazione (art. 17, par. 3).');
      passo('Usa il modulo del motore di ricerca', `Google: ${R.moduli_motori.link}. Bing: ${R.moduli_motori.link_bing}. Indica gli indirizzi esatti delle pagine e la ricerca con il tuo nome; puoi incollare il testo della lettera qui sotto.`, R.moduli_motori.link);
      break;
    case 'telecamere':
      return telecamere(s, e, oggi);
    case 'sanitari':
      if (s.sanitari_cosa === 'copia') {
        usa('accesso');
        voce('si', 'Per la cartella clinica c\'è una strada apposta', 'La copia della cartella clinica si chiede alla direzione sanitaria, con tempi fissati dalla legge: lo strumento sulla sanità ti dà la richiesta pronta. Con la lettera qui sotto puoi chiedere anche tutti gli altri dati sanitari (art. 15).');
        rimando('Sanità: i tuoi diritti', '../sanita/', 'Cartella clinica entro 7 giorni, Fascicolo sanitario elettronico, reclamo all\'ASL.');
      } else if (s.sanitari_cosa === 'fse') {
        voce('si', 'Per il Fascicolo sanitario elettronico c\'è lo strumento sulla sanità', 'Consenso, delega e oscuramento dei documenti si gestiscono dal Fascicolo della tua Regione.');
        rimando('Sanità: i tuoi diritti', '../sanita/', 'Fascicolo sanitario elettronico: consenso, delega, oscuramento.');
      } else if (s.sanitari_cosa === 'diffusi') {
        usa('salute_diffusione', 'cancellazione');
        voce('no', 'I dati sulla salute non possono essere diffusi', `${R.salute_diffusione.testo} Chiedi la cancellazione e, se non basta, fai reclamo al Garante.`);
      } else if (s.sanitari_cosa === 'accesso') {
        usa('accesso', 'gratuito');
        voce('si', 'Hai diritto di sapere quali dati sanitari hanno e a chi li hanno dati', R.accesso.testo);
      } else voce('dato', 'Cosa ti serve?', 'Copia della cartella, accesso ai dati, dati diffusi o Fascicolo sanitario.', 'sanitari_cosa');
      break;
    case 'diffusi':
      if (vero(s.intime)) return intime(s, e, oggi);
      usa('cancellazione', 'opposizione', 'ritratto');
      voce('si', 'Chiedi di togliere i tuoi dati', `${R.cancellazione.testo}`);
      if (s.dove === 'web' || s.dove === 'chat') voce('forse', 'Usa anche la segnalazione della piattaforma', 'Social network e app hanno un modulo per segnalare contenuti che violano la privacy: usalo insieme alla lettera e salva le schermate con data e indirizzo.');
      if (s.dove === 'bacheca' && pubblico) voce('forse', 'Anche gli enti pubblici devono pubblicare solo i dati necessari', 'Se un ente ha pubblicato tuoi dati in un albo o in un documento online, chiedi al responsabile della protezione dei dati di oscurarli.');
      voce('forse', 'Per le foto vale anche il diritto all\'immagine', R.ritratto.testo);
      rimando('Denuncia', '../denuncia/', 'Se la diffusione ti offende o ti minaccia, può essere un reato: come si presenta la denuncia.');
      break;
    case 'violazione':
      usa('violazione', 'accesso', 'risarcimento');
      voce('si', 'Hanno l\'obbligo di dirti cosa è successo', R.violazione.testo);
      if (s.dati_violati === 'password') passo('Cambia subito le password', 'Quella del servizio e quelle uguali o simili usate altrove; attiva l\'accesso con due passaggi dove puoi.');
      if (s.dati_violati === 'pagamento') {
        passo('Avvisa la banca', 'Chiedi di bloccare o sostituire la carta e controlla i movimenti. Per gli addebiti che non riconosci ci sono termini da rispettare.');
        rimando('Mi rimborsano?', '../mi-rimborsano/', 'Addebiti non autorizzati: termini e lettera alla banca.');
      }
      if (s.dati_violati === 'documenti') passo('Tieni d\'occhio i documenti', 'Con documento e codice fiscale qualcuno può tentare di aprire contratti o finanziamenti a tuo nome: controlla le comunicazioni che ricevi e diffida delle richieste di conferma dei dati.');
      if (s.dati_violati === 'salute') { usa('salute_diffusione'); voce('forse', 'Sono dati particolarmente protetti', R.salute_diffusione.testo); }
      if (!s.dati_violati) voce('dato', 'Quali dati sono coinvolti?', 'Cambia i passi da fare subito.', 'dati_violati');
      if (vero(s.danno)) {
        voce('forse', 'Se hai subito un danno puoi chiedere il risarcimento', R.risarcimento.testo);
        rimando('È una truffa?', '../truffe/', 'Cosa fare subito se qualcuno usa i tuoi dati: bloccare carte e conti, denuncia.');
      }
      break;
    case 'minori':
      return minori(s, e, oggi);
    default:
  }
  return null;
}

function telecamere(s, e, oggi) {
  const { voce, usa, passo, rimando } = strumenti(e, oggi);
  usa('video_cartello');
  if (!s.tele_chi) { voce('dato', 'Di chi è la telecamera?', 'Le regole cambiano tra vicino, condominio, datore di lavoro, negozio e Comune.', 'tele_chi'); return 'dato'; }
  if (s.tele_chi === 'vicino') {
    usa('video_privato', 'video_domestico');
    if (s.riprende === 'sua') { voce('si', 'Se inquadra solo casa sua, può farlo', R.video_domestico.testo); return 'libero'; }
    if (!s.riprende || s.riprende === 'non_so') {
      voce(s.riprende ? 'forse' : 'dato', 'Cosa riprende la telecamera?', `${R.video_privato.testo} Se non lo sai, nella lettera puoi chiedergli di mostrarti l'inquadratura.`, s.riprende ? undefined : 'riprende');
      return 'video';
    }
    voce('no', 'Una telecamera privata non può riprendere oltre la proprietà di chi l\'ha messa', R.video_privato.testo);
    if (s.riprende === 'mia') {
      usa('video_reato');
      voce('no', 'Riprendere casa tua può essere un reato', R.video_reato.testo);
      rimando('Denuncia', '../denuncia/', 'Come si presenta una denuncia o una querela, e i termini.');
    }
    if (s.riprende === 'comuni') rimando('Condominio: i tuoi diritti', '../condominio/', 'Le parti comuni, l\'assemblea e l\'amministratore.');
    passo('Segnala al Garante se non cambia', 'Se dopo la lettera la telecamera continua a riprendere oltre la sua proprietà puoi fare reclamo o segnalazione al Garante privacy, allegando foto della telecamera e dell\'inquadratura se puoi.', LINK_RECLAMO);
    return 'video';
  }
  if (s.tele_chi === 'condominio') {
    usa('video_condominio');
    if (s.delibera === false) voce('no', 'Senza delibera dell\'assemblea le telecamere comuni non si possono mettere', R.video_condominio.testo);
    else if (s.delibera === 'non_so') voce('forse', 'Controlla che l\'assemblea le abbia approvate', R.video_condominio.testo);
    else voce('si', 'Le regole per le telecamere del condominio', R.video_condominio.testo);
    rimando('Condominio: i tuoi diritti', '../condominio/', 'Come chiedere i verbali, convocare l\'assemblea e impugnare una delibera.');
  }
  if (s.tele_chi === 'lavoro') {
    usa('video_lavoro');
    voce('forse', 'Sul lavoro valgono anche le regole dello Statuto dei lavoratori', R.video_lavoro.testo);
    rimando('Lavoro: i tuoi diritti', '../lavoro/', 'L\'Ispettorato del lavoro con la PEC e le lettere al datore di lavoro.');
  }
  if (s.tele_chi === 'comune') voce('forse', 'Anche le telecamere del Comune vanno segnalate', 'Puoi chiedere al responsabile della protezione dei dati del Comune l\'informativa, i tempi di conservazione e le immagini in cui compari.');
  if (s.cartello === false) voce('no', 'Manca il cartello', R.video_cartello.testo);
  else if (s.cartello === 'non_so') voce('forse', 'Cerca il cartello', R.video_cartello.testo);
  voce('si', 'Puoi chiedere le immagini in cui compari', 'Con la richiesta di accesso (art. 15) chiedi copia delle riprese che ti riguardano, i tempi di conservazione e l\'informativa. Fallo presto: le immagini si cancellano dopo pochi giorni.');
  return 'video';
}

function intime(s, e, oggi) {
  const { voce, usa, passo, rimando } = strumenti(e, oggi);
  usa('revenge_porn');
  voce('si', 'Segnala subito al Garante: decide entro 48 ore', R.revenge_porn.testo);
  passo('Segnala al Garante con il modulo online', 'Indica le piattaforme (social, chat, siti) dove temi che le immagini vengano diffuse e perché. Le immagini le carichi dopo, con il collegamento che ti manda il Garante.', LINK_REVENGE);
  passo('Rivolgiti alla Polizia postale', 'Diffondere immagini intime senza consenso è un reato: puoi denunciarlo alla Polizia postale (commissariatodips.it) o a qualunque ufficio di polizia o carabinieri. Se c\'è violenza o minaccia chiama il 112; il 1522 è il numero gratuito contro la violenza e lo stalking.', 'https://www.commissariatodips.it/');
  rimando('Denuncia', '../denuncia/', 'Come si presenta la denuncia, cosa portare e i termini.');
  return 'intime';
}

function minori(s, e, oggi) {
  const { voce, usa, passo } = strumenti(e, oggi);
  usa('minori_consenso', 'ritratto');
  if (vero(s.intime)) {
    intime(s, e, oggi);
    voce('si', 'Per un minore la segnalazione la può fare anche il genitore', 'La segnalazione al Garante sulle immagini intime la può fare il ragazzo dai 14 anni o chi esercita la responsabilità genitoriale (Codice privacy, art. 144-bis, comma 2).');
    return 'intime';
  }
  const eta = Number(s.eta_minore);
  const grande = Number.isFinite(eta) && s.eta_minore !== undefined && s.eta_minore !== '' && eta >= R.minori_consenso.anni;
  if (s.eta_minore === undefined || s.eta_minore === '') voce('dato', 'Quanti anni ha?', 'Dai 14 anni il ragazzo può agire anche da solo.', 'eta_minore');
  else if (grande) voce('si', `A ${eta} anni può chiedere anche da solo`, `${R.minori_consenso.testo} La richiesta può farla lui o tu come genitore.`);
  else voce('si', 'La richiesta la fa il genitore', R.minori_consenso.testo);
  voce('forse', 'Per pubblicare la foto di un minore serve il consenso', R.ritratto.testo);
  if (vero(s.bullismo)) {
    usa('cyberbullismo');
    voce('si', 'Chiedi la rimozione per cyberbullismo', R.cyberbullismo.testo);
    passo('Manda la richiesta al sito o al social', 'Con la lettera qui sotto o con il modulo di segnalazione della piattaforma, indicando gli indirizzi (URL) dei contenuti. Prima salva le schermate con data e indirizzo.');
    passo('Parlane con la scuola', 'Ogni scuola ha un referente per il bullismo e il cyberbullismo: avvisa il dirigente scolastico.');
    return 'bullismo';
  }
  if (s.bullismo === undefined) voce('dato', 'Servono a offenderlo o deriderlo?', 'Se sì, la legge sul cyberbullismo dà tempi brevi: 48 ore.', 'bullismo');
  usa('cancellazione');
  return null;
}

// ---------- cosa hai già fatto ----------

/** Stato della richiesta e del reclamo. Restituisce 'giudice' | 'garante' | 'reclamo' | 'attesa' | 'ok' | 'bullismo_garante' | null. */
function seguito(s, e, oggi, tipo) {
  const { voce, scad, usa } = strumenti(e, oggi);
  const dRic = data(s.data_richiesta);
  const dRec = data(s.data_reclamo);
  if (vero(s.giudice)) {
    usa('alternativi', 'giudice');
    voce('forse', 'Hai già scelto il giudice', `${R.alternativi.testo} ${R.giudice.testo}`);
    return 'giudice';
  }
  if (dRec) {
    usa('garante_tempi', 'garante_silenzio', 'garante_impugnare', 'alternativi');
    const stato = aggiungiMesi(dRec, R.garante_tempi.mesi_stato);
    const decisione = aggiungiMesi(dRec, s.risposta_garante === 'dodici' ? R.garante_tempi.mesi_max : R.garante_tempi.mesi_decisione);
    if (s.risposta_garante === 'decisione') {
      const dDec = data(s.data_decisione);
      if (dDec) {
        const ult = termineRicorso(dDec, R.garante_impugnare.giorni);
        scad(ult, 'Ultimo giorno per ricorrere al tribunale contro la decisione del Garante', 'Trenta giorni dalla comunicazione (sessanta se vivi all\'estero): d.lgs. 150/2011, art. 10, comma 3.');
        voce('forse', 'Il Garante ha deciso', `${R.garante_impugnare.testo} Il ricorso si presenta al tribunale: informati da un avvocato o da un'associazione per la tutela dei dati.`);
      } else voce('dato', 'Quando ti hanno comunicato la decisione?', 'Da quel giorno hai trenta giorni per ricorrere al tribunale, se non sei d\'accordo.', 'data_decisione');
      return 'garante';
    }
    if (!s.risposta_garante || s.risposta_garante === 'nessuna') {
      scad(stato, 'Il Garante deve dirti a che punto è il reclamo', 'Entro tre mesi dalla presentazione (Codice privacy, art. 143, comma 3).');
      if (oggi > stato) scad(termineRicorso(stato, R.garante_silenzio.giorni), 'Ultimo giorno per ricorrere al tribunale per il silenzio del Garante', 'Trenta giorni dalla scadenza dei tre mesi senza notizie (d.lgs. 150/2011, art. 10, comma 4).');
    }
    scad(decisione, 'Il Garante deve decidere il reclamo', s.risposta_garante === 'dodici' ? 'Entro dodici mesi, perché ti ha comunicato che servono accertamenti complessi.' : 'Entro nove mesi; dodici se ti comunica che servono accertamenti complessi.');
    if (oggi > decisione) scad(termineRicorso(decisione, R.garante_silenzio.giorni), 'Ultimo giorno per ricorrere al tribunale se il Garante non ha deciso', 'Trenta giorni dalla scadenza del termine per decidere (d.lgs. 150/2011, art. 10, comma 4).');
    voce('si', 'Hai già fatto reclamo al Garante', `${R.garante_tempi.testo} ${R.garante_silenzio.testo}`);
    return 'garante';
  }
  if (!dRic) return null;

  // cyberbullismo: 24 e 48 ore
  if (tipo === 'cyberbullismo') {
    usa('cyberbullismo');
    const presa = aggiungiGiorni(dRic, 1), via = aggiungiGiorni(dRic, 2);
    scad(presa, 'Il sito deve confermarti che se ne occupa', 'Entro 24 ore dalla richiesta (legge 71/2017, art. 2, comma 2).');
    scad(via, 'Il sito deve aver tolto i contenuti', 'Entro 48 ore dalla richiesta; poi puoi rivolgerti al Garante, che provvede entro 48 ore.');
    if (s.risposta === 'ok') { voce('si', 'Il sito ha tolto i contenuti', 'Conserva la risposta e le schermate. Se ricompaiono, torna qui.'); return 'ok'; }
    if (oggi >= via || s.risposta === 'rifiuto' || s.risposta === 'parziale') {
      voce('no', 'Sono passate 48 ore: rivolgiti al Garante', R.cyberbullismo.testo);
      return 'bullismo_garante';
    }
    voce('forse', `Il sito ha tempo fino al ${lungo(via)}`, R.cyberbullismo.testo);
    return 'attesa';
  }

  usa('termine');
  const proroga = s.risposta === 'proroga';
  const termine = termineRisposta(dRic, proroga);
  scad(termine, 'Ultimo giorno per la risposta', proroga ? 'Un mese dalla richiesta più la proroga di due mesi che ti ha comunicato (Regolamento UE 2016/679, art. 12, par. 3).' : 'Un mese da quando ha ricevuto la richiesta (Regolamento UE 2016/679, art. 12, par. 3). Se ti comunica una proroga con i motivi, al massimo altri due mesi.');
  if (s.risposta === 'ok') { voce('si', 'Ti ha risposto e ha fatto quello che hai chiesto', 'Conserva la risposta. Se i dati tornano a essere usati o pubblicati, torna qui.'); return 'ok'; }
  if (s.risposta === 'rifiuto' || s.risposta === 'parziale') {
    usa('alternativi');
    voce('no', s.risposta === 'rifiuto' ? 'Ha detto di no' : 'La risposta non ti soddisfa', `Deve averti spiegato perché (art. 12, par. 4). Se non sei d'accordo puoi fare reclamo al Garante o ricorso al giudice. ${R.alternativi.testo}`);
    return 'reclamo';
  }
  if (oggi > termine) {
    voce('no', proroga ? 'Anche la proroga è scaduta senza risposta' : 'Il termine per risponderti è passato', `Il termine è scaduto il ${lungo(termine)}. ${R.termine.testo}`);
    return 'reclamo';
  }
  if (!s.risposta) voce('dato', 'Ti ha risposto?', 'Serve per sapere se aspettare o fare reclamo.', 'risposta');
  if (proroga) voce('forse', 'La proroga va comunicata entro il primo mese, con i motivi', 'Se te l\'hanno comunicata dopo il primo mese, o senza motivi, puoi scriverlo nel reclamo.');
  scad(aggiungiGiorni(termine, 1), 'Se non risponde, da oggi puoi fare reclamo al Garante', 'Il reclamo è gratuito; la traccia è pronta qui.');
  voce('forse', `Ha tempo fino al ${lungo(termine)}`, proroga ? 'Ti ha comunicato una proroga: deve comunque risponderti entro tre mesi dalla richiesta.' : R.termine.testo);
  return 'attesa';
}

// ---------- valutazione ----------

/**
 * Valuta una situazione sui dati personali.
 * @param {object} situazione  le risposte (vedi src/domande.js):
 *   caso ('vedere'|'cancellare'|'correggere'|'opporsi'|'limitare'|'portare'|'motore'|'telecamere'|'sanitari'|'diffusi'|'violazione'|'minori'|'pubblicita'),
 *   chi ('azienda'|'ente'|'lavoro'|'scuola'|'sanita'|'web'|'privato'), per_conto ('me'|'figlio'|'defunto'),
 *   motivo_canc, marketing, motivo_lim, penale, inesatta, ruolo_pubblico, tele_chi, riprende, delibera, cartello,
 *   sanitari_cosa, dove, intime, eta_minore, bullismo, dati_violati, danno,
 *   data_richiesta, risposta ('no'|'proroga'|'rifiuto'|'parziale'|'ok'), giudice, data_reclamo,
 *   risposta_garante ('nessuna'|'stato'|'dodici'|'decisione'), data_decisione
 * @param {{ oggi?: string }} opz  data di riferimento 'AAAA-MM-GG' (di default oggi)
 * @returns {{ caso, diritto, destinatario, verdetto:{tono,titolo,testo}, voci, scadenze, passi, fonti, documenti:[{tipo}], rimandi }}
 */
export function valutaPrivacy(situazione = {}, opz = {}) {
  const s = situazione || {};
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(NOMI_CASO[s.caso] ? s.caso : null);
  const { voce, usa, passo, rimando } = strumenti(e, oggi);
  const v = (tono, titolo, testo) => { e.verdetto = { tono, titolo, testo }; };
  if (!e.caso) {
    v('dato', 'Cosa vuoi fare con i tuoi dati?', 'Vederli, correggerli, cancellarli, opporti, portarli altrove, toglierli dai motori di ricerca, o un problema di telecamere, salute, dati diffusi, furto di dati, foto di minori: il passo giusto cambia per ognuno.');
    return e;
  }
  if (s.caso === 'pubblicita') {
    rimando('Basta telefonate e pubblicità', '../telemarketing/', 'Registro delle opposizioni, lettera all\'azienda per sapere da dove ha preso il tuo numero, reclamo al Garante.');
    v('forse', 'Per telefonate e pubblicità c\'è uno strumento apposta', 'Lo strumento «Basta telefonate e pubblicità» ti dice se iscriverti al Registro delle opposizioni e ti prepara la lettera all\'azienda e il reclamo al Garante.');
    return e;
  }

  const tipo = lettera(s);
  if (conChi(s) && !s.chi && !(s.caso === 'diffusi' && vero(s.intime))) voce('dato', 'Chi ha i tuoi dati?', 'Cambia a chi scrivere e quali eccezioni può opporre.', 'chi');
  const stato = casi(s, e, oggi);

  // per conto di un figlio o di un familiare morto
  if (s.per_conto === 'figlio') voce('si', 'Per un figlio minorenne scrivi tu come genitore', `Firmi tu, come chi esercita la responsabilità genitoriale. ${R.minori_consenso.testo}`);
  if (s.per_conto === 'defunto') { usa('defunti'); voce('forse', 'Sui dati di una persona morta', R.defunti.testo); }

  if (tipo) {
    e.diritto = DIRITTI[tipo];
    e.destinatario = destinatario(s, e, oggi);
  }
  const dopo = tipo ? seguito(s, e, oggi, tipo) : (data(s.data_reclamo) ? seguito(s, e, oggi, null) : null);

  // le lettere: prima quella che serve adesso
  if (tipo) {
    usa('termine', 'gratuito', 'come_chiedere', 'reclamo', 'alternativi', 'giudice');
    if (dopo === 'reclamo' || dopo === 'bullismo_garante') e.documenti.push({ tipo: 'reclamo' }, { tipo });
    else if (dopo === 'garante' || dopo === 'giudice') e.documenti.push({ tipo });
    else e.documenti.push({ tipo }, { tipo: 'reclamo' });
    if (!s.data_richiesta) passo('Manda la lettera', `Destinatario: ${e.destinatario.chi.charAt(0).toLowerCase()}${e.destinatario.chi.slice(1)}. ${e.destinatario.come} La lettera è qui sotto: ${e.diritto.nome.toLowerCase()} (${e.diritto.articoli}${tipo === 'cyberbullismo' ? '' : ' del Regolamento UE 2016/679'}).`);
    if (dopo === 'reclamo' || dopo === 'bullismo_garante') passo('Fai reclamo al Garante privacy', `${R.reclamo.testo} Allega la tua richiesta, la ricevuta e l'eventuale risposta.`, LINK_RECLAMO);
    else if (dopo !== 'garante' && dopo !== 'giudice' && dopo !== 'ok') passo('Se non risponde entro il termine', 'Fai reclamo al Garante (gratuito) oppure ricorso al tribunale, non tutti e due per lo stesso fatto. La traccia del reclamo è qui sotto, con l\'elenco di cosa allegare.');
  }
  if (stato === 'video' || stato === 'libero' || stato === 'intime') usa('segnalazione');

  // verdetto
  const termine = data(s.data_richiesta) ? termineRisposta(s.data_richiesta, s.risposta === 'proroga') : null;
  if (stato === 'intime') v('si', 'Segnala subito al Garante: decide entro 48 ore', 'Con il modulo online del Garante puoi bloccare la diffusione di foto e video intimi, anche solo temuta. Puoi anche denunciare il fatto alla Polizia postale.');
  else if (dopo === 'giudice') v('forse', 'Hai già scelto il giudice', 'Per lo stesso fatto non puoi più fare reclamo al Garante: decide il tribunale.');
  else if (dopo === 'garante') v('forse', 'Il reclamo è nelle mani del Garante', `${R.garante_tempi.testo} Le date sono qui sotto.`);
  else if (dopo === 'bullismo_garante') v('si', 'Rivolgiti al Garante: provvede entro 48 ore', 'Il sito non ha tolto i contenuti in 48 ore. Manda la segnalazione o il reclamo al Garante con gli indirizzi (URL) e le schermate.');
  else if (dopo === 'reclamo') v('si', 'Puoi fare reclamo al Garante privacy', `${s.risposta === 'rifiuto' ? 'Ha rifiutato la tua richiesta' : s.risposta === 'parziale' ? 'La risposta non ti soddisfa' : 'Non ti ha risposto nei termini'}. Il reclamo è gratuito: la traccia è pronta qui sotto, da firmare. In alternativa puoi andare dal giudice, ma non tutti e due per lo stesso fatto.`);
  else if (dopo === 'attesa') v('forse', `Aspetta la risposta fino al ${lungo(tipo === 'cyberbullismo' ? aggiungiGiorni(data(s.data_richiesta), 2) : termine)}`, tipo === 'cyberbullismo' ? 'Il sito ha 24 ore per confermare e 48 per togliere i contenuti. Poi puoi rivolgerti al Garante.' : 'Ha un mese per risponderti. Se non risponde, dal giorno dopo puoi fare reclamo al Garante, con la traccia già pronta.');
  else if (dopo === 'ok') v('si', 'Richiesta accolta', 'Conserva la risposta. Se il problema torna, puoi fare reclamo al Garante.');
  else if (stato === 'libero') v('si', 'Se inquadra solo casa sua, non c\'è una richiesta da fare', R.video_domestico.testo);
  else if (s.caso === 'sanitari' && s.sanitari_cosa === 'fse') v('si', 'Il Fascicolo sanitario si gestisce dallo strumento sulla sanità', 'Lì trovi consenso, delega e oscuramento dei documenti, con i link del Fascicolo della tua Regione.');
  else if (tipo) {
    const quale = { telecamereVicino: 'Chiedi al vicino di spostare la telecamera', accesso: 'Chiedi di vedere i tuoi dati', rettifica: 'Chiedi di correggere i tuoi dati', cancellazione: 'Chiedi di cancellare i tuoi dati', opposizione: 'Opponiti all\'uso dei tuoi dati', limitazione: 'Chiedi di bloccare i tuoi dati', portabilita: 'Chiedi i tuoi dati per portarli altrove', deindicizzazione: 'Chiedi al motore di ricerca di togliere i risultati', telecamere: 'Chiedi le immagini e le regole delle telecamere', violazione: 'Chiedi cosa è successo ai tuoi dati', cyberbullismo: 'Chiedi la rimozione per cyberbullismo' }[tipo === 'telecamere' && s.tele_chi === 'vicino' ? 'telecamereVicino' : tipo];
    const tempo = tipo === 'cyberbullismo' ? 'Il sito ha 24 ore per confermare e 48 ore per togliere i contenuti; poi il Garante provvede entro 48 ore.' : 'Deve risponderti entro un mese (prorogabile di due, dicendotelo). Se non risponde: reclamo al Garante o ricorso al giudice, non tutti e due.';
    v('si', quale, `Il diritto: ${e.diritto.nome.toLowerCase()} (${e.diritto.articoli}${tipo === 'cyberbullismo' ? '' : ' del Regolamento UE 2016/679'}). ${tempo} La lettera è pronta qui sotto.`);
  } else v('dato', 'Mancano alcune risposte', 'Rispondi alle domande qui accanto per sapere quale strada seguire.');

  if (e.voci.some((x) => x.esito === 'dato') && e.verdetto.tono === 'si' && !e.voci.some((x) => x.esito === 'si' || x.esito === 'no')) e.verdetto = { ...e.verdetto, tono: 'dato' };
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

/** I casi in cui chiediamo chi ha i dati. */
function conChi(s) {
  return ['vedere', 'cancellare', 'correggere', 'opporsi', 'limitare', 'portare', 'sanitari', 'diffusi', 'violazione'].includes(s.caso);
}

// ---------- testo semplice ----------

const NOMI_DOC = {
  accesso: 'richiesta di accesso (art. 15)', rettifica: 'richiesta di rettifica (art. 16)', cancellazione: 'richiesta di cancellazione (art. 17)', opposizione: 'opposizione (art. 21)',
  limitazione: 'richiesta di limitazione (art. 18)', portabilita: 'richiesta di portabilità (art. 20)', deindicizzazione: 'richiesta di deindicizzazione al motore di ricerca (artt. 17 e 21)',
  telecamere: 'richiesta sulle telecamere (artt. 15, 17 e 21)', violazione: 'richiesta di informazioni sulla violazione dei dati (artt. 15 e 34)', cyberbullismo: 'istanza di oscuramento o rimozione (legge 71/2017, art. 2)',
  reclamo: 'traccia del reclamo al Garante privacy (art. 77 GDPR, artt. 140-bis-143 Codice privacy)',
};

/** L'esito di valutaPrivacy in testo semplice, per il server MCP e per chi copia. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.diritto) righe.push(`Diritto: ${esito.diritto.nome} (${esito.diritto.articoli}).`);
  if (esito.destinatario) righe.push(`A chi scrivere: ${esito.destinatario.chi}. ${esito.destinatario.come}`);
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  for (const r of esito.rimandi || []) righe.push(`Vedi «${r.titolo}» (${r.url}): ${r.testo}`);
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}${p.link ? ` (${p.link})` : ''}`));
  }
  if (esito.documenti?.length) righe.push(`Lettere pronte nello strumento: ${esito.documenti.map((d) => NOMI_DOC[d.tipo] || d.tipo).join('; ')}.`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale: decidono il Garante per la protezione dei dati personali o il giudice.');
  return righe.join('\n');
}
