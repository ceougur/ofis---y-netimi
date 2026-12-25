# yalniz Gider Odemesi gecen senaryolar: elle tablo + saf_net + mutantlar. kullanim: oz-gp.py <cari klasoru> [senaryo klasoru]
import sys,os,json,importlib.util,glob
K=sys.argv[1]; SD=sys.argv[2] if len(sys.argv)>2 else K+'/senaryolar'
sp=importlib.util.spec_from_file_location('m',K+'/model.py'); M=importlib.util.module_from_spec(sp); sp.loader.exec_module(M)
gec=kal=0; S=[]
for p in sorted(glob.glob(SD+'/*.json')):
    t=open(p,encoding='utf-8').read()
    if '"gider": true' in t or 'karsiligini_yaz' in t: S.append(json.loads(t))
def kirmizi(s,mut):
    m=M.Model(s,mut,'2.5.0'); r=m.kos(); o=r['denetimler']
    k=[(a,b,o.get(a,{}).get('b','YOK')) for a,b in (s.get('elleBeklenen') or {}).items() if o.get(a,{}).get('b','YOK')!=b]
    k+=[(a,'yok',o[a]['b']) for a in s.get('elleYok') or [] if a in o]
    for x in s.get('elleBelirsiz') or []:
        x=x if isinstance(x,list) else [x]
        if not any(all(y in b for y in x) for b in r['belirsiz']): k.append(('belirsiz',x,'YOK'))
    return k,len(s.get('elleBeklenen') or {})+len(s.get('elleYok') or [])+len(s.get('elleBelirsiz') or [])
top=0; bas=0
for s in S:
    k,n=kirmizi(s,0); top+=n; bas+=len(k)
    print(('KIRMIZI ' if k else 'yesil   ')+s['ad'],n,k[:8])
mt=[int(x) for x in os.environ.get('MUT','').split(',') if x]
for m in mt:
    y=[]
    for s in S:
        try: k,_=kirmizi(s,m)
        except Exception as e: k=[('COKTU',repr(e)[:80],'')]
        if k: y.append(s['ad'][:4]+' '+'; '.join('%s beklenen %s cikan %s'%x for x in k[:3]))
    top+=1; bas+=not y
    print('mutant',m,M.MUTASYONLAR.get(m,'')[:90]); [print('    ',x) for x in y] or print('     YAKALANMADI')
if os.path.exists(K+'/oz-test.py') and not os.environ.get('SAFSIZ'):
    sp=importlib.util.spec_from_file_location('oz',K+'/oz-test.py'); O=importlib.util.module_from_spec(sp); sp.loader.exec_module(O)
    say={'olcu':0,'net':0}
    def den(ad,ok,ek=''):
        global top,bas
        top+=1
        if not ok: bas+=1; print('SAF KIRMIZI',ad,ek)
    for s in S:
        say['olcu']+=O.saf_gider_olcu(s,den,s['ad'][:4])
        A=s['adimlar']
        for i,a in enumerate(A):
            if a['islem']!='kontrol' : continue
            m,_=O.calistir(dict(s,adimlar=A[:i+1]))
            for c in m.cariler:
                if m._net_uygun(c)[0] and m.net250(c)['birlik'] and O.yalin_saf(m,c):
                    N=m.net250(c); kl,av,bk,_b=O.saf_net(m,c,zincir=O.saf_zincir(A[:i+1]) if getattr(m,'kilit','') else None)
                    b=O.saf_net(m,c,netles=False)[3]; say['net']+=1
                    den(s['ad'][:4]+' '+a['id']+' '+c+' saf net', bk==m.bakiye(c) and all(N['kalan'].get(k)==v for k,v in kl.items()) and N['avans']==av and (m.belge_tanimsiz(c) or all(m.belge250(c).get(k)==v for k,v in b.items())), str((kl,av,bk)))
    print('saf',say)
print('# tests %d\n# pass %d\n# fail %d\n# cancelled 0\n# skipped 0\n# todo 0'%(top,top-bas,bas)); sys.exit(1 if bas else 0)
