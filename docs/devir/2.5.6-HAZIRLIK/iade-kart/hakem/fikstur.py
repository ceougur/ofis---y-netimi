# Kalıcı testin dizileri: önceki kodların yanıldıkları + kısa rastgele diziler. Kullanım: fikstur.py <hedef.json> <toplam>
import json,sys,random
T='/root/destek-ortam/ana-yk/ek-tmp/ks53/'; J=lambda x: json.load(open(T+x))
D,M=J('hk-11-300.json'),J('hk-11-300-m.json'); Y,E,K=J('hk-yeni-11-300.json'),J('hk-eski-11-300.json'),J('hk-kusurlu-11-300.json')
ok=lambda m,p:[round(x) for x in m['gider']]==[round(x) for x in p['gider']] and round(m['bakiye'])==round(p['bakiye'])
g=[k for k in range(len(D)) if not M[k].get('sus') and 'hata' not in M[k] and ok(M[k],Y[k])]
once=[k for k in g if not ok(M[k],E[k]) or not ok(M[k],K[k])]; kalan=sorted((k for k in g if k not in once),key=lambda k:(len(D[k]),k))
sec=once+[k for k in kalan if any(e['tur']=='iade' for e in D[k])][:int(sys.argv[2])-len(once)]
H=dict(satis='S',alis='A',borc='B',alacak='C',out='O',iade='I',G='G',M='M'); H['in']='T'; r=random.Random(5); out=[]
for n,k in enumerate(sec):
    olay=[[e['gun'],H[e['tur']],e['n']]+([e['ref']] if e['tur']=='iade' else []) for e in D[k]]
    ilk=next(i for i,o in enumerate(olay) if o[1] in 'GM'); yil=max(1,ilk) if n%3 else r.randint(1,max(1,len(olay)-1))
    out.append(dict(olay=olay,yil=yil,gider=[round(x) for x in M[k]['gider']],bakiye=round(M[k]['bakiye'])))
open(sys.argv[1],'w',encoding='utf-8',newline='\n').write('{ "diziler": [\n'+',\n'.join('  '+json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in out)+'\n] }\n'); print(len(once),'önceki kodların yanıldığı,',len(out),'toplam')
