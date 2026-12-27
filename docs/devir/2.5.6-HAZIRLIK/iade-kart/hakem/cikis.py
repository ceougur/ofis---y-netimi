# Modelden ayrılan dizilerde çıkış yolu: son işaretli ödeme P yerine önce kutusuz A (modelin açık borcu), ertesi gün kutulu P − A. Çıktı: cikis.json (yalnız son ödemesi ayrışanlar)
import json
T='/root/destek-ortam/ana-yk/ek-tmp/ks53/'; J=lambda x: json.load(open(T+x)); out=[]; atla=0
ok=lambda m,p:[round(x) for x in m['gider']]==[round(x) for x in p['gider']] and round(m['bakiye'])==round(p['bakiye'])
for d,m,y in [(f'ik-{s}-120.json',f'ik-{s}-120-m.json',f'ik-yeni-{s}-120-0.json') for s in (31,32,33,34)]+[(f'hk-{s}-300.json',f'hk-{s}-300-m.json',f'hk-yeni-{s}-300.json') for s in (11,12,13)]:
    for E,M,P in zip(J(d),J(m),J(y)):
        if M.get('sus') or 'hata' in M or ok(M,P): continue
        G=[i for i,e in enumerate(E) if e['tur'] in 'GM']; ilk=next(n for n,(a,b) in enumerate(zip(M['gider'],P['gider'])) if round(a)!=round(b)); i=G[ilk]; e=E[i]; A=e['n']-round(M['gider'][ilk]/1000)
        if A<=0 or A>=e['n']: atla+=1; continue
        out.append([dict(x) for x in E[:i]]+[dict(gun=e['gun'],tur='out',n=A),dict(gun=e['gun']+1,tur='G',n=e['n']-A)])
json.dump(out,open(T+'cikis.json','w')); print(len(out),'dizi; A = 0 ya da tamamı olduğu için dışarıda',atla)
