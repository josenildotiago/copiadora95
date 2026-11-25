// Copiadora 95 — extrai a janela do programa (e diálogos) como árvore de componentes.
// Roda dentro de telas.html (Chrome headless). Saída: <script id="__out"> com JSON.
(async function () {
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 300));
  const P = n => Math.round(n * 100) / 100;

  function color(c) {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    if (p.length > 3 && p[3] === 0) return null;
    return '#' + p.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  const ascCache = {};
  const cv = document.createElement('canvas').getContext('2d');
  function asc(fam, size, weight) {
    const k = fam + size + weight;
    if (!(k in ascCache)) { cv.font = `${weight} ${size}px ${fam}`; ascCache[k] = cv.measureText('Hg').fontBoundingBoxAscent; }
    return ascCache[k];
  }
  const rect = el => el.getBoundingClientRect();
  const txt = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
  const iconOf = el => { const u = el && el.querySelector('use'); return u ? u.getAttribute('href').slice(1) : null; };

  function isInlinePlain(e) {
    if (e instanceof SVGElement) return false;
    const cs = getComputedStyle(e);
    if (cs.display !== 'inline') return false;
    return [...e.children].every(isInlinePlain);
  }
  function collectChars(el, chars) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) {
        const pcs = getComputedStyle(el);
        const st = {
          mono: /mono/i.test(pcs.fontFamily), size: parseFloat(pcs.fontSize), bold: parseInt(pcs.fontWeight) >= 600,
          color: color(pcs.color), under: /underline/.test(pcs.textDecorationLine), css: pcs.fontFamily
        };
        const t = n.textContent, rg = document.createRange();
        for (let i = 0; i < t.length; i++) {
          rg.setStart(n, i); rg.setEnd(n, i + 1);
          const rs = rg.getClientRects();
          if (!rs.length || rs[0].width < 0.01) continue;
          const rr = rs[0];
          chars.push({ ch: /\s/.test(t[i]) ? ' ' : t[i], l: rr.left, r: rr.right, t: rr.top, st });
        }
      } else if (n.nodeType === 1 && isInlinePlain(n) && getComputedStyle(n).display !== 'none') collectChars(n, chars);
    }
  }
  function texts(el, O, out, clip) {
    const chars = []; collectChars(el, chars);
    const segs = []; let cur = null;
    for (const c of chars) {
      if (clip && (c.r > clip.r + 0.5 || c.t + 6 > clip.b)) continue;
      if (!cur || Math.abs(c.t - cur.t) > 2 || c.l - cur.r > 1.5 || c.l < cur.r - 1) { cur = { t: c.t, r: c.r, chars: [] }; segs.push(cur); }
      cur.chars.push(c); cur.r = c.r;
    }
    for (const s of segs) {
      while (s.chars.length && s.chars[0].ch === ' ') s.chars.shift();
      while (s.chars.length && s.chars[s.chars.length - 1].ch === ' ') s.chars.pop();
      if (!s.chars.length) continue;
      const base = Math.max(...s.chars.map(c => c.t + asc(c.st.css, c.st.size, c.st.bold ? 700 : 400)));
      const runs = [];
      for (const c of s.chars) {
        const l = runs[runs.length - 1];
        if (l && l.st === c.st) l.t += c.ch; else runs.push({ st: c.st, t: c.ch });
      }
      out.push({
        type: 'text', x: P(s.chars[0].l - O.x), base: P(base - O.y),
        runs: runs.map(r => ({ t: r.t, mono: r.st.mono, size: r.st.size, bold: r.st.bold, color: r.st.color, under: r.st.under }))
      });
    }
  }
  const box = (el, O) => { const r = rect(el); return { x: P(r.left - O.x), y: P(r.top - O.y), w: P(r.width), h: P(r.height) }; };
  const fillW = el => { const f = el.querySelector('.fill'); return f ? P(rect(f).width) : 0; };

  function walk(el, O, out, clip) {
    if (el instanceof SVGElement) {
      if (el.tagName.toLowerCase() !== 'svg') return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none') return;
      if (el.classList.contains('spark')) {
        const b = box(el, O);
        const paths = [...el.querySelectorAll('path')].map(p => ({ d: p.getAttribute('d'), fill: p.getAttribute('fill'), stroke: p.getAttribute('stroke') || (p.parentNode.getAttribute && p.parentNode.getAttribute('stroke')), sw: p.getAttribute('stroke-width') || (p.parentNode.getAttribute && p.parentNode.getAttribute('stroke-width')), opacity: p.getAttribute('opacity') }));
        out.push({ type: 'spark', ...b, vb: [290, 44], paths });
        return;
      }
      out.push({ type: 'icon', icon: iconOf(el), ...box(el, O), opacity: parseFloat(cs.opacity) });
      return;
    }
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || el.classList.contains('overlay')) return;
    const C = el.classList, b = () => box(el, O);
    const add = o => out.push(o);

    if (C.contains('titlebar')) return add({ type: 'inst', comp: 'titlebar', v: C.contains('inactive') ? 'Inativa' : 'Ativa', ...b(), props: { 'Título': txt(el.querySelector('.tb-title')), 'Minimizar e maximizar': !!el.querySelector('.tb-btn.min') }, icon: iconOf(el.querySelector('.ico')) });
    if (C.contains('menubar')) return add({ type: 'inst', comp: 'menubar', ...b() });
    if (C.contains('tbtn')) return add({ type: 'inst', comp: 'tool', v: C.contains('off') ? 'Desabilitado' : 'Normal', ...b(), props: { 'Rótulo': txt(el) }, icon: iconOf(el) });
    if (C.contains('tb-sep')) return add({ type: 'inst', comp: 'sep', v: 'Vertical', ...b() });
    if (C.contains('divider')) return add({ type: 'inst', comp: 'sep', v: 'Horizontal', ...b() });
    if (C.contains('btn')) {
      if (C.contains('tall')) return add({ type: 'inst', comp: 'bigbtn', v: C.contains('off') ? 'Desabilitado' : 'Normal', ...b(), props: { 'Rótulo': txt(el) } });
      const v = C.contains('off') ? 'Desabilitado' : C.contains('pressed') ? 'Pressionado' : C.contains('def') ? 'Padrão' : 'Normal';
      const ic = iconOf(el);
      const bb = b();
      if (C.contains('def')) { bb.x -= 1; bb.y -= 1; bb.w += 2; bb.h += 2; }
      return add({ type: 'inst', comp: 'btn', v, ...bb, props: { 'Rótulo': txt(el), 'Mostrar ícone': !!ic }, icon: ic });
    }
    if (C.contains('checkline')) {
      const cb = el.querySelector('.cb'), rb = el.querySelector('.rb'), on = (cb || rb).classList.contains('on');
      return add({ type: 'inst', comp: cb ? 'cb' : 'rb', on, enabled: !C.contains('disabled'), ...b(), props: { 'Rótulo': txt(el) } });
    }
    if (C.contains('field')) return add({ type: 'inst', comp: 'field', v: el.querySelector('.caret') ? 'Combo' : 'Texto', ...b(), props: { 'Valor': txt(el.querySelector('.txt')) } });
    if (C.contains('prog')) return add({ type: 'inst', comp: 'prog', v: C.contains('mini') ? 'Mini' : 'Normal', ...b(), fill: fillW(el) });
    if (C.contains('qitem')) {
      const qs = el.querySelector('.qstate'), st = txt(qs);
      const v = qs.classList.contains('err') ? 'Falhou' : /Conclu/.test(st) ? 'Concluído' : /Aguard/.test(st) ? 'Aguardando' : 'Copiando';
      return add({ type: 'inst', comp: 'qitem', v, ...b(), props: { 'Nome': txt(el.querySelector('.qname')), 'Estado': st }, icon: iconOf(el), fill: fillW(el) });
    }
    if (C.contains('gauge')) return add({ type: 'inst', comp: 'gauge', ...b(), props: { 'Rótulo': txt(el.querySelector('.label')), 'Livre': txt(el.querySelector('.hint')) }, fill: fillW(el) });
    if (C.contains('crumb')) {
      const parts = [...el.querySelectorAll('span')].filter(s => !s.classList.contains('grip') && !s.classList.contains('last')).map(s => txt(s));
      return add({ type: 'inst', comp: 'crumb', ...b(), props: { 'Caminho': parts.join('  ').replace(/\s*›\s*/g, '  ›  ').trim(), 'Pasta atual': txt(el.querySelector('.last')) }, icon: iconOf(el) });
    }
    if (C.contains('th')) return add({ type: 'inst', comp: 'th', v: /flex-end/.test(cs.justifyContent) ? 'Direita' : 'Esquerda', ...b(), props: { 'Rótulo': txt(el), 'Ordenação': !!el.querySelector('.sort') } });
    if (C.contains('frow')) {
      const cells = [...el.children];
      return add({ type: 'inst', comp: 'frow', sel: C.contains('sel'), on: !!el.querySelector('.cb.on'), ...b(), icon: iconOf(cells[1]), props: { 'Nome': txt(cells[2]), 'Tamanho': txt(cells[3]), 'Tipo': txt(cells[4]), 'Modificado': txt(cells[5]) } });
    }
    if (C.contains('trow')) {
      const tw = el.querySelector('.tw');
      const exp = tw.classList.contains('plus') ? 'Mais' : tw.classList.contains('none') ? 'Nenhum' : 'Menos';
      return add({ type: 'inst', comp: 'trow', exp, sel: C.contains('sel'), ...b(), pad: parseFloat(cs.paddingLeft) || 0, icon: iconOf(el), props: { 'Rótulo': txt(el) } });
    }
    if (C.contains('vscroll')) return add({ type: 'inst', comp: 'vscroll', ...b() });
    if (C.contains('sb') && el.parentNode.classList.contains('statusbar')) return add({ type: 'inst', comp: 'sb', ...b(), props: { 'Texto': txt(el) } });

    // contêineres
    let frame = null, nO = O, nOut = out, nClip = clip;
    if (C.contains('group')) {
      const r = rect(el);
      frame = { type: 'frame', kind: 'group', name: 'Grupo · ' + txt(el.querySelector('.legend')), x: P(r.left - O.x), y: P(r.top - 6 - O.y), w: P(r.width), h: P(r.height + 6), children: [] };
      frame.children.push({ type: 'inst', comp: 'group', x: 0, y: 0, w: frame.w, h: frame.h, props: { 'Título': txt(el.querySelector('.legend')) } });
      nO = { x: r.left, y: r.top - 6 };
    } else if (C.contains('tree') || C.contains('list') || C.contains('log')) {
      const nm = C.contains('tree') ? 'Árvore' : C.contains('list') ? 'Lista de arquivos' : 'Registro';
      frame = { type: 'frame', kind: 'sunken', name: nm, ...b(), children: [] };
      const r = rect(el); nO = { x: r.left, y: r.top }; nClip = { r: r.right - 2, b: r.bottom - 2 };
    } else if (C.contains('dialog')) {
      frame = { type: 'frame', kind: 'dialog', name: 'Diálogo · ' + txt(el.querySelector('.tb-title')), ...b(), children: [] };
      const r = rect(el); nO = { x: r.left, y: r.top };
    } else if (C.contains('toolbar') || C.contains('statusbar')) {
      frame = { type: 'frame', kind: 'plain', name: C.contains('toolbar') ? 'Barra de ferramentas' : 'Barra de status', ...b(), children: [] };
      const r = rect(el); nO = { x: r.left, y: r.top };
    }
    if (frame) { out.push(frame); nOut = frame.children; }
    for (const k of el.children) {
      if (k.classList && k.classList.contains('legend')) continue;
      if (!(k instanceof SVGElement) && isInlinePlain(k)) continue;
      walk(k, nO, nOut, nClip);
    }
    texts(el, nO, nOut, nClip);
  }

  const screens = [];
  for (const sec of document.querySelectorAll('section.desktop')) {
    const win = sec.querySelector('.window');
    const r = rect(win), O = { x: r.left, y: r.top };
    const root = { type: 'frame', kind: 'window', name: '', x: 0, y: 0, w: P(r.width), h: P(r.height), children: [] };
    for (const k of win.children) walk(k, O, root.children, null);
    for (const d of sec.querySelectorAll('.dialog')) walk(d, O, root.children, null);
    const cap = sec.closest('.board').querySelector('.caption b');
    root.name = cap ? cap.textContent.trim() : 'Tela';
    screens.push(root);
  }
  const s = document.createElement('script');
  s.type = 'application/json'; s.id = '__out';
  s.textContent = JSON.stringify(screens).replace(/</g, '\\u003c');
  document.body.appendChild(s);
})().catch(e => { const s = document.createElement('script'); s.type = 'application/json'; s.id = '__out'; s.textContent = JSON.stringify({ error: String(e && e.stack || e) }); document.body.appendChild(s); });
