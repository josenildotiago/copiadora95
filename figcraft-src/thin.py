import re,glob
pat=re.compile(r'<rect id="([^"]*)" x="([\d.\-]+)" y="([\d.\-]+)" width="([\d.]+)" height="([\d.]+)" fill="(#[0-9A-Fa-f]{6})"(?: fill-opacity="([\d.]+)")?/>')
for fn in glob.glob('svg/*.svg'):
    s=open(fn,encoding='utf-8').read(); n=0
    def f(m):
        global n
        i,x,y,w,h,c,o=m.groups(); x,y,w,h=map(float,(x,y,w,h))
        if max(w,h)/max(min(w,h),0.01) <= 120: return m.group(0)
        n+=1
        op=f' stroke-opacity="{o}"' if o else ''
        if w>=h: return f'<line id="{i}" x1="{x:g}" y1="{y+h/2:g}" x2="{x+w:g}" y2="{y+h/2:g}" stroke="{c}" stroke-width="{h:g}"{op}/>'
        return f'<line id="{i}" x1="{x+w/2:g}" y1="{y:g}" x2="{x+w/2:g}" y2="{y+h:g}" stroke="{c}" stroke-width="{w:g}"{op}/>'
    s=pat.sub(f,s)
    open(fn,'w',encoding='utf-8').write(s); print(fn,n)
