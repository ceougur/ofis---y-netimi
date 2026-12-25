<!-- dk-go-ekran ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T09:46:24 UTC) -->

HÜKÜM: YÜKSEK YOK; ORTA bulgu VAR (4). Dördü de formdaki ya da sorudaki cümleyle ilgili. Para, veri tabanı ve defter her denemede doğruydu; Mutabakat Testi temiz.
Rapor: docs/devir/2.5.5-DEVAM/dk-go-ekran-rapor.md, betikler aynı yerde dk-go-ekran/. Yedek dalı claude/ajan-255-dk-go-ekran, uç 7a4068a0d. Aşağıdaki satır numaraları client/assets/hof-accounts.js içindir.

**ORTA**
- B1 (E3), 1301: İşaretli ödemenin Düzelt'inde kutu kaldırılınca ya da fatura seçilince form hiçbir şey söylemez. Kaydedince 6.000'lik karşılık silinir, cari 0'dan 6.000 Borçlu'ya döner. Öneri: silinecek tutarı yazan satır.
- B2 (E1), 1296 ve 1587: Borç 3.000 (01.11), işaretsiz ödeme 3.000 (16.10). Formda iki ters cümle birlikte çıkar: "açık bir borcu kapatmıyor … verilen avans yazılır" ve "açık borcundan başlayarak kapatır". Sonuç bakiye 0, avans yok; yanlış olan yeni satır. Eski kodda yalnız doğru cümle vardı.
- B3 (E4), 1925: Borç 3.000, işaretli ödeme 3.000, karşılık satırı yok; silme sorusu yine "Gider karşılığı da birlikte silinir." der. Öneri: `entry.expense?.amount > 0`.
- B4 (E3, seyrek), 1302: Bu ödeme 2.000'e indirilince satır "Ödemenin 3.000,00 TL'si açık borcu kapattı" der. Kayıt doğru.

**DÜŞÜK**
- B5: Toplu yazımda yanıt düşüp seçim değişirse her deneme "Bu istek daha önce farklı içerikle kaydedildi." der; pencere kapatılmadan çıkılamaz, çift kayıt yok.
- B6: "Listeyi yenileyip" derken liste zaten yenilenmiştir; seçimler ve gider türleri sıfırlanır.
- B7: Dokunmadan Kaydet'te bildirim "… gider karşılığı yazıldı" der, oysa bir şey yazılmadı.
- B8: Müşteri'ye dönmüş caride işaretli ödeme için "iade ya da avans" yazar.
- B9: 2.5.4 ile devredilmiş dosyada avansın nedeni ne yapılacağını söylemez (server/lib/expense-payment.mjs:138); kalem zilde kalır.

**İDDİALAR:** E2, E6, E7, E8, E9, E10, E11 doğru. E1 (B2), E3 (B1, B4, B7, B8), E4 (B3), E5 (B5, B6, B9) kısmen. E9'da yetkisiz telefon kullanıcısı, E11'de Faturadan Ödeme Yap ekranı denenmedi.

**SENARYOLAR (taklitsiz):**
- gider-odemesi: çıkış 1, 72 geçti, 2 kaldı. Senaryo yanlış, program değil: 86 ve 87. satır `.body` okuyor, yardımcı `buffer` döndürüyor. Bu iki satırı düzeltilmiş kopya: çıkış 0, 83 geçti.
- alacak-nedeni: çıkış 0, 37 geçti.
- İki senaryo B1–B9'un hiçbirini yakalamıyor; eksik denetimler raporda.

**KARAR ÇELİŞKİSİ (1):** 28.11'de onaylanan 7 maddenin 2'ncisi (docs/2.5.1-IS-LISTESI.md:83, 150), AYNEN: "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa (aşan kısım için) görünür". Program kutuyu borç ödemenin tamamını karşılasa da gösteriyor. Sonradan değiştiren karar 2.5.5 listesinde olabilir; o liste bana yasaktı, bakılmadı.

**KULLANICIYA SORULMALI**
1. Ev sahibinde "hep işaretli gelsin" açık (Kira). Bir kez depozito öderken kutu kaldırılınca ya da başka tür seçilince bu sessizce kalıcı oluyor; gelecek ay kutu işaretsiz ya da yanlış türle geliyor (1371). A (ÖNERİ): yalnız "hep işaretli gelsin" kutusuna dokununca değişsin. B: bugünkü gibi kalsın.
2. Ödeme borcu aşmıyorsa kutu: A (ÖNERİ): görünsün, altında "gider karşılığı yazılmaz" yazsın (bugünkü). B: hiç görünmesin.

**SONRAKİ SÜRÜME:** Takvim kartı avansa "Tahsil Edilecek" diyor; "Seçilenlerin Karşılığını Yaz" düğmesinin yanında seçim yok; 500'den çok kalemde Tümünü Seç yalnız uyarıyor.
**DOĞRULANMADI:** yok.
**DENENMEYEN:** Faturadan Ödeme Yap ekranı, Blokeli POS satırı, telefonda yetkisiz kullanıcı, muhasebe ve avukat rolü, ikinci şirket, kredi kartıyla kayıt, ödemenin carisini değiştirme (S-KS35-4), Windows, gerçek telefon.
Yük 4,42 / 4 çekirdek, bellek boş 8 GB (kullanılabilir 13), disk boş 7,7 GB. Süren koşum yok.
