# kb1c — Cari kâhini bakımı 54 raporu (31.12.2026)

Taban `379088ebc`; dal `claude/ajan-258-kb1c`. Kural metni, elle tablolar, sorular: `test/bagimsiz/cari/KARARLAR.md` §66 (tekrarlanmaz).

## Sonuç
Girdinin §1 ve §3'ünün bütün örnekleri modele girdi. Beş yeni senaryo (k54-01 … k54-05, 685 elle sayı) KODDAN ÖNCE yazıldı ve ilk koşuda tuttu. Eski senaryolardan yalnız üçünün beklentisi değişti; hepsi girdiyle açıklanır, açıklanmayan 0.

## Değişen, yeni, kalkan beklenenler (254 eski senaryo; 2.5.0 kural seti)
| Senaryo, cari | Anahtar | Eski → yeni | Dayanak |
|---|---|---|---|
| d62 A12, A15, A16 | `adim:a12d2 / a15d2 / a16d2:durum` | ret → ok | S-258-11 = A (Y54-1) |
| aynı | `adim:…:kod` | `doubtful-closed` → yazılmaz | aynı |
| aynı | `k1:cari:…:bakiye` | 423,55 → 373,55 | aynı |
| d62 A12, A16 | `k1:hareket / takvim / vadeTakip / projeksiyon` satırı | 423,55 → 373,55 | aynı |
| d62 A19 | `adim:a19d1:durum`, `k1:cari:A19:bakiye`, `k1:hareket:b-a19:kalan` | SUS → ok, 3.273,55, 3.273,55 | aynı; SK-55 = C AYNEN |
| d70 Z2, Z3 | `adim:z2sil / z3sil:durum`; Z2'nin takvim, Vade Takip, projeksiyon satırı ve toplamı | SUS → ok, 2.000 | Y54-5 (İKİZ) |
| d73 E13 | `adim:e13s:durum`; takvim, Vade Takip, projeksiyon satırı | SUS → ok, 3.300 | Y54-5 |

2.4.4, 2.4.5, 2.4.6, 2.4.9 kural setlerinde 254 senaryoda fark 0. Üreticinin eski altı sınıfı (tohum 1–3) bayt bayt aynı.

## Eski kâhin kırmızısı (tabanın kâhini, eski dilde olmayan iki adım çıkarılarak)
- k54-01 73 / 161, k54-02 76, k54-03 76, k54-04 64; k54-05 18 / 58; d62 8, d70 2, d73 1. Bir bölümü "dil yok" kırmızısıdır (taksitli alanı, yeni anahtarlar); DEĞER kırmızıları: SA / SP / SV / SD gecikmiş 100 (0), SC Değersiz 520 ret, NB Kalan ve gecikmiş yazılmıyor, J k2 SUS.
- "Zaten doğruydu" diye yeşil kalan: NA (indirim karttan sonra yazılmış), SB (önce şüpheli), SE (taksit kartından), SF (çekle).

## Mutantlar ve öz test
- Tam `oz-test.py`, UTC: 30.066 denetim, 84 kırmızı, çıkış 1; mutantların 336'sı da yakalandı (540 – 547 beklenen nedenle, DEĞERLE). 84 kırmızının nedeni öz testin kendi simülasyonuydu (`saf_net`, `taksit_azalt` adımını bilmiyordu: MA / MB / MC; ekrana yazılan 80 satırın hepsi bu sınıf); model doğruydu.
- `saf_net` düzeltildi; mutant döngüsü DIŞINDA bütün öz test UTC'de yeniden: 29.766 / 29.766, çıkış 0. Düzeltme model ve elle tablolara dokunmadığından 42 dakikalık mutant bölümü yinelenmedi: düzeltmeden SONRA tam komut tek parça koşulmadı.
- Yeni ve değişen senaryolar (k54-01 … 05, d62, d70, d73) UTC ve Europe/Istanbul: fark 0. Rastgele k54 saf denetimi: tohum 1–40'ta 26.013 / 26.013 (UTC), tohum 1–5 iki saat diliminde 3.242 / 3.242.

## KULLANICIYA SORULMALI
KARARLAR §66'nın aynı başlığı: (1) iki kısmen bölünmüş kart + faturası belli olmayan iade (S254 = C / S162 = B ↔ S-258-14 = A; kâhin yalnız bakiye ve kartların toplamını yazar); (2) birden çok borcu taşıyan kısmen bölünmüş tek kart (SUS).

## BAŞ MİMAR GÖRSÜN
§61 Y49-3 "kartın açılış günü" ↔ yeni girdi "borcun kendi vadesi" (kod yeniyi izler; ayrıldıkları hâl senaryoda yok). `supheli_sil` artık değerle; yeni dil ekleri sürücü ister (§66 "SÜRÜCÜ İÇİN").

## DENENMEYEN
Programa karşı hiçbir koşu (yasak); devredilmiş ikizler (dilde yok, yalnız "devir eşi" satırı); takvim satırlarında bölünmemiş kısım; ana oturumun tohum taraması ve tam mutasyon koşusu.

## Okunan dosyalar
Görev ve girdi (ana depodaki güncel kopya); CLAUDE.md (yüklü); `test/bagimsiz/cari/` içinden KARARLAR.md (dizin, §61 – §65'ten ve konu bölümlerinden parçalar), model.py, oz-test.py, uretici.py (gereken yerler), senaryolar. Program kodu, testleri, `kos.mjs`, `BILINEN.json`, `YAPIM-ASAMASI.json`,
öbür kâhinler ve iş listeleri okunmadı, program koşulmadı. Kural kayması: yok (CLAUDE.md bağlamda olduğundan "Açık iş" bölümü görülmüştür; kâhine girdi olarak kullanılmadı).
