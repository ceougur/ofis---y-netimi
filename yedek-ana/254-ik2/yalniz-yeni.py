# yalniz-yeni.py <etiket…> — 2.5.3'te doğru (= ikiz) olup son kodda yanlış olan müşteri-günler (gec, kartKalan, supheli, bakiye); ayrıca sınıf dökümü
import json,sys
for t in sys.argv[1:]:
    J={x:json.load(open(f'cikti/g{t}-{x}.json')) for x in ('ikiz','s253','son')}; I=J['ikiz']; kac=0; say={'s253':0,'son':0,'n':0}
    for c in I['adim']:
        if J['son']['adim'][c]!=I['adim'][c] or J['s253']['adim'][c]!=I['adim'][c]: print('  YANIT FARKI',c); continue
        kot=[]
        for g in I['oku']:
            i,s,v=(J[x]['oku'][g]['cari'][c] for x in ('ikiz','son','s253')); say['n']+=1
            say['s253']+=i['gec']!=v['gec']; say['son']+=i['gec']!=s['gec']
            for k in ('bakiye','supheli','gec','kartKalan'):
                if i[k]==v[k]!=s[k]: kot.append((g[5:],k,'ikiz',i[k],'yeni',s[k]))
        if kot: kac+=1; print('  YALNIZ YENİDE YANLIŞ',t,c,kot[:3],len(kot)); print('      ',' · '.join(J['son']['adim'][c]))
    print(t,'gecikmiş yanlış gün',say,'· yalnız yenide yanlış müşteri',kac)
