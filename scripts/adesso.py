"""«E adesso?»: in fondo a ogni strumento, i tre strumenti che spesso servono subito dopo,
il calendario, la scheda «Per te», un gioco dello stesso braccio e il tasto per mandare la pagina a qualcuno.

Scrive il blocco `<!--adesso-->` prima della fila delle otto braccia (`<!--braccia-->`).
I collegamenti sono scritti nella pagina, così li seguono anche i motori di ricerca.

Uso: python3 -I -B scripts/adesso.py   (poi scripts/vetrina.py)
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pagina import REPO, casa, esc  # noqa: E402

# Quando serve ogni strumento, detto in una riga: è la frase che compare sotto il suo nome.
QUANDO = {
    'mi-spetta': 'i bonus e gli aiuti a cui hai diritto, nazionali e della tua Regione',
    'isee': 'molti aiuti dipendono dall’ISEE: stimalo e guarda cosa cambia',
    'naspi': 'se hai perso il lavoro: quanto prendi e per quanto',
    'busta-paga': 'dal lordo al netto, voce per voce',
    'malattia': 'visite fiscali, indennità e giorni che puoi stare a casa',
    'dichiarazione': 'le spese che si dimenticano nel 730',
    'pensione': 'la prima data in cui puoi uscire dal lavoro',
    'reversibilita': 'dopo un lutto: chi ne ha diritto e quanto',
    'fondo-pensione': 'dove mandare il TFR e cosa succede se non scegli',
    'nascita': 'congedi e aiuti quando arriva un figlio',
    'disabilita': 'permessi, prestazioni e agevolazioni',
    'rsa': 'aiuti a casa e retta della RSA: chi paga cosa',
    'imu': 'acconto e saldo con le aliquote del tuo Comune',
    'tari': 'quanto dovresti pagare, riduzioni ed errori da contestare',
    'lavori-casa': 'quanto detrai e quali documenti servono',
    'bollette': 'quanto risparmi cambiando offerta di luce e gas',
    'mi-rimborsano': 'voli, treni, bollette, telefono e addebiti in banca',
    'colf-badanti': 'quanto costa davvero e le scadenze dei contributi',
    'comprare-casa': 'le imposte e i controlli prima del rogito',
    'mutuo': 'rata, surroga, estinzione e sospensione',
    'partita-iva': 'il conto del forfettario per la tua attività',
    'auto': 'bollo, assicurazione e revisione con le scadenze',
    'universita': 'tasse, no tax area e borsa di studio',
    'faccio-ricorso': 'se la multa ha un vizio, il ricorso è pronto',
    'cartelle': 'termini, prescrizione e rate di una cartella o di un avviso',
    'crediti': 'se qualcuno ti deve dei soldi: interessi, diffida, strada da seguire',
    'chiedo-gli-atti': 'i documenti che un ente deve darti, con la richiesta pronta',
    'reclami-pa': 'se un ufficio non risponde: sollecito e difensore civico',
    'disdette': 'uscire da un abbonamento senza pagare più del dovuto',
    'telemarketing': 'far smettere telefonate e pubblicità',
    'amministratore-sostegno': 'quando una persona non riesce più a curare i propri interessi',
    'privacy': 'sapere cosa sanno di te e farlo cancellare',
    'patrocinio': 'se non puoi pagare un avvocato',
    'testamento': 'cosa puoi lasciare e a chi, e come scriverlo',
    'navigatore': 'cosa devi fare per una pratica: passi, documenti e costi',
    'identita-digitale': 'SPID, CIE o PEC: quale ti serve e come averla',
    'documenti': 'quando scadono carta d’identità, passaporto e patente',
    'residenza': 'dopo un trasloco: entro quando e chi avvisare',
    'iscrizioni': 'scuola e nido: età, scadenze e bonus',
    'soggiorno': 'rinnovo del permesso e cittadinanza: tempi e costi',
    'separazione': 'le strade possibili, i tempi e i costi certi',
    'permessi-edilizi': 'che permesso serve per i lavori che vuoi fare',
    'associazione': 'quale forma scegliere e i documenti per partire',
    'concorsi': 'requisiti, accesso alla tua prova, graduatorie e ricorso',
    'liste-attesa': 'i tempi massimi per una visita e come farli rispettare',
    'sanita': 'cartella clinica, Fascicolo sanitario, medico e reclami',
    'eredita': 'cosa fare dopo un lutto e entro quando',
    'voto': 'tessera, voto fuori sede, dall’estero e a domicilio',
    'garanzia': 'se un prodotto è difettoso o ci hai ripensato',
    'lavori-fatti-male': 'difetti, ritardi e acconti con ditte e artigiani',
    'truffe': 'controlla un messaggio sospetto e cosa fare subito',
    'denuncia': 'se hai subito un reato: querela, termini e dove andare',
    'incidente': 'dopo un incidente: a chi chiedere il risarcimento e in che tempi',
    'infortunio': 'se ti sei fatto male al lavoro: denuncia e indennità',
    'lavoro': 'licenziamento, dimissioni, stipendi non pagati',
    'banca': 'reclamo, Arbitro Bancario e conto di base',
    'acqua': 'consumi anomali, perdite e bonus nella bolletta dell’acqua',
    'debiti': 'quando non riesci più a pagare: le strade della legge',
    'pignoramento': 'cosa possono prenderti e cosa no',
    'affitto': 'disdetta, deposito, aumenti e spese',
    'condominio': 'delibere, spese e rapporti con l’amministratore',
    'vicini': 'rumori, alberi, confini: distanze e passi da fare',
    'bilancio-comune': 'come spende il tuo Comune, accanto ai Comuni simili',
    'progetti-comune': 'i progetti del PNRR dove abiti',
    'tasse': 'quanto paghi di IRPEF e dove vanno 100 euro di tasse',
    'appalti': 'gli affidamenti del tuo Comune e i segnali da guardare',
    'raccolte-firme': 'referendum e leggi popolari che puoi firmare adesso',
    'eletti': 'chi ti rappresenta, dal Comune all’Europa',
    'segnalazioni': 'una buca, un lampione, dei rifiuti: chi deve intervenire',
    'strade': 'gli incidenti nel tuo Comune e l’uso dei soldi delle multe',
    'raccolta': 'chi raccoglie i rifiuti dove abiti e i tuoi diritti',
    'rischi': 'terremoti, frane e alluvioni nel tuo Comune',
    'scuole': 'la sicurezza degli edifici scolastici del tuo Comune',
    'alberi': 'piantare alberi nel tuo Comune',
    'per-te': 'la scheda con quello che vale per te, da tutti gli strumenti',
}

# Cosa serve di solito subito dopo: tre strumenti per ognuno.
DOPO = {
    'mi-spetta': ['isee', 'dichiarazione', 'per-te'],
    'isee': ['mi-spetta', 'universita', 'nascita'],
    'naspi': ['lavoro', 'mi-spetta', 'partita-iva'],
    'busta-paga': ['lavoro', 'dichiarazione', 'fondo-pensione'],
    'malattia': ['lavoro', 'infortunio', 'disabilita'],
    'dichiarazione': ['lavori-casa', 'isee', 'tasse'],
    'pensione': ['fondo-pensione', 'reversibilita', 'mi-spetta'],
    'reversibilita': ['eredita', 'pensione', 'isee'],
    'fondo-pensione': ['busta-paga', 'pensione', 'dichiarazione'],
    'nascita': ['mi-spetta', 'iscrizioni', 'isee'],
    'disabilita': ['mi-spetta', 'amministratore-sostegno', 'rsa'],
    'rsa': ['amministratore-sostegno', 'disabilita', 'colf-badanti'],
    'imu': ['tari', 'comprare-casa', 'bilancio-comune'],
    'tari': ['raccolta', 'imu', 'reclami-pa'],
    'lavori-casa': ['permessi-edilizi', 'lavori-fatti-male', 'dichiarazione'],
    'bollette': ['mi-rimborsano', 'acqua', 'disdette'],
    'mi-rimborsano': ['garanzia', 'banca', 'crediti'],
    'colf-badanti': ['rsa', 'dichiarazione', 'amministratore-sostegno'],
    'comprare-casa': ['mutuo', 'imu', 'residenza'],
    'mutuo': ['banca', 'comprare-casa', 'debiti'],
    'partita-iva': ['naspi', 'tasse', 'crediti'],
    'auto': ['faccio-ricorso', 'incidente', 'documenti'],
    'universita': ['isee', 'voto', 'affitto'],
    'faccio-ricorso': ['cartelle', 'auto', 'strade'],
    'cartelle': ['debiti', 'pignoramento', 'patrocinio'],
    'crediti': ['lavoro', 'patrocinio', 'affitto'],
    'chiedo-gli-atti': ['reclami-pa', 'bilancio-comune', 'appalti'],
    'reclami-pa': ['chiedo-gli-atti', 'navigatore', 'segnalazioni'],
    'disdette': ['bollette', 'telemarketing', 'garanzia'],
    'telemarketing': ['privacy', 'truffe', 'disdette'],
    'amministratore-sostegno': ['rsa', 'disabilita', 'patrocinio'],
    'privacy': ['telemarketing', 'truffe', 'chiedo-gli-atti'],
    'patrocinio': ['denuncia', 'separazione', 'lavoro'],
    'testamento': ['eredita', 'reversibilita', 'sanita'],
    'navigatore': ['identita-digitale', 'documenti', 'residenza'],
    'identita-digitale': ['documenti', 'navigatore', 'truffe'],
    'documenti': ['identita-digitale', 'residenza', 'voto'],
    'residenza': ['tari', 'documenti', 'raccolta'],
    'iscrizioni': ['nascita', 'mi-spetta', 'scuole'],
    'soggiorno': ['reclami-pa', 'navigatore', 'lavoro'],
    'separazione': ['patrocinio', 'isee', 'residenza'],
    'permessi-edilizi': ['lavori-casa', 'vicini', 'condominio'],
    'associazione': ['chiedo-gli-atti', 'raccolte-firme', 'alberi'],
    'concorsi': ['chiedo-gli-atti', 'reclami-pa', 'navigatore'],
    'liste-attesa': ['sanita', 'reclami-pa', 'disabilita'],
    'sanita': ['liste-attesa', 'privacy', 'disabilita'],
    'eredita': ['reversibilita', 'testamento', 'banca'],
    'voto': ['eletti', 'raccolte-firme', 'documenti'],
    'garanzia': ['mi-rimborsano', 'truffe', 'disdette'],
    'lavori-fatti-male': ['lavori-casa', 'crediti', 'condominio'],
    'truffe': ['denuncia', 'banca', 'privacy'],
    'denuncia': ['patrocinio', 'truffe', 'banca'],
    'incidente': ['auto', 'infortunio', 'denuncia'],
    'infortunio': ['malattia', 'lavoro', 'disabilita'],
    'lavoro': ['naspi', 'busta-paga', 'patrocinio'],
    'banca': ['mutuo', 'truffe', 'debiti'],
    'acqua': ['bollette', 'mi-rimborsano', 'condominio'],
    'debiti': ['pignoramento', 'cartelle', 'banca'],
    'pignoramento': ['debiti', 'cartelle', 'patrocinio'],
    'affitto': ['condominio', 'residenza', 'mi-spetta'],
    'condominio': ['vicini', 'affitto', 'lavori-casa'],
    'vicini': ['condominio', 'permessi-edilizi', 'segnalazioni'],
    'bilancio-comune': ['appalti', 'progetti-comune', 'tasse'],
    'progetti-comune': ['bilancio-comune', 'appalti', 'chiedo-gli-atti'],
    'tasse': ['bilancio-comune', 'dichiarazione', 'imu'],
    'appalti': ['bilancio-comune', 'chiedo-gli-atti', 'progetti-comune'],
    'raccolte-firme': ['voto', 'eletti', 'associazione'],
    'eletti': ['voto', 'bilancio-comune', 'raccolte-firme'],
    'segnalazioni': ['strade', 'reclami-pa', 'raccolta'],
    'strade': ['segnalazioni', 'faccio-ricorso', 'bilancio-comune'],
    'raccolta': ['tari', 'segnalazioni', 'per-te'],
    'rischi': ['scuole', 'segnalazioni', 'per-te'],
    'scuole': ['rischi', 'chiedo-gli-atti', 'iscrizioni'],
    'alberi': ['segnalazioni', 'associazione', 'raccolte-firme'],
}

NOMI = {h.strip('/'): n for b in casa.BRACCIA for n, h in b[4] if not h.startswith('http')}
NOMI['per-te'] = 'Per te'
BRACCIO_DI = {h.strip('/'): k for k, b in enumerate(casa.BRACCIA) for _, h in b[4] if not h.startswith('http')}

CONDIVIDI = ('<script>(() => { const b = document.getElementById(\'adesso-manda\'); if (!b) return; const u = location.origin + location.pathname;'
             ' b.addEventListener(\'click\', async () => { try { if (navigator.share) { await navigator.share({ title: document.title, url: u }); return; }'
             ' await navigator.clipboard.writeText(u); b.textContent = \'Indirizzo copiato\'; } catch { /* la persona ha chiuso: niente */ } }); })();</script>')


def blocco(strumento):
    voci = ''.join(f'<li><a href="../{c}/"><b>{esc(NOMI[c])}</b><span>{esc(QUANDO[c])}</span></a></li>' for c in DOPO[strumento])
    giochi = casa.giochi_di(BRACCIO_DI.get(strumento, -1))
    gioco = ''
    if giochi:
        t, h = giochi[sum(map(ord, strumento)) % len(giochi)]
        gioco = f'<li><a href="../{esc(h)}"><b>{esc(t)}</b><span>un gioco su queste regole, per allenarti</span></a></li>'
    return ('<!--adesso--><section class="adesso" aria-labelledby="t-adesso">'
            '<h2 id="t-adesso">E adesso?</h2>'
            '<div class="adesso-griglia">'
            f'<div><p class="adesso-etichetta">Spesso serve anche</p><ul>{voci}</ul></div>'
            '<div><p class="adesso-etichetta">Per non perdere il filo</p><ul>'
            '<li><a href="../calendario/"><b>Il calendario del Polpo</b><span>le scadenze dell’anno nel tuo telefono, senza lasciare dati</span></a></li>'
            + ('' if strumento == 'per-te' else '<li><a href="../per-te/"><b>Per te</b><span>la scheda del tuo Comune e della tua famiglia</span></a></li>')
            + gioco +
            '</ul><p class="adesso-manda"><button type="button" class="btn" id="adesso-manda">Manda questo strumento a chi ne ha bisogno</button></p></div>'
            '</div>' + CONDIVIDI + '</section><!--/adesso-->')


def main():
    for c, dopo in DOPO.items():
        for d in dopo:
            if d not in QUANDO or d not in NOMI or not os.path.isdir(os.path.join(REPO, d)):
                raise SystemExit(f'{c}: «{d}» non è uno strumento con la sua frase')
    n = 0
    for c in sorted(DOPO):
        p = os.path.join(REPO, c, 'index.html')
        s = open(p, encoding='utf-8').read()
        if '<!--braccia-->' not in s:
            print('  senza fila delle braccia, salto:', c)
            continue
        nuovo = re.sub(r'<!--adesso-->.*?<!--/adesso-->\n\n  ', '', s, flags=re.S)
        nuovo = nuovo.replace('<!--braccia-->', blocco(c) + '\n\n  <!--braccia-->', 1)
        if nuovo != s:
            open(p, 'w', encoding='utf-8').write(nuovo)
        n += 1
    mancanti = sorted(set(NOMI) - set(DOPO) - {'assistente', 'per-te'})
    print(n, 'strumenti con «E adesso?»' + (f'; senza: {", ".join(mancanti)}' if mancanti else ''))


if __name__ == '__main__':
    main()
