import re,sys
from pathlib import Path
W=Path('C:/Users/kikit/Desktop/sante-appli/.claude/worktrees/bulle-b'); B=W/'bulle-b'
h=(W/'riviere/index.html').read_text(encoding='utf8'); css=h[h.index('<style>')+7:h.index('</style>')]
css=css.replace('__AUTO_GAUCHE__','50%')+'\n/*PLANCHE*/\n'+(W/'riviere/tilleuls19/planche.css').read_text(encoding='utf8')+'\n/*MENU*/\n'+(W/'riviere/tilleuls19/menu_bulle.css').read_text(encoding='utf8')
css=css.replace('planche19','planche').replace('details19','details')
src=''.join(f.read_text(encoding='utf8') for f in B.glob('code/**/*.js'))+(B/'page.html').read_text(encoding='utf8')
mots=set(re.findall(r'[A-Za-z_][\w-]*',src))
def jetons(s): return re.findall(r'[#.]([A-Za-z_][\w-]*)',re.sub(r'\([^)]*\.[a-z0-9]+["\')]','',s))
out=[]; jetes=[]
def couper(sel):
    r=[];n=0;c=''
    for x in sel:
        if x=='(':n+=1
        if x==')':n-=1
        if x==','and n==0: r.append(c);c=''
        else:c+=x
    return [s.strip() for s in r+[c] if s.strip()]
def vivre(sel):
    # :is(#a,#b) : garde les vivants
    def isr(m):
        L=[x for x in couper(m.group(1)) if all(j in mots for j in jetons(x))]
        return ':is('+','.join(L)+')' if L else '#MORT__'
    g=[]
    for s in couper(sel):
        t=re.sub(r':is\(([^)]*)\)',isr,s)
        if '#MORT__' in t or not all(j in mots for j in jetons(t)): jetes.append(s)
        else: g.append(t)
    return ', '.join(g)
def traiter(css,niv=0):
    i=0;r=[]
    while i<len(css):
        if css[i].isspace(): i+=1; continue
        if css.startswith('/*',i): j=css.index('*/',i)+2; r.append(css[i:j]); i=j; continue
        j=css.index('{',i); sel=css[i:j].strip(); n=1;k=j+1
        while n: n+=(css[k]=='{')-(css[k]=='}'); k+=1
        corps=css[j+1:k-1].strip(); i=k
        if sel.startswith('@media'):
            c=traiter(corps,1)
            if c: r.append(sel+' {\n'+'\n'.join('  '+x for x in c)+'\n}')
        elif sel.startswith('@'): r.append(sel+' { '+corps+' }')
        else:
            v=vivre(sel)
            if v: r.append(v+' { '+re.sub(r'\s+',' ',corps)+' }')
    return r
L=traiter(css); Path('page_brut.css').write_text('\n'.join(L),encoding='utf8'); print(len(L),len('\n'.join(L)),len(css)); print('jetés',len(jetes))
