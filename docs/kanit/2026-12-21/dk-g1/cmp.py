import sys,json; sys.path.insert(0,'/root/destek-ortam/dk-g1'); from oz import load
import re
def norm(x): return re.sub(r'(plan|account|inv|entry|invoice)-[0-9a-f-]{8,}','ID',json.dumps(x,ensure_ascii=False))
for s in sys.argv[1:]:
    a=load(f'p4-{s}-taban.json'); b=load(f'p4-{s}-aday.json')
    print('=====',s,'hata:',a.get('hata'),b.get('hata'),'adim',a.get('adim'),'|',b.get('adim'))
    for sec in ['okuma','sonra']:
        if sec not in a and sec not in b: continue
        oa=a.get(sec,{}); ob=b.get(sec,{})
        for key in sorted(set(oa)|set(ob)):
            va,vb=norm(oa.get(key)),norm(ob.get(key))
            if va!=vb: print(f' [{sec}.{key}]\n   T {va[:600]}\n   A {vb[:600]}')
    for key in ['secici','db']:
        va,vb=norm(a.get(key)),norm(b.get(key))
        print(f' [{key}]' + (' AYNI '+va[:300] if va==vb else f'\n   T {va[:500]}\n   A {vb[:500]}'))
