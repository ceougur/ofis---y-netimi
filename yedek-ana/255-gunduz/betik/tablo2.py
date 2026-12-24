K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/'
s=open(K+'kod-tablo-m-istem.txt',encoding='utf-8').read()
L=s.split('\n')
i=next(n for n,l in enumerate(L) if l.startswith('## Hazırlık'))
bas='''Sen DestekOfis 2.5.5'te `tablo-2` işini YAZAN ajansın: Gelir Tablosu, Bilanço, Büyük Defter ve Yevmiye'nin iki bağımsız kontrolünde çıkan bulguların düzeltmesi (H1–H3 hesap, N1–N2, P1, T1, D1–D2, K1–K2 ekran).
İşin tamamı iş emrinde. Kararlar verilmiştir; yeniden tartışılmaz, yeni özellik eklenmez. Hiçbir toplam değişmez; H1 yalnız geçen yılın kârının Bilanço'daki YERİNİ düzeltir. İlk iş H1'dir.
'''
s=bas+'\n'+'\n'.join(L[i:])
def tek(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
s=s.replace('tablo-m','tablo-2')
tek('git reset --hard t255-taban`','git reset --hard 1a52d95f9`')
tek('eski t255-taban`','eski 1a52d95f9`')
tek("Oku: `docs/devir/2.5.5-DEVAM/tablo-2-girdi.md` (işinin tamamı orada).","Oku: `/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/tablo2-girdi.md` (işinin tamamı orada; kendi ağacında yok, ana depodan okunur). Önceki iş emirleri `docs/devir/2.5.5-DEVAM/tablo-m-girdi.md` ve `tablo-b-girdi.md` yalnız bağlam içindir.")
tek('`/root/destek-ortam/guvenlik/` ve `claude/ajan-253-ana`','`/root/destek-ortam/guvenlik/`, `/root/destek-ortam/dk-*/`, ana depodaki `docs/devir/2.5.5-DEVAM/ana-yanit/` ve `claude/ajan-255-dk-*` / `claude/ajan-253-ana`')
open(K+'kod-tablo-2-istem.txt','w',encoding='utf-8').write(s)
print(len(s)); print(s)
