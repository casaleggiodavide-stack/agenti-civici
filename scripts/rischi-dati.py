#!/usr/bin/env python3
"""I dati di «I rischi del mio territorio»: per ogni Comune la zona sismica e la parte di popolazione, famiglie,
edifici, imprese e beni culturali nelle aree a pericolosità da frana e idraulica, con le mediane per il confronto.

Fonti (tutte ufficiali e aperte; i file grezzi stanno in ~/dati-civici/rischi/grezzi, fuori dal repository):
- Dipartimento della Protezione Civile, classificazione sismica dei Comuni aggiornata a maggio 2025 (atti regionali
  di recepimento al 31/05/2025), CSV: https://rischi.protezionecivile.gov.it/it/sismico/attivita/classificazione-sismica/
  Licenza CC BY 4.0 («Fonte: Dipartimento della Protezione Civile-Presidenza del Consiglio dei Ministri»).
  robots.txt del sito: Allow / (letto il 5/12/2026).
- ISPRA, indicatori di rischio per Comune, letti dai servizi cartografici pubblici ISPRA (ArcGIS REST, solo attributi,
  niente geometrie) su sinacloud.isprambiente.it:
    PAI_Frane/PAI_Indicatori_rischio_2025 (layer 0-4): popolazione, famiglie, edifici, imprese, beni culturali in aree
      a pericolosità da frana P4, P3, P2, P1 e aree di attenzione. Mosaicatura v. 5.0 - 2024, Censimento 2021
      (Rapporto ISPRA 415/2025). Totale controllato: 1.284.960 abitanti in P3+P4 = «1,28 milioni» del Rapporto.
    Alluvioni/{Popolazione,Famiglie,Edifici,Imprese}_rischio_alluvioni e Beni_Culturali_a_rischio_alluvioni...: elementi
      esposti negli scenari P3, P2, P1 (d.lgs. 49/2010). Elaborazione 2020 (Rapporti ISPRA 353/2021 e 356/2021),
      popolazione del Censimento 2011. Totale controllato: 6.818.375 abitanti in P2 = «6,8 milioni» del Rapporto 2024.
      (La descrizione dei servizi parla ancora dell'elaborazione 2018: fanno fede i totali, uguali a quelli del 2020.)
  Licenza dei dati ISPRA: CC BY 4.0 (note legali di isprambiente.gov.it, lette il 5/12/2026). sinacloud.isprambiente.it
  non ha robots.txt (404, nessun divieto). NON si usa idrogeo.isprambiente.it/opendata e /api: il suo robots.txt li vieta.
- ISTAT, Elenco dei Comuni (codici, sigle, Regioni), CC BY 4.0:
  https://www.istat.it/storage/codici-unita-amministrative/Elenco-comuni-italiani.xlsx
- ISTAT, Altimetria dei Comuni al 31/12/2021 (altitudine mediana del territorio), CC BY 4.0:
  https://www.istat.it/classificazione/principali-statistiche-geografiche-sui-comuni/
- ISTAT, popolazione residente al 1° gennaio 2025 (POSAS), CC BY 4.0: ~/dati-civici/istat/POSAS_2025_it_Comuni.csv
  (lo stesso file di scripts/bilancio-bdap.py; se manca, la pagina non mostra gli abitanti).

«Comuni simili» = Comuni con l'altitudine mediana del territorio nella stessa fascia (fino a 100 m, 100-300, 300-600,
600-1.000, oltre 1.000 m): frane e alluvioni dipendono anzitutto dalla forma del territorio, non dagli abitanti.

Scrive rischi/dati/comuni.json (indice per la ricerca), rischi/dati/confronto.json (mediane e zone per Regione),
rischi/dati/p/<SIGLA>.json (i dati di ogni Comune della provincia).
Uso:
  python3 -I -B scripts/rischi-dati.py            # usa i file già scaricati
  python3 -I -B scripts/rischi-dati.py --scarica  # riscarica tutto (una richiesta per volta, pausa di 1,5 secondi)
"""
import collections
import csv
import json
import os
import statistics
import sys
import time
import urllib.parse
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/rischi/grezzi')
USCITA = os.path.join(REPO, 'rischi', 'dati')
UA = 'PolpoCivico/1.0 (strumenti civici)'
SCARICA = '--scarica' in sys.argv
OGGI = time.strftime('%Y-%m-%d')

URL_SISMICA = 'https://rischi.protezionecivile.gov.it/static/4717c6a369cdc298b69730c9d740e39a/classificazione-sismica-aggiornata-maggio-2025.csv'
URL_ELENCO = 'https://www.istat.it/storage/codici-unita-amministrative/Elenco-comuni-italiani.xlsx'
URL_ALTIMETRIA = 'https://www.istat.it/wp-content/uploads/2026/02/Altimetria_Comuni-al-31_12_2021.xlsx'
POSAS = os.path.expanduser('~/dati-civici/istat/POSAS_2025_it_Comuni.csv')
ARCGIS = 'https://sinacloud.isprambiente.it/arcgisina/rest/services/'

# Servizi ISPRA: (file locale, percorso del layer, campi)
FRANE = 'PAI_Frane/PAI_Indicatori_rischio_2025/MapServer/'
STRATI = {
    'frane-pop': (FRANE + '0', 'pro_com,pop_res021,pop_fr_p4,pop_fr_p3,pop_fr_p2,pop_fr_p1,pop_fr_aa'),
    'frane-bbcc': (FRANE + '1', 'pro_com_t,n_vir019,bbcc_fr_p4,bbcc_fr_p3,bbcc_fr_p2,bbcc_fr_p1,bbcc_fr_aa'),
    'frane-ed': (FRANE + '2', 'pro_com,ed_tot,ed_fr_p4,ed_fr_p3,ed_fr_p2,ed_fr_p1,ed_fr_aa'),
    'frane-fam': (FRANE + '3', 'pro_com,fam_tot,fam_fr_p4,fam_fr_p3,fam_fr_p2,fam_fr_p1,fam_fr_aa'),
    'frane-im': (FRANE + '4', 'pro_com,im_tot,im_fr_p4,im_fr_p3,im_fr_p2,im_fr_p1,im_fr_aa'),
    'idr-pop': ('Alluvioni/Popolazione_rischio_alluvioni/MapServer/0', 'pro_com,p3_nd,p1_nd,pop_res011,pop_idr_p3,pop_idr_p2,pop_idr_p1'),
    'idr-fam': ('Alluvioni/Famiglie_rischio_alluvioni/MapServer/0', 'pro_com,fam_tot,fam_idr_p3,fam_idr_p2,fam_idr_p1'),
    'idr-ed': ('Alluvioni/Edifici_rischio_alluvioni/MapServer/0', 'pro_com,ed_tot,ed_idr_p3,ed_idr_p2,ed_idr_p1'),
    'idr-im': ('Alluvioni/Imprese_rischio_alluvioni/MapServer/0', 'pro_com,im_tot,im_idr_p3,im_idr_p2,im_idr_p1'),
    'idr-bbcc': ('Alluvioni/Beni_Culturali_a_rischio_alluvioni_in_aree_a_pericolosità_media_P2/MapServer/0', 'pro_com,n_vir_018,bbcc_id_p3,bbcc_id_p2,bbcc_id_p1'),
}

FASCE = [(100, 'fino a 100 m'), (300, 'da 100 a 300 m'), (600, 'da 300 a 600 m'), (1000, 'da 600 a 1.000 m'), (99999, 'oltre 1.000 m')]


def leggi_url(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=120) as r:
        dati = r.read()
    time.sleep(1.5)
    return dati


def scarica(url, file):
    p = os.path.join(GREZZI, file)
    if SCARICA or not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        dati = leggi_url(url)
        open(p, 'wb').write(dati)
        print('scaricato', file, len(dati))
    return p


def strato(nome):
    """Tutte le righe di un layer ISPRA, solo attributi, a pagine (il server ne dà al massimo 1.000-2.000 per volta)."""
    p = os.path.join(GREZZI, 'ispra', nome + '.json')
    if not SCARICA and os.path.exists(p):
        return json.load(open(p, encoding='utf-8'))
    percorso, campi = STRATI[nome]
    righe, inizio = [], 0
    while True:
        q = urllib.parse.urlencode({'where': '1=1', 'outFields': campi, 'returnGeometry': 'false', 'orderByFields': 'objectid',
                                    'resultOffset': inizio, 'resultRecordCount': 1000, 'f': 'json'})
        d = json.loads(leggi_url(ARCGIS + urllib.parse.quote(percorso) + '/query?' + q))
        if 'error' in d:
            raise SystemExit(f'{nome}: {d["error"]}')
        pagina = [f['attributes'] for f in d.get('features', [])]
        righe += pagina
        if not pagina or not d.get('exceededTransferLimit'):
            break
        inizio += len(pagina)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(righe, open(p, 'w', encoding='utf-8'))
    print('scaricato', nome, len(righe))
    return righe


def istat_di(riga):
    if riga.get('pro_com') is not None:
        return f"{int(riga['pro_com']):06d}"
    if riga.get('pro_com_t'):
        return str(riga['pro_com_t']).zfill(6)
    return None


def intero(v):
    return None if v is None else int(round(float(v)))


def elenco_comuni():
    import openpyxl
    p = scarica(URL_ELENCO, 'Elenco-comuni-italiani.xlsx')
    ws = openpyxl.load_workbook(p, read_only=True).worksheets[0]
    righe = ws.iter_rows(values_only=True)
    testa = next(righe)
    i = {k: n for n, k in enumerate(testa)}
    comuni, regioni = [], {}
    for r in righe:
        if not r[i['Codice Comune formato alfanumerico']]:
            continue
        reg = r[i['Codice Regione']]
        regioni[reg] = r[i['Denominazione Regione']].split('/')[0].strip()
        # Sardegna: dal 2026 nuove province e nuovi codici; le fonti usano ancora i codici precedenti (2017-2025, 2010-2016)
        vecchi = [f'{int(v):06d}' for v in (r[i['Codice Comune numerico con 107 Province (dal 2017 al 2025)']],
                                             r[i['Codice Comune numerico con 110 Province (dal 2010 al 2016)']]) if isinstance(v, (int, float))]
        comuni.append([r[i['Codice Comune formato alfanumerico']], r[i['Denominazione in italiano']], r[i['Sigla automobilistica']], reg, vecchi])
    return comuni, regioni


def altimetria():
    import openpyxl
    p = scarica(URL_ALTIMETRIA, 'Altimetria_Comuni.xlsx')
    ws = openpyxl.load_workbook(p, read_only=True).worksheets[0]
    alt = {}
    for r in ws.iter_rows(min_row=3, values_only=True):
        if isinstance(r[4], (int, float)) and r[12] is not None:
            alt[f'{int(r[4]):06d}'] = int(r[12])
    return alt


def popolazione():
    if not os.path.exists(POSAS):
        return {}
    pop = {}
    with open(POSAS, encoding='utf-8-sig') as f:
        next(f)
        for r in csv.DictReader(f, delimiter=';'):
            if r['Età'] == '999':
                pop[r['Codice comune'].zfill(6)] = int(r['Totale'])
    return pop


def sismica():
    p = scarica(URL_SISMICA, 'classificazione-sismica-maggio-2025.csv')
    out = {}
    with open(p, encoding='utf-8-sig') as f:
        for r in csv.DictReader(f, delimiter=';'):
            out[r['COD_ISTAT_COMUNE'].strip().zfill(6)] = r['ZONA_SISMICA'].strip()
    return out


def fascia(alt):
    if alt is None:
        return None
    for i, (limite, _) in enumerate(FASCE):
        if alt < limite:
            return i
    return len(FASCE) - 1


def quota(n, tot):
    return None if n is None or not tot else n / tot * 100


def mediana(valori):
    v = [x for x in valori if x is not None]
    return round(statistics.median(v), 2) if len(v) >= 5 else None


def main():
    comuni, regioni = elenco_comuni()
    zone = sismica()
    alt = altimetria()
    pop = popolazione()
    s = {nome: {istat_di(r): r for r in strato(nome)} for nome in STRATI}

    def classi(tab, k, tot, chiavi):
        r = s[tab].get(k)
        if not r:
            return None
        return [intero(r.get(tot))] + [intero(r.get(k)) for k in chiavi]

    dati, per_reg, per_fascia = {}, collections.defaultdict(list), collections.defaultdict(list)
    zone_reg = collections.defaultdict(collections.Counter)
    mancano = collections.Counter()
    def codice(tab, istat, vecchi):
        """Il codice con cui la fonte conosce il Comune: quello di oggi o uno dei precedenti."""
        return next((k for k in [istat, *vecchi] if k in tab), istat)

    for istat, nome, sigla, reg, vecchi in comuni:
        k = codice(s['frane-pop'], istat, vecchi)
        ka = codice(s['idr-pop'], istat, vecchi)
        kz = codice(zone, istat, vecchi)
        p = s['frane-pop'].get(k)
        i = s['idr-pop'].get(ka)
        b = s['frane-bbcc'].get(k)
        c = {'n': nome}
        if kz in zone:
            c['z'] = zone[kz]
            zone_reg[reg][zone[kz]] += 1
        else:
            mancano['sismica'] += 1
        ka_alt = codice(alt, istat, vecchi)
        if ka_alt in alt:
            c['alt'] = alt[ka_alt]
        kp = codice(pop, istat, vecchi)
        if kp in pop:
            c['ab'] = pop[kp]
        if p:
            # frane: [totale, P4, P3, P2, P1, AA] per popolazione (Censimento 2021), famiglie, edifici, imprese, beni culturali
            c['f'] = {
                'pop': [intero(p['pop_res021'])] + [intero(p[k]) for k in ('pop_fr_p4', 'pop_fr_p3', 'pop_fr_p2', 'pop_fr_p1', 'pop_fr_aa')],
                'fam': classi('frane-fam', k, 'fam_tot', ('fam_fr_p4', 'fam_fr_p3', 'fam_fr_p2', 'fam_fr_p1', 'fam_fr_aa')),
                'ed': classi('frane-ed', k, 'ed_tot', ('ed_fr_p4', 'ed_fr_p3', 'ed_fr_p2', 'ed_fr_p1', 'ed_fr_aa')),
                'im': classi('frane-im', k, 'im_tot', ('im_fr_p4', 'im_fr_p3', 'im_fr_p2', 'im_fr_p1', 'im_fr_aa')),
                'bc': [intero(b['n_vir019'])] + [intero(b[k]) for k in ('bbcc_fr_p4', 'bbcc_fr_p3', 'bbcc_fr_p2', 'bbcc_fr_p1', 'bbcc_fr_aa')] if b else None,
            }
        else:
            mancano['frane'] += 1
        if i:
            # alluvioni: [totale, P3, P2, P1]; nd = scenari non mappati dall'Autorità di bacino per quel Comune
            bi = s['idr-bbcc'].get(ka)
            c['a'] = {
                'pop': [intero(i['pop_res011'])] + [intero(i[k]) for k in ('pop_idr_p3', 'pop_idr_p2', 'pop_idr_p1')],
                'fam': classi('idr-fam', ka, 'fam_tot', ('fam_idr_p3', 'fam_idr_p2', 'fam_idr_p1')),
                'ed': classi('idr-ed', ka, 'ed_tot', ('ed_idr_p3', 'ed_idr_p2', 'ed_idr_p1')),
                'im': classi('idr-im', ka, 'im_tot', ('im_idr_p3', 'im_idr_p2', 'im_idr_p1')),
                'bc': [intero(bi['n_vir_018'])] + [intero(bi[k]) for k in ('bbcc_id_p3', 'bbcc_id_p2', 'bbcc_id_p1')] if bi else None,
            }
            nd = [k for k in ('p3', 'p1') if i.get(f'{k}_nd')]
            if nd:
                c['a']['nd'] = nd
        else:
            mancano['alluvioni'] += 1
        dati.setdefault(sigla, {})[istat] = c
        # indicatori per le mediane (in %)
        ind = {}
        if 'f' in c:
            f = c['f']
            ind['pop_fr'] = quota((f['pop'][1] or 0) + (f['pop'][2] or 0), f['pop'][0])
            if f['ed'] and f['ed'][0]:
                ind['ed_fr'] = quota((f['ed'][1] or 0) + (f['ed'][2] or 0), f['ed'][0])
        if 'a' in c:
            a = c['a']
            ind['pop_idr'] = quota(a['pop'][2], a['pop'][0])
            if a['ed'] and a['ed'][0]:
                ind['ed_idr'] = quota(a['ed'][2], a['ed'][0])
        per_reg[reg].append(ind)
        fa = fascia(c.get('alt'))
        if fa is not None:
            c['fa'] = fa
            per_fascia[fa].append(ind)

    chiavi = ('pop_fr', 'ed_fr', 'pop_idr', 'ed_idr')
    def mediane(gruppo):
        return {k: mediana([x.get(k) for x in gruppo]) for k in chiavi} | {'n': len(gruppo)}

    fonti = {
        'sismica': {'titolo': 'Dipartimento della Protezione Civile, classificazione sismica dei Comuni aggiornata a maggio 2025', 'url': 'https://rischi.protezionecivile.gov.it/it/sismico/attivita/classificazione-sismica/', 'licenza': 'CC BY 4.0', 'aggiornato': '2025-05-31', 'letto': OGGI},
        'frane': {'titolo': 'ISPRA, indicatori di rischio frane per Comune (Mosaicatura PAI v. 5.0 - 2024, Censimento 2021; Rapporto 415/2025)', 'url': 'https://www.isprambiente.gov.it/it/pubblicazioni/rapporti/dissesto-idrogeologico-in-italia-pericolosita-e-indicatori-di-rischio-edizione-2024', 'licenza': 'CC BY 4.0', 'aggiornato': '2024', 'letto': OGGI},
        'alluvioni': {'titolo': 'ISPRA, indicatori di rischio alluvioni per Comune (Mosaicatura v. 5.0 - 2020, Censimento 2011; Rapporti 353/2021 e 356/2021)', 'url': 'https://www.isprambiente.gov.it/it/attivita/suolo-e-territorio/dissesto-idrogeologico/indicatori-di-rischio', 'licenza': 'CC BY 4.0', 'aggiornato': '2020', 'letto': OGGI},
        'altimetria': {'titolo': 'ISTAT, Altimetria dei Comuni al 31 dicembre 2021', 'url': 'https://www.istat.it/classificazione/principali-statistiche-geografiche-sui-comuni/', 'licenza': 'CC BY 4.0', 'letto': OGGI},
        'comuni': {'titolo': 'ISTAT, Elenco dei Comuni italiani', 'url': 'https://www.istat.it/classificazione/codici-dei-comuni-delle-province-e-delle-regioni/', 'licenza': 'CC BY 4.0', 'letto': OGGI},
    }
    if pop:
        fonti['popolazione'] = {'titolo': 'ISTAT, popolazione residente al 1° gennaio 2025', 'url': 'https://demo.istat.it/app/?i=POS&l=it', 'licenza': 'CC BY 4.0', 'aggiornato': '2025-01-01'}

    os.makedirs(os.path.join(USCITA, 'p'), exist_ok=True)
    elenco = sorted(([istat, nome, sigla, reg] for istat, nome, sigla, reg, _ in comuni), key=lambda r: r[0])
    json.dump({'aggiornato': OGGI, 'regioni': dict(sorted(regioni.items())), 'comuni': elenco},
              open(os.path.join(USCITA, 'comuni.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump({'aggiornato': OGGI, 'fonti': fonti, 'fasce': [n for _, n in FASCE],
               'regioni': {r: mediane(g) | {'zone': dict(zone_reg[r])} for r, g in sorted(per_reg.items())},
               'fasce_mediane': {str(k): mediane(g) for k, g in sorted(per_fascia.items())},
               'italia': mediane([x for g in per_reg.values() for x in g])},
              open(os.path.join(USCITA, 'confronto.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), indent=None)
    for vecchio in os.listdir(os.path.join(USCITA, 'p')):
        os.remove(os.path.join(USCITA, 'p', vecchio))
    for sigla, cc in dati.items():
        json.dump(cc, open(os.path.join(USCITA, 'p', f'{sigla}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(comuni)} Comuni, {len(dati)} province. Senza dato: {dict(mancano)}')


if __name__ == '__main__':
    main()
