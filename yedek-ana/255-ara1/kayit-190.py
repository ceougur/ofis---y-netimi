import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-MAKBUZ-ETIKET ({T} UTC 24.12.2026, 072e5106e): ekran yürüyüşünde görüldü: taksit makbuzunda "İade / değersiz ile kapanan" tutarın üstüne biniyor (2.5.4'te de), yeni "Alacak Yaz ile kapanan" tutara yapışıyordu. Değer kolonu o makbuzun en uzun etiketine göre; kapanan tutarı olmayan makbuz değişmedi. Test yazıların yerini ölçer: önceki kodda kırmızı (arada −11,6), yenide 33 / 33. Ekrana / kâğıda BAKMADAN bitti denmez: metni okuyan test bu kusuru geçirmişti.
- BM-255-SURUCU-10E ({T} UTC 24.12.2026): karşılaştırma aracının bakımı (dal claude/ajan-255-kahin-ana'ya model bakımı 25 ile birlikte girer): Finansman Gideri türü programın kendi listesinden okunur (2.5.5'te 780); Diğer Giderler eşlendi; arşiv bilançosunda dönem sonucunun farkı stok farkına kuruşu kuruşuna eşitse aynı sınır; düzensiz vadeli Excel kartı modele programa girilen hâliyle verilir (iki muafiyet kalktı); 31 Aralık'ta kapanmış faturaya bağlı tahsilat / ödeme, kullanıcının yapacağı gibi fatura seçilmeden girilir, modele göre AÇIK fatura listede yoksa ayrı fark yazılır. S-255-38 ailesi yalnız s214a'dır; rastgele senaryolardaki dört ret bu aileden DEĞİLDİ (fatura zaten kapanmıştı).
- BM-255-GO-EKRAN ({T} UTC 24.12.2026, 97186b3a4): `senaryo-gider-odemesi-255` 116 / 116 (alınan para, iki ay üst üste ödeme, Düzelt); resimlere bakıldı.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
