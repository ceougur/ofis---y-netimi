ANA YANIT HAZIR: 08337c67d (10:47 UTC) — matris + taban kırmızı tablosu + üç düzeltme; 2027'nin bütün hücreleri UTC'de yeşil. Açık: ikinci devir alt kümesinde M43 / M45 (2028 'Faturasız' 400), ikinci TZ, eski kod kırmızısı (iki TZ), değişen alan testleri, mutantlar, kilit denetimi.
SÜREN KOŞU: yok (10:47 UTC).

# 2.5.3 P345e — rapor (TASLAK; bölümler bittikçe eklenir)

Ajan: p345e (efor max — S-DKP345D-FREN = A). Taban: t253-p345d (18d883ebd). Yedek dalı: `claude/ajan-253-p345e`.
Not: 08:06 UTC'lik ana yanıt süresi kullanım sınırı kesintisi yüzünden kaçtı (07:47 → 10:42 UTC arası çalışma yok); iş kesintiden sonra kaldığı yerden sürdü.

## 1. Matris (kalıcı test `test/devir-p345e-matris-253.test.mjs`)

72 hücre (M01–M72; satır = 2026 durumu r1–r10, sütun = 2027 işlemi), her hücre ayrı cari; aynı veri iki dosyada (devirsiz + Dönem Kilidi K; devirli = programın kendi devri), aynı işlemler aynı günlerle.
Her hücrede karşılaştırılan: Alacak Yaşlandırma satırı (8 sütun) ve rapor özeti; cari kartı bakiye + Gecikmiş; Taksit Kartları (Ödenen / Kalan, her taksitin vade · tutar · ödenen · kalan · durum)
+ değişmez Tutar = Ödenen + Kalan; Nakit Akış (çoklu küme; tür / kaynak / ad — tek izinli sınıf NAKIT_IZIN, hücre + gün + tutar + gerekçe); takvim / Vade Takip; Geciken Taksitler;
WhatsApp hedefi (sıradaki, gecikmiş, son tahsilat); Mizan 120 / 128 / 129. ELLE sayılar: M08 (Y1), M34 (Y9), M12 (K1), M17 (Y3).
İkinci devir (31.12.2027; S-P345D-1 = A): alt küme M08, M12, M17, M34, M43, M45, M51, M53 — iki kez devredilmiş = hiç devredilmemiş; ön denetim boş.
2.5.2 dosyası: v2.5.2'nin GERÇEK koduyla (kendi worktree'si, bad65977a) üretilmiş devirli dosya (test/fixtures/p345e-v252; üretim kaydı iki TZ docs/kanit/2026-12-17/p345e-v252-uretim).

Test tasarımı notu: "Kapatılacak Fatura" ile K öncesi faturayı seçmek devirli dosyada YAPILAMAZ (404 "Kapatılacak fatura bu caride bulunamadı." — eski yılın faturası yeni dosyada yok;
devrin tasarımı, bu turun konusu değil) → M46 / M71 iki dosyada da bağsız cari tahsilatıyla kuruldu (DENENMEYEN'e yazılacak).

## 2. Taban (t253-p345d) kırmızıları — beklenen nedenle (UTC, temiz kopya /root/destek-ortam/p345e/eski-p345d)

| Hücre | Devirsiz (kâhin) [VG·1–30·31–60·61–90·90+·Faturasız·Şüpheli·Toplam] · [bakiye, Gecikmiş] · kart [Ödenen, Kalan] | Taban devirli |
|---|---|---|
| M08 (s6 Y1) | [1000·0·1000·0·0·0·600·2000] · [2000, 400] · [0, 2000] | [600·400·1000·0·0·**400**·600·2000] · [2000, 400] · [400, 1600] |
| M34 (s6 Y9) | [1000·0·0·1000·1000·0·1500·3000] · [3000, 500] · [0, 3000] | [500·500·0·1000·1000·**500**·1500·3000] · [3000, 500] · [500, 2500] |
| M12 (s10 K1) | [1000·0·1000·0·0·0·600·2000] · [2000, 400] · [0, 2000] | [600·400·1000·0·0·**400**·600·2000] · [2000, 400] · [400, 1600] |
| M17 (s8 Y3) | [1000·0·700·0·0·0·700·1700] · [1700, 0] · [300, 1700] | [1000·100·600·0·0·**100**·700·1700] · [1700, 0] · [400, 1600] |
| 2.5.2 (E1–E3) | ikinci devir `:1f` (600 · 1.100 · 600); 2028 Faturasız 3.500 | `:1k`; 2028 Faturasız **1.200** |

Üçü de girdi §1b'nin sayılarıyla AYNI nedenle kırmızı (hayalet Faturasız 400 / 500 / 400; Y3 100; `:1k`).
Öbür taban kırmızıları (hücre: devirsiz → taban devirli): M09 [1000·0·600·…·400·1600] → [800·200·600·…·200·…]; M14 = M08; M16 [1000·0·600·0·100·0·700] → [1000·100·600·0·0·100·700];
M18 (s8 Y1) [1000·0·0·0·700·0·700] Gecikmiş 0 → [700·0·1000·…] Gecikmiş 300; M19 (s8 Y6) [0·0·1000·0·700] → [0·0·1700·0·0]; M27 Gecikmiş 400 → 800; M28 [1700 VG] → [700·0·1000] Gecikmiş 300;
M36 [1000·0·0·1000·700] → [1000·200·0·1000·500·200]; M37 [1000·0·0·1000·600] → [1000·300·0·700·600·300]; M38 [1000·0·0·1000·400] → [1000·0·0·900·500]; M45 Gecikmiş 400 → 800;
M53 [1000·0·700] Gecikmiş 0 → [700·0·0·0·1000] Gecikmiş 300; M56 Faturasız 0 → 400; M57 Faturasız 0 → 100; M62 [1000·1500] → [600·1900·…·400]. Rapor özeti: Toplam Gecikmiş 63.000 → 67.700,
Faturasız 2.500 → 6.400 (Mizan 120 / 128 / 129 iki dosyada aynı). 2028 alt kümesi: M17, M43, M45, M53 kırmızı.

### Sınıflama (aynı matris t253-p345c'de — /root/destek-ortam/p345e/eski-p345c; sınıf düzeyinde: hücrenin aynı ekranı p345c'de de kırmızıysa ÖNCEDEN VAR)

GERİLEME (p345d ile geldi): M08 / M09 / M12 / M14 (Tutar ≠ Ödenen + Kalan, yaşlandırma, Nakit Akış), M17 (yaşlandırma, 2028), M34 (Tutar ≠, Nakit Akış), M36 (Nakit Akış, takvim),
M37 / M38 (yaşlandırma), M43 (2028), M56 (Tutar ≠), M57 (yaşlandırma), M62 (Tutar ≠, yaşlandırma). ÖNCEDEN VAR: M16, M18, M19, M27, M28, M45, M53 (yaşlandırma / cari / Nakit Akış / takvim)
ve p345c'nin hemen her kart hücresindeki Taksit Kartları / Geciken Taksitler farkı (p345d'nin kapattığı sınıf; değerler p345d'de değişti). Satır satır tablo: kanıt klasöründe `sinif-tablosu.md`.

## 3. Yeni kod — UTC (08337c67d)

2027: bütün hücreler yeşil (ELLE sayılar, değişmez, her hücre, özet + Mizan). ÖNCEDEN VAR M18 / M19 (taksit silme) — kapandı; M16 / M27 / M28 / M45 / M53 — kapandı.
2.5.2: `:1f` (E1 600 · E2 1.100 · E3 600), 2028 Faturasız 3.500, Toplam 6.200, Şüpheli 2.300; 2027 ekranları eski kodla aynı.
İkinci devir: durmaz, ön denetim boş; alt kümede M08 / M12 / M17 / M34 / M51 / M53 yeşil, M43 / M45 kırmızı (2028 'Faturasız' 400 — inceleniyor).
test/devir-p4a-yaslandirma-253.test.mjs (UTC): 30 / 30 geçti.
