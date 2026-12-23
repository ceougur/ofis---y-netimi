import json,collections
D='/root/destek-ortam/dk4-cek/'
R={t:{x['k']:x for x in json.load(open(D+t+'.json')) if 'k' in x} for t in ('v253','son3','eski','yeni')}
c=collections.Counter(); farkBas=0
for k in R['yeni']:
    if any(k not in R[t] for t in R): c['eksik']+=1; continue
    same=all(json.dumps([R[t][k][a] for a in('once','komsu','istenen')])==json.dumps([R['yeni'][k][a] for a in('once','komsu','istenen')]) for t in R)
    if not same: farkBas+=1
    c[('alış' if R['yeni'][k]['alis'] else 'satış',)+tuple(R[t][k]['status'] for t in ('v253','son3','eski','yeni'))]+=1
print('başlangıç farkı',farkBas); 
for a,b in sorted(c.items(),key=str): print(a,b)
kötü=[k for k in R['yeni'] if R['yeni'][k]['status']!=R['yeni'][k]['beklenenYeni']]; print('yeni kâhin dışı',kötü)
# kabul edilenlerde sonuç satırları son3 / 2.5.3 ile aynı mı
f=[k for k in R['yeni'] for t in('son3','v253') if k in R[t] and R['yeni'][k]['status']==200==R[t][k]['status'] and R['yeni'][k]['sonra']!=R[t][k]['sonra']]; print('sonuç satırı farkı',len(f),f[:5])
for k in f[:3]: print(R['v253'][k]['sonra'],R['son3'][k]['sonra'],R['yeni'][k]['sonra'])
print('işlem dağılımı',collections.Counter(i.rstrip('0123456789') for x in R['yeni'].values() for i in x['islem']))
