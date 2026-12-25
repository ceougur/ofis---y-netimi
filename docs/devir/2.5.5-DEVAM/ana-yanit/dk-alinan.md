YÜKSEK / ORTA bulgu VAR: 3 YÜKSEK (B-1, B-2, B-3), 2 ORTA (B-4, B-5), 1 DÜŞÜK (B-6). Hepsi gerçek programda yeni kod 84b0e6e35 ile önceki kod 3586de4c6 yan yana koşularak üretildi.

**B-1 YÜKSEK (para), 3 şart:** alınan para var; SONRA alış ya da Alacak Yaz doğmuş; ödeme işaretli. Aykırı: hücre 3 ve 4, G2, G4, G5, S-PG-3.
- Ödemenin borca giden kısmı borcu değil, daha eski olan alınan parayı kapatıyor. Aynı borç her ödemede yeniden düşülüyor.
- Tahsilat 50.000, alış 8.000, dört ay 20.000 maaş: gider her ay 12.000 (beklenen 12.000, sonra 20.000 × 3). Bakiye −26.000 (beklenen −50.000), fatura hâlâ 8.000 açık.
- Yer: server/lib/expense-payment.mjs:74 ve expense-pairs.mjs:39. Öneri: işaretli ödemenin kalan kısmı yalnız gerçek borçlara dağıtılsın.

**B-2 YÜKSEK (para), 4 şart:** Diğer/Tedarikçi cariye satış; bağsız tahsilat; satış iadesi; işaretli ödeme. İade borcu "alınan para" sayılıyor.
- Satış, tahsilat ve iade 10.000, ödeme 12.000: gider 12.000, bakiye −10.000 (önceki kod 2.000 ve 0). Tahsilat faturaya bağlıysa yeni kod da 2.000 yazıyor. Yer: expense-payment.mjs:74.

**B-3 YÜKSEK (para, olasılığı düşük), 5 şart:** alınan para; aynı gün iki ödeme; toplamları alınanı aşıyor; ikisi de işaretsiz; ilki sonradan işaretleniyor.
- Tahsilat 10.000, ödemeler 8.000 + 8.000: gider 2.000 (baştan işaretlide 8.000). Yer: markableOf, expense-payment.mjs:84-88. Çıkış yolu: sil, işaretli gir.

**B-4 ORTA, 3 şart:** cariden bir gün tahsilat alınmış; işaretsiz ödeme; Düzelt'ten işaretleniyor.
- Cümle hep "bu cariden aldığınız para borcunuz olarak kalır" diyor. Ekranda denenen 4 örneğin 4'ünde yanlış ya da yanıltıcı; ikisinde borç hiç yok, ikisinde gider 0 yazılıyor. Önceki cümleler doğruydu. Yer: client/assets/hof-accounts.js:1291 ve 1327.

**B-5 ORTA, 3 şart:** "hep işaretli" cari; ondan borç alınmış; borç geri ödeniyor.
- Kutuya dokunulmadan 50.000 gider yazılıyor, bakiye −50.000 kalıyor (önceki kod: gider artmaz, bakiye 0). Form cümlesi bunu söylüyor.

**B-6 DÜŞÜK:** işaretsiz cümle (hof-accounts.js:1313) alınanı aşan 20.000'in avans olacağını söylemiyor; geçmiş tarihli ödemede de yanıltıyor.

**Hükümler**
- G1: sunucuda doğru (kutusuz 420 rastgele işlemde kartlar ve raporlar birebir aynı); formda çürütüldü (B-5).
- G2: çürütüldü (B-1, B-2). G4: çürütüldü (B-1; öbür 7 cari türü, v2.5.4 devri dahil, aynı). G5: çürütüldü (B-4, B-6).
- G3: hayalet ya da çift gider yok; sonradan işaretlemede B-1 ve B-3 var.
- G6: Mutabakat Testi yeşil, ama B-1'i yakalamıyor.
- T1: yeni testler B-1–B-4'ü geçiriyor (tek ödeme ve bakiye okunuyor).
- Hücreler: 3 ve 4'te gider ve bakiye doğru, borç kapanmıyor. 1, 2, 5–9 doğru; 10 işaretlide doğru.
- Karar çelişkisi: S-PG-3 = A'ya aykırı uygulama (B-1, B-2). Yalnız 2.5.2 iş listesi, GECMIS-KARARLAR, banka planı ve C7B tarandı; öbür iş listeleri aranmadı.

**KULLANICIYA SORULMALI** (öneri üçünde de A)
1. "Hep işaretli" ev sahibinden aldığınız 50.000 borcu geri ödüyorsunuz. A: kutu görünür ama işaretsiz gelsin. B: işaretli gelsin (şimdiki hâl).
2. Ortağa 20.000 ödediniz, sonra o 50.000 verdi, kutuyu sonradan işaretlediniz. A: gider 0 kalsın (program bunu avans iadesinden ayıramaz), cümle düzelsin. B: 20.000 gider yazılsın.
3. 10.000 alınmış caride 30.000 işaretsiz ödeme: Karşılığını Yaz 20.000, Düzelt 30.000 gider yazıyor (önceden ikisi de 20.000). A: böyle kalsın (BİLİNEN SINIR). B: liste de 30.000 yazsın.

**DENENMEYEN:** Devri Yenile ve Geri Al; telefondan gerçek ödeme; havale ve kredi kartı; taksitli alış; aynı isteği iki kez gönderme; formda hızlı değişim (yalnız kod okundu); hız ölçümü; ikinci saat dilimi. SONRAKİ SÜRÜME ve DOĞRULANMADI: yok.

Rapor: /home/user/ofis---y-netimi/.claude/worktrees/wf_40d029c7-8b1-5/docs/devir/2.5.5-DEVAM/dk-alinan-rapor.md. Betikler ve ham çıktılar: /root/destek-ortam/dk-alinan/. Önceki kod kopyası silindi, yeniden koşmak için `git archive 3586de4c6` gerekir. Yedek dalı claude/ajan-255-dk-alinan, ucu 1fe30c17a. Disk boş 9,2 GB, süren koşum yok.
