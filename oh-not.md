# `oh` kabul betiği — NOT (22.12.2026 17:05 UTC; taban t254-dalga1b, program kodu yazılmadı, öbür ajanın dalı / ağacı açılmadı)
## 1. KAYNAKLARDA ÇELİŞEN / EKSİK YERLER ve NE SEÇTİM (kodu yazana da duyurulsun)
1. **S34 = A ↔ iş emri 3.6 (EN ÖNEMLİ).** 3.6 "şüphesiz gecikmiş yoksa 'Gecikmiş Borç Yok' ile elenir" der; S34 / S29 = A (docs/2.5.0-IS-LISTESI.md:982) "basıldığında tutar yok, gönderime kadar doğuyor → İŞ ALINIR, gönderim anındaki tutarla gider". Seçim: basınca iş AÇILIR, eleme gönderim anında (Y11, Y12). Basışta 400 dönen kod kırmızı kalır.
2. **Etiket adı (3.4 / 3.5).** Şüpheli için eklenen kişiye sonra SÖZ gelirse neden, izde OLMAYAN ilk etikettir → "Ödeme Sözü Var" (S-W21-2; E05, E07). `labels` yine bütün etiketler.
3. **`undated` (3.10a).** Gönderilecek kişilerden, vadesiz kalemi OLMASAYDI gecikmişi 0 olacaklar; vadeli + vadesiz gecikmişi olan SAYILMAZ (K32), elenen sayılmaz; vadesiz açılış bakiyesi sayılır (K30).
4. **`scopeSeen` (3.10b).** Önizleme, Ekstre gönderimi ve hepsi elendiği için AÇILMAYAN hatırlatma ilk gönderim sayılmaz (K43).
5. **Önizlemede tutar alanı yok** (iş emri 5 "önizleme {{4}} / {{3}}" der): tutar sahte Meta'nın aldığı istekten okunur, cari kartıyla karşılaştırılır (K45).
6. **`{Vadesi Geçen}` para biçimi.** 3.11 "N kalem (X TL)" yazar; ekrandaki hazır metin bugün "₺1.400,00" basıyor (biçim ortak yardımcıdan). S12 ikisini de kabul eder; biçim değiştirilmesin.
7. **S23'te arada etiket YOKSA** 3.7 susuyor → bugünkü "Zaten Kuyrukta" (Y10). **3.9'da yeni etiket:** 400 ile elenme de "Atlandı" da kabul; bakılan neden + ileti gitmemesi (E19, E20).
8. **3.8'in sınırı:** yalnız SONRADAN (yeniden basışla) elle sayılan iş yeniden hazırlanır; BAŞTAN elle eklenmiş işin 2. denemesi donuk kalır (Y22; T 5.2).
9. **Eklenen kişide kutu:** iş emri söylemiyor; seçim: kutu işaretli kalır, geri alınabilir (S05, S06). Yanıtta `skip: ""` iken `labels`'ın dolu kalması gerekir ki ekran kutuyu çizebilsin.
10. **Söz var, gecikmiş yok:** T 2.5 sırası ile hazır alan (`promiseActive`) farklı ad verir; iki yolda da ileti gitmez, hücre konmadı.
## 2. KULLANICIYA SORULMALI
Yok (yukarıdakilerin hepsi verilmiş karardan ya da görünmeyen ayrıntı).
## 3. KOŞU (taban ağaç; UTC ve Europe/Istanbul, `--bugun` çıkış 0; en uzun dosya 18 sn)
155 hücre: tuttu 42 · tutmadı 109 · hata 4 (Q01, S04–S06: bugün gönderim / kutu yok). Dosyalar: kabul-kim 49, kabul-kim-kuyruk 16, kabul-elle 26, kabul-yine-de 23, kabul-metin 13, kabul-yedek 5, kabul-devir 10, kabul-ekran 13.
Dişi (`bozma.py`, kendi kopyam): (a) Ekstre içeriği devralınmaz → Y15 kırmızı; (b) donmuş içerik yok sayılır → Y15, Y21; (c) gönderim cari satırına yazar → K46; (d) TUZAK "yalnız tutarı değiştir" yaması → M04 kırmızı, K08'de tedarikçiye 1.000 TL GİDER; aynı yamada 40 hücre (çoğu tutar) elle yazılan sayılarla yeşile döner.
## 4. DENENMEYEN
- Etiket, iz, `reused`, 409 gövdesi, kutu ve pencere hücrelerinin YEŞİLİ hiç görülmedi (kod yok); S04–S06'nın kutudan sonraki adımları hiç koşmadı. Yeni kodda kırmızı çıkarsa önce hücrenin kendisi de okunmalı.
- E14 (5.000 cari süresi, olay döngüsü): ana oturumun ölçümü. H19 (v2.5.3'ten güncelleme günü) ve kuyrukta bekleyen eski iş (T 7.3): eski sürüm koduyla koşu gerekir.
- Devir arşivinin temizliğinde izin silinmesi; Devri Geri Al; kilitli dönem; karşılıksız evraktan doğan borç; Windows; gerçek Meta.
## 5. DERS 59 — hangi yanlış kod geçerdi?
| Yanlış kod | Yakalayan |
|---|---|
| tutarı düzeltip vadeyi karttan alan / belge tutarını yazan / kapalı kartı atlayan | K02 (30.09 ≠ 05.10) / K03 (550 ≠ 900) / K05 |
| yalnız tutarı değiştiren (tuzak) · Diğer türünü de eleyen | K08, K27, Q04, M04, Y06 · K09 |
| şüphelinin tutarını / vadesini yazan · bakiyeyi kırpan · kapanmış kaydı sayan | E02 (600 / 05.09 ≠ 900 / 05.08; bakiye 900) · E02 · K12–K14 |
| söz gününü saymayan · sözü cariye yapıştıran · izi evet / hayır tutan | K15 · K19 · E04, E05 |
| elemeyi yalnız önizlemede yapan · hep donuk / hep yeniden hazırlayan | Q03–Q05 · Y19, Y20 / Y21, Y22 |
