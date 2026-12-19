#!/usr/bin/env python3
"""Cento euro di tasse: prepara giochi/cento-euro/src/dati.js dai dati aperti Eurostat.

Fonti (licenza CC BY 4.0, API ufficiale; robots.txt di ec.europa.eu letto prima di ogni scarico):
  gov_10a_exp   spesa delle Amministrazioni pubbliche (S13) per funzione COFOG, milioni di euro, totale uscite (TE).
                I dati dell'Italia sono quelli che l'ISTAT trasmette a Eurostat, gli stessi dello strumento tasse/.
  demo_gind     popolazione media dell'anno (AVG), per gli euro a testa.

Otto voci, una per braccio del Polpo: GF10, GF07, GF09, GF0107, GF02, GF03, GF04 e «il resto»
(GF01 meno GF0107, GF05, GF06, GF08). La somma è il totale: niente resta fuori.

Uso: python3 -I -B scripts/giochi-cento-euro-dati.py [--scarica]
  senza --scarica usa i grezzi già in ~/dati-civici/giochi-cento-euro/
"""
import json
import os
import sys
import time
import urllib.request
import urllib.robotparser

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/giochi-cento-euro')
USCITA = os.path.join(REPO, 'giochi', 'cento-euro', 'src', 'dati.js')
UA = 'PolpoCivico/1.0 (strumenti civici)'
AGENTI_IA = [r.strip() for r in open(os.path.expanduser('~/dati-civici/agenti-ia.txt'), encoding='utf-8') if r.strip()] if os.path.exists(os.path.expanduser('~/dati-civici/agenti-ia.txt')) else []
API = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data'
FILE = {
    'it-tutto.json': f'{API}/gov_10a_exp?format=JSON&lang=en&geo=IT&geo=EU27_2020&sector=S13&na_item=TE&unit=MIO_EUR',
    'paesi.json': f'{API}/gov_10a_exp?format=JSON&lang=en&sector=S13&na_item=TE&unit=MIO_EUR&sinceTimePeriod=2021',
    'popolazione.json': f'{API}/demo_gind?format=JSON&lang=en&indic_de=AVG',
}

# chiave, nome, nome corto, icona, cosa c'è dentro, codici COFOG (con il meno: da togliere)
VOCI = [
    ('protezione', 'Pensioni e protezione sociale', 'Pensioni e sociale', '🧓', 'Pensioni di vecchiaia e ai superstiti, invalidità, famiglie, disoccupazione, povertà', ['GF10']),
    ('sanita', 'Sanità', 'Sanità', '🏥', 'Ospedali, medici di base e specialisti, farmaci, prevenzione', ['GF07']),
    ('istruzione', 'Istruzione', 'Istruzione', '🎒', 'Scuole di ogni grado, università, servizi per gli studenti', ['GF09']),
    ('interessi', 'Interessi sul debito pubblico', 'Interessi sul debito', '🏦', 'Interessi pagati su titoli di Stato e prestiti', ['GF0107']),
    ('difesa', 'Difesa', 'Difesa', '🪖', 'Forze armate, difesa civile, aiuti militari', ['GF02']),
    ('ordine', 'Ordine pubblico e sicurezza', 'Ordine pubblico', '🚒', 'Polizia, vigili del fuoco, tribunali, carceri', ['GF03']),
    ('economia', 'Economia e trasporti', 'Economia, trasporti', '🚆', 'Strade, ferrovie, trasporto pubblico, lavoro e imprese, energia, agricoltura', ['GF04']),
    ('resto', 'Tutto il resto', 'Il resto', '🏛️', 'Organi di governo e uffici, ricerca di base, ambiente e rifiuti, case e territorio, cultura e sport', ['GF01', '-GF0107', 'GF05', 'GF06', 'GF08']),
]

# il dettaglio: cosa c'è dentro una voce (solo Italia, ultimo anno)
DETTAGLI = [
    ('sanita', 'Dentro la sanità', [
        ('ospedali', 'Ospedali', 'Ospedali', '🏥', 'Ricoveri e cure in ospedale', ['GF0703']),
        ('ambulatori', 'Medici e ambulatori', 'Medici, ambulatori', '🧑‍⚕️', 'Cure senza ricovero: medici di base, specialisti, dentisti, esami', ['GF0702']),
        ('farmaci', 'Farmaci e apparecchi', 'Farmaci, apparecchi', '💊', 'Medicine, protesi e apparecchi dati ai pazienti fuori dall\'ospedale', ['GF0701']),
        ('prevenzione', 'Prevenzione', 'Prevenzione', '💉', 'Servizi di sanità pubblica: vaccinazioni, controlli, prevenzione', ['GF0704']),
        ('altro', 'Ricerca e altro', 'Ricerca e altro', '🔬', 'Ricerca sanitaria e spese non divise', ['GF0705', 'GF0706'])]),
    ('protezione', 'Dentro la protezione sociale', [
        ('vecchiaia', 'Vecchiaia', 'Vecchiaia', '🧓', 'Soprattutto pensioni di vecchiaia e anticipate', ['GF1002']),
        ('superstiti', 'Superstiti', 'Superstiti', '👵', 'Pensioni ai familiari di chi è morto, come la reversibilità', ['GF1003']),
        ('invalidita', 'Malattia e invalidità', 'Malattia, invalidità', '🤒', 'Prestazioni per chi è malato o invalido', ['GF1001']),
        ('famiglia', 'Famiglia e figli', 'Famiglia e figli', '👶', 'Assegni e servizi per famiglie e bambini', ['GF1004']),
        ('disoccupazione', 'Disoccupazione', 'Disoccupazione', '📋', 'Indennità e sostegni a chi ha perso il lavoro', ['GF1005']),
        ('altro', 'Povertà, casa e altro', 'Povertà, casa, altro', '🏠', 'Aiuti contro la povertà, per l\'affitto, ricerca e spese non divise', ['GF1006', 'GF1007', 'GF1008', 'GF1009'])]),
    ('istruzione', 'Dentro l\'istruzione', [
        ('primaria', 'Infanzia e primaria', 'Infanzia, primaria', '🧒', 'Scuola dell\'infanzia e scuola primaria', ['GF0901']),
        ('secondaria', 'Medie e superiori', 'Medie e superiori', '🎒', 'Scuola secondaria di primo e di secondo grado', ['GF0902']),
        ('universita', 'Università', 'Università', '🎓', 'Istruzione superiore dopo il diploma', ['GF0904']),
        ('servizi', 'Mense, trasporto e aiuti', 'Mense, trasporto', '🚌', 'Servizi ausiliari: trasporto, mensa, alloggio per gli studenti', ['GF0906']),
        ('altro', 'Corsi, ricerca e altro', 'Corsi, ricerca, altro', '📎', 'Corsi dopo il diploma non universitari, altra formazione, ricerca', ['GF0903', 'GF0905', 'GF0907', 'GF0908'])]),
    ('economia', 'Dentro economia e trasporti', [
        ('trasporti', 'Trasporti', 'Trasporti', '🚆', 'Strade, ferrovie, trasporto pubblico, porti e aeroporti', ['GF0405']),
        ('lavoro', 'Lavoro e commercio', 'Lavoro, commercio', '💼', 'Affari economici generali, commerciali e del lavoro', ['GF0401']),
        ('energia', 'Energia', 'Energia', '⚡', 'Combustibili ed energia', ['GF0403']),
        ('industria', 'Industria e costruzioni', 'Industria, edilizia', '🏭', 'Attività manifatturiere, estrattive e costruzioni', ['GF0404']),
        ('agricoltura', 'Agricoltura e pesca', 'Agricoltura, pesca', '🌾', 'Agricoltura, foreste, pesca e caccia', ['GF0402']),
        ('ricerca', 'Ricerca applicata', 'Ricerca applicata', '🔬', 'Ricerca e sviluppo per le attività economiche', ['GF0408']),
        ('altro', 'Comunicazioni e altro', 'Comunicazioni, altro', '📡', 'Comunicazioni, altri settori (come turismo e distribuzione) e spese non divise', ['GF0406', 'GF0407', 'GF0409'])]),
    ('resto', 'Dentro «tutto il resto»', [
        ('governo', 'Governo, fisco ed esteri', 'Governo, fisco, esteri', '🏛️', 'Organi esecutivi e legislativi, uffici finanziari e fiscali, affari esteri', ['GF0101']),
        ('generali', 'Servizi generali', 'Servizi generali', '🗂️', 'Personale, programmazione, statistica, acquisti ed edifici comuni degli uffici', ['GF0103']),
        ('ambiente', 'Ambiente', 'Ambiente', '♻️', 'Rifiuti, acque reflue, inquinamento, tutela della natura', ['GF05']),
        ('cultura', 'Cultura, sport e tempo libero', 'Cultura e sport', '🎭', 'Musei, biblioteche, spettacolo, sport, radio e televisione pubbliche', ['GF08']),
        ('casa', 'Abitazioni e territorio', 'Case e territorio', '🏘️', 'Edilizia abitativa, sviluppo del territorio, acquedotti, illuminazione pubblica', ['GF06']),
        ('ricerca', 'Ricerca di base', 'Ricerca di base', '🔭', 'Ricerca di base, per esempio nelle università e negli enti pubblici', ['GF0104']),
        ('altro', 'Aiuti allo sviluppo e altro', 'Aiuti estero, altro', '🌍', 'Aiuti economici internazionali, altra ricerca e spese non divise', ['GF0102', 'GF0105', 'GF0106', 'GF0108'])]),
]

PAESI = {  # codice Eurostat: nome, «in ...», bandierina
    'BE': ('Belgio', 'in Belgio'), 'BG': ('Bulgaria', 'in Bulgaria'), 'CZ': ('Cechia', 'in Cechia'), 'DK': ('Danimarca', 'in Danimarca'),
    'DE': ('Germania', 'in Germania'), 'EE': ('Estonia', 'in Estonia'), 'IE': ('Irlanda', 'in Irlanda'), 'EL': ('Grecia', 'in Grecia'),
    'ES': ('Spagna', 'in Spagna'), 'FR': ('Francia', 'in Francia'), 'HR': ('Croazia', 'in Croazia'), 'CY': ('Cipro', 'a Cipro'),
    'LV': ('Lettonia', 'in Lettonia'), 'LT': ('Lituania', 'in Lituania'), 'LU': ('Lussemburgo', 'in Lussemburgo'), 'HU': ('Ungheria', 'in Ungheria'),
    'MT': ('Malta', 'a Malta'), 'NL': ('Paesi Bassi', 'nei Paesi Bassi'), 'AT': ('Austria', 'in Austria'), 'PL': ('Polonia', 'in Polonia'),
    'PT': ('Portogallo', 'in Portogallo'), 'RO': ('Romania', 'in Romania'), 'SI': ('Slovenia', 'in Slovenia'), 'SK': ('Slovacchia', 'in Slovacchia'),
    'FI': ('Finlandia', 'in Finlandia'), 'SE': ('Svezia', 'in Svezia'),
}


def scarica():
    os.makedirs(GREZZI, exist_ok=True)
    chiedi = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=90).read()
    robots = chiedi('https://ec.europa.eu/robots.txt').decode('utf-8', 'replace')
    rp = urllib.robotparser.RobotFileParser()
    rp.parse(robots.splitlines())
    for u in FILE.values():
        for agente in [UA, *AGENTI_IA]:
            if not rp.can_fetch(agente, u):
                raise SystemExit(f'robots.txt vieta {u} a {agente}: mi fermo')
    for nome, u in FILE.items():
        time.sleep(1)
        corpo = chiedi(u)
        json.loads(corpo)
        open(os.path.join(GREZZI, nome), 'wb').write(corpo)
        print('letto', nome, len(corpo))
    open(os.path.join(GREZZI, 'letto.txt'), 'w').write(time.strftime('%Y-%m-%d'))


def jsonstat(nome):
    d = json.load(open(os.path.join(GREZZI, nome), encoding='utf-8'))
    ids, size = d['id'], d['size']
    idx = {k: d['dimension'][k]['category']['index'] for k in ids}

    def leggi(dove, **kw):
        p = 0
        for k, s in zip(ids, size):
            i = idx[k].get(kw[k]) if k in kw else (0 if s == 1 else None)
            if i is None:
                return None
            p = p * s + i
        return d.get(dove, {}).get(str(p))
    return d, idx, lambda **kw: leggi('value', **kw), lambda **kw: leggi('status', **kw)


def somma(val, codici, **kw):
    t = 0
    for c in codici:
        x = val(cofog99=c.lstrip('-'), **kw)
        if x is None:
            return None
        t += -x if c[0] == '-' else x
    return round(t, 1)


def main():
    if '--scarica' in sys.argv:
        scarica()
    d, idx, it, _ = jsonstat('it-tutto.json')
    dp, idxp, pa, stato = jsonstat('paesi.json')
    _, _, pop, _ = jsonstat('popolazione.json')
    serve = [c for _, _, _, _, _, cc in VOCI for c in cc] + ['TOTAL']
    completo = lambda val, geo, anno: all(val(cofog99=c.lstrip('-'), geo=geo, time=anno) is not None for c in serve) and pop(geo=geo, time=anno)
    anni = [a for a in sorted(idx['time']) if completo(it, 'IT', a)]
    ultimo = max(a for a in anni if completo(it, 'EU27_2020', a) and all(completo(pa, g, a) for g in PAESI))

    def riga(val, geo, anno):
        v = [somma(val, cc, geo=geo, time=anno) for *_, cc in VOCI]
        tot = val(cofog99='TOTAL', geo=geo, time=anno)
        assert min(v) > 0 and abs(sum(v) - tot) / tot < 0.005, (geo, anno, sum(v), tot)
        return {'mln': v, 'totale': tot, 'pop': round(pop(geo=geo, time=anno))}

    italia = {a: riga(it, 'IT', a) for a in anni if a <= ultimo}
    ue = riga(it, 'EU27_2020', ultimo)
    paesi = []
    for g, (nome, dove) in sorted(PAESI.items(), key=lambda x: x[1][0]):
        provvisorio = stato(cofog99='TOTAL', geo=g, time=ultimo) == 'p'
        paesi.append({'id': g, 'nome': nome, 'dove': dove, **riga(pa, g, ultimo), **({'provvisorio': 1} if provvisorio else {})})

    dettagli = []
    for chiave, titolo, voci in DETTAGLI:
        mln = [somma(it, v[5], geo='IT', time=ultimo) for v in voci]
        mue = [somma(it, v[5], geo='EU27_2020', time=ultimo) for v in voci]
        madre = italia[ultimo]['mln'][[v[0] for v in VOCI].index(chiave)]
        assert min(mln) > 0 and min(mue) > 0 and abs(sum(mln) - madre) < 1, (chiave, sum(mln), madre)
        dettagli.append({'id': chiave, 'titolo': titolo, 'voci': [{'id': v[0], 'nome': v[1], 'corto': v[2], 'icona': v[3], 'dentro': v[4], 'cofog': v[5]} for v in voci], 'mln': mln, 'ue': mue})

    letto = open(os.path.join(GREZZI, 'letto.txt')).read().strip() if os.path.exists(os.path.join(GREZZI, 'letto.txt')) else time.strftime('%Y-%m-%d')
    meta = {'letto': letto, 'aggiornato_eurostat': d['updated'][:10], 'anno': int(ultimo),
            'fonte': {'titolo': 'Eurostat, spesa delle Amministrazioni pubbliche per funzione (COFOG), tabella gov_10a_exp', 'url': 'https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp/default/table?lang=it'},
            'fonte_pop': {'titolo': 'Eurostat, popolazione media dell\'anno, tabella demo_gind', 'url': 'https://ec.europa.eu/eurostat/databrowser/view/demo_gind/default/table?lang=it'},
            'licenza': {'titolo': 'CC BY 4.0', 'url': 'https://ec.europa.eu/eurostat/help/copyright-notice'}}
    js = lambda x: json.dumps(x, ensure_ascii=False)
    righe = ['// Generato da scripts/giochi-cento-euro-dati.py dai dati aperti Eurostat (gov_10a_exp, demo_gind): non modificare a mano.',
             '// mln: milioni di euro per voce, nell\'ordine di VOCI; totale: spesa pubblica; pop: popolazione media dell\'anno.',
             f'export const META = {js(meta)};',
             'export const VOCI = [', *[f'  {js({"id": v[0], "nome": v[1], "corto": v[2], "icona": v[3], "dentro": v[4], "cofog": v[5]})},' for v in VOCI], '];',
             'export const ITALIA = {', *[f'  {a}: {js(r)},' for a, r in italia.items()], '};',
             f'export const UE = {js(ue)};',
             'export const PAESI = [', *[f'  {js(p)},' for p in paesi], '];',
             'export const DETTAGLI = [', *[f'  {js(x)},' for x in dettagli], '];', '']
    os.makedirs(os.path.dirname(USCITA), exist_ok=True)
    open(USCITA, 'w', encoding='utf-8').write('\n'.join(righe))
    print(f'dati.js: Italia {min(italia)}-{ultimo}, {len(paesi)} Paesi, {len(dettagli)} dettagli; Eurostat aggiornato al {meta["aggiornato_eurostat"]}')


if __name__ == '__main__':
    main()
