YÜKSEK bulgu YOK · ORTA bulgu VAR (2). İkisi de (B)'de, yalnız veri tabanına dışarıdan yazılmış bozuk satırda; (A)'da YÜKSEK / ORTA YOK.

Ağaç 84b0e6e35. Eski kod: (A) 46e427aef, (B) 05b38aaab ayrı kopyada; kapı davranışı ayrıca v2.5.4'ün gerçek koduyla. Betikler ve ham çıktılar: /root/destek-ortam/dk-son-6-ajan/ (form.mjs, yazi.mjs, ikili.mjs, v250.mjs; form-yeni.txt, form-eski.txt, yazi-yeni.txt, yazi-eski.txt, ikili.txt, v250.txt), beş koşunun hepsi çıkış 0 (betikler ölçer, geçti / kaldı hükmü vermez; değerler okundu).

## ORTA-1 — Bozukluk iki ya da daha çok müşterideyse yazılan yol ÇALIŞMAZ (K3'e ve baş mimar kararı 2 "ÇALIŞAN yolu yazar"a aykırı)
Şart (2): (1) kalanı aşan bozuk Değersiz satırı (yalnız dışarıdan yazım); (2) aynı anda en az iki müşteride.
Örnek: A ve B, borç 10.000, şüpheli 6.000, Değersiz satırı elle 7.000. Yazı "önce bu satırı silin (… × düğmesi)" der. A'nın satırı silinince 409: "İşlem geri alındı: kayıt defterler arasında sapma oluşturacaktı (…) … yöneticinize bildirin." B'de de aynı; denetim 4'te kalır. 5 müşteride beş silmenin beşi 409. Tek müşteride silme 200, uyarı kalkar.
İkinci yazı da aynı: doubtful:balance iki müşteride, "tarihini düzeltin" → iki düzeltme de 409 (tek müşteride 200).
Kök neden: kapı sapmayı kod | fark | SAYI ile tanır (server/lib/integrity.mjs:1134, karşılaştırma 1224); 4 → 2 azalma tabanda olmadığı için "yeni sapma" sayılır. Dosyanın kendi kuralı (18–19: "YENİ bir sapma eklemez ve var olanı büyütemez") azaltmayı yasaklamıyor.
Eski ↔ yeni: 409 v2.5.4'te ve 05b38aaab'da da AYNEN var, (B)'nin gerilemesi değil. Yeni olan, programın bu durumda adıyla sanıyla çalışmayan bir yol yazması.
En küçük düzeltme: (a) yalnız yazı: birden çok müşteri varsa "program tek tek düzeltmeyi kabul etmez, destek isteyin" demek; (b) kapıda aynı kodun sayısı ve farkı azalıyorsa kabul (kapı değişikliği; ayrı iş, ayrı dar kontrol).
Uç durum süzgeci: borç / Kasa bu davranıştan bozulmuyor, ama programın içinde çıkış yolu yok ve şart 2 → süzgece tam uymuyor; veri yalnız dışarıdan yazımla oluştuğu için karar kullanıcıda.

## ORTA-2 — "(ve 7 satır daha)": kalan sayısı yanlış, "cari" yerine "satır" (hücre 5'e ve karar 2'ye aykırı)
Şart (3): (1) bozuk Değersiz satırı (dışarıdan yazım); (2) en az iki müşteri; (3) satır hem kalanı hem carinin borcunu aşar (borcun tamamı şüpheliyse kendiliğinden).
Örnek: 5 müşteri, borç 6.000, tamamı şüpheli, satır 7.000 → A, B, C adıyla, sonra "(ve 7 satır daha)"; beklenen "ve 2 cari daha". 2 müşteride ikisi de adıyla yazılmışken "(ve 1 satır daha)" → üçüncü satır var sanılır. Borç 10.000 iken 5 müşteride "(ve 2 satır daha)": sayı doğru, sözcük "cari" değil.
Eski kod: ad yok, "(S270)" var, "(ve 12 satır daha)" türü sayı ihlal sayısıydı (15 − 3; kod okuması).
Kök neden: server/lib/integrity.mjs:104–113 — sayılan, cümle; aynı satırın "kalanı aşıyor" ve "alacaklıya düşürüyor" cümleleri iki sayılır.
En küçük düzeltme: cümleleri müşteriye göre topla, ilk üç müşteriyi yaz, "(ve N cari daha)" de.
BİLİNEN SINIR önerisi değil: 3 şart; düzeltme yalnız yazı.

## DÜŞÜK
- D1 (gerileme): adında "(S12)" gibi parantezli kod olan müşteri "Depo Yapı (S12)" → yazıda "Depo Yapı" (eski kodda tam). plainSample `\((?:S\d+|…)\)` siler, integrity.mjs:103. Şart 3: böyle ad + şüpheli kaydı + başlığı bozuk.
- D2: aynı adlı iki müşteride aynı gün ve tutarda bozuk satır tek cümleye iner; ikinci müşteri görünmez (Set, integrity.mjs:105). Şart 4 → BİLİNEN SINIR önerisi.
- D3: tarih yarım yazılıp (payı olmayan ara günde ~1 sn durup) BAŞKA PENCEREYE geçilirse işaret kalkar; dönüp tarih tamamlanınca kutu işaretsizdir. Tarayıcının odak olayları BENZETİMLE verildi. Eski kodda da kalkıyordu (0,7 sn sonra). Şart 4 → BİLİNEN SINIR önerisi. hof-accounts.js, tarih kutusunun "blur" dinleyicisi.
- D4: tarih yazılırken tek istek ağda kopar da sonraki başarılı olursa işaret kalkar ("KDV payı okunamadı."); eski kodla aynı. Şart 3.

## Hücreler
| No | Sonuç (yeni) | Önceki kod |
|---|---|---|
| 1 | 0,18 / 0,60 / 0,80 / 1 / 2 sn: işaret durur, onayda 1.000,00, kayıtta 1.000 | 0,18: 1.000; 0,80 / 1 / 2: işaret kalktı, pay 0 (0,60 eski kodda koşulmadı) |
| 2 | çıkınca işaretsiz + kapalı, "Bu tarihle değersiz yazılabilecek tutar yok." | alandayken kalkıyordu |
| 3 | kutu açık, işaretsiz | aynı |
| 4 | geçerli günde Enter / Kaydet (hızlı ve yavaş): pay 1.000, kayıt o günde; payı olmayan günde kayıt YOK, neden yazılı | payı olmayan günde Enter: aynı |
| 5 | 1 müşteri uygun; 5 müşteri ORTA-1 ve ORTA-2 | ad yok, "(S270)" |

## İddialar
- K1: TUTAR (D3, D4 dışında). Tutar yavaş + tarih yavaş + Tab, yıl silip yeniden yazma, tuşsuz seçim (takvim yerine değer verildi), ok tuşları, 1,5 sn geciken ağ, kapatıp açma, kutuyu sonra işaretleme: işaret ve pay doğru; yavaş yazımda en çok 8 istek (eski 7); sayfa hatası 0.
- K2: TUTAR (kod okuması): fark yalnız doubtfulWriteOffForm'un içinde; HOF.dateEntry ve öbür formlar değişmedi. Öbür formlar ekranda koşulmadı.
- K3: "hiçbir denetimin sonucu değişmez" TUTAR — aynı senaryolarda ipucu dışındaki 83 satır (denetim sayısı, kırmızılar, kapının kabul / reddi ve iletisi, örnekler) eski ↔ yeni AYNI. "Yazılan yol uygulanınca uyarı kalkar" yalnız TEK müşteride doğru (ORTA-1). İç kimlik / İngilizce sözcük görülmedi; müşteri adı D1, D2 dışında doğru.
- T1: (A) 18b dişli; Enter ile kaydetme ve pencere değiştirme sınanmıyor. (B) kayıt uyarısının "üçten çok" dalını hiçbir test okumuyor (dört müşterilik test yalnız öbür denetimin): "satır daha" sayısını yanlış yazan kod geçer. Yazılan yolu uygulayan testler tek müşterili: ORTA-1'i göremez.
- Baş mimar kararı 1: uygun. Karar 2: ad ve kod uygun (D1 dışında); "çalışan yol" ve "kalanı sayısıyla" eksik.

## Karar çelişkisi
Anahtar sözcükle arandı (GECMIS-KARARLAR, docs/2.*-IS-LISTESI, BANKA-MODULU-PLAN, C7B): (A) için aykırı karar bulunmadı. ORTA-1 koddaki yazılı kurala dokunur: "Eski sürümden gelen ihlal kapının taban kuralıyla (sayı büyümedikçe) yazımı engellemez" (server/lib/bank/doubtful.mjs:716); kapı sayı AZALINCA da engelliyor.
İşleyiş süzgeci: (A) günlük işi bozmaz; tek görünür fark, imleç tarihteyken kutu işaretli, yanında "tutar yok" yazabilmesidir, Kaydet nedeni söyler. (B) günlük işte görünmez, yalnız bozuk dosyada.

## KULLANICIYA SORULMALI
İki müşterinizin değersiz alacak satırı bozuk. Program "satırı silin" diyor; siliyorsunuz, program "kaydedemem" diyor. Bugün de böyle.
A) Şimdi yalnız yazı düzelsin: birden çok müşteri varsa "destek isteyin" desin; tek tek düzeltmeye izin verme sonraki sürüme (ÖNERİM: kapı para çekirdeğidir, son adayda değişmesin).
B) Program, hatayı azaltan silmeyi şimdi kabul etsin (kapı değişir, yeniden tam test).
C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).

## SONRAKİ SÜRÜME
- Kapının azalan sapmayı reddetmesi (v2.5.4'te de var; yalnız iki şüpheli denetiminde ölçüldü).
- "Cari kartındaki Şüpheli Alacak kaydını açıp düzeltin": kartta kaydı düzeltme düğmesi yok (Karşılık Ayır, Değersiz Yaz, Çıkar, Sil). Yalnız satırın tutarı bozuk, başlığı eskiyse bu cümle çıkar; oysa satırı silmek 200 verip kapattı. Cümle farktan önce de vardı.
- Bozuk satır kilitli dönemdeyse silme 409; ret iletisi kilidin nasıl açılacağını yazıyor, uyarı yazmıyor.

## DOĞRULANMADI
- Bozuk Değersiz satırının dışarıdan yazım olmadan oluşması: v2.5.0'ın gerçek koduyla tek sıra denendi (sonraki tarihli bağsız tahsilat + önceki tarihli Değersiz), v2.5.0 kendisi 400 ile reddetti; başka sıra / sürüm denenmedi.
- D3 gerçek pencere değişiminde.

## DENENMEYEN
Takvim penceresinden fareyle seçim, panodan yapıştırma; telefon genişliği; öbür formların ekranı (K2); uyarının Yönetim › Sistem ve Defter Mutabakatı ekranında görünümü; 2.5.4 ile devredilmiş dosyada (B); hız ölçümü.
Mutasyon ("satır daha" sayısını bozan kod testi geçer mi) sırada beklerken durduruldu, hüküm kod okumasıyla; ana oturuma bırakıldı: integrity.mjs'te `texts.length - 3` yerine `problems.length * 100` yazıp `node --test test/mutabakat-uyari-yazisi-255.test.mjs`.
