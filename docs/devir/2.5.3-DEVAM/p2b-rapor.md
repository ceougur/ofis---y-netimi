# P2b — KDV devir: K−2 azalışı, 2.5.2 ile devredilmiş dosya, kalemsiz iade bölmesi, Kapatılacak Fatura bağının kilidi — RAPOR (taslak, adım adım)

ANA YANIT HAZIR: 47449cd33 (kod) + f88120ed3 (madde 3/4 testleri) (04:40 UTC) — yeni testler iki TZ'de 14/15 (tek kırmızı: P1b'yi bekleyen 408 testi, bilerek npm deseni dışında); alan testleri UTC 405/405.

SÜREN KOŞU: yok (alan testleri UTC ve iki TZ yeni/eski koşuları bitti; sonuçlar §4).

## 1. Değişen gözlenebilir davranış (önce → sonra)
- Yıl Sonu Devri › Ön İzleme, 'Mahsuptan Sonra Değişen KDV Ayı Var' (s206: Aralık 2024 mahsubundan sonra Aralık 2024 alışı A00 (KDV 10) iptal; K 31.12.2026):
  - ÖNCE: ay listesi ["2026-12"]; neOldu "Aralık 2026 KDV mahsubundan sonra bu aya ya da önceki aylara İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (…): İndirilecek KDV 60,00 TL iken 50,00 TL …".
  - SONRA: ay listesi ["2024-12"]; neOldu "Aralık 2024 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 10,00 TL iken 0,00 TL oldu (10,00 TL azaldı); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi."; Neden'in başı "Önceki yılların mahsubundan sonra girilen azalışı yalnız devredilen yılın Aralık mahsubu ayrı satırla düşer; aradaki yılların mahsuplarına dokunulmaz" (yalnız K−2 ve öncesi satırı varken; yalnız K−1 varken P2'nin cümlesi AYNEN); adımlar "… mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin." → "Aralık 2026'yı yeniden mahsup edin." → Ön İzleme.
- KDV Özeti › KDV Mahsup Fişi Oluştur (Aralık 2026 ön izlemesi / fişi): ÖNCE tek 191 satırı (60 → 50 içinde); SONRA "İndirilecek KDV 60,00 alacak" + ayrı "İndirilecek KDV (Aralık 2024) 10,00 borç"; uyarı "Önceki yılların KDV mahsubundan sonra girilen, indirilecek KDV'yi azaltan kayıtlar (Aralık 2024 10,00 TL) bu Aralık mahsubunda ayrı satırla düşüldü." (yalnız K−1 payı varken P2'nin 'Geçen yılın …' cümlesi AYNEN). Ödenecek 50 (aynı).
- Aralık DIŞI mahsup (ör. Kasım 2026) K−2 ve öncesinin artığını ARTIK düşmez (önce düşüyordu: s206e Kasım 150 → 160).
- KDV Mahsup Fişi listesi: K−2 artığı varken 'Mahsuptan Sonra Değişti' yalnız EN SON Aralık fişinde (devredilecek yıl); önce aradaki yılın Aralık fişi (ör. Aralık 2025) de işaretlenebiliyordu.
- 2.5.2 ile devredilmiş yeni yıl dosyası (S-P2-ESKI-B = A): Ocak 2027 'Mahsuptan Sonra Değişti' EVET → HAYIR; Ocak Geri Al + yeniden mahsup: Ödenecek 40 → 100; mizan 191 −60 / 360 −280 → 191 0 / 360 −340 (= devirsiz eş).

## 2. Değişen dosyalar
- server/lib/vat-carry.mjs — önceki yıl havuzu K−2 ve öncesini de kapsar (isPrev: köken < yıl); yeniden yapılacak Aralık yalnız EN SON Aralık fişi ve devredilecek yıl ya da sonrası; açılış artığı (opening) seçeneği; vatOpeningResidue (yeni).
- server/lib/devir/preflight.mjs — kdvMahsupSonrasiAylar: K−2 ve öncesi K−1 kolunda (ret ayı azalışın ayı, yeniden K'nin Aralık'ı, aralikYok), opening girdisi; ileti: 'ya da önceki aylara' kalktı, IKI_YIL_NEDEN.
- server/lib/devir/plan-reader.mjs (ALAN DIŞI, tek değişiklik — gerekçe: devir ön denetiminin ay tablosu burada kuruluyor; KDV Mahsup Fişi listesiyle TEK hesap (B 241) için açılış artığı aynı işlevle (vatOpeningResidue) yürüyüşe girmeli) — kdvMahsupsuzAylar tablo.opening.
- server/routes/tax.mjs — figureTable.opening, ön izleme / liste / KDV Özeti yürüyüşüne opening; KDV Özeti zincirinin azalış sırası (önceki yıllar yalnız Aralık); ön izleme uyarısı 'Önceki yılların'.
- test/devir-p2b-kdv-k2-253.test.mjs (yeni), test/fixtures/p2b-v252/ (yeni: v2.5.2'nin gerçek koduyla devredilmiş yeni yıl dosyası + üretim kaydı), test/p2b-kalemsiz-iade-bolme-253.test.mjs (yeni), test/kf-guncel-kilit-253.p1b-bekliyor.mjs (yeni; npm test deseni dışında — §BAŞ MİMAR).
- Ortak ayar / yedek alanına YAZILMADI (yalnız okuma yolları); göç yok.
