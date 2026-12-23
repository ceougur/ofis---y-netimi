GERİLEME / KARARA AYKIRI bulgu VAR (1 YÜKSEK; ORTA yok)

# DK3 — fatura ek farkı (t254-son3..t254-son4a, 024fd56da)
Betikler ve ham çıktılar: `/root/destek-ortam/dk3-fatura/` (betik/cek, cari, ebelge, pasif, ekran .mjs, mutant.py; `<ad>-yeni|eski|s253.txt`). "eski" = son3, "s253" = yayındaki 2.5.3.

## B1 — YÜKSEK (kabul / ret farkı) — iddia (2)'ye aykırı ("numara / tür / banka değişirse … denetim önceki gibi reddeder")
Faturayı Düzenle'de bir çekin no'su AYNI faturadaki SONRAKİ çekin no'suna çevrilince soru sorulmadan kaydediliyor.
1. Satış 1.000 TL, iki çek (X Bank): A100 300 TL, A200 250 TL. 2. Düzenle → 1. satırın No'su A200 → Değişiklikleri Kaydet.
| | 2.5.3 | eski (son3) | yeni (son4a) |
|---|---|---|---|
| ekran (ekran.mjs U1) | "Çek No A200 (X Bank) zaten kayıtlı." | aynı | "Satış Faturası … düzenlendi." |
| veri tabanı | A100/300 ; A200/250 | aynı | A200/300 ; A200/250 |
- Aynı sonuç (cek.mjs, API): no + banka birlikte sonraki satırınkine (A4), çek → senet çevrilip aynı no'lu senede eşitlenince (A5), yeni satır eskisinden önce gönderilince (A7; ekran yeni satırı sona ekler).
- Tersi (2. satır 1. satırın no'suna, A2) yeni kodda da 409: sonuç satır sırasına bağlı.
- Kök neden: `server/routes/cheques.mjs:1140` + `server/routes/invoices.mjs:3707-3712`. Satırlar sırayla yazılır; değişen 1. satır denetlenirken 2. satırın eskisi geri alınmış, yenisi yazılmamıştır; değişmeyen 2. satır artık denetlenmez.
- En küçük düzeltme: değişen / yeni satırların `assertUnique(input, id)` denetimi döngü BİTTİKTEN sonra. Ayrı kopyada denendi (`oneri.diff`): A1, A4, A5, A7 yine 409; yer değiştirme (A3), kartla onaylı ikiz (aynı faturada A9, ayrı faturada C1–C4) ve değişmeyen eski vade (B3) 200; duzenle-korunur-254 8/8. Tam test koşulmadı.

## İddialar
- (1) TUTTU: çek ve senet × iki etkin / tek etkin / hiç etkin hesap, Tahsil Et — liste, ön seçim ve ödenen hesap 2.5.3 ile aynı (ekran.mjs P1–P7); son3 pasif hesabı seçip reddediyordu.
- (2) TUTMADI (B1). Kalanı tuttu: değişmeyen eski vade ve onaylı ikiz kabul; değişen vade, ileri alınan fatura tarihi, başka faturanın no'su, başka faturanın evrak kimliği ret. Vadesi değişmeyen evrakta tutar / tür / no değişirse vade yeniden sorulmaz (yorum böyle diyor).
- (3) TUTTU: kaydedilmiş, taslak, taslağı kaydetme, Seçilenleri Kaydet, tekrarlayan, alış, gider, SMM, çekli, taksitli, ciro'lu, taslak iade: belge = liste = kart = PDF = PDF adı. e-Arşiv (sahte EDM): giden alıcı yeni cari. Ekrandan da (U3).
- (4) TUTTU: ayrı yazılmış alıcı aynı caride kalıyor; cari bakiyeleri, stok ve belge numaraları son3 ile aynı, Mutabakat Testi temiz.

## Testin dişi (mutant.py; duzenle-korunur-254, 8 mutant)
Yakalanan 5 (M3, M5–M8). Geçen 3: M1 yalnız no'ya bakıp banka / tür değişimini atlayan kod; M2 ve M4 `create` içindeki vade denetimi (paymentInput önce reddettiği için sonuç aynı). K7 B1'i de geçiriyor: aynı faturada iki çek adımı yok → B1 düzeltmesiyle iki yönlü adım + banka değişimi adımı.

## Karar çelişkisi
Bulunmadı (arama: anahtar sözcükle, GECMIS-KARARLAR, DURUM-VE-DEVAM, 2.*-IS-LISTESI, docs/fatura). En yakını docs/2.4.4-IS-LISTESI.md:243 "kesilmiş belgenin party_json'u değişmez": cari KARTI düzeltilince geçerli, burada da öyle.

## KULLANICIYA SORULMALI
Yok (B1 önceki davranışa dönüş).

## SONRAKİ SÜRÜME (üç sürümde aynı)
- Vergi no'su olmayan carinin kartında ad / adres düzeltilince Düzenle belgede eskisini tutuyor (cari.mjs 6).
- Ayrı alıcılı faturanın iadesi cari kartının adını taşıyor (cari.mjs 5).
- Peşin satırı sonradan pasife alınmış hesaba bağlı taslak kaydedilirken açık iletiyle reddediliyor (pasif.mjs); formdaki seçicisi ekrandan bakılmadı.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Numara almış (gönderilemeyen) e-Belgede cari değişimi; gerçek EDM; birleştirilmiş cari (birleştirme yolu aranırken bulunmadı); ana defter satır satır fark (yalnız Mutabakat Testi + bakiyeler); devirli yıl; Windows; mutantların ekran senaryosu.
