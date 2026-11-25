(async function () {
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 300));

  const P = n => Math.round(n * 100) / 100;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const FAM = f => /mono/i.test(f) ? 'DejaVu Sans Mono' : 'MS Sans Serif';

  // ---------- 1. materializar ::before / ::after ----------
  const els = [...document.querySelectorAll('body *')].filter(e => !(e instanceof SVGElement));
  const pend = [];
  for (const el of els) {
    for (const ps of ['::before', '::after']) {
      const cs = getComputedStyle(el, ps);
      const c = cs.content;
      if (!c || c === 'none' || c === 'normal') continue;
      const props = {};
      for (let i = 0; i < cs.length; i++) { const p = cs[i]; if (p !== 'content') props[p] = cs.getPropertyValue(p); }
      const m = c.match(/^"(.*)"$/);
      pend.push({ el, ps, props, txt: m ? m[1] : '' });
    }
  }
  const st = document.createElement('style');
  st.textContent = '[data-npb]::before{content:none!important}[data-npa]::after{content:none!important}';
  document.head.appendChild(st);
  for (const p of pend) {
    const s = document.createElement('span');
    s.dataset.pseudo = p.ps;
    for (const k in p.props) s.style.setProperty(k, p.props[k]);
    s.textContent = p.txt;
    if (p.ps === '::before') { p.el.dataset.npb = '1'; p.el.insertBefore(s, p.el.firstChild); }
    else { p.el.dataset.npa = '1'; p.el.appendChild(s); }
  }
  await new Promise(r => setTimeout(r, 50));

  // ---------- helpers ----------
  function color(c) {
    if (!c) return null;
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    const a = p.length > 3 ? p[3] : 1;
    if (a <= 0.001) return null;
    return { hex: '#' + p.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(), a };
  }
  const fillA = (col, op) => { let s = `fill="${col.hex}"`; const a = col.a * op; if (a < 0.999) s += ` fill-opacity="${P(a)}"`; return s; };
  const strokeA = (col, op) => { let s = `stroke="${col.hex}"`; const a = col.a * op; if (a < 0.999) s += ` stroke-opacity="${P(a)}"`; return s; };
  function splitTop(s) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; }
  function shadows(s) {
    if (!s || s === 'none') return [];
    return splitTop(s).map(part => {
      const col = (part.match(/rgba?\([^)]+\)/) || [null])[0];
      const rest = part.replace(/rgba?\([^)]+\)/, '').replace('inset', '').trim().split(/\s+/).map(parseFloat);
      return { color: color(col), inset: /inset/.test(part), dx: rest[0] || 0, dy: rest[1] || 0, blur: rest[2] || 0, spread: rest[3] || 0 };
    });
  }
  const isect = (a, b) => { if (!a) return b; if (!b) return a; const l = Math.max(a.l, b.l), t = Math.max(a.t, b.t), r = Math.min(a.r, b.r), bt = Math.min(a.b, b.b); return { l, t, r, b: bt }; };

  const ascCache = {};
  const cv = document.createElement('canvas').getContext('2d');
  function asc(fam, size, weight) {
    const k = fam + size + weight;
    if (!(k in ascCache)) { cv.font = `${weight} ${size}px ${fam}`; ascCache[k] = cv.measureText('Hg').fontBoundingBoxAscent; }
    return ascCache[k];
  }

  const NAMES = {
    desktop: 'Área de trabalho', window: 'Janela', titlebar: 'Barra de título', 'tb-title': 'Título', 'tb-btns': 'Controles da janela',
    'tb-btn': 'Botão janela', menubar: 'Menu', menu: 'Menu', toolbar: 'Barra de ferramentas', tbtn: 'Ferramenta', 'tb-sep': 'Separador',
    statusbar: 'Barra de status', sb: 'Status', taskbar: 'Barra de tarefas', start: 'Iniciar', taskbtn: 'Tarefa', tray: 'Bandeja', tsep: 'Separador',
    btn: 'Botão', field: 'Campo', txt: 'Valor', caret: 'Seta', cb: 'Checkbox', rb: 'Radio', checkline: 'Opção', prog: 'Progresso', fill: 'Preenchimento',
    qitem: 'Item da fila', queue: 'Fila', qname: 'Nome', qstate: 'Estado', log: 'Registro', list: 'Lista de arquivos', thead: 'Cabeçalho', th: 'Coluna',
    tbody: 'Linhas', frow: 'Arquivo', trow: 'Pasta', tw: 'Expandir', tree: 'Árvore', crumb: 'Endereço', grip: 'Alça', vscroll: 'Rolagem',
    'sb-btn': 'Seta rolagem', thumb: 'Cursor rolagem', dialog: 'Diálogo', overlay: 'Véu modal', body: 'Corpo', foot: 'Rodapé', 'dlg-msg': 'Mensagem',
    divider: 'Divisor', ln: 'Linha do log', t: 'Hora', legend: 'Legenda', group: 'Grupo', col: 'Coluna', content: 'Conteúdo', ico: 'Ícone', sort: 'Ordenar', last: 'Atual', small: 'Detalhe', err: 'Erro', rowline: 'Linha', hint: 'Dica', label: 'Rótulo', gauge: 'Medidor', spark: 'Gráfico', num: 'Número', name: 'Nome', sep: 'Sep'
  };
  const WITH_TEXT = new Set(['btn', 'tbtn', 'taskbtn', 'frow', 'trow', 'qitem', 'checkline', 'menu', 'th', 'sb', 'field', 'start', 'dialog', 'group', 'fieldset', 'panel', 'gbox']);
  function nameOf(el) {
    const cls = [...el.classList].filter(c => c !== 'on' || el.classList.length === 1);
    let base = null, key = null;
    for (const c of cls) if (NAMES[c]) { base = NAMES[c]; key = c; break; }
    if (!base) base = cls.length ? cls[0] : el.tagName.toLowerCase();
    const mods = cls.filter(c => c !== key && ['on', 'off', 'sel', 'def', 'active', 'disabled', 'done', 'min', 'max', 'close', 'up', 'down', 'plus', 'pressed', 'inactive', 'wide', 'tall', 'mini', 'err'].includes(c));
    let n = base + (mods.length ? ' [' + mods.join(', ') + ']' : '');
    if (el.classList.contains('group')) { const lg = el.querySelector('.legend'); if (lg) return 'Grupo · ' + lg.textContent.trim(); }
    if (cls.some(c => WITH_TEXT.has(c)) || !cls.length) {
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (t) n += ' · ' + (t.length > 28 ? t.slice(0, 28) + '…' : t);
    }
    return n;
  }

  // ---------- 2. conversão ----------
  let gradN = 0;
  function convert(sec, title) {
    const R = sec.getBoundingClientRect();
    const ox = R.left, oy = R.top;
    const defs = [];
    const root = { name: 'Área de trabalho', items: [] };

    function isInlinePlain(e) {
      if (e instanceof SVGElement || e.dataset.pseudo) return false;
      const cs = getComputedStyle(e);
      if (cs.display !== 'inline') return false;
      if (color(cs.backgroundColor) || cs.backgroundImage !== 'none') return false;
      if (['Top', 'Right', 'Bottom', 'Left'].some(s => parseFloat(cs['border' + s + 'Width']) > 0)) return false;
      return [...e.children].every(isInlinePlain);
    }

    function paintBox(el, cs, g, ctx, op) {
      const r = el.getBoundingClientRect();
      let x = r.left - ox, y = r.top - oy, w = r.width, h = r.height;
      let tf = '';
      if (cs.transform && cs.transform !== 'none') {
        const m = cs.transform.match(/matrix\(([^)]+)\)/);
        if (m) {
          const [a, b] = m[1].split(',').map(parseFloat);
          const ang = Math.atan2(b, a) * 180 / Math.PI;
          const cx = x + w / 2, cy = y + h / 2;
          w = el.offsetWidth; h = el.offsetHeight; x = cx - w / 2; y = cy - h / 2;
          tf = `rotate(${P(ang)} ${P(cx)} ${P(cy)})`;
        }
      }
      if (ctx.clip) { const c = ctx.clip; if (x >= c.r - ox || y >= c.b - oy || x + w <= c.l - ox || y + h <= c.t - oy) return; }
      const out = [];
      const bt = parseFloat(cs.borderTopWidth) || 0, brw = parseFloat(cs.borderRightWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0, bl = parseFloat(cs.borderLeftWidth) || 0;
      const rad = cs.borderTopLeftRadius;
      const circle = (rad.endsWith('%') && parseFloat(rad) >= 50) || (parseFloat(rad) >= Math.min(w, h) / 2 && parseFloat(rad) > 0);
      const radius = circle ? 0 : parseFloat(rad) || 0;
      const rect = (X, Y, W, H, col, nm = 'Fundo') => {
        if (W <= 0 || H <= 0 || !col) return;
        // recorte por overflow
        if (ctx.clip && !tf) {
          const c = ctx.clip; const l = Math.max(X, c.l - ox), t = Math.max(Y, c.t - oy), rr = Math.min(X + W, c.r - ox), b = Math.min(Y + H, c.b - oy);
          if (rr <= l || b <= t) return; X = l; Y = t; W = rr - l; H = b - t;
        }
        out.push(`<rect id="${nm}" x="${P(X)}" y="${P(Y)}" width="${P(W)}" height="${P(H)}" ${fillA(col, op)}${radius ? ` rx="${radius}"` : ''}/>`);
      };
      const sh = shadows(cs.boxShadow);
      // 1. sombras externas
      for (const s of [...sh].reverse()) if (!s.inset && s.color) rect(x + s.dx - s.spread, y + s.dy - s.spread, w + 2 * s.spread, h + 2 * s.spread, s.color, 'Sombra');
      // 2. fundo
      const bg = color(cs.backgroundColor);
      if (bg) {
        if (circle) out.push(`<ellipse id="Fundo" cx="${P(x + w / 2)}" cy="${P(y + h / 2)}" rx="${P(w / 2)}" ry="${P(h / 2)}" ${fillA(bg, op)}/>`);
        else rect(x, y, w, h, bg);
      }
      // 3. imagens de fundo
      const bi = cs.backgroundImage;
      if (bi && bi !== 'none') {
        if (/repeating-conic-gradient/.test(bi)) rect(x, y, w, h, { hex: '#E0E0E0', a: 1 }, 'Pontilhado');
        else if (/repeating-linear-gradient/.test(bi)) {
          const inner = bi.slice(bi.indexOf('(') + 1, bi.lastIndexOf(')'));
          const parts = splitTop(inner).slice(1);
          const pairs = [];
          for (const p of parts) { const col = color((p.match(/rgba?\([^)]+\)/) || [''])[0]); const nums = p.replace(/rgba?\([^)]+\)/, '').trim().split(/\s+/).filter(Boolean).map(parseFloat); for (const n of nums) pairs.push({ col, n }); }
          const c1 = pairs[0].col, A = Math.max(...pairs.filter(q => q.col && c1 && q.col.hex === c1.hex).map(q => q.n));
          const B = Math.max(...pairs.map(q => q.n)), c2 = pairs[pairs.length - 1].col;
          rect(x, y, w, h, c2);
          for (let k = 0; x + k * B < x + w - 0.01; k++) rect(x + k * B, y, Math.min(A, w - k * B), h, c1, 'Bloco');
        } else if (/linear-gradient/.test(bi)) {
          const inner = bi.slice(bi.indexOf('(') + 1, bi.lastIndexOf(')'));
          const parts = splitTop(inner);
          if (/deg|to /.test(parts[0])) parts.shift();
          const id = 'g' + (++gradN);
          const stops = parts.map((p, i) => { const col = color((p.match(/rgba?\([^)]+\)/) || [''])[0]); const pos = (p.match(/([\d.]+)%/) || [0, i / (parts.length - 1) * 100])[1]; return `<stop offset="${parseFloat(pos) / 100}" stop-color="${col ? col.hex : '#000'}"/>`; });
          defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${stops.join('')}</linearGradient>`);
          out.push(`<rect x="${P(x)}" y="${P(y)}" width="${P(w)}" height="${P(h)}" id="Gradiente" fill="url(#${id})"${op < 1 ? ` opacity="${P(op)}"` : ''}/>`);
        }
      }
      // 4. sombras internas (bisel)
      const px = x + bl, py = y + bt, pw = w - bl - brw, ph = h - bt - bb;
      for (const s of [...sh].reverse()) {
        if (!s.inset || !s.color) continue;
        if (circle) {
          const cx = x + w / 2, cy = y + h / 2, rr = w / 2 - bl - 0.5, k = rr * Math.SQRT1_2;
          const tl = s.dx > 0 || s.dy > 0;
          const p1 = tl ? [cx - k, cy + k] : [cx + k, cy - k], p2 = tl ? [cx + k, cy - k] : [cx - k, cy + k];
          out.push(`<path id="Bisel" d="M${P(p1[0])} ${P(p1[1])} A${P(rr)} ${P(rr)} 0 0 1 ${P(p2[0])} ${P(p2[1])}" fill="none" ${strokeA(s.color, op)} stroke-width="1"/>`);
          continue;
        }
        if (s.dy > 0) rect(px, py, pw, s.dy, s.color, 'Bisel');
        if (s.dx > 0) rect(px, py, s.dx, ph, s.color, 'Bisel');
        if (s.dy < 0) rect(px, py + ph + s.dy, pw, -s.dy, s.color, 'Bisel');
        if (s.dx < 0) rect(px + pw + s.dx, py, -s.dx, ph, s.color, 'Bisel');
      }
      // 5. bordas
      const side = (wd, st, col, pts, line, which) => {
        if (!(wd > 0) || st === 'none' || st === 'hidden') return;
        const c = color(col); if (!c) return;
        if (st === 'dotted' || st === 'dashed') {
          out.push(`<line id="Borda" x1="${P(line[0])}" y1="${P(line[1])}" x2="${P(line[2])}" y2="${P(line[3])}" ${strokeA(c, op)} stroke-width="${wd}" stroke-dasharray="${st === 'dotted' ? '1 1' : '3 2'}"/>`);
          return;
        }
        if (allVis) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); rectB(xs, ys, c, which); return; }
        out.push(`<polygon id="Seta" points="${pts.map(p => P(p[0]) + ',' + P(p[1])).join(' ')}" ${fillA(c, op)}/>`);
      };
      const vis = s => { const wd = parseFloat(cs['border' + s + 'Width']) || 0; return wd > 0 && !['none', 'hidden'].includes(cs['border' + s + 'Style']) && !!color(cs['border' + s + 'Color']); };
      const nVis = ['Top', 'Right', 'Bottom', 'Left'].filter(vis).length;
      const allVis = w - bl - brw > 0.5 && h - bt - bb > 0.5;
      // lados retos: topo/esquerda param antes do canto; base/direita ocupam o canto (estilo Win95)
      const rectB = (xs, ys, c, which) => {
        let X, Y, W, H;
        if (which === 'T') { X = x; Y = y; W = w - brw; H = bt; }
        if (which === 'L') { X = x; Y = y; W = bl; H = h - bb; }
        if (which === 'B') { X = x; Y = y + h - bb; W = w; H = bb; }
        if (which === 'R') { X = x + w - brw; Y = y; W = brw; H = h; }
        rect(X, Y, W, H, c, 'Borda');
      };
      if (circle) {
        if (bt > 0) { const c = color(cs.borderTopColor); if (c) out.push(`<ellipse id="Borda" cx="${P(x + w / 2)}" cy="${P(y + h / 2)}" rx="${P(w / 2 - bt / 2)}" ry="${P(h / 2 - bt / 2)}" fill="none" ${strokeA(c, op)} stroke-width="${bt}"/>`); }
      } else {
        side(bt, cs.borderTopStyle, cs.borderTopColor, [[x, y], [x + w, y], [x + w - brw, y + bt], [x + bl, y + bt]], [x, y + bt / 2, x + w, y + bt / 2], 'T');
        side(brw, cs.borderRightStyle, cs.borderRightColor, [[x + w, y], [x + w, y + h], [x + w - brw, y + h - bb], [x + w - brw, y + bt]], [x + w - brw / 2, y, x + w - brw / 2, y + h], 'R');
        side(bb, cs.borderBottomStyle, cs.borderBottomColor, [[x, y + h], [x + w, y + h], [x + w - brw, y + h - bb], [x + bl, y + h - bb]], [x, y + h - bb / 2, x + w, y + h - bb / 2], 'B');
        side(bl, cs.borderLeftStyle, cs.borderLeftColor, [[x, y], [x, y + h], [x + bl, y + h - bb], [x + bl, y + bt]], [x + bl / 2, y, x + bl / 2, y + h], 'L');
      }
      // 6. outline
      const ow = parseFloat(cs.outlineWidth) || 0;
      if (cs.outlineStyle !== 'none' && ow > 0) {
        const c = color(cs.outlineColor);
        const off = parseFloat(cs.outlineOffset) || 0, d = off + ow / 2;
        if (c) out.push(`<rect id="Foco" x="${P(x - d)}" y="${P(y - d)}" width="${P(w + 2 * d)}" height="${P(h + 2 * d)}" fill="none" ${strokeA(c, op)} stroke-width="${ow}"${cs.outlineStyle === 'dotted' ? ' stroke-dasharray="1 1"' : ''}/>`);
      }
      if (!out.length) return;
      if (tf) g.items.push(`<g transform="${tf}">${out.join('')}</g>`);
      else g.items.push(...out);
    }

    function emitSvg(svg, g, ctx) {
      const cs = getComputedStyle(svg);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = svg.getBoundingClientRect();
      if (r.width < 0.5 || r.height < 0.5) return;
      const x = r.left - ox, y = r.top - oy, w = r.width, h = r.height;
      if (ctx.clip) { const c = ctx.clip, cx = r.left + w / 2, cy = r.top + h / 2; if (cx < c.l || cx > c.r || cy < c.t || cy > c.b) return; }
      const op = ctx.op * parseFloat(cs.opacity);
      const gray = ctx.gray || /grayscale/.test(cs.filter);
      let vb, content, nm, par = svg.getAttribute('preserveAspectRatio') || '';
      const use = svg.querySelector('use');
      if (use) {
        const id = (use.getAttribute('href') || use.getAttribute('xlink:href')).slice(1);
        const sym = document.getElementById(id);
        if (!sym) return;
        vb = sym.viewBox.baseVal; content = sym.innerHTML; nm = 'Ícone · ' + id.replace(/^i-/, '');
        par = sym.getAttribute('preserveAspectRatio') || par;
      } else {
        vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : { x: 0, y: 0, width: w, height: h };
        content = svg.innerHTML; nm = svg.classList.contains('spark') ? 'Gráfico de velocidade' : 'Desenho';
      }
      let sx = w / vb.width, sy = h / vb.height, tx = x, ty = y;
      if (!/none/.test(par)) { const s = Math.min(sx, sy); tx += (w - vb.width * s) / 2; ty += (h - vb.height * s) / 2; sx = sy = s; }
      if (gray) content = content.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (m, hx) => {
        if (hx.length === 3) hx = hx.split('').map(c => c + c).join('');
        const v = parseInt(hx, 16), L = Math.round(0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255));
        return '#' + L.toString(16).padStart(2, '0').repeat(3);
      });
      content = content.replace(/\s+/g, ' ');
      g.items.push({ name: nm, attrs: `transform="translate(${P(tx)},${P(ty)}) scale(${P(sx)},${P(sy)}) translate(${-vb.x},${-vb.y})"${op < 0.999 ? ` opacity="${P(op)}"` : ''}`, items: [content] });
    }

    function collectChars(el, chars) {
      for (const n of el.childNodes) {
        if (n.nodeType === 3) {
          const pcs = getComputedStyle(el);
          const style = {
            fam: FAM(pcs.fontFamily), cssFam: pcs.fontFamily, size: parseFloat(pcs.fontSize), weight: parseInt(pcs.fontWeight) >= 600 ? 700 : 400,
            color: color(pcs.color), under: /underline/.test(pcs.textDecorationLine), shadow: pcs.textShadow
          };
          const t = n.textContent;
          const rg = document.createRange();
          for (let i = 0; i < t.length; i++) {
            rg.setStart(n, i); rg.setEnd(n, i + 1);
            const rs = rg.getClientRects();
            if (!rs.length) continue;
            const rr = rs[0];
            if (rr.width < 0.01) continue;
            chars.push({ ch: /\s/.test(t[i]) ? ' ' : t[i], l: rr.left, r: rr.right, t: rr.top, b: rr.bottom, st: style });
          }
        } else if (n.nodeType === 1 && !(n instanceof SVGElement) && isInlinePlain(n)) {
          if (getComputedStyle(n).display !== 'none') collectChars(n, chars);
        }
      }
    }

    function emitText(el, g, ctx) {
      const chars = [];
      collectChars(el, chars);
      if (!chars.length) return;
      // linhas/segmentos
      const segs = [];
      let cur = null;
      for (const c of chars) {
        if (ctx.clip) { const k = ctx.clip, cy = (c.t + c.b) / 2; if (c.r > k.r + 0.5 || c.l < k.l - 0.5 || cy < k.t || cy > k.b) continue; }
        if (!cur || Math.abs(c.t - cur.t) > 2 || c.l - cur.r > 1.5 || c.l < cur.r - 1) { cur = { t: c.t, r: c.r, chars: [] }; segs.push(cur); }
        cur.chars.push(c); cur.r = c.r;
      }
      for (const s of segs) {
        while (s.chars.length && s.chars[0].ch === ' ') s.chars.shift();
        while (s.chars.length && s.chars[s.chars.length - 1].ch === ' ') s.chars.pop();
        if (!s.chars.length) continue;
        const x = s.chars[0].l - ox;
        const base = Math.max(...s.chars.map(c => c.t + asc(c.st.cssFam, c.st.size, c.st.weight))) - oy;
        // spans por estilo
        const spans = [];
        for (const c of s.chars) {
          const last = spans[spans.length - 1];
          if (last && last.st === c.st) last.txt += c.ch; else spans.push({ st: c.st, txt: c.ch });
        }
        const tspan = (sp, col) => `<tspan font-family="${sp.st.fam}" font-size="${sp.st.size}" font-weight="${sp.st.weight}" ${fillA(col || sp.st.color || { hex: '#000000', a: 1 }, ctx.op)}${sp.st.under ? ' text-decoration="underline"' : ''}>${esc(sp.txt)}</tspan>`;
        const sh = shadows(s.chars[0].st.shadow)[0];
        if (sh && sh.color) g.items.push(`<text x="${P(x + sh.dx)}" y="${P(base + sh.dy)}" xml:space="preserve">${spans.map(sp => tspan(sp, sh.color)).join('')}</text>`);
        g.items.push(`<text x="${P(x)}" y="${P(base)}" xml:space="preserve">${spans.map(sp => tspan(sp)).join('')}</text>`);
      }
    }

    function walk(el, grp, ctx) {
      if (el instanceof SVGElement) { if (el.tagName.toLowerCase() === 'svg') emitSvg(el, grp, ctx); return; }
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const op = ctx.op * parseFloat(cs.opacity);
      let g = grp;
      if (el !== sec && (el.classList.length > 0 && !el.dataset.pseudo)) { g = { name: nameOf(el), items: [] }; grp.items.push(g); }
      paintBox(el, cs, g, ctx, op);
      const nctx = { op, gray: ctx.gray || /grayscale/.test(cs.filter), clip: ctx.clip };
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        const r = el.getBoundingClientRect();
        nctx.clip = isect(ctx.clip, { l: r.left + (parseFloat(cs.borderLeftWidth) || 0), t: r.top + (parseFloat(cs.borderTopWidth) || 0), r: r.right - (parseFloat(cs.borderRightWidth) || 0), b: r.bottom - (parseFloat(cs.borderBottomWidth) || 0) });
      }
      const kids = [...el.children].filter(k => k instanceof SVGElement || !isInlinePlain(k));
      const flow = kids.filter(k => k instanceof SVGElement || !['absolute', 'fixed'].includes(getComputedStyle(k).position));
      const pos = kids.filter(k => !flow.includes(k));
      for (const k of flow) walk(k, g, nctx);
      emitText(el, g, nctx);
      for (const k of pos) walk(k, g, nctx);
    }

    walk(sec, root, { op: 1, gray: false, clip: null });

    // limpar grupos vazios / achatar grupos com um único filho sem nome útil
    function prune(g) {
      g.items = g.items.map(it => typeof it === 'string' ? it : prune(it)).filter(it => it && (typeof it === 'string' || it.items.length));
      return g;
    }
    prune(root);
    function flat(g) {
    g.items = g.items.map(it => {
      if (typeof it === 'string') return it;
      flat(it);
      if (!it.attrs && it.items.length === 1 && typeof it.items[0] === 'string') {
        const s = it.items[0];
        return s.startsWith('<text') ? s : s.replace(/^<(\w+)( id="[^"]*")?/, (m, tag) => `<${tag} id="${esc(it.name)}"`);
      }
      return it;
    });
    return g;
  }
  flat(root);
  const ser = g => typeof g === 'string' ? g : `<g id="${esc(g.name)}"${g.attrs ? ' ' + g.attrs : ''}>${g.items.map(ser).join('')}</g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${P(R.width)}" height="${P(R.height)}" viewBox="0 0 ${P(R.width)} ${P(R.height)}"><defs>${defs.join('')}</defs>${ser(root)}</svg>`;
  }

  const screens = [];
  for (const sec of document.querySelectorAll('section.desktop')) {
    const board = sec.closest('.board');
    const cap = board && board.querySelector('.caption b');
    screens.push({ tela: sec.dataset.tela, title: cap ? cap.textContent.trim() : 'Tela ' + sec.dataset.tela, svg: convert(sec) });
  }
  const s = document.createElement('script');
  s.type = 'application/json'; s.id = '__out';
  s.textContent = JSON.stringify(screens).replace(/</g, '\\u003c');
  document.body.appendChild(s);
  document.body.dataset.done = '1';
})().catch(e => { const s = document.createElement('script'); s.type = 'application/json'; s.id = '__out'; s.textContent = JSON.stringify({ error: String(e && e.stack || e) }); document.body.appendChild(s); });
