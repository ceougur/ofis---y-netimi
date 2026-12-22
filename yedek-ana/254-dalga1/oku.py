# Uzun satırlı belgelerden yalnız gereken yeri yazar (düzenli ifadeli grep takılabiliyor).
# oku.py plan "### B.6" ["#### İKİNCİ" …]  → 2.5.4 planının o başlıkları · oku.py karar BM-254-EK-5 … → iş listesindeki karar kayıtları (AYNEN) · oku.py kayit "<metin>" → KAYIT satırları
import sys
K='/home/user/ofis---y-netimi/docs/devir/'; ne,*ist=sys.argv[1:]
L=open(K+{'plan':'2.5.4-PLAN-TASLAK.md','karar':'2.5.4-IS-LISTESI.md','kayit':'2.5.4-IS-LISTESI-KAYIT.md'}[ne],encoding='utf-8').read().split('\n')
for x in ist:
    if ne=='plan':
        k=[i for i,l in enumerate(L) if l.startswith(x)]
        if not k: print('BULUNAMADI',x); continue
        b=next((j for j in range(k[0]+1,len(L)) if L[j].startswith('#')),len(L)); print('\n'.join(l for l in L[k[0]:b] if l.strip())); print()
    else:
        v=[l for l in L if (l.startswith(f'- {x} ') or l.startswith(f'- **{x}')) ] if ne=='karar' else [l for l in L if x in l]
        print('\n'.join(v) if v else 'BULUNAMADI '+x); print()
