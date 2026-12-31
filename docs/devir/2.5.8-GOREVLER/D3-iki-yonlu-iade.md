# 2.5.8 / İKİ YÖNLÜ İADE (ET-63)

Ad: `iki-yonlu-iade` · Dal: `ajan-258-iki-yonlu-iade` · Taban: DEĞERSİZ birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. PARA ÇEKİRDEĞİ (kapama sırası). GÖÇ YOK.
Plan: `plan-arastirma/isler/son-kart/plan.md` "K5" (tamamı) · koşular orada (`k5b.mjs`, `k5c.mjs`), ana oturumun koşusu `plan-arastirma/ana/uc/k5b-ana.txt`. `deneme-k5.patch` yolu gösterir, ürün kodu değildir.

## İş
Mehmet Usta'ya 1.000 TL mal sattınız, ondan 800 TL mal aldınız; iki taraf da ödedi. O size 300, siz ona 200 TL'lik mal iade ettiniz. Bugün ödenmiş iki fatura 100 ve 200 ile "Vadesi Geçti" görünüyor; bakiye (−100) doğru. İkisi de "Ödendi" kalır, 100 TL cari bakiyesinde görünür.
1. Yeniden üretin. 2. Planın çözümü: bir yönün KENDİ iadesi yüzünden boşta kalan para karşı yönün iadesinin geri ödemesi sayılmaz, yalnız onu aşan sayılır. `obligation-queue.mjs` `implicitRefunds` ile `invoice-settle.mjs`'deki eş kural BİRLİKTE değişir (yazma yolları ikincisini okur).
3. Yalnız satış ya da yalnız alış iadesi olan, iadesiz, Değersiz'li ve şüphelili caride hiçbir satır değişmez; ödemesi fatura seçilerek girilmiş caride de.
Çözüm 25.10.2026 kapama kararını (2.4.6-IS-LISTESI.md:60) daraltmaktan öteye geçerse KOD YAZILMAZ: örnek, iki yol ve öneriyle rapor verin; kullanıcıya sorulur (ders 43).

## YANITLAR (ana oturum doldurdu)
- S-258-37 = A (öneri) · Seyrek altı durum: İlk üçü düzelsin, son üçü böyle kalsın. İZİNLİ: ET-63 (Adım 2), 2-p3:186, borcu silinmiş kart.

## Bitti ölçüsü
- `test/iki-yonlu-iade-258.test.mjs`: tablo (iade önce / sonra, tam / kısmi, ödeme önce / sonra, taksitli, vade eşit / farklı, devirli = devirsiz) + tohumlu rastgele dizi bağımsız modele karşı; düzelen ve BOZULAN ayrı, bozulan 0 (ders 64).
- Bağımsız cari kâhinine bu durum eklenmesi gerekir; onu ana oturum ayrı ajana yazdırır (siz `test/bagimsiz/**`'e dokunmazsınız), var olan kâhin 0 farkla koşar.
- Taban kodda kart tarafı değişti (S-258-62, 64, 68, 9): `implicitRefunds` çağrısının ardından kartların tutarı yeniden kesiliyor olabilir. Taksitli hücrelerde kartların Kalan toplamı = borç ve kartın kendi işi değişmemiş olmalı.
- Komşular: `iade-kendi-karti-258`, `iade-silinince-258`, `borc-geri-yukle-iade-258`, `kart-iki-kismen-258`, `mahsup-ilk-taksit-258`, `taksit-indirim-258`, `tyk-250`, `tyk-iade-geri-odeme`, `stok-alis-iadesi-246`, `ikiz-*`, `iade-*`, `ux18-*`, `mutabakat*`, `guvenilirlik*`, devir testleri; Vade Takip, Yaşlandırma, Açık Faturalar aynı sonucu verir.
