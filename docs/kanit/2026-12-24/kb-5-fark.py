# Gider Odemesi gecen senaryolarda taban (eski) <-> yeni kahin: degisen / yeni / kalkan denetimler. kullanim: kb-5-fark.py <eski cari klasoru> <yeni cari klasoru>
import sys,json,glob,importlib.util
def yuk(k,n):
    s=importlib.util.spec_from_file_location(n,k+'/model.py'); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
E,Y=yuk(sys.argv[1],'e'),yuk(sys.argv[2],'y')
BEKLENEN={'gp09','gp15','gp17','gp18','gp19'}
bek=beklenmeyen=0
for p in sorted(glob.glob(sys.argv[2]+'/senaryolar/*.json')):
    t=open(p,encoding='utf-8').read()
    if '"gider": true' not in t and 'karsiligini_yaz' not in t: continue
    s=json.loads(t); a=E.Model(s,0,'2.5.0').kos()['denetimler']; b=Y.Model(s,0,'2.5.0').kos()['denetimler']
    f=[(k,a.get(k,{}).get('b','YOK'),b.get(k,{}).get('b','YOK')) for k in sorted(set(a)|set(b)) if a.get(k,{}).get('b','YOK')!=b.get(k,{}).get('b','YOK')]
    n=s['ad'][:4]
    if n in BEKLENEN: bek+=len(f)
    else: beklenmeyen+=len(f)
    print(n,'denetim',len(b),'fark',len(f))
    for k,x,y in f: print('   ',k,json.dumps(x,ensure_ascii=False)[:150],'->',json.dumps(y,ensure_ascii=False)[:150])
print('beklenen fark %d, BEKLENMEYEN %d'%(bek,beklenmeyen))
print('# tests 1\n# pass %d\n# fail %d\n# cancelled 0\n# skipped 0\n# todo 0'%(0 if beklenmeyen else 1,1 if beklenmeyen else 0)); sys.exit(1 if beklenmeyen else 0)
