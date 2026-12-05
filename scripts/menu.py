"""Il menu in alto di ogni strumento: poche voci fisse («Per te», «Chiedi al Polpo», «Navigatore»),
lo strumento in cui sei, e «Tutti gli strumenti», che apre un pannello con gli strumenti divisi
per le otto braccia del Polpo (da scripts/casa-polpo.py). I collegamenti restano tutti nella pagina,
così gli strumenti trovano gli indirizzi degli altri con `.famiglia a[data-strumento=…]`.
Uso: python3 -I -B scripts/menu.py
"""
import html
import importlib.util
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('casa', os.path.join(REPO, 'scripts', 'casa-polpo.py'))
casa = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(casa)

FISSE = [('per-te', 'Per te'), ('assistente', 'Chiedi al Polpo'), ('navigatore', 'Navigatore')]
esc = lambda t: html.escape(str(t), quote=True)


def gruppi():
    out = []
    for k, b in enumerate(casa.BRACCIA):
        voci = [(h.strip('/'), nome) for nome, h in b[4] if not h.startswith('http') and os.path.isdir(os.path.join(REPO, h.strip('/')))]
        if voci:
            out.append((k, b[1], voci))
    return out


def blocco(attuale):
    g = gruppi()
    nomi = {c: n for _, _, voci in g for c, n in voci}
    corrente = lambda c: ' aria-current="page"' if c == attuale else ''
    righe = [f'  <a href="../{c}/" data-strumento="{c}"{corrente(c)}>{esc(n)}</a>' for c, n in FISSE]
    if attuale in nomi and attuale not in dict(FISSE):
        righe.append(f'  <a href="../{attuale}/" class="menu-qui" aria-current="page">{esc(nomi[attuale])}</a>')
    pannello = ''.join(
        f'<section><p class="menu-braccio">{k + 1:02d} · {esc(mestiere)}</p>'
        + ''.join(f'<a href="../{c}/" data-strumento="{c}"{"" if c != attuale else " aria-current=\"page\""}>{esc(n)}</a>' for c, n in voci)
        + '</section>' for k, mestiere, voci in g)
    righe.append(f'  <details class="menu-strumenti"><summary>Tutti gli strumenti</summary><div class="menu-pannello">{pannello}'
                 '<section><p class="menu-braccio">Leggere e giocare</p><a href="../storie/">Le storie</a><a href="../legge/">Il Polpo legge per te</a>'
                 '<a href="../giochi/">Gioca con il Polpo</a><a href="../catalogo/">Il catalogo completo</a></section></div></details>')
    righe.append('  <a href="../giochi/">Giochi</a>')
    righe.append('  <a href="../storie/">Le storie</a>')
    righe.append('  <a href="../legge/">Il Polpo legge</a>')
    return '  <div class="famiglia-voci">\n' + '\n'.join(righe) + '\n  </div>'


CHIUDI = ('<script>(() => { const d = document.currentScript.parentElement.querySelector(\'.menu-strumenti\'); if (!d) return;'
          ' document.addEventListener(\'click\', (e) => { if (d.open && !d.contains(e.target)) d.open = false; });'
          ' document.addEventListener(\'keydown\', (e) => { if (e.key === \'Escape\' && d.open) { d.open = false; d.querySelector(\'summary\').focus(); } }); })();</script>')


def main(solo=None):
    note = {c for _, _, voci in gruppi() for c, _ in voci} | {c for c, _ in FISSE}
    n = 0
    for c in sorted(note):
        if solo and c not in solo:
            continue
        p = os.path.join(REPO, c, 'index.html')
        if not os.path.exists(p):
            continue
        s = open(p, encoding='utf-8').read()
        if '<div class="famiglia-voci">' not in s:
            continue
        s = re.sub(r'  <div class="famiglia-voci">.*?\n  </div>', lambda m: blocco(c), s, count=1, flags=re.S)
        s = re.sub(r'\n\s*<script>\(\(\) => \{ const d = document\.currentScript\.parentElement\.querySelector\(\'\.menu-strumenti\'\).*?</script>', '', s, flags=re.S)
        s = s.replace('\n  </nav>', '\n    ' + CHIUDI + '\n  </nav>', 1)
        open(p, 'w', encoding='utf-8').write(s)
        n += 1
    print(n, 'menu scritti')


if __name__ == '__main__':
    main()
