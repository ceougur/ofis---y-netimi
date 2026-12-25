# 2.5.5 — İddia sınaması: `fatura` gözünün üç bulgusunu çürütme denemesi

Program 8499a3f30; karşılaştırma v2.5.4 (git archive). Kendi betiklerim: `/root/destek-ortam/iddia-255/curut-fatura/` a.mjs (16 düzen × devirli / devirsiz eş, dört koşu), b.mjs, c.mjs, d.mjs; bütün koşular çıkış 0.
Bulguyu yazanın betikleri açılmadı. API ile denendi; ekran (tarayıcı) DENENMEDİ, düğme görünürlüğü yanıttaki alandan okundu.

| # | Bulgu | Hüküm |
|---|---|---|
| 1 | Ocak iadesi iptal edilince tutar karta dönüyor, madde yanlış | ÇÜRÜTÜLDÜ — madde silinmemeli |
| 2 | Borç Yaz azaltılınca yazılan yol, tahsilatlı kartı 0'a indiriyor | DOĞRULANDI (BELGE) |
| 3 | §4 iptal cümleleri Dönem Kilidi'ni ve devri yazmıyor | ÇÜRÜTÜLDÜ (karar + kılavuzda yazılı); küçük artık var |

## 1 — ÇÜRÜTÜLDÜ
- Bulgu iadeyi devirden SONRA yazmış. Maddenin anlattığı sınır iadenin devirden ÖNCE yazıldığı hâldir (docs/devir/2.5.4-IS-LISTESI.md satır 56: "iade devirden önce ocakta yazılmış, devirden sonra iptal edilmişse").
- 05.12.2026 fatura 900 (3 taksit) → 04.01 iade 300 → 05.01 devir → 06.01 iade iptali: bakiye 900, kart Kalan 600, 300 ayrı açık fatura (vade 01.04). Devirsiz eş: kart 900.
- Taksitli faturada devirden önce yazılmış iadeli 11 düzenin 10'unda dönmedi (biri tamamı ödenmiş kart, fark yok); Sadece Bakiyeyi Aktar, 2.5.4 devri + yeni kod ve yalnız 2.5.4'te de aynı.
- İade devirden sonra yazılınca (3 düzen) tutar karta dönüyor: bulgunun gördüğü yalnız bu.
- Mahsup Et: bulgu devirsiz dosyada taksitli faturayla denemiş. Devirli dosyada açık kalan 300 (fatura kalemi) alış faturasından Mahsup Et ile kapandı (200). Ancak alışı olmayan müşteride işe yaramaz.
- Öneri: "Yıl sonu devrinden ÖNCE yazılmış Ocak iadesi devirden sonra iptal edilirse tutar taksit kartına dönmez, ayrı açık fatura olarak görünür (bakiye doğru). Taksitlendirmek için + Taksit Planı ile yeni kart açın."
  (yeni kart denendi: 300'lük kart açıldı, toplam 900.)

## 2 — DOĞRULANDI (BELGE, 3 şart)
- Borç Yaz 600 → Mevcut Borç kartı 2 taksit → karttan 200 → satır 400: bakiye 200, kart Kalan 400. Toplam Tutar 200 → kart 200 / 200 / Kalan 0, bakiye 200; 400'e büyütme 409 cover-grow. 2.5.4 aynı.
- Toplam Tutar 400 → Kalan 200 (doğru). Tahsilat kart seçilmeden alınmışsa 200 yazmak doğru (Kalan 200); hiç tahsilat yoksa 400 doğru. Önerilen cümle üçünde de doğru.
- EK: satır SİLİNİRSE kalan borç 0'dır, Toplam Tutar'a 0 yazılamaz (400). İşleyen yol kartı silmek (denendi: kart gider, bakiye 0). Cümle "ya da silinirse" dediği için bu da eklenmeli.
- Karar araması: bu davranışı isteyen karar bulunmadı.

## 3 — ÇÜRÜTÜLDÜ (davranış karar ve kılavuzda yazılı)
- A yeniden üretildi (05.12'de kilit 30.11 → iptal 409 period-locked; kilit açılınca iptal oldu). Karar: S-255-2 = A, plan satır 142 "kilitli aydaki fatura iptal edilmez". Kılavuz satır 442 kilidi ve nasıl düzeltileceğini yazar; ret iletisi de.
- B yeniden üretildi (arşivde 403). Karar: S-255-1 = A "Aralık açıksa". Kılavuz satır 494 / 497: arşiv yalnız görüntülenir, düzeltmek için Devri Yenile. Arşivdeki faturada canCancel = false. Devri Yenile içinden iptal işledi (bakiye 1.500 → 500).
- 2.5.4'te A da B de aynı.
- ARTIK (DÜŞÜK): kilitli aydaki faturada yanıt canCancel = true, cancelBlock boş ve "05.12.2026 tarihiyle ters kayıt yazılır" diyor (bu cümle 2.5.5'te yeni), sonra 409. Kayıt bozulmuyor. İsteğe bağlı tek cümle yeter.

## YAN GÖZLEM (kapsam dışı, hüküm verilmedi)
- Bulgu 1'in dosyasında iptalden sonra + Tahsilat 300, Kapatılacak Fatura = o açık fatura: 2.5.4'te fatura kapanıyor, kart 600 kalıyor. 2.5.5'te para karta gidiyor (kart Kalan 300), seçilen fatura 300 açık KALIYOR.
  Bakiye ikisinde 600. 10.03'te Gecikmiş 2.5.4'te 300, 2.5.5'te 0 (devirsiz eş elle hesap: 300). Dört şart (taksitli fatura, devirden önce iade, sonra iptal, faturayı seçerek tahsilat). Kararı bulunmadı; nedeni kodda aranmadı.
- Mevcut Borç kartında devirden önce yazılmış iade iptal edilince Sadece Bakiyeyi Aktar'da kart kimse ödemeden 300 tahsil görünüyor (kart 600 + açık 300; bakiye 900 doğru); 2.5.4'te de öyle.

## DENENMEYEN
Ekran görüntüsü; e-Belgeli fatura; KDV'li fatura; ikinci devir.
