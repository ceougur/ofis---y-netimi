import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-ALINAN-PARA ({T} UTC 24.12.2026; S-255-37 = A'nın kodu, 84b0e6e35): açık borç ölçüsü alınan parayı ayrı verir (`payableAt`: open / received); işaretli yeni ödeme, cari değişimi ve telefondaki kutu yalnız `open`a bakar. BAŞ MİMAR YORUMU (kullanıcıya gösterilecek): kutu SONRADAN (Düzelt) işaretlenince de aynı sonuç — ödemenin açık kalanı + alınan parayı kapatan kısmı, o günün açık borcu yine önce kapanır (yoksa ödemeyi silip yeniden girmek gerekirdi). Form iki hâlde de ne olacağını yazar.
  Kanıt: `gider-alinan-para-255` iki saat diliminde 8 / 8, eski kodda 7 kırmızı (sekizincisi avans iadesi koruması), dört bozulmuş koddan üçü yakalandı (dördüncüsü eşdeğer: ödeme alınan parayı tüketmeden başka borca gidemez); gider testleri 61 / 61; devirli = devirsiz; muhasebe modeli gp01–gp05 306 / 306, rastgele tohumlar 0 fark. SÜREN: ekran senaryosu 9. adım.
- KULLANICI (21:00 UTC, AYNEN: "Zamanlanmış kontroller yerinde mi kontrol et") → yerinde (21:06 ve 21:22; sessizlik hatırlatması silinmişti). (21:00 UTC, AYNEN: "Sıkıştırma hazırlığı yap ve sıkıştırma için an ver") → kaydedildi; KALDIĞIM YER `2.5.5-DEVAM/DURUM.md`.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
