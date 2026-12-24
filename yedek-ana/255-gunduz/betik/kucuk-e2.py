import re
K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
s=open(K+'kod-kucuk-e-istem.txt',encoding='utf-8').read()
L=s.split('\n')
i=next(n for n,l in enumerate(L) if l.startswith('## Hazırlık'))
bas='''Sen DestekOfis 2.5.5'te `kucuk-e2` işini YAZAN ajansın: küçük işler paketinin (`kucuk-e`) bağımsız kontrolünde çıkan yedi bulgunun düzeltmesi (F1–F7).
İşin tamamı iş emrinde. Kararlar verilmiştir; yeniden tartışılmaz, yeni özellik eklenmez. Para sayısı değişmez. İlk iş F1: yetki paneli dokunulmadan kaydedilince kimse yetki kazanmaz ya da kaybetmez. F5'in kodu hazırdır (derlenmiş pakete dokunma), senden yalnız ekran denetimi istenir.
'''
s=bas+'\n'+'\n'.join(L[i:])
s=s.replace('kucuk-e','kucuk-e2').replace('kucuk-e22','kucuk-e2')
s=s.replace('küçük işler paketinin (`kucuk-e2`)','küçük işler paketinin (`kucuk-e`)'); assert s.count('paketinin (`kucuk-e`)')==1
n=s.count('git reset --hard t255-kucuk`'); assert n==1,n
s=s.replace('git reset --hard t255-kucuk`','git reset --hard a80a4636d`')
s=s.replace('eski t255-taban`','eski a92a40d50`'); assert s.count('eski a92a40d50`')==1
s=s.replace('ANA YANIT ≤ 120 dk','ANA YANIT ≤ 60 dk'); assert s.count('ANA YANIT ≤ 60 dk')==1
s=s.replace("Oku: `docs/devir/2.5.5-DEVAM/kucuk-e2-girdi.md` (işinin tamamı orada).","Oku: `/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/kucuk-e2-girdi.md` (işinin tamamı orada; kendi ağacında yok, ana depodan okunur). Önceki paketin iş emri `docs/devir/2.5.5-DEVAM/kucuk-e-girdi.md` yalnız bağlam içindir.")
assert '/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/kucuk-e2-girdi.md' in s
x='`/root/destek-ortam/guvenlik/` ve `claude/ajan-253-ana`'; assert s.count(x)==1; s=s.replace(x,'`/root/destek-ortam/guvenlik/`, `/root/destek-ortam/dk-*/`, ana depodaki `docs/devir/2.5.5-DEVAM/ana-yanit/` ve `claude/ajan-255-dk-*` / `claude/ajan-253-ana`')
open(K+'kod-kucuk-e2-istem.txt','w',encoding='utf-8').write(s)
print(len(s)); print(s)
