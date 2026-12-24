import os
T=os.environ['T']
Z='/root/destek-ortam/ana-yk/zemin-255/docs/2.5.5-DEGISIKLIKLER.md'; t=open(Z,encoding='utf-8').read()
a="  Dönem Kilidi'ni 31 Aralık'a alıp devri yapın, sonra Ocak'ı yeniden kilitleyin.\n"
assert t.count(a)==1,t.count(a)
t=t.replace(a,a+"""- Aynı müşteride (davalık, iadeli faturasına kalanından fazla tahsilat yazılmış, dönem ondan sonra kilitlenmiş) üç seyrek sırada Mutabakat Testi boş yere kırmızı olur; müşterinin borcu doğrudur:
  - Değersiz Alacak geriye tarihle yazılmışsa: Değersiz satırını silin, tahsilatı ikiye bölün (faturanın kalanı kadarını faturaya, artanını fatura seçmeden), kalan varsa Değersiz'i yeniden yazın.
  - Ocak da kilitlenip Şüpheliden Çıkar dendikten sonra geriye tarihli tahsilat girilirse: o tahsilatı silip bugünün tarihiyle girin.
  - Önceki sürümde yazılmış Değersiz satırı silinirse: Dönem Kilidi'ni 31 Aralık'a alın, tahsilatı ikiye bölün, yeniden kilitleyin.
- Davalık müşteride faturaya bağlı çek 31 Aralık kilitlenmeden önce yazıldıysa, tutarı kilitten sonra faturanın kalanının üstüne çıkarılabilir; fazlası davalık tutardan düşer (nakitte program almaz).
""")
open(Z,'w',encoding='utf-8').write(t)
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; t=open(p,encoding='utf-8').read().rstrip('\n')
t+=f"""

- BM-255-UC-DURUM-CIKIS ({T} UTC 24.12.2026; ana oturum, `cikis.mjs`): uç durumların dördü de kendi betiğimle üretildi, çıkış yolu yeni kodda denendi. B1 → Değersiz silinir, tahsilat 600 + 200 bölünür: temiz. Y1 → geriye tarihli tahsilat silinip bugünle girilir: temiz. Y2 → kilit 31.12'ye alınır, tahsilat bölünür, yeniden kilitlenir: temiz. O1 (kilitten önceki 300'lük çek kilitten sonra 800 yapılır): kırmızı YOK; davalık tutar 500'den 300'e iner, 2.5.4 aynı düzeltmeyi "Tutarı 600'e indirin" diye reddeder. Dördü sürüm belgesinin BİLİNEN SINIRLAR'ına yazıldı; kılavuza eklenmedi. SONRAKİ SÜRÜME: aynı konu baştan ele alınırsa kilidin kesintisi kilit ANINDA bir kez yazılsın, her okuyuşta yeniden yorumlanmasın.
"""
open(p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
