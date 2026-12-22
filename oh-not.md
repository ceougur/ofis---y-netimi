# `oh` kabul betiği — NOT (ilk hâli 22.12.2026 16:50 UTC; betikler yazılırken güncellenir)
## 1. KAYNAKLARDA ÇELİŞEN / EKSİK YERLER ve NE SEÇTİM (kodu yazana da duyurulsun)
1. **S34 = A ile iş emri 3.6 birlikte okunmalı (EN ÖNEMLİ).** 3.6: "şüphesiz gecikmiş yoksa ileti 'Gecikmiş Borç Yok' ile elenir". Ama S34 = A (docs/2.5.0-IS-LISTESI.md:982) ve S29 = A: "basıldığında şüphesiz tutar yok, gönderim anına kadar
   doğuyor → İŞ ALINIR, gönderim anındaki tutarla gider". Seçim: Yine de Gönder basılınca iş AÇILIR (400 `whatsapp-nothing` dönmez); eleme GÖNDERİM ANINDA. İş açmayan kod S34 / S29 hücresinde kırmızı kalır. Pencerede "Gecikmiş Borç Yok" yine yazılır.
2. **Hangi etiket adı yazılır (3.4 / 3.5 "Atlandı — <etiket>").** Şüpheli için elle eklenen kişiye sonra SÖZ gelirse sıradaki ilk etiket "Şüpheli Alacağı Var"dır, ama o aşılmıştı. Seçim (S-W21-2 "sonradan gelen etiketle Atlandı"): neden = izde OLMAYAN ilk etiket → "Ödeme Sözü Var".
   Yalnız bir etiketi yazan istekte de (iki etiketli kişi) aynı kural; önizlemede `labels` yine bütün etiketler.
3. **"Vadesi yazılmamış kalem yüzünden listeye giren" (3.10 `undated`).** Seçim: gönderilecek kişilerden, vadesiz kalemi OLMASAYDI gecikmişi 0 olacaklar. Hem vadeli hem vadesiz gecikmişi olan SAYILMAZ; elenen kişi sayılmaz. Açılış bakiyesi vadesizse vadesizdir.
4. **Önizlemede {{3}} / {{4}} alanı yok.** İş emri 5 "önizleme {{4}} / {{3}} = cari kartı" der, ama yanıtta tutar alanı tanımlı değil. Seçim: tutar sahte Meta'nın aldığı istekten okunur, cari kartıyla karşılaştırılır.
5. **S23'te etiket YOKSA** (yeniden basıldı, arada şüpheli / söz çıkmadı): 3.7 susuyor → bugünkü davranış ("Zaten Kuyrukta", yeni iş yok) DEĞİŞMEZ hücresi.
6. **3.9 yeniden denemede yeni etiket:** iş emri "elenir", Ç E4 "Atlandı" der. İkisi de kabul; bakılan: ileti gitmez, neden yeni etiket.
7. **Söz var ama gecikmiş yok:** T 2.5 sırası "Ödeme Sözü Var"ı önce koyar; hazır alan `promiseActive` gecikmiş yoksa kapalıdır. İki yolda da ileti gitmez; hücre konmadı, ad iş emrindeki alandan gelir ("Gecikmiş Borç Yok").
