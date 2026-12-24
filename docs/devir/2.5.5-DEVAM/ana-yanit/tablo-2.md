<!-- tablo-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T09:14:11 UTC) -->

tablo-2 BİTTİ, bir parça dışında: H3'ün "Yevmiye'nin hesap hücresi" kısmı yapılmadı (İŞ EMRİ EKSİK, aşağıda).
Dal: `claude/ajan-255-tablo-2`. Son kod 50c21c86e, son commit 072a6865c (kanıt), taban 1a52d95f9.
Rapor: docs/devir/2.5.5-DEVAM/tablo-2-rapor.md. Kanıt: docs/kanit/2026-12-24/tablo-2-*.

## YAPILAN (genel toplamlar değişmedi)
- **H1 (814cbb0ee):** devirle gelen geçen yılın sonucu Geçmiş Yıllar Kârları / Zararları'nda, yılı yazılı. Dönem Net Kârı yalnız içinde bulunulan yıl.
- **H2 (2a6fe76fe):** kilitsiz dosyada düzeltme fişinin ayrıntısı fişin kendi satırlarının tersi.
- **H3 (b9f4e6728):** 570.<yıl> / 580.<yıl> "2025 Yılı Kârı" / "2025 Yılı Zararı" adını taşır.
- **P1 (116402a52):** PDF'te TOPLAM etiketi tam yazılır.
- **N1, N2, T1, D1, D2, K1, K2 (100486128):** tek commit; parçalar aynı dosyalarda iç içeydi.

## KANIT
- **Son kod, UTC:** mali-tablo-*-255, buyuk-defter, gl-adlari, yevmiye-hesap-suzgeci, c6h-*, c6on-*: 203/203, çıkış 0.
- **İstanbul saati:** devir testi 13/13, değişen testler 44/44.
- **§7'nin kalan komşuları:** 12 dosya, 169/169.
- **Ekran:** senaryo-mali-tablo-255 77/77 (UTC; İstanbul koşusu T1'in son ölçüsü eklenmeden önceydi). bkt2-rapor-merkezi 50/50, iz1-kasa-acilis 21/21, defter-243 33/33.
- **Eski kod kırmızısı** (hepsi beklenen nedenle):
  - H1/H3 13'te 12, H2 2'de 2, P1 2 kırmızı.
  - Ekranda 26 kırmızı: N1-1/2/3, N2-1/2, T1, D1, D2, K1-1/2, K2-1/2.
  - K2 ve kasa günü testleri de kırmızıydı, ama çıktıları saklanmadı.
- **Mutant:** 13/13 yakalandı, değişikliksiz kod yeşil. İki yılı tek satırda birleştiren mutantlar için H1-9'a "2027 payı 400" hücresi eklendi; bu hücre eski kodda ayrıca koşulmadı.
- **Görüntülere bakıldı** (1440, 1366, 390). Devredilmiş dosyanın 31.01.2027 Bilanço'su, önceki dönem | cari dönem:
  - Geçmiş Yıllar Kârları 700 | 5.700
  - Dönem Net Kârı 5.000 | 1.000
  - Toplam 55.700 | 56.700
- **Hız (100 binlik veri):** Bilanço ortancası eski 4.975 ms, yeni 4.983 ms. Ölçüm kilidi 380 sn beklenip alınamadı, yük koşusu olarak ölçüldü. Veri devredilmiş dosya değildir. Kabul ölçümü sizde.

## ANA OTURUMUN BAKMASI ÖNERİLEN (kapsam dışı, nedeni ARAŞTIRILMADI)
2.5.4'te devredilen ana şirket, 2.5.4 bir kez yeniden açılmadan DOĞRUDAN güncel kodla açılınca devir devreye girmedi. Dosya devredilmemiş hâliyle, verisi sağlam açıldı. 2.5.4 bir kez yeniden açılınca sorun yok; test de böyle kuruludur. Ocak 2027'deki ilk gerçek devirde "devret, kapat, güncelleme kurulsun" sırası buna denk gelebilir.

## KARAR / BİLGİ
- **İŞ EMRİ EKSİK (H3):** Yevmiye'nin hesap hücresi bütün hesaplarda yalnız kod yazar. Yalnız 570 / 580'e ad eklemek düzeni bozardı, dokunulmadı.
- **P1:** iş emri veri satırı sınırını iki satır yazıyor, kodda 4. Veri satırına dokunulmadı.
- **K1-2:** Kasa açıkken pencere kapatılıp kaydın günüyle en üstte yeniden açılır; tek pencere kalır, Kasa'daki seçili dönem / süzgeç sıfırlanır.
- **N1:** iş emrindeki KDV mahsubuna ek olarak Yönetim'in fiş yolları (ters kayıt, kural farkı, açılış eşleştirme) da eklendi.
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok.

## ALAN DIŞI
- server/routes/report-center.mjs: katalogda `cariHesaplari` alanı.
- Beklentisi H1 kararıyla değişen test/c6h-bilanco-uc ve test/c6h-esdegerlik (3 test), test/fixtures/mali-tablo-255.mjs.

## CI LİSTESİNE EKLENECEK
test/e2e/senaryo-mali-tablo-255.mjs (ci.yml'de yok; koşusu 123 sn).

## SONRAKİ SÜRÜME
- Aynı kullanıcının ikinci sekmesi defter değişikliği olayını almaz.
- Hafif raporun ilk yüklenişi sırasında gelen değişiklik raporu yenilemez.
- 1366 px'te Büyük Defter'in sabit toplam satırları yüzünden kaydırmadan az veri satırı görünür.

## DENENMEYEN
Tam npm test, e2e yığını, komşu taramasının kalanı (liste raporun §8'inde), Windows, tohum, kâhin karşılaştırması, gerçek veri, devredilmiş büyük dosyada hız, Gelir Tablosu'nda çok yıllı devir (ekrandan).

Süren koşum yok; kendi çalışma klasörüm ve iki kopyam silindi, disk boş 11 GB.
