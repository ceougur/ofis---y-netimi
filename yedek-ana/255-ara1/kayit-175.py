import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']; ADAY=os.environ['ADAY']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""

- BM-255-DK-SON-5 ({T} UTC 24.12.2026; `dk-son-5` BİTTİ, uç 3a9321ca9, iletisi `ana-yanit/dk-son-5.md`): YÜKSEK yok, ORTA 3, DÜŞÜK 3. Uç durum süzgecinden geçirildi:
  (1) ORTA-1, KDV payı bilinen müşteride de susuyor → BİLİNEN SINIR (BAŞ MİMAR KARARI, kullanıcının 17:23 süzgeciyle; kullanıcıya yazıldı): en az DÖRT şart (iki şüpheli kayıt, biri devirden önce değersiz yazılmış, kalanı sonraki yıl kutuyla yazılıyor, farklı oran ya da başka fatura). Yanlış tutar yazılmaz: pay 0, nedeni ekranda; borç ve Kasa doğru. Rastgele 70 müşteride önceki kod 3 YANLIŞ pay veriyordu, yeni kod 0; bedeli 20 müşteride susmak. KDV ailesinin düzeltme hakkı bitmiştir, üçüncü tur açılmaz.
  (2) ORTA-2 ve DÜŞÜK D3, uyarı yazısı → DÜZELTİLDİ (b759a64b8, dal claude/ajan-255-uyari-ana; yalnız yazı, bu ailenin ilk turu): bozuk satırda da carinin adı ve çalışan yol yazar, iç kod yazmaz, üçten çok caride kalanını sayısıyla söyler. Bozuk satır programın kendisiyle OLUŞMUYOR (göz üç eski sürümün gerçek koduyla beş sırada denedi). Birim 8 / 8 (önceki kodda beklenen nedenle kırmızı), komşu 125 / 125.
  (3) ORTA-3, yavaş yazılan tarihte işaret kalkıyor → S-255-36 (aşağıda).
  (4) DÜŞÜK D1 (409'un neden cümlesi, dört şart) ve D2 (altı şart) → BİLİNEN SINIR. 'İki müşteride birden bozuk satır' → SONRAKİ SÜRÜME (yalnız dışarıdan yazımla).
- S-255-36 SORULACAK ({T} UTC): Değersiz Alacak penceresinde KDV payı kutusu işaretlenip SONRA tarih yavaş yazılırsa (tuşlar arası 0,7 saniyeden uzun) işaret kalkıyor, pay yazılmıyor. A (öneri) 2.5.5'te düzeltilsin · B böyle kalsın (BİLİNEN SINIR). Kullanıcı ara soru sordu (18:4x, AYNEN: "Sadece bahsettiğin saniyede mi yazmıyor? Örneğin 1 saniyede ya da 0,8 saniye arayla yazılınca sorun olmuyor mu?") → ekranda ölçüldü: 0,18 / 0,60 / 0,68 sn işaret duruyor, 0,75 / 0,80 / 1 / 2 sn kalkıyor.
  ADAY HAZIR ({ADAY}, dal claude/ajan-255-kdv-kutu-ana; BİRLEŞMEDİ): imleç tarihteyken karar verilmez, alandan çıkınca o günün payıyla verilir; yedi hızın yedisinde işaret duruyor; payı olmayan günde kalkıyor. Ailenin hakkı bittiği için yanıt BEKLENİR (döngü freni).
- BM-255-KABUL-A9 ({T} UTC): birleşik ağaçta (a651decd5) gizli kabul setleri: ilk 19'un hepsi tuttu (para, küçük işler, fatura; `kabul-devir-supheli` 24 / 24: üç hücrenin beklentisi kilitsiz dosyada S-255-31 = A'ya göre düzeltildi, ben 'kilitten sonra' kuralını kilitsize de yazmıştım); kalanı sırada.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
