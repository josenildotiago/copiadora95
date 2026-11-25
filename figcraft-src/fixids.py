import re,glob,collections
SUF={'ellipse':'circular','path':'traço','line':'linha','polygon':'forma','text':'texto','g':'grupo','rect':'retângulo'}
for fn in glob.glob('svg/*.svg'):
    s=open(fn,encoding='utf-8').read()
    tags=collections.defaultdict(collections.Counter)
    for t,i in re.findall(r'<(\w+) id="([^"]*)"',s): tags[i][t]+=1
    conflicts={i:c.most_common(1)[0][0] for i,c in tags.items() if len(c)>1}
    def f(m):
        t,i=m.group(1),m.group(2)
        if i in conflicts and t!=conflicts[i]: i=f'{i} ({SUF.get(t,t)})'
        return f'<{t} id="{i}"'
    s=re.sub(r'<(\w+) id="([^"]*)"',f,s)
    open(fn,'w',encoding='utf-8').write(s)
    print(fn, {k:dict(tags[k]) for k in conflicts})
