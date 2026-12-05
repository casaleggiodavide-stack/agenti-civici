// I diciannove strumenti aggiunti a dicembre 2026, per il server MCP: pensione, IMU, bollette,
// disdette, affitto, condominio, fondi del PNRR, tasse, eletti, lavori in casa, disabilità,
// cartelle, sanità, eredità, voto, lavoro, banca, rischi del territorio, scuole.
// Ogni tool usa le funzioni pure dello strumento (regole, domande, documenti): niente regole
// copiate qui. Il nucleo (nucleo.js) passa schema() e testo() con aggiungiStrumenti().

import { readFileSync } from 'node:fs';
import { datePensione, testo as tPensione } from '../pensione/src/regole.js';
import { DOMANDE as D_PEN } from '../pensione/src/domande.js';
import { calcolaImu, testo as tImu, USI as USI_IMU, CATEGORIE as CAT_IMU } from '../imu/src/regole.js';
import { confronta as confrontaBollette, testo as tBollette, CAMBIO } from '../bollette/src/regole.js';
import { DOMANDE as D_BOL, profiloDa } from '../bollette/src/domande.js';
import COMUNI_BOLLETTE from '../bollette/src/dati/comuni.js';
import { valutaDisdetta, testo as tDisdetta } from '../disdette/src/regole.js';
import { DOMANDE as D_DIS, contratto as contrattoDis } from '../disdette/src/domande.js';
import { lettera as letteraDis, destinatario as destDis } from '../disdette/src/documento.js';
import { valutaAffitto, daRisposte as daRisposteAff, testo as tAffitto } from '../affitto/src/regole.js';
import { DOMANDE as D_AFF } from '../affitto/src/domande.js';
import { lettera as letteraAff } from '../affitto/src/documento.js';
import { valutaCondominio, testo as tCondominio } from '../condominio/src/regole.js';
import { DOMANDE as D_CON } from '../condominio/src/domande.js';
import { lettera as letteraCon, destinatario as destCon } from '../condominio/src/documento.js';
import { indicizza as indicizzaPnrr, cerca as cercaPnrr, progettiComune, testo as tPnrr } from '../progetti-comune/src/regole.js';
import { doveVanno, preparaComune, testo as tTasse } from '../tasse/src/regole.js';
import { DOMANDE as D_TAS, contribuente } from '../tasse/src/domande.js';
import { indicizza as indicizzaEletti, cerca as cercaEletti, rappresentanti, testo as tEletti } from '../eletti/src/regole.js';
import { calcolaDetrazione, testo as tLavoriCasa } from '../lavori-casa/src/regole.js';
import { DOMANDE as D_LAV_CASA, daRisposte as daRisposteLavori } from '../lavori-casa/src/domande.js';
import { valutaDisabilita, testo as tDisabilita } from '../disabilita/src/regole.js';
import { DOMANDE as D_DISAB } from '../disabilita/src/domande.js';
import { valutaCartella, testo as tCartella } from '../cartelle/src/regole.js';
import { DOMANDE as D_CAR } from '../cartelle/src/domande.js';
import { lettera as letteraCar, destinatario as destCar } from '../cartelle/src/documento.js';
import { valutaSanita, testo as tSanita } from '../sanita/src/regole.js';
import { DOMANDE as D_SAN } from '../sanita/src/domande.js';
import { lettera as letteraSan, destinatario as destSan } from '../sanita/src/documento.js';
import { valutaEredita, testo as tEredita } from '../eredita/src/regole.js';
import { DOMANDE as D_ERE, situazione as situazioneEredita } from '../eredita/src/domande.js';
import { lettera as letteraEre, TITOLI as TITOLI_ERE } from '../eredita/src/documento.js';
import { comeSiVota, testo as tVoto, cercaComune as cercaComuneVoto, comuneDaRiga } from '../voto/src/regole.js';
import { DOMANDE as D_VOTO, argomenti as argomentiVoto } from '../voto/src/domande.js';
import { valutaLavoro, testo as tLavoro } from '../lavoro/src/regole.js';
import { DOMANDE as D_LAVORO } from '../lavoro/src/domande.js';
import { lettera as letteraLavoro, destinatario as destLavoro } from '../lavoro/src/documento.js';
import { valutaBanca, testo as tBanca } from '../banca/src/regole.js';
import { DOMANDE as D_BAN } from '../banca/src/domande.js';
import { lettera as letteraBan, destinatario as destBan } from '../banca/src/documento.js';
import { indicizza as indicizzaRischi, cerca as cercaRischi, rischiComune, testo as tRischi } from '../rischi/src/regole.js';
import { indicizza as indicizzaScuole, cerca as cercaScuole, scuoleComune, scuola as scuolaSingola, eCodiceScuola, testo as tScuole } from '../scuole/src/regole.js';
import { cercaIn } from '../comune/schede.js';

const SITO = 'https://casaleggiodavide-stack.github.io/agenti-civici/';
const AVVERTENZA = 'Informazioni basate su norme e dati pubblici verificati a dicembre 2026: non è un parere legale né una consulenza. Decide sempre l\'ente, il giudice o il professionista competente.';

const json = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const memo = {};
const una = (k, f) => (memo[k] ??= f());
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const OGGI = { oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG, se diversa da oggi' } };
const DOVE = {
  comune: { type: 'string', description: 'Nome del Comune, es. «Treviso»' },
  provincia: { type: 'string', description: 'Sigla della provincia, se ci sono Comuni con lo stesso nome, es. «LE»' },
  istat: { type: 'string', description: 'Codice ISTAT del Comune a 6 cifre, in alternativa al nome' },
};
const DOC = { documento: { type: 'boolean', description: 'Se vero, restituisce anche il testo della lettera proposta, con i campi da completare tra [ ]' } };

/** Le URL delle fonti di un esito, qualunque forma abbiano (elenco o oggetto). */
function urlFonti(e) {
  const f = e?.fonti;
  const elenco = Array.isArray(f) ? f : f && typeof f === 'object' ? Object.values(f) : [];
  return [...new Set(elenco.map((x) => (typeof x === 'string' ? x : x?.url)).filter((u) => /^https?:/.test(u || '')))];
}

/** Testo, fonti, link allo strumento e avvertenza. */
function risposta(t, e, cartella, { avvertenza = true } = {}) {
  const righe = [t];
  const u = urlFonti(e);
  if (u.length) righe.push(`\nFonti: ${u.join(' ; ')}`);
  righe.push(`Strumento: ${SITO}${cartella}/`);
  if (avvertenza) righe.push(AVVERTENZA);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: e };
}
const errore = (t) => ({ isError: true, content: [{ type: 'text', text: t }] });

/**
 * Sceglie un Comune tra i candidati di una ricerca: se il nome è uguale per più province e la
 * provincia non è indicata, chiede di indicarla.
 */
function sceltaComune(trovati, comune, provincia, nome = (r) => r.nome) {
  if (!trovati.length) return { errore: `Nessun Comune trovato per «${comune}». Controlla come è scritto o aggiungi la sigla della provincia.` };
  const uguali = trovati.filter((r) => norm(nome(r)) === norm(nome(trovati[0])));
  if (!provincia && uguali.length > 1) return { errore: `Ci sono più Comuni di nome ${nome(trovati[0])}: ${uguali.map((r) => `${nome(r)} (${r.sigla})`).join('; ')}. Indica la provincia.` };
  return { riga: trovati[0] };
}
const domandaComune = ({ comune = '', provincia = '' }) => `${comune} ${provincia ? String(provincia).trim().toUpperCase() : ''}`.trim();

// ---------- pensione ----------

function rispostaPensione({ oggi, ...r } = {}) {
  const e = datePensione(r, oggi);
  return risposta(tPensione(e), e, 'pensione');
}

// ---------- IMU ----------

function comuneImu(nome, sigla) {
  const idx = una('imu-indice', () => {
    const d = json('../imu/dati/indice.json');
    d.righe = d.comuni.map(([cat, n, s, istat, anni]) => ({ cat, nome: n, sigla: s, istat, anni }));
    return d;
  });
  const q = String(nome || '').trim();
  if (/^[A-Z]\d{3}$/i.test(q)) return { idx, riga: idx.righe.find((r) => r.cat === q.toUpperCase()) };
  if (/^\d{6}$/.test(q)) return { idx, riga: idx.righe.find((r) => r.istat === q) };
  const righe = sigla ? idx.righe.filter((r) => r.sigla === String(sigla).toUpperCase()) : idx.righe;
  const s = sceltaComune(cercaIn(righe, q, { testoDi: (r) => r.nome, limite: 5 }), q, sigla);
  return { idx, ...s };
}

function rispostaImu({ anno = 2026, immobili = [], oggi } = {}) {
  if (!Array.isArray(immobili) || !immobili.length) return errore('Indica almeno un immobile, con il Comune in cui si trova, la categoria catastale, la rendita e l\'uso.');
  const comuni = {};
  let idx = null;
  const avvisi = [];
  const lista = immobili.map((im0) => {
    const { comune, provincia, ...im } = im0 || {};
    if (!comune) return im;
    const t = comuneImu(comune, provincia);
    idx = t.idx;
    if (!t.riga) { avvisi.push(t.errore || `Comune non trovato: ${comune}.`); return im; }
    const r = t.riga;
    const p = una('imu-' + r.sigla, () => { try { return json(`../imu/dati/p/${r.sigla}.json`); } catch { return { comuni: {} }; } });
    comuni[r.cat] = { nome: r.nome, sigla: r.sigla, anni: p.comuni?.[r.cat]?.anni || {} };
    return { ...im, comune: r.cat, sigla: r.sigla };
  });
  const e = calcolaImu(lista, { anno, comuni, anniDisponibili: idx?.anni || [2025, 2026], oggi });
  return risposta([...avvisi, tImu(e)].join('\n'), e, 'imu');
}

// ---------- bollette ----------

const comuniBollette = () => una('bol-comuni', () => COMUNI_BOLLETTE.map(([istat, nome, sigla, regione]) => ({ istat, nome, sigla, regione })));

function rispostaBollette({ comune, provincia, istat, ...r } = {}) {
  let c = null;
  if (istat) c = comuniBollette().find((x) => x.istat === istat);
  else if (comune) {
    const righe = provincia ? comuniBollette().filter((x) => x.sigla === String(provincia).toUpperCase()) : comuniBollette();
    const s = sceltaComune(cercaIn(righe, comune, { testoDi: (x) => x.nome, limite: 5 }), comune, provincia);
    if (s.errore) return errore(s.errore);
    c = s.riga;
  }
  if (!c) return errore('Indica il Comune dove arriva la fornitura: le offerte e le tariffe di rete dipendono dalla zona.');
  const forniture = r.fornitura === 'entrambe' ? ['luce', 'gas'] : [r.fornitura || 'luce'];
  const esiti = {};
  const testi = [`Fornitura a ${c.nome} (${c.sigla}).`];
  for (const f of forniture) {
    const offerte = una('bol-' + f, () => json(`../bollette/dati/${f}.json`));
    esiti[f] = confrontaBollette(profiloDa(r, f, c), offerte);
    testi.push('', tBollette(esiti[f], 3));
  }
  testi.push('', 'Come cambiare:', ...CAMBIO.map((p) => `- ${p.titolo}: ${p.testo}`));
  const fonti = [...new Set([...Object.values(esiti).flatMap((e) => urlFonti(e)), ...CAMBIO.map((p) => p.fonte?.url).filter(Boolean)])];
  return risposta(testi.join('\n'), { comune: c, ...esiti, fonti }, 'bollette');
}

// ---------- disdette, affitto, condominio ----------

function rispostaDisdetta({ documento, oggi, ...r } = {}) {
  const v = valutaDisdetta(contrattoDis(r), { oggi });
  let t = tDisdetta(v);
  if (documento && v.documento) {
    const d = destDis(r);
    t += `\n\n## Lettera${d.nome ? ` a ${d.nome}` : ''}\n${testoHtml(letteraDis(r, v))}`;
  }
  return risposta(t, v, 'disdette');
}

function rispostaAffitto({ documento, oggi, ...r } = {}) {
  const { situazione, contratto } = daRisposteAff(r);
  const e = valutaAffitto(situazione, contratto, { oggi });
  let t = tAffitto(e);
  if (documento && e.documento) {
    const html = letteraAff(r, contratto, e);
    if (html) t += `\n\n## Lettera\n${testoHtml(html)}`;
  }
  return risposta(t, e, 'affitto');
}

function rispostaCondominio({ documento, oggi, ...r } = {}) {
  const v = valutaCondominio(r, { oggi });
  let t = tCondominio(v);
  if (documento && v.documento) {
    const d = destCon(r, v);
    t += `\n\n## Lettera${d?.nome ? ` a ${d.nome}` : ''}\n${testoHtml(letteraCon(r, v))}`;
  }
  return risposta(t, v, 'condominio');
}

// ---------- fondi del PNRR del Comune ----------

function rispostaPnrr(args = {}) {
  const indice = una('pnrr', () => ({ ...indicizzaPnrr(json('../progetti-comune/dati/comuni.json')), province: {} }));
  let riga = args.istat ? indice.righe.find((r) => r.istat === args.istat) : null;
  if (!riga) {
    const s = sceltaComune(cercaPnrr(indice, domandaComune(args), 5), args.comune, args.provincia);
    if (s.errore) return errore(s.errore);
    riga = s.riga;
  }
  indice.province[riga.sigla] ||= (() => { try { return json(`../progetti-comune/dati/p/${riga.sigla}.json`); } catch { return null; } })();
  const s = progettiComune({ elenco: indice, province: indice.province }, riga.istat);
  return risposta(tPnrr(s), s, `progetti-comune`, { avvertenza: false });
}

// ---------- dove vanno le tasse ----------

function rispostaTasse({ comune, provincia, istat, ...r } = {}) {
  const stato = una('tasse-stato', () => json('../tasse/dati/stato.json'));
  let com = null;
  if (comune || istat) {
    const { comuni } = una('tasse-comuni', () => json('../tasse/dati/comuni.json'));
    let riga = istat ? comuni.find((c) => c[0] === istat) : null;
    if (!riga) {
      const righe = provincia ? comuni.filter((c) => c[2] === String(provincia).toUpperCase()) : comuni;
      const s = sceltaComune(cercaIn(righe, comune, { testoDi: (c) => c[1], limite: 5 }), comune, provincia, (c) => c[1]);
      if (s.errore) return errore(s.errore);
      riga = s.riga;
    }
    const scheda = una('tasse-' + riga[2], () => json(`../tasse/dati/p/${riga[2]}.json`))[riga[0]] || null;
    com = preparaComune(stato, riga, scheda);
  }
  const e = doveVanno(contribuente(r), stato.cofog, com);
  return risposta(tTasse(e), e, 'tasse');
}

// ---------- chi mi rappresenta ----------

function rispostaEletti(args = {}) {
  const indice = una('eletti', () => indicizzaEletti(json('../eletti/dati/comuni.json'), json('../eletti/dati/nazionale.json'), {}));
  let riga = args.istat ? indice.righe.find((r) => r.istat === args.istat) : null;
  if (!riga) {
    const s = sceltaComune(cercaEletti(indice, domandaComune(args), 5), args.comune, args.provincia);
    if (s.errore) return errore(s.errore);
    riga = s.riga;
  }
  indice.province[riga.sigla] ||= json(`../eletti/dati/p/${riga.sigla}.json`);
  const e = rappresentanti(indice, riga.istat);
  return risposta(tEletti(e), e, 'eletti', { avvertenza: false });
}

// ---------- lavori in casa, disabilità ----------

function rispostaLavoriCasa({ oggi, ...r } = {}) {
  const { lavori, opz } = daRisposteLavori(r);
  const e = calcolaDetrazione(lavori, { ...opz, oggi });
  return risposta(tLavoriCasa(e), e, 'lavori-casa');
}

function rispostaDisabilita({ oggi, ...r } = {}) {
  const v = valutaDisabilita(r, { oggi });
  return risposta(tDisabilita(v), v, 'disabilita');
}

// ---------- cartelle, sanità, eredità ----------

function rispostaCartella({ documento, tipo_lettera: tipo, oggi, ...r } = {}) {
  const v = valutaCartella(r, { oggi });
  let t = tCartella(v);
  if (documento && v.documenti?.length) {
    const scelto = v.documenti.find((x) => x.tipo === tipo) || v.documenti[0];
    const d = destCar(r, v, scelto.tipo);
    t += `\n\n## ${scelto.titolo}${d?.nome ? `, a ${d.nome}` : ''}\n${testoHtml(letteraCar(r, v, scelto.tipo))}`;
    if (v.documenti.length > 1) t += `\n\nAltre lettere possibili (tipo_lettera): ${v.documenti.map((x) => `${x.tipo} (${x.titolo})`).join('; ')}.`;
  }
  return risposta(t, v, 'cartelle');
}

function rispostaSanita({ ente_nome: nome, documento, oggi, ...r } = {}, { enti, cercaEnte } = {}) {
  if (nome && !r.ente && enti) {
    const t = cercaEnte(enti(), nome, 40);
    r.ente = t.find((x) => ['L7', 'L8'].includes(x.cat)) || t[0];
  }
  const v = valutaSanita(r, { oggi });
  let t = tSanita(v);
  if (documento && v.documento) {
    const d = destSan(r, v);
    t += `\n\n## Lettera${d?.nome ? ` a ${d.nome}` : ''}${d?.pec ? `, PEC ${d.pec}` : ''}\n${testoHtml(letteraSan(r, v))}`;
  }
  return risposta(t, v, 'sanita');
}

function rispostaEredita({ documento, tipo_lettera: tipo, oggi, ...r } = {}) {
  const v = valutaEredita(situazioneEredita(r), { oggi });
  let t = tEredita(v);
  if (documento && v.lettere?.length) {
    const scelta = v.lettere.includes(tipo) ? tipo : v.lettere[0];
    t += `\n\n## ${TITOLI_ERE[scelta]}\n${testoHtml(letteraEre(scelta, r))}`;
    if (v.lettere.length > 1) t += `\n\nAltre lettere possibili (tipo_lettera): ${v.lettere.map((x) => `${x} (${TITOLI_ERE[x]})`).join('; ')}.`;
  }
  return risposta(t, v, 'eredita');
}

// ---------- come si vota ----------

function rispostaVoto({ comune, provincia, istat, comune_domicilio: domicilio, provincia_domicilio: provDom, oggi, ...r } = {}) {
  const { comuni } = una('voto', () => json('../voto/dati/comuni.json'));
  const trova = (nome, prov, cod) => {
    if (cod) { const c = comuni.find((x) => x[0] === cod); return c ? { riga: comuneDaRiga(c) } : { errore: `Nessun Comune con codice ISTAT ${cod}.` }; }
    return sceltaComune(cercaComuneVoto(comuni, domandaComune({ comune: nome, provincia: prov }), 5), nome, prov);
  };
  if (comune || istat) {
    const s = trova(comune, provincia, istat);
    if (s.errore) return errore(s.errore);
    r.comune = s.riga;
  }
  if (domicilio) {
    const s = trova(domicilio, provDom);
    if (s.errore) return errore(s.errore);
    r.comune_domicilio = s.riga;
  }
  const { persona, elezione } = argomentiVoto(r);
  const v = comeSiVota(persona, elezione, { oggi });
  return risposta(tVoto(v), v, 'voto');
}

// ---------- lavoro, banca ----------

function rispostaLavoro({ documento, oggi, ...r } = {}) {
  const v = valutaLavoro(r, { oggi });
  let t = tLavoro(v);
  if (documento && v.documento) {
    const d = destLavoro(r);
    t += `\n\n## Lettera${d?.nome ? ` a ${d.nome}` : ''}${d?.pec ? `, PEC ${d.pec}` : ''}\n${testoHtml(letteraLavoro(r, v))}`;
  }
  return risposta(t, v, 'lavoro');
}

function rispostaBanca({ documento, oggi, ...r } = {}) {
  const v = valutaBanca(r, { oggi });
  let t = tBanca(v);
  if (documento && v.documento) {
    const d = destBan(r);
    t += `\n\n## Lettera${d?.nome ? ` a ${d.nome}` : ''}${d?.pec ? `, PEC ${d.pec}` : ''}\n${testoHtml(letteraBan(r, v))}`;
  }
  return risposta(t, v, 'banca');
}

// ---------- rischi del territorio, scuole ----------

function rispostaRischi(args = {}) {
  const indice = una('rischi', () => indicizzaRischi(json('../rischi/dati/comuni.json'), json('../rischi/dati/confronto.json'), {}));
  let riga = args.istat ? indice.righe.find((r) => r.istat === String(args.istat).padStart(6, '0')) : null;
  if (!riga) {
    const s = sceltaComune(cercaRischi(indice, domandaComune(args), 5), args.comune, args.provincia);
    if (s.errore) return errore(s.errore);
    riga = s.riga;
  }
  indice.province[riga.sigla] ||= json(`../rischi/dati/p/${riga.sigla}.json`);
  const e = rischiComune(indice, riga.istat);
  return risposta(tRischi(e), e, 'rischi', { avvertenza: false });
}

function rispostaScuole({ codice_scuola: codice, ...args } = {}) {
  const elenco = una('scuole', () => indicizzaScuole(json('../scuole/dati/comuni.json')));
  const prov = (sigla) => (['TN', 'BZ'].includes(sigla) ? null : una('scuole-' + sigla, () => { try { return json(`../scuole/dati/p/${sigla}.json`); } catch { return null; } }));
  let e;
  if (codice) {
    if (!eCodiceScuola(String(codice).toUpperCase())) return errore('Il codice meccanografico ha 10 caratteri: 4 lettere e 6 tra lettere e cifre, per esempio RMIC8DZ00R.');
    const scuole = una('scuole-indice', () => json('../scuole/dati/scuole.json'));
    const riga = (scuole.scuole || scuole).find((x) => x[0] === String(codice).toUpperCase());
    const istat = riga?.[2];
    const voce = istat && elenco.righe.find((r) => r.istat === istat);
    const p = voce ? prov(voce.sigla) : null;
    e = scuolaSingola({ elenco, province: p ? { [voce.sigla]: p } : {}, scuole }, codice);
  } else {
    let riga = args.istat ? elenco.righe.find((r) => r.istat === args.istat) : null;
    if (!riga) {
      const s = sceltaComune(cercaScuole(elenco, domandaComune(args), 5), args.comune, args.provincia);
      if (s.errore) return errore(s.errore);
      riga = s.riga;
    }
    const p = prov(riga.sigla);
    e = scuoleComune({ elenco, province: p ? { [riga.sigla]: p } : {} }, riga.istat);
  }
  // per un Comune grande l'esito intero pesa centinaia di KB: all'assistente bastano i primi edifici
  const leggero = e?.edifici?.length > 8 ? { ...e, edifici: e.edifici.slice(0, 8), edificiTotali: e.edifici.length } : e;
  return risposta(tScuole(e, { edifici: 8 }), leggero, 'scuole', { avvertenza: false });
}

// ---------- definizioni ----------

let testoHtml = (h) => h;

/**
 * Aggiunge i diciannove tool al server. schema() e testo() vengono dal nucleo; enti e cercaEnte
 * servono alla sanità per trovare l'azienda sanitaria in IndicePA.
 */
export function aggiungiStrumenti({ schema, testo, enti, cercaEnte }) {
  testoHtml = testo;
  const s = (domande, extra = {}, required) => ({ ...schema(domande, extra), ...(required ? { required } : {}) });
  const immobile = {
    type: 'object',
    properties: {
      comune: { type: 'string', description: 'Comune dove si trova l\'immobile (nome, codice catastale come L219 o codice ISTAT)' },
      provincia: { type: 'string', description: 'Sigla della provincia, se il nome del Comune è ambiguo' },
      tipo: { type: 'string', enum: ['fabbricato', 'terreno', 'area'] },
      categoria: { type: 'string', enum: Object.keys(CAT_IMU), description: 'Categoria catastale, es. A/2, C/6' },
      rendita: { type: 'number', description: 'Rendita catastale non rivalutata, dalla visura' },
      reddito_dominicale: { type: 'number', description: 'Per i terreni agricoli' },
      valore_venale: { type: 'number', description: 'Per le aree fabbricabili: valore di mercato al 1° gennaio' },
      uso: { type: 'string', enum: USI_IMU.map((u) => u[0]), description: USI_IMU.map((u) => `${u[0]}: ${u[1]}`).join('; ') },
      comodato_requisiti: { type: 'boolean', description: 'Per il comodato a figli o genitori: ha tutti i requisiti di legge?' },
      abitanti: { type: 'number', description: 'Per A/1, A/8, A/9 abitazione principale: quanti proprietari ci abitano' },
      coltivatore: { type: 'boolean' }, storico: { type: 'boolean' }, inagibile: { type: 'boolean' },
      quota: { type: 'number', description: 'Quota di possesso in percento (100 se tutto tuo)' },
      dal: { type: 'string', description: 'Possesso dal (AAAA-MM-GG), se iniziato durante l\'anno' },
      al: { type: 'string', description: 'Possesso fino al (AAAA-MM-GG), se finito durante l\'anno' },
    },
    required: ['comune'],
  };

  const tools = [
    { name: 'quando_pensione', title: 'Quando vado in pensione', description: 'Pensione: dalle date di nascita e dai contributi calcola le date della pensione di vecchiaia, anticipata e delle uscite per categorie (lavori gravosi e usuranti, precoci, invalidità, caregiver, disoccupati), con gli adeguamenti alla speranza di vita, le finestre e le regole 2026-2027 (legge Fornero e successive). Non calcola l\'importo dell\'assegno: per quello serve l\'estratto conto INPS.', inputSchema: s(D_PEN, OGGI) },
    { name: 'calcola_imu', title: 'Quanto pago di IMU', description: 'IMU: per uno o più immobili calcola la base imponibile (rendita rivalutata del 5% per il moltiplicatore della categoria), l\'aliquota deliberata dal Comune nel prospetto del Ministero dell\'Economia per l\'anno, esenzioni (abitazione principale non di lusso), riduzioni (comodato, canone concordato, inagibili, storici), acconto e saldo con le righe del modello F24 (codice ente e tributo). Le aliquote vengono dal Portale del federalismo fiscale.', inputSchema: { type: 'object', properties: { anno: { type: 'number', description: 'Anno d\'imposta, 2025 o 2026' }, immobili: { type: 'array', items: immobile }, ...OGGI }, required: ['immobili'] } },
    { name: 'confronta_bollette', title: 'Bollette: l\'offerta che conviene', description: 'Bollette di luce e gas di casa: confronta le offerte del mercato libero pubblicate sul Portale Offerte di ARERA per il profilo di consumo indicato, con la spesa annua stimata secondo le regole del Portale (trasporto, oneri, accise, IVA), il risparmio rispetto a quanto si paga oggi, i passi per cambiare venditore. Le variabili sono stimate con l\'ultimo valore del PUN o del PSV. Il Comune serve per le tariffe di rete e le offerte valide in zona.', inputSchema: s(D_BOL, DOVE, ['fornitura']) },
    { name: 'disdetta_contratto', title: 'Disdire un contratto', description: 'Disdette e recesso da contratti di telefono e internet, luce e gas, pay TV, palestre, assicurazioni e altri servizi: termini di preavviso, costi di uscita ammessi (Codice delle comunicazioni elettroniche, legge Bersani, Codice del consumo, regole ARERA e IVASS), giorni di ripensamento, rinnovi taciti, rate dei telefoni; prepara la lettera di disdetta o di recesso.', inputSchema: s(D_DIS, { ...DOC, ...OGGI }) },
    { name: 'affitto_casa', title: 'Affitto di casa', description: 'Affitto di un\'abitazione per inquilino e proprietario: durata e rinnovo dei contratti (4+4, 3+2, transitori, studenti), disdetta e recesso con i termini, deposito cauzionale e interessi legali, aggiornamento ISTAT del canone, spese e riparazioni, registrazione e cedolare secca, sfratto; prepara la lettera (recesso, disdetta, restituzione del deposito, richiesta di riparazione…).', inputSchema: s(D_AFF, { ...DOC, ...OGGI }) },
    { name: 'condominio', title: 'Il condominio', description: 'Condominio (codice civile, artt. 1117-1139): maggioranze delle delibere in prima e seconda convocazione, termine di 30 giorni per impugnare con la mediazione obbligatoria, diritto di vedere i documenti, convocazione dell\'assemblea, revoca dell\'amministratore, spese e morosità; prepara la lettera all\'amministratore o l\'avviso di convocazione.', inputSchema: s(D_CON, { ...DOC, ...OGGI }) },
    { name: 'progetti_pnrr_comune', title: 'I progetti del PNRR nel mio Comune', description: 'I progetti finanziati dal PNRR e dagli altri fondi europei localizzati in un Comune italiano (open data Italia Domani, sistema ReGiS): numero, valore, temi (missioni), chi li realizza, stato di avanzamento, progetti oltre la data di fine prevista, fondi europei per abitante confrontati con la mediana dei Comuni della stessa grandezza.', inputSchema: { type: 'object', properties: DOVE } },
    { name: 'dove_vanno_le_tasse', title: 'Dove vanno le mie tasse', description: 'Stima dell\'IRPEF 2026 e delle addizionali regionale e comunale (aliquote del Comune indicato) per dipendenti, pensionati e autonomi, oppure dai dati della Certificazione Unica; poi la divisione per funzioni della spesa pubblica (classificazione COFOG di ISTAT: sanità, pensioni, scuola, interessi sul debito…) e, per l\'addizionale comunale, la spesa del Comune dal suo rendiconto. È una ripartizione proporzionale illustrativa, non un vincolo di destinazione.', inputSchema: s(D_TAS, DOVE) },
    { name: 'chi_mi_rappresenta', title: 'Chi mi rappresenta', description: 'Chi rappresenta chi vive in un Comune italiano: sindaco, giunta e consiglio comunale (o la gestione commissariale), presidente e consiglio regionale, eletti in Parlamento nei collegi del territorio, eletti italiani al Parlamento europeo, con PEC e siti degli enti, quando si vota e come farsi sentire (petizioni, interrogazioni tramite consiglieri, iniziative popolari). Dati dall\'Anagrafe degli amministratori del Ministero dell\'Interno, Camera, Senato e Parlamento europeo. Non indica liste né partiti.', inputSchema: { type: 'object', properties: DOVE } },
    { name: 'detrazioni_lavori_casa', title: 'Lavori in casa: quanto detrai', description: 'Detrazioni fiscali per i lavori in casa 2025-2027 (testi vigenti): ristrutturazione, ecobonus, sismabonus, bonus mobili, barriere architettoniche, superbonus residuo; aliquote per anno e per abitazione principale, tetti di spesa, dieci rate annuali, limite per i redditi sopra 75.000 euro, documenti, bonifico parlante e comunicazione all\'ENEA. La legge di bilancio 2027 può cambiare le aliquote dal 1° gennaio.', inputSchema: s(D_LAV_CASA, OGGI) },
    { name: 'disabilita_diritti', title: 'Disabilità: permessi e agevolazioni', description: 'Disabilità e invalidità: fase della riforma (d.lgs. 62/2024) nella provincia indicata e procedura di riconoscimento, prestazioni economiche INPS con gli importi 2026 (pensione di invalidità, assegno, indennità di accompagnamento e di frequenza), permessi e congedi della legge 104 per lavoratori e familiari, agevolazioni per l\'auto (IVA al 4%, detrazione del 19%, esenzione dal bollo), contrassegno, scuola, scadenze.', inputSchema: s(D_DISAB, OGGI) },
    { name: 'cartella_esattoriale', title: 'Una cartella o un avviso da pagare', description: 'Cartelle esattoriali, avvisi di accertamento, avvisi di addebito INPS, ingiunzioni e avvisi dei Comuni: termini per pagare e per fare ricorso (commissione tributaria, giudice di pace, tribunale), prescrizione per tipo di tributo, decadenza, rate (fino a 84-120 per la Riscossione, regole degli enti locali), sospensione della riscossione in autotutela; prepara la richiesta di sospensione, di rateizzazione o l\'istanza di autotutela. Il campo tipo_lettera sceglie tra le lettere proposte.', inputSchema: s(D_CAR, { ...DOC, tipo_lettera: { type: 'string', description: 'Tipo della lettera tra quelle proposte dall\'esito' }, ...OGGI }) },
    { name: 'diritti_sanita', title: 'Sanità: i tuoi diritti', description: 'Diritti nel servizio sanitario: copia della cartella clinica (entro 7 giorni, legge 24/2017), Fascicolo sanitario elettronico e deleghe, scelta e cambio del medico e del pediatra, reclamo all\'URP (risposta in 15 giorni), consenso informato e disposizioni anticipate di trattamento (DAT), cure in un altro Paese dell\'Unione; prepara la richiesta, il reclamo o il modulo delle DAT. L\'azienda sanitaria si indica con ente_nome.', inputSchema: s(D_SAN, { ente_nome: { type: 'string', description: 'Nome dell\'azienda sanitaria o dell\'ospedale, es. «ASL Bari»' }, ...DOC, ...OGGI }) },
    { name: 'eredita', title: 'Un\'eredità: cosa fare e entro quando', description: 'Successione: scadenze (inventario in 3 mesi se si è in possesso dei beni, dichiarazione di successione in 12 mesi, accettazione o rinuncia entro 10 anni), quote degli eredi senza testamento e legittima, accettazione con beneficio d\'inventario, stima delle imposte di successione, ipotecaria e catastale con franchigie, documenti; prepara le lettere a banche ed enti. Il campo tipo_lettera sceglie tra le lettere proposte.', inputSchema: s(D_ERE, { ...DOC, tipo_lettera: { type: 'string', description: 'Tipo della lettera tra quelle proposte dall\'esito' }, ...OGGI }) },
    { name: 'come_si_vota', title: 'Come si vota', description: 'Come si vota in Italia per comunali, regionali, politiche, europee e referendum: requisiti, tessera elettorale e duplicato, voto fuori sede per studio, lavoro e cure (legge 180/2026, domanda al Comune), voto dall\'estero (AIRE e temporanei), voto a domicilio e in ospedale, accompagnatore in cabina, seggi senza barriere; con l\'ufficio elettorale del Comune e le scadenze. Il Comune di iscrizione si indica con comune, quello dove si abita per studio o lavoro con comune_domicilio.', inputSchema: s(D_VOTO, { ...DOVE, comune_domicilio: { type: 'string', description: 'Comune dove abiti per studio, lavoro o cure (per il voto fuori sede)' }, provincia_domicilio: { type: 'string', description: 'Sigla della provincia del Comune di domicilio, se ambiguo' }, ...OGGI }) },
    { name: 'diritti_lavoro', title: 'Lavoro: i tuoi diritti', description: 'Diritti di chi lavora come dipendente: licenziamento (impugnazione in 60 giorni, ricorso in 180, tutele crescenti), dimissioni telematiche e per giusta causa, contestazione disciplinare, contratti a termine e causali, TFR e anticipi, stipendi non pagati, ferie, Ispettorato territoriale del lavoro competente con la PEC; prepara la lettera (impugnazione, giustificazioni, diffida, richiesta di anticipo del TFR).', inputSchema: s(D_LAVORO, { ...DOC, ...OGGI }) },
    { name: 'problemi_banca', title: 'Problemi con la banca', description: 'Problemi con banche e intermediari: reclamo e ricorso all\'Arbitro Bancario Finanziario (termini e costo), conto di base gratuito per ISEE bassi e pensionati, trasferimento del conto e portabilità, estinzione anticipata e surroga del mutuo (Testo unico bancario), modifiche unilaterali delle condizioni, segnalazioni alla Centrale dei rischi e nei sistemi di informazioni creditizie, tassi soglia dell\'usura; prepara la lettera alla banca.', inputSchema: s(D_BAN, { ...DOC, ...OGGI }) },
    { name: 'rischi_territorio', title: 'I rischi del mio territorio', description: 'Rischi naturali di un Comune italiano da dati ufficiali aperti: zona sismica (classificazione regionale, Dipartimento della Protezione Civile), popolazione, edifici e beni culturali in aree a pericolosità da frana e allagabili (indicatori ISPRA), zone rosse dei vulcani, confronto con la mediana dei Comuni simili, cosa fare e piano comunale di protezione civile.', inputSchema: { type: 'object', properties: DOVE } },
    { name: 'scuole_comune', title: 'Le scuole del mio Comune', description: 'Edifici delle scuole statali di un Comune (Anagrafe dell\'edilizia scolastica del Ministero dell\'Istruzione e del Merito): agibilità, certificato o SCIA antincendio, collaudo statico, verifiche di vulnerabilità sismica, alunni, confronto con la mediana della provincia, chi è il proprietario responsabile, cosa chiedere con l\'accesso agli atti e le scadenze antincendio. Si cerca per Comune o per codice meccanografico della scuola. Un dato mancante può essere un ritardo della banca dati, non un illecito.', inputSchema: { type: 'object', properties: { ...DOVE, codice_scuola: { type: 'string', description: 'Codice meccanografico della scuola, es. RMIC8DZ00R, in alternativa al Comune' } } } },
  ];

  const gestori = {
    quando_pensione: rispostaPensione, calcola_imu: rispostaImu, confronta_bollette: rispostaBollette, disdetta_contratto: rispostaDisdetta,
    affitto_casa: rispostaAffitto, condominio: rispostaCondominio, progetti_pnrr_comune: rispostaPnrr, dove_vanno_le_tasse: rispostaTasse,
    chi_mi_rappresenta: rispostaEletti, detrazioni_lavori_casa: rispostaLavoriCasa, disabilita_diritti: rispostaDisabilita,
    cartella_esattoriale: rispostaCartella, diritti_sanita: (a) => rispostaSanita(a, { enti, cercaEnte }), eredita: rispostaEredita,
    come_si_vota: rispostaVoto, diritti_lavoro: rispostaLavoro, problemi_banca: rispostaBanca, rischi_territorio: rispostaRischi, scuole_comune: rispostaScuole,
  };
  return { tools, gestori };
}

/** Le schede degli strumenti per search e fetch: [cartella, titolo, testo]. */
export const SCHEDE_STRUMENTI = [
  ['pensione', 'Quando vado in pensione', 'Date della pensione di vecchiaia, anticipata e delle uscite per categorie, con adeguamenti alla speranza di vita e finestre. Strumento: quando_pensione.'],
  ['imu', 'Quanto pago di IMU', 'IMU per immobile con le aliquote deliberate da ogni Comune (prospetti del Ministero dell\'Economia), esenzioni, riduzioni, acconto e saldo, righe del modello F24. Strumento: calcola_imu.'],
  ['bollette', 'Bollette: l\'offerta che conviene', 'Confronto delle offerte di luce e gas del Portale Offerte di ARERA per il tuo consumo, risparmio stimato e come cambiare venditore. Strumento: confronta_bollette.'],
  ['disdette', 'Disdire un contratto', 'Disdetta e recesso da telefono, internet, luce, gas, pay TV, palestre e assicurazioni: preavvisi, costi di uscita ammessi, rinnovi taciti, lettera pronta. Strumento: disdetta_contratto.'],
  ['affitto', 'Affitto di casa', 'Durata, disdetta e recesso, deposito cauzionale, aggiornamento ISTAT, spese e riparazioni, registrazione e cedolare secca, lettere per inquilino e proprietario. Strumento: affitto_casa.'],
  ['condominio', 'Il condominio', 'Maggioranze dell\'assemblea, impugnazione delle delibere in 30 giorni, documenti, convocazione, amministratore, spese; lettere pronte. Strumento: condominio.'],
  ['progetti-comune', 'I progetti del PNRR nel mio Comune', 'Progetti del PNRR e dei fondi europei nel Comune: valore, temi, stato, chi li realizza, confronto per abitante con i Comuni simili (Italia Domani, ReGiS). Strumento: progetti_pnrr_comune.'],
  ['tasse', 'Dove vanno le mie tasse', 'Stima di IRPEF e addizionali 2026 e loro ripartizione per funzioni della spesa pubblica (COFOG ISTAT) e nel bilancio del Comune. Strumento: dove_vanno_le_tasse.'],
  ['eletti', 'Chi mi rappresenta', 'Sindaco, giunta e consiglio comunale, Regione, eletti in Parlamento e al Parlamento europeo per il tuo Comune, con PEC e come farsi sentire. Strumento: chi_mi_rappresenta.'],
  ['lavori-casa', 'Lavori in casa: quanto detrai', 'Detrazioni 2025-2027 per ristrutturazione, ecobonus, sismabonus, mobili e barriere: aliquote, tetti, rate, limiti di reddito, documenti ed ENEA. Strumento: detrazioni_lavori_casa.'],
  ['disabilita', 'Disabilità: permessi e agevolazioni', 'Riforma della disabilità per provincia, prestazioni INPS 2026, permessi 104, auto, contrassegno e scuola. Strumento: disabilita_diritti.'],
  ['cartelle', 'Una cartella o un avviso da pagare', 'Termini per pagare e contestare, prescrizione, rate, sospensione della riscossione e lettere per cartelle, avvisi INPS e atti dei Comuni. Strumento: cartella_esattoriale.'],
  ['sanita', 'Sanità: i tuoi diritti', 'Cartella clinica in 7 giorni, Fascicolo sanitario, medico e pediatra, reclami, DAT e cure nell\'Unione europea. Strumento: diritti_sanita.'],
  ['eredita', 'Un\'eredità: cosa fare e entro quando', 'Scadenze di 3 mesi, 12 mesi e 10 anni, rinuncia, quote e legittima, stima delle imposte di successione, lettere a banche ed enti. Strumento: eredita.'],
  ['voto', 'Come si vota', 'Tessera elettorale, voto fuori sede (legge 180/2026), dall\'estero, a domicilio, in ospedale e con accompagnatore. Strumento: come_si_vota.'],
  ['lavoro', 'Lavoro: i tuoi diritti', 'Licenziamento (60 e 180 giorni), dimissioni, contestazioni disciplinari, contratti a termine, TFR, stipendi, Ispettorato con la PEC. Strumento: diritti_lavoro.'],
  ['banca', 'Problemi con la banca', 'Arbitro Bancario Finanziario, conto di base gratuito, trasferimento del conto, mutuo, Centrale dei rischi, tassi soglia. Strumento: problemi_banca.'],
  ['rischi', 'I rischi del mio territorio', 'Zona sismica, frane, alluvioni e zone rosse dei vulcani per ogni Comune, con il confronto e cosa fare. Strumento: rischi_territorio.'],
  ['scuole', 'Le scuole del mio Comune', 'Agibilità, antincendio e collaudo statico degli edifici scolastici statali, con la richiesta di accesso pronta. Strumento: scuole_comune.'],
];
