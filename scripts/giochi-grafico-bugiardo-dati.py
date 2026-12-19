#!/usr/bin/env python3
"""I dati di «Il grafico bugiardo» (giochi/grafico-bugiardo/src/dati.js).

Serie pubbliche vere, così come le pubblicano:
- Eurostat, API di diffusione (riuso libero con citazione, robots.txt senza divieti per l'API):
  serie storiche dell'Italia, confronti fra Paesi e Regioni, quote, risposte multiple, redditi per decimi;
- Banca d'Italia, Indagine sui bilanci delle famiglie italiane nel 2022, tavole in xlsx;
- ISTAT, popolazione per età al 1° gennaio 2025 (POSAS), già in ~/dati-civici/istat.

I grezzi stanno in ~/dati-civici/giochi-grafico-bugiardo. Con --scarica si rileggono dai siti, una richiesta
per volta con la pausa chiesta da ogni sito (1 secondo Eurostat, 5 secondi Banca d'Italia).

Uso: python3 -I -B scripts/giochi-grafico-bugiardo-dati.py [--scarica]
"""
import csv
import datetime
import json
import os
import sys
import time
import urllib.request
import zipfile
from xml.etree import ElementTree as ET

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/giochi-grafico-bugiardo')
POSAS = os.path.expanduser('~/dati-civici/istat/POSAS_2025_it_Comuni.csv')
USCITA = os.path.join(REPO, 'giochi', 'grafico-bugiardo', 'src', 'dati.js')
UA = {'User-Agent': 'PolpoCivico/1.0 (strumenti civici)'}
API = 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
TAVOLA = 'https://ec.europa.eu/eurostat/databrowser/view/{}/default/table?lang=en'
BDI = 'https://www.bancaditalia.it/pubblicazioni/indagine-famiglie/bil-fam2022/'

PAESI = {'IT': 'Italia', 'DE': 'Germania', 'FR': 'Francia', 'ES': 'Spagna', 'PT': 'Portogallo', 'EL': 'Grecia', 'AT': 'Austria', 'BE': 'Belgio',
         'NL': 'Paesi Bassi', 'PL': 'Polonia', 'SE': 'Svezia', 'DK': 'Danimarca', 'FI': 'Finlandia', 'IE': 'Irlanda', 'CZ': 'Cechia',
         'HU': 'Ungheria', 'RO': 'Romania', 'HR': 'Croazia', 'SI': 'Slovenia', 'BG': 'Bulgaria'}
REGIONI = {'ITC1': 'Piemonte', 'ITC3': 'Liguria', 'ITC4': 'Lombardia', 'ITF3': 'Campania', 'ITF4': 'Puglia', 'ITG1': 'Sicilia', 'ITG2': 'Sardegna',
           'ITH1': 'Bolzano', 'ITH2': 'Trento', 'ITH3': 'Veneto', 'ITH5': 'Emilia-Romagna', 'ITI1': 'Toscana', 'ITI2': 'Umbria', 'ITI3': 'Marche', 'ITI4': 'Lazio'}
GEO_R = ''.join(f'&geo={g}' for g in REGIONI)

# serie storiche dell'Italia: id -> (file, interrogazione, filtro, divisore, primo anno, ultimo anno)
TEMPO = {
    'notti': ('notti', 'tour_occ_ninat?geo=IT&unit=NR&nace_r2=I551-I553&c_resid=TOTAL', {}, 1e6, None, 2024),
    'treni': ('treni', 'rail_pa_total?geo=IT', {'unit': 'MIO_PKM'}, 1e3, None, None),
    'rifiuti': ('rifiuti', 'env_wasmun?geo=IT&unit=KG_HAB&wst_oper=GEN', {}, 1, None, None),
    'discarica': ('discarica', 'env_wasmun?geo=IT&unit=KG_HAB&wst_oper=DSP_L_OTH', {}, 1, None, None),
    'riciclo': ('riciclo', 'cei_wm011?geo=IT', {}, 1, None, None),
    'rinnovabili': ('rinnov', 'nrg_ind_ren?geo=IT&nrg_bal=REN', {}, 1, None, None),
    'elettricita': ('rinnel', 'nrg_ind_ren?geo=IT&nrg_bal=REN_ELC', {}, 1, None, None),
    'auto': ('auto', 'road_eqs_carhab?geo=IT', {}, 1, None, None),
    'laurea': ('laurea', 'edat_lfse_03?geo=IT&sex=T&age=Y25-34&isced11=ED5-8', {}, 1, None, None),
    'abbandoni': ('abband', 'edat_lfse_14?geo=IT&sex=T&wstatus=POP', {}, 1, None, None),
    'internet': ('internet', 'isoc_ci_in_h?geo=IT&hhtyp=TOTAL', {}, 1, None, 2025),
    'banca': ('banca', 'isoc_ci_ac_i?geo=IT&indic_is=I_IUBK&ind_type=IND_TOTAL&unit=PC_IND', {}, 1, None, 2025),
    'bio': ('bio', 'sdg_02_40?geo=IT', {}, 1, None, None),
    'nati': ('nati', 'demo_gind?geo=IT&indic_de=LBIRTH', {}, 1e3, None, 2024),
    'eta': ('eta_med', 'demo_pjanind?geo=IT&indic_de=MEDAGEPOP', {}, 1, 1990, None),
    'vita': ('vita', 'demo_mlexpec?geo=IT&sex=T&age=Y_LT1', {}, 1, None, None),
    'madri': ('primofiglio', 'demo_find?geo=IT&indic_de=AGEMOTH1', {}, 1, None, None),
    'emissioni': ('gas', 'sdg_13_10?geo=IT', {'unit': 'T_HAB', '*': 'TOTX4_MEMO'}, 1, None, 2024),
    'case': ('prezzicasa', 'prc_hpi_a?geo=IT&purchase=TOTAL&unit=I15_A_AVG', {}, 1, None, None),
    'casalavoro': ('smart', 'lfsa_ehomp?geo=IT&sex=T&age=Y15-64&wstatus=EMP&frequenc=USU', {}, 1, None, None),
    'diesel': ('autoele', 'road_eqr_carpda?geo=IT', {'*': 'DIE_X_HYB'}, 1e3, None, None),
    'benzina': ('autoele', 'road_eqr_carpda?geo=IT', {'*': 'PET_X_HYB'}, 1e3, None, None),
    'elettriche': ('autoele', 'road_eqr_carpda?geo=IT', {'*': 'ELC'}, 1e3, None, None),
    'formaggio': ('formaggio', 'apro_mk_pobta?geo=IT&dairyprod=D7121', {'milkitem': 'PRD'}, 1, None, None),
}
# confronti: id -> (file, interrogazione, filtro, divisore, anno, popolazione dell'anno, divisore a testa)
CONFRONTI = {
    'c_notti': ('c-notti', 'tour_occ_ninat?unit=NR&nace_r2=I551-I553&c_resid=TOTAL&time=2024&time=2025', {}, 1e6, 2024, 2024),
    'c_treni': ('c-treni', 'rail_pa_total?unit=MIO_PKM&time=2024&time=2025', {}, 1e3, 2024, 2024),
    'c_aerei': ('c-aerei', 'avia_paoc?unit=PAS&tra_meas=PAS_CRD&tra_cov=TOTAL&time=2024&time=2025', {'schedule': 'TOTAL'}, 1e6, 2025, 2025),
    'c_formaggio': ('c-formaggio', 'apro_mk_pobta?dairyprod=D7121&milkitem=PRD&time=2024&time=2025', {}, 1, 2024, 2024),
    'c_rifiuti': ('c-rifiuti', 'env_wasmun?wst_oper=GEN&unit=THS_T&time=2023&time=2024', {}, 1e3, 2024, 2024),
    'r_notti': ('r-notti', 'tour_occ_nin2?unit=NR&nace_r2=I551-I553&c_resid=TOTAL&time=2023&time=2024' + GEO_R, {}, 1e6, 2024, 2024),
    'c_vita': ('c-vita', 'demo_mlexpec?sex=T&age=Y_LT1&time=2024', {}, 1, 2024, None),
    'c_ore': ('c-ore', 'lfsa_ewhun2?sex=T&age=Y15-64&worktime=TOTAL&wstatus=EMP&nace_r2=TOTAL&time=2025', {}, 1, 2025, None),
    'c_internet': ('c-internet', 'isoc_ci_in_h?hhtyp=TOTAL&time=2025', {}, 1, 2025, None),
    'c_auto': ('c-auto', 'road_eqs_carhab?time=2024', {}, 1, 2024, None),
    'c_madri': ('c-figlio', 'demo_find?indic_de=AGEMOTH1&time=2024', {}, 1, 2024, None),
    'c_casa': ('c-casa', 'yth_demo_030?sex=T&time=2025', {}, 1, 2025, None),
    'c_laurea': ('c-laurea', 'edat_lfse_03?sex=T&age=Y25-34&isced11=ED5-8&time=2025', {}, 1, 2025, None),
    'c_rinnovabili': ('c-rinnov', 'nrg_ind_ren?nrg_bal=REN&time=2024', {}, 1, 2024, None),
    'c_bio': ('c-bio', 'sdg_02_40?time=2024', {}, 1, 2024, None),
}
ALTRI = {
    'c-pop': 'demo_gind?indic_de=JAN&time=2023&time=2024&time=2025',
    'r-pop': 'demo_r_d2jan?sex=T&age=TOTAL&time=2024&time=2025' + GEO_R,
    'q-rifiuti': 'env_wasmun?geo=IT&unit=KG_HAB&time=2024',
    'q-casa': 'nrg_d_hhq?geo=IT&siec=TOTAL&time=2023&time=2024',
    'q-spesa': 'nama_10_cp18?geo=IT&unit=PC_TOT&time=2024',
    'passeggeri_mod': 'tran_hv_psmod?geo=IT',
    'm-att': 'isoc_ci_ac_i?geo=IT&ind_type=IND_TOTAL&unit=PC_IND&time=2025',
    'm-disp': 'isoc_ci_dev_i?geo=IT&ind_type=IND_TOTAL&unit=PC_IND&time=2023&time=2024&time=2025',
    'm-smart': 'isoc_iiot_use?geo=IT&ind_type=IND_TOTAL&unit=PC_IND&time=2022&time=2024&time=2025',
    'd-dist': 'ilc_di01?unit=EUR&time=2025&geo=IT&geo=DE&geo=FR&geo=ES&geo=PT&geo=PL&geo=EL&geo=NL',
    'd-med': 'ilc_di03?sex=T&age=TOTAL&unit=EUR&time=2025&geo=IT&geo=DE&geo=FR&geo=ES&geo=PT&geo=PL&geo=EL&geo=NL',
}


def scarica():
    os.makedirs(GREZZI, exist_ok=True)
    tutti = {f: q for f, q, *_ in list(TEMPO.values()) + list(CONFRONTI.values())}
    tutti.update(ALTRI)
    for f, q in tutti.items():
        t = urllib.request.urlopen(urllib.request.Request(API + q, headers=UA), timeout=120).read()
        assert 'value' in json.loads(t), f'risposta senza dati: {f}'
        open(os.path.join(GREZZI, f'eu-{f}.json'), 'wb').write(t)
        print('  letto', f)
        time.sleep(1)
    for f in ('tavole_cross_section.xlsx', 'tavole_storiche.xlsx'):
        t = urllib.request.urlopen(urllib.request.Request(BDI + f, headers=UA), timeout=120).read()
        open(os.path.join(GREZZI, 'bdi-' + f), 'wb').write(t)
        time.sleep(5)


def leggi(f):
    """Una tavola Eurostat (JSON-stat) come elenco di ({dimensione: codice}, valore, segno)."""
    d = json.load(open(os.path.join(GREZZI, f'eu-{f}.json'), encoding='utf-8'))
    ids, size, cod = d['id'], d['size'], []
    for k in ids:
        ix = d['dimension'][k]['category']['index']
        cod.append(sorted(ix, key=ix.get))
    segni, out = d.get('status') or {}, []
    for i, v in d['value'].items():
        n, c = int(i), {}
        for k in range(len(ids) - 1, -1, -1):
            c[ids[k]] = cod[k][n % size[k]]
            n //= size[k]
        out.append((c, v, segni.get(i, '')))
    return d, out


def passa(c, filtro):
    return all((v in c.values()) if k == '*' else c.get(k) == v for k, v in filtro.items())


def foglio(f, nome):
    """Un foglio di un xlsx come righe di testo (solo libreria standard)."""
    m, r = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
    z = zipfile.ZipFile(os.path.join(GREZZI, f))
    ss = [''.join(t.text or '' for t in s.iter('{%s}t' % m)) for s in ET.fromstring(z.read('xl/sharedStrings.xml'))]
    rel = {x.get('Id'): x.get('Target') for x in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    for s in ET.fromstring(z.read('xl/workbook.xml')).iter('{%s}sheet' % m):
        if s.get('name') == nome:
            x = ET.fromstring(z.read('xl/' + rel[s.get('{%s}id' % r)].lstrip('/').replace('xl/', '')))
            return [[(ss[int(c.find('{%s}v' % m).text)] if c.get('t') == 's' else c.find('{%s}v' % m).text) for c in riga if c.find('{%s}v' % m) is not None]
                    for riga in x.iter('{%s}row' % m)]
    raise KeyError(nome)


def tondo(v, cifre=4):
    """Al massimo `cifre` decimali, senza zeri inutili."""
    v = round(v, cifre)
    return int(v) if v == int(v) else v


def fonte(d, codice):
    return {'ente': 'Eurostat', 'codice': codice, 'url': TAVOLA.format(codice), 'aggiornata': d['updated'][:10]}


def main():
    if '--scarica' in sys.argv:
        scarica()
    codice = lambda q: q.split('?')[0]
    tempo, confronti, quote, multi, decimi = {}, {}, {}, {}, {}
    for k, (f, q, filtro, div, da, a) in TEMPO.items():
        d, r = leggi(f)
        s = sorted((int(c['time']), v, g) for c, v, g in r if passa(c, filtro))
        assert len(s) == len({x[0] for x in s}) and len(s) > 8, (k, len(s))
        s = [x for x in s if (not da or x[0] >= da) and (not a or x[0] <= a)]
        tempo[k] = {'punti': [[y, tondo(v / div)] for y, v, _ in s], 'rotture': [y for y, _, g in s if 'b' in g], 'fonte': fonte(d, codice(q))}

    _, rp = leggi('c-pop')
    _, rr = leggi('r-pop')
    pop = {(c['geo'], int(c['time'])): v for c, v, _ in rp + rr}
    for k, (f, q, filtro, div, anno, ap) in CONFRONTI.items():
        d, r = leggi(f)
        nomi = REGIONI if k.startswith('r_') else PAESI
        voci = {}
        for c, v, g in r:
            if c['geo'] in nomi and passa(c, {**filtro, 'time': str(anno)}):
                assert c['geo'] not in voci, (k, c)
                voci[c['geo']] = [nomi[c['geo']], tondo(v / div)] + ([pop[(c['geo'], ap)]] if ap else [])
        assert len(voci) >= 10, (k, len(voci))
        confronti[k] = {'anno': anno, 'voci': sorted(voci.values(), key=lambda x: -x[1]), 'fonte': fonte(d, codice(q))}

    val = lambda r, dim, cod, t: next(v for c, v, _ in r if c[dim] == cod and c['time'] == str(t))
    # quote: parti di un totale che fanno 100
    d, r = leggi('q-casa')
    g = {n: val(r, 'nrg_bal', 'FC_OTH_HH_E' + s, 2024) for n, s in (('tot', ''), ('risc', '_SH'), ('acqua', '_WH'), ('luce', '_LE'), ('cucina', '_CK'), ('fresco', '_SC'), ('altro', '_OE'))}
    assert abs(sum(v for n, v in g.items() if n != 'tot') / g['tot'] - 1) < 0.001
    pc = lambda *n: tondo(100 * sum(g[x] for x in n) / g['tot'], 1)
    quote['q_casa'] = {'anno': 2024, 'voci': [['Riscaldamento', pc('risc')], ['Luci ed elettrodomestici', pc('luce')], ['Acqua calda', pc('acqua')], ['Cucina', pc('cucina')], ['Altro', pc('fresco', 'altro')]], 'fonte': fonte(d, 'nrg_d_hhq')}
    d, r = leggi('q-rifiuti')
    g = {n: val(r, 'wst_oper', s, 2024) for n, s in (('materia', 'RCY_M'), ('compost', 'RCY_C_D'), ('energia', 'DSP_I_RCV_E'), ('discarica', 'DSP_L_OTH'))}
    tot = sum(g.values())
    quote['q_rifiuti'] = {'anno': 2024, 'voci': [[n, tondo(100 * g[x] / tot, 1)] for n, x in (('Riciclo di materiali', 'materia'), ('Compost', 'compost'), ('Inceneritore', 'energia'), ('Discarica', 'discarica'))], 'fonte': fonte(d, 'env_wasmun')}
    d, r = leggi('passeggeri_mod')
    quote['q_viaggi'] = {'anno': 2024, 'voci': [[n, val(r, 'vehicle' if 'vehicle' in r[0][0] else 'tra_mode', s, 2024)] for n, s in (('Auto', 'CAR'), ('Autobus', 'BUS_TOT'), ('Treno', 'TRN'))], 'fonte': fonte(d, 'tran_hv_psmod')}
    d, r = leggi('q-spesa')
    g = {c['coicop18']: v for c, v, _ in r}
    noti = [('Casa e bollette', g['CP04']), ('Cibo', g['CP01']), ('Trasporti', g['CP07']), ('Bar, ristoranti, alberghi', g['CP11'])]
    quote['q_spesa'] = {'anno': 2024, 'voci': [[n, v] for n, v in noti] + [['Tutto il resto', tondo(100 - sum(v for _, v in noti), 1)]], 'fonte': fonte(d, 'nama_10_cp18')}
    d, r = leggi('autoele')
    g = {c['mot_nrg']: v for c, v, _ in r if c['time'] == '2025'}
    tot = g['PET'] + g['DIE'] + g['ALT']  # benzina e diesel comprendono gli ibridi
    ibr = g['ELC_PET_HYB'] + g['ELC_PET_PI'] + g['ELC_DIE_HYB'] + g['ELC_DIE_PI']
    assert abs(g['PET_X_HYB'] + g['DIE_X_HYB'] + ibr - g['PET'] - g['DIE']) < 5
    q5 = [('Ibride', ibr), ('Solo benzina', g['PET_X_HYB']), ('Solo diesel', g['DIE_X_HYB']), ('Solo elettriche', g['ELC'])]
    quote['q_motori'] = {'anno': 2025, 'voci': [[n, tondo(100 * v / tot, 1)] for n, v in q5] + [['Gas e altro', tondo(100 * (tot - sum(v for _, v in q5)) / tot, 1)]], 'fonte': fonte(d, 'road_eqr_carpda')}
    eta = {}
    with open(POSAS, encoding='utf-8-sig') as fh:
        next(fh)
        for r in csv.reader(fh, delimiter=';'):
            if len(r) > 3 and r[2].isdigit() and r[2] != '999':
                eta[int(r[2])] = eta.get(int(r[2]), 0) + int(r[-1])
    tot = sum(eta.values())
    fascia = lambda a, b: tondo(100 * sum(v for e, v in eta.items() if a <= e <= b) / tot, 1)
    quote['q_eta'] = {'anno': 2025, 'voci': [['Da 15 a 39 anni', fascia(15, 39)], ['Da 40 a 64 anni', fascia(40, 64)], ['65 anni e più', fascia(65, 200)], ['Fino a 14 anni', fascia(0, 14)]],
                      'fonte': {'ente': 'ISTAT', 'codice': 'POSAS 2025', 'url': 'https://demo.istat.it/app/?i=POS&l=it', 'aggiornata': '2025-01-01'}}
    fb = {'ente': 'Banca d\'Italia', 'url': BDI + 'index.html', 'aggiornata': '2022-12-31'}
    r = next(x for x in foglio('bdi-tavole_cross_section.xlsx', 'tav.T26') if x and x[0].strip() == 'Totale')
    quote['q_abitazione'] = {'anno': 2022, 'voci': [['Casa di proprietà', tondo(float(r[1]), 1)], ['Affitto', tondo(float(r[2]), 1)], ['Altro', tondo(100 - float(r[1]) - float(r[2]), 1)]], 'fonte': {**fb, 'codice': 'Bilanci delle famiglie, tav. T26'}}

    # risposte multiple: ogni persona può dire più di un sì, quindi la somma supera 100
    d, r = leggi('m-att')
    multi['m_attivita'] = {'anno': 2025, 'voci': [[n, tondo(val(r, 'indic_is', s, 2025), 1)] for n, s in (('Chiamate e video', 'I_IUPH1'), ('Email', 'I_IUEM'), ('Banca online', 'I_IUBK'), ('Notizie', 'I_IUNW1'))], 'fonte': fonte(d, 'isoc_ci_ac_i')}
    d, r = leggi('m-disp')
    multi['m_dispositivi'] = {'anno': 2025, 'voci': [[n, tondo(val(r, 'indic_is', s, 2025), 1)] for n, s in (('Telefono', 'I_IUG_MP'), ('Portatile', 'I_IUG_LPC'), ('Computer fisso', 'I_IUG_DKPC'), ('Tablet', 'I_IUG_TPC'))], 'fonte': fonte(d, 'isoc_ci_dev_i')}
    d, r = leggi('m-smart')
    multi['m_connessi'] = {'anno': 2024, 'voci': [[n, tondo(val(r, 'indic_is', s, 2024), 1)] for n, s in (('Televisore', 'I_IOT_IUTV2'), ('Orologio o braccialetto', 'I_IOT_DCS2'), ('Casse e audio', 'I_IOT_IUHA2'), ('Assistente vocale', 'I_IOT_DVA2'))], 'fonte': fonte(d, 'isoc_iiot_use')}
    r = next(x for x in foglio('bdi-tavole_cross_section.xlsx', 'tav.T24') if x and x[0].strip() == 'Totale')
    multi['m_carte'] = {'anno': 2022, 'voci': [['Bancomat', tondo(float(r[2]), 1)], ['Carta di credito', tondo(float(r[1]), 1)], ['Carta prepagata', tondo(float(r[3]), 1)]], 'fonte': {**fb, 'codice': 'Bilanci delle famiglie, tav. T24'}}

    # redditi per decimi: media di ogni gruppo = quota del gruppo x media generale x 10
    d, r = leggi('d-dist')
    _, rm = leggi('d-med')
    for geo in ('IT', 'DE', 'FR', 'ES', 'PT', 'PL'):
        q = [next(v for c, v, _ in r if c['geo'] == geo and c['quant_inc'] == f'D{i}' and c['statinfo'] == 'SHARE') for i in range(1, 11)]
        media, mediana = (next(v for c, v, _ in rm if c['geo'] == geo and c['statinfo'] == s) for s in ('MEAN_EI', 'MED_EI'))
        assert abs(sum(q) - 100) < 0.6
        decimi['d_' + geo] = {'anno': 2025, 'chi': PAESI[geo], 'gruppi': [round(x / 100 * media * 10) for x in q], 'media': media, 'mediana': mediana, 'fonte': fonte(d, 'ilc_di01')}
    t11 = [x for x in foglio('bdi-tavole_cross_section.xlsx', 'tav.T11') if x and 'decile' in x[0] and len(x) == 5]
    tot = next(x for x in foglio('bdi-tavole_cross_section.xlsx', 'tav.T4') if x and x[0].strip() == 'Totale')
    decimi['d_redditi'] = {'anno': 2022, 'chi': 'famiglie', 'gruppi': [round(float(x[4])) for x in t11], 'media': round(float(tot[1])), 'mediana': round(float(t11[4][1])), 'fonte': {**fb, 'codice': 'Bilanci delle famiglie, tav. T11'}}
    t15 = [x for x in foglio('bdi-tavole_cross_section.xlsx', 'tav.T15') if x and 'decile' in x[0] and len(x) == 4]
    media = float(next(x for x in foglio('bdi-tavole_storiche.xlsx', 'tav.S39') if x and x[0].startswith('Ricchezza netta'))[-1])
    decimi['d_ricchezza'] = {'anno': 2022, 'chi': 'famiglie', 'gruppi': [round(float(x[3]) / float(x[2]) * media) for x in t15], 'media': round(media), 'mediana': round(float(t15[4][1])), 'fonte': {**fb, 'codice': 'Bilanci delle famiglie, tav. T15 e S39'}}
    for k, x in decimi.items():
        assert len(x['gruppi']) == 10 and abs(sum(x['gruppi']) / 10 / x['media'] - 1) < 0.02, (k, sum(x['gruppi']) / 10, x['media'])
        assert x['gruppi'][4] <= x['mediana'] <= x['gruppi'][5], k
    for k, x in quote.items():
        assert abs(sum(v for _, v in x['voci']) - 100) < 0.35, (k, x)
    for k, x in multi.items():
        assert sum(v for _, v in x['voci']) > 110, k

    meta = {'letti': datetime.date.fromtimestamp(os.path.getmtime(os.path.join(GREZZI, 'eu-notti.json'))).isoformat(), 'serie': sum(map(len, (tempo, confronti, quote, multi, decimi)))}
    with open(USCITA, 'w', encoding='utf-8') as f:
        f.write('// Generato da scripts/giochi-grafico-bugiardo-dati.py: non modificare a mano.\n')
        for nome, x in (('META', meta), ('TEMPO', tempo), ('CONFRONTI', confronti), ('QUOTE', quote), ('MULTI', multi), ('DECIMI', decimi)):
            f.write(f'export const {nome} = ' + json.dumps(x, ensure_ascii=False).replace('}}, "', '}},\n  "') + ';\n')
    print(meta, os.path.getsize(USCITA), 'byte')


if __name__ == '__main__':
    main()
