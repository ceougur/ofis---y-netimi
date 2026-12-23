import json,sys,os
D='/root/destek-ortam/254-hazirlik/d1t2/cikti-r/'
alan=['bakiye','gecikmis','supheli','kart','af','secici','seciciAlis','yas','sup','cl','gec','tv','vtS','dues','sifir','sifirKart','liste','supKayit','notlar']
def oku(p): 
    return json.load(open(D+p)) if os.path.exists(D+p) else None
import re
def duz(x):
    for et,g in (x or {}).get('oku',{}).items():
        for c,o in g.items():
            for f in ('secici','seciciAlis'): o[f]=[re.sub(r'^A[0-9A-Fa-f]{6,12}-','A-',z) for z in o[f] if not z.endswith('|0')]
            o['cl']=[r[:5]+r[7:] for r in o['cl']]
            L=o['liste']; o['liste']={k:v for k,v in L.items() if k not in('debit','credit','lastDate','updatedAt')}
            o['sifir']=o['sifirKart']=0
    for et,g in (x or {}).get('genel',{}).items():
        g['clOzet']=[z for z in g['clOzet'] if z[0] not in('Toplam Borç','Toplam Alacak')]
    return x
top={}
for t in sys.argv[1:]:
    O=os.environ.get('ON',''); a,b,e=[duz(oku(f'{O}{q}-{t}.json')) for q in('y0','y1','e1')]
    if not a or not b: print(t,'eksik'); continue
    for ad,x in (('y0',a),('y1',b),('e1',e)):
        if x and x.get('hata'): print(t,ad,'HATA',x['hata'][:200],json.dumps(x.get('devir'),ensure_ascii=False)[:1500])
    for k in a['adim']:
        va,vb,ve=a['adim'][k],b['adim'].get(k),(e or {}).get('adim',{}).get(k)
        if vb and ((va[:3]!=vb[:3]) or (va[:3]=='ok ' and va!=vb)) and not (ve and ve[:3]==vb[:3] and not os.environ.get('V')): print(t,'ADIM',k,'| y0',va,'| y1',vb,'| e1',ve)
    for et in b.get('oku',{}):
        for c in a['oku'].get(et,{}):
            A,B=a['oku'][et][c],b['oku'][et][c]; E=((e or {}).get('oku',{}).get(et) or {}).get(c)
            al=[x for x in alan if not(et=='ikinci' and x in('af','secici','seciciAlis'))]+(['afK'] if et=='ikinci' else [])
            for f in al:
                if A[f]!=B[f]:
                    sinif='GERİLEME' if E and E[f]==A[f] else ('eskide de farklı' if E and E[f]==B[f] else 'eskide farklı-başka' if E else 'eski yok')
                    top[(et,f,sinif)]=top.get((et,f,sinif),0)+1
                    if sinif!='eskide de farklı' or '-v' in os.environ.get('V',''): print(t,et,c,f,sinif,'\n   y0',json.dumps(A[f],ensure_ascii=False)[:500],'\n   y1',json.dumps(B[f],ensure_ascii=False)[:500],'\n   e1',json.dumps(E and E[f],ensure_ascii=False)[:500])
                elif E and E[f]!=A[f]: top[(et,f,'DÜZELDİ')]=top.get((et,f,'DÜZELDİ'),0)+1
        for f,v in a['genel'].get(et,{}).items():
            w=b['genel'][et].get(f); z=((e or {}).get('genel',{}).get(et) or {}).get(f)
            if v!=w: print(t,et,'GENEL',f,'eskide aynı→GERİLEME' if z==v else 'eskide=y1' if z==w else 'eskide başka','\n   y0',json.dumps(v,ensure_ascii=False)[:600],'\n   y1',json.dumps(w,ensure_ascii=False)[:600],'\n   e1',json.dumps(z,ensure_ascii=False)[:600])
for k in sorted(top): print(k,top[k])
