#!/usr/bin/env python3
"""Gera os comandos FigCraft (batch) que montam cada tela com instâncias da página Componentes.

uso: gerar_telas.py screens.json saida_dir [ascMS=10] [ascMono=9.3]
"""
import json, re, sys, os

ICON = {'i-folder': 3, 'i-folder-open': 9, 'i-drive': 16, 'i-floppy': 24, 'i-cd': 32, 'i-pc': 39, 'i-doc': 48,
        'i-video': 57, 'i-xls': 65, 'i-exe': 75, 'i-trash': 84, 'i-back': 93, 'i-up': 97, 'i-refresh': 101,
        'i-newfolder': 107, 'i-copy': 114, 'i-paste': 122, 'i-del': 130, 'i-props': 135, 'i-search': 144,
        'i-arrow': 150, 'i-check': 154, 'i-info16': 157, 'i-err16': 164, 'i-info32': 169, 'i-err32': 176, 'i-warn32': 181}
V = {
    'btn': {'Normal': 187, 'Padrão': 216, 'Desabilitado': 223, 'Pressionado': 230},
    'titlebar': {'Ativa': 259, 'Inativa': 277},
    'field': {'Texto': 336, 'Combo': 341},
    'prog': {'Normal': 345, 'Mini': 349, 'Fila': 352},
    'tool': {'Normal': 355, 'Desabilitado': 362},
    'sep': {'Vertical': 368, 'Horizontal': 369},
    'qitem': {'Aguardando': 549, 'Copiando': 564, 'Concluído': 578, 'Falhou': 592},
    'th': {'Esquerda': 619, 'Direita': 623},
    'bigbtn': {'Normal': 659, 'Desabilitado': 666},
}
CB = {(True, True): 294, (False, True): 301, (True, False): 307, (False, False): 313}
RB = {(True, True): 319, (False, True): 324, (True, False): 328, (False, False): 332}
FROW = {(False, True): 371, (False, False): 395, (True, True): 418, (True, False): 441}
TROW = {('Menos', False): 464, ('Mais', False): 479, ('Nenhum', False): 493,
        ('Menos', True): 507, ('Mais', True): 521, ('Nenhum', True): 535}
SINGLE = {'group': 606, 'vscroll': 610, 'sb': 617, 'menubar': 626, 'gauge': 632, 'crumb': 648}
NAMES = {'titlebar': 'Barra de título', 'menubar': 'Barra de menus', 'tool': 'Ferramenta', 'sep': 'Separador',
         'btn': 'Botão', 'bigbtn': 'Botão grande', 'cb': 'Checkbox', 'rb': 'Radio', 'field': 'Campo',
         'prog': 'Progresso', 'qitem': 'Item da fila', 'gauge': 'Unidade', 'crumb': 'Endereço', 'th': 'Coluna',
         'frow': 'Linha de arquivo', 'trow': 'Item da árvore', 'vscroll': 'Rolagem vertical', 'sb': 'Painel de status',
         'group': 'Grupo'}
# tamanho padrão de cada componente (para só redimensionar quando necessário)
RESIZE_W = {'titlebar', 'btn', 'bigbtn', 'field', 'prog', 'qitem', 'gauge', 'crumb', 'th', 'frow', 'trow', 'sb', 'group'}
RESIZE_H = {'titlebar', 'vscroll', 'group'}

ASC_MS = float(sys.argv[3]) if len(sys.argv) > 3 else 10.0
ASC_MONO = float(sys.argv[4]) if len(sys.argv) > 4 else 9.3


def scale_path(d, sx, sy):
    toks = re.findall(r'[MLHVZmlhvz]|-?[\d.]+', d)
    out, i, cmd = [], 0, None
    while i < len(toks):
        t = toks[i]
        if re.match(r'[A-Za-z]', t):
            cmd = t; out.append(t); i += 1
            if cmd in 'Zz':
                continue
            continue
        if cmd in 'ML':
            out.append(f'{float(toks[i]) * sx:g} {float(toks[i + 1]) * sy:g}'); i += 2
        elif cmd in 'Hh':
            out.append(f'{float(t) * sx:g}'); i += 1
        elif cmd in 'Vv':
            out.append(f'{float(t) * sy:g}'); i += 1
        else:
            i += 1
    return ' '.join(out)


class Gen:
    def __init__(self):
        self.cmds, self.n = [], 0
        self.styles = {}

    def ref(self):
        self.n += 1
        return f'n{self.n}'

    def c(self, command, params, as_=None):
        o = {'command': command, 'params': params}
        if as_:
            o['as'] = as_
        self.cmds.append(o)

    def style(self, ref, name, target=None):
        self.styles.setdefault((name, target), []).append({'$ref': ref})

    def flush_styles(self):
        for (name, target), ids in self.styles.items():
            p = {'ids': ids, 'style': name}
            if target:
                p['target'] = target
            self.c('style.apply', p)
        self.styles = {}

    # ---------------------------------------------------------------
    def frame(self, n, parent, pos=None):
        r = self.ref()
        kind = n['kind']
        props = {'fill': 'none', 'clip': kind in ('window', 'sunken')}
        p = {'type': 'frame', 'name': n['name'], 'width': n['w'], 'height': n['h'], 'props': props}
        if parent:
            p['parent'] = {'$ref': parent}; p['x'] = n['x']; p['y'] = n['y']
        else:
            p['x'], p['y'] = pos
        if kind == 'dialog':
            sh = self.ref()
            self.c('node.create', {'type': 'rectangle', 'name': 'Sombra', 'parent': {'$ref': parent}, 'x': n['x'] + 6,
                                   'y': n['y'] + 6, 'width': n['w'], 'height': n['h'], 'props': {'fill': '#00000040'}}, sh)
        self.c('node.create', p, r)
        if kind in ('window', 'dialog'):
            self.style(r, 'Win95/Face', 'fill'); self.style(r, 'Bisel/Elevado')
        elif kind == 'sunken':
            self.style(r, 'Win95/Branco', 'fill'); self.style(r, 'Bisel/Afundado')
        for k in n['children']:
            self.node(k, r)
        return r

    def text(self, n, parent):
        r = self.ref()
        runs = n['runs']
        chars = ''.join(x['t'] for x in runs)
        f = runs[0]
        asc = ASC_MONO if f['mono'] else ASC_MS * f['size'] / 11
        fam = 'DejaVu Sans Mono' if f['mono'] else 'MS Sans Serif'
        def fs(x):
            if x['mono']:
                return 'Bold' if x['bold'] else 'Book'
            return 'Bold' if x['bold'] else 'Regular'
        props = {'fontFamily': fam, 'fontStyle': fs(f), 'fontSize': f['size'], 'fill': f['color'] or '#000000'}
        self.c('node.create', {'type': 'text', 'text': chars, 'parent': {'$ref': parent}, 'x': n['x'],
                               'y': round(n['base'] - asc, 2), 'props': props}, r)
        pos = 0
        for x in runs:
            st = {}
            if fs(x) != props['fontStyle']:
                st['fontStyle'] = fs(x)
            if (x['color'] or '#000000') != props['fill']:
                st['textFills'] = [{'type': 'solid', 'color': x['color']}]
            if x['under'] and not f['under']:
                st['textDecoration'] = 'underline'
            if st:
                self.c('text.style', {'id': {'$ref': r}, 'start': pos, 'end': pos + len(x['t']), **st})
            pos += len(x['t'])
        if f['under']:
            self.c('node.set', {'ids': [{'$ref': r}], 'textDecoration': 'underline'})

    def inst(self, n, parent):
        k = n['comp']
        if k == 'cb':
            comp = CB[(n['on'], n['enabled'])]
        elif k == 'rb':
            comp = RB[(n['on'], n['enabled'])]
        elif k == 'frow':
            comp = FROW[(n['sel'], n['on'])]
        elif k == 'trow':
            comp = TROW[(n['exp'], n['sel'])]
        elif k in SINGLE:
            comp = SINGLE[k]
        else:
            comp = V[k][n['v']]
        r = self.ref()
        self.c('instance.create', {'component': comp, 'parent': {'$ref': parent}, 'x': n['x'], 'y': n['y']}, r)
        props = dict(n.get('props', {}))
        if n.get('icon') and n['icon'] in ICON:
            props['Ícone'] = ICON[n['icon']]
        if k == 'btn' and not props.get('Mostrar ícone'):
            props.pop('Mostrar ícone', None)
        if props:
            self.c('instance.setProperties', {'ids': [{'$ref': r}], 'properties': props})
        st = {}
        if k in RESIZE_W:
            st['width'] = n['w']
        if k in RESIZE_H:
            st['height'] = n['h']
        if k == 'sep':
            st['width' if n['v'] == 'Horizontal' else 'height'] = n['w'] if n['v'] == 'Horizontal' else n['h']
        if k == 'trow' and n.get('pad'):
            st['paddingLeft'] = n['pad']
        name = NAMES[k]
        lbl = props.get('Rótulo') or props.get('Nome') or props.get('Título') or props.get('Texto') or props.get('Valor')
        if lbl:
            st['name'] = f'{name} · {lbl}'
        if st:
            self.c('node.set', {'ids': [{'$ref': r}], **st})
        if k in ('prog', 'qitem', 'gauge') and n.get('fill') is not None and not (k == 'qitem' and n['v'] in ('Concluído',)):
            f = self.ref()
            self.c('node.find', {'root': {'$ref': r}, 'name': 'Preenchimento'}, f)
            self.c('node.set', {'ids': [{'$ref': f, 'field': 'ids/0'}], 'width': n['fill']})

    def icon(self, n, parent):
        r = self.ref()
        self.c('instance.create', {'component': ICON[n['icon']], 'parent': {'$ref': parent}, 'x': n['x'], 'y': n['y']}, r)
        native = 32 if n['icon'].endswith('32') else 16
        if abs(n['w'] - native) > 1:
            self.c('transform.scale', {'ids': [{'$ref': r}], 'factor': n['w'] / native})
        if n.get('opacity', 1) < 1:
            self.c('node.set', {'ids': [{'$ref': r}], 'opacity': n['opacity']})

    def spark(self, n, parent):
        r = self.ref()
        self.c('node.create', {'type': 'frame', 'name': 'Gráfico de velocidade', 'parent': {'$ref': parent}, 'x': n['x'],
                               'y': n['y'], 'width': n['w'], 'height': n['h'], 'props': {'fill': '#FFFFFF', 'clip': True}}, r)
        sx, sy = n['w'] / n['vb'][0], n['h'] / n['vb'][1]
        names = ['Grade', 'Linha', 'Área']
        for i, p in enumerate(n['paths']):
            props = {}
            if p.get('fill') and p['fill'] != 'none':
                props['fill'] = '#008000' if p['fill'] == '#008000' else p['fill']
                if p.get('opacity'):
                    props['opacity'] = float(p['opacity'])
            else:
                props['fill'] = 'none'
            if p.get('stroke') and not (p.get('fill') and p['fill'] != 'none'):
                props['stroke'] = '#C0C0C0' if p['stroke'] == '#c0c0c0' else p['stroke']
                props['strokeWeight'] = float(p.get('sw') or 1)
            self.c('node.create', {'type': 'vector', 'name': names[i] if i < 3 else 'Traço', 'parent': {'$ref': r},
                                   'x': 0, 'y': 0, 'path': scale_path(p['d'], sx, sy), 'props': props})

    def node(self, n, parent):
        t = n['type']
        if t == 'frame':
            self.frame(n, parent)
        elif t == 'inst':
            self.inst(n, parent)
        elif t == 'text':
            self.text(n, parent)
        elif t == 'icon':
            self.icon(n, parent)
        elif t == 'spark':
            self.spark(n, parent)


def main():
    screens = json.load(open(sys.argv[1], encoding='utf-8'))
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    pos = [(0, 0), (1300, 0), (2600, 0), (0, 820), (1300, 820)]
    for i, s in enumerate(screens):
        g = Gen()
        g.frame(s, None, pos[i])
        g.flush_styles()
        fn = os.path.join(out, f'tela{i + 1}.json')
        json.dump(g.cmds, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(fn, len(g.cmds), os.path.getsize(fn))


if __name__ == '__main__':
    main()
